import {
  createChatStreamParser,
  extractCanvasArtifact,
  extractThinkingAndReply,
  prepareChatPayload,
  resolveChatProviderConfig,
} from '../../shared/companion.js'
import {
  extractStudentMemories,
  heuristicPredictState,
  predictStudentState,
} from '../../shared/clef.js'
import { detectCrisisFromTurn } from '../../shared/safety.js'
import { searchWeb } from '../../shared/search.js'
import { isAuthConfigured, readAuthUserFromCookieHeader } from '../../shared/auth.js'
import {
  getMemoriesForOwner,
  getRecentCrossChatContext,
  isTursoConfigured,
  ownerKeyFor,
  syncChatTurn,
  upsertMemoriesForOwner,
} from '../../shared/db.js'

async function safePromise(promise, fallbackValue, label) {
  try {
    return await promise
  } catch (err) {
    console.warn(`Non-fatal ${label} error:`, err?.message || err)
    return fallbackValue
  }
}

async function fetchCompletionWithTimeout(provider, prepared, stream, timeoutMs = 85000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(`${provider.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        temperature: prepared.temperature,
        max_tokens: prepared.maxTokens,
        stream,
        messages: [
          { role: 'system', content: prepared.systemPrompt },
          ...prepared.modelMessages,
        ],
      }),
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timer)
  }
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json()
    const rawMessages = Array.isArray(body?.messages) ? body.messages : []
    if (!rawMessages.length) return json({ error: 'Invalid messages' }, 400)

    const { apiKey } = resolveChatProviderConfig(context.env)
    if (!apiKey) {
      return json({ error: 'AI API key is not configured on the server.' }, 500)
    }

    const authUser = await safePromise(
      readAuthUserFromCookieHeader(context.request.headers.get('cookie') || '', context.env),
      null,
      'auth'
    )
    if (!authUser && isAuthConfigured(context.env) && isTursoConfigured(context.env)) {
      return json({ error: 'Please log in or create an account to chat with Ocita.' }, 401)
    }
    const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId: body.deviceId })

    const clefMessages =
      Array.isArray(body?.attachments) && body.attachments.length > 0
        ? rawMessages.map((m, idx) =>
            idx === rawMessages.length - 1 && m?.role === 'user'
              ? { ...m, attachments: body.attachments }
              : m
          )
        : rawMessages

    const wantsStream = body?.stream === true

    const prepareTurn = async () => {
      const [existingMemories, crossChatContext, prediction] = await Promise.all([
        safePromise(getMemoriesForOwner(context.env, ownerId), [], 'getMemories'),
        safePromise(
          getRecentCrossChatContext(context.env, ownerId, body.sessionId),
          [],
          'crossChatContext'
        ),
        safePromise(
          predictStudentState({ messages: clefMessages, env: context.env }),
          heuristicPredictState(clefMessages),
          'predictStudentState'
        ),
      ])

      const preSafety = detectCrisisFromTurn(clefMessages, body?.attachments)
      const isCrisisPre = body.crisis === true || preSafety.detected
      const skipMemoryExtract = isCrisisPre || prediction.wantCanvas !== 'none'

      const [searchData, extractedMemories] = await Promise.all([
        !isCrisisPre && prediction.needsSearch && prediction.searchQuery
          ? safePromise(
              searchWeb({ query: prediction.searchQuery, env: context.env }),
              { results: [], provider: 'none', query: '' },
              'searchWeb'
            )
          : Promise.resolve({ results: [], provider: 'none', query: '' }),
        !skipMemoryExtract
          ? safePromise(
              extractStudentMemories({
                messages: clefMessages,
                existingMemories,
                env: context.env,
              }),
              [],
              'extractMemories'
            )
          : Promise.resolve([]),
      ])

      if (extractedMemories.length && ownerId) {
        await safePromise(
          upsertMemoriesForOwner(context.env, ownerId, extractedMemories),
          false,
          'upsertMemories'
        )
      }

      const latestMemories =
        extractedMemories.length && ownerId
          ? await safePromise(
              getMemoriesForOwner(context.env, ownerId),
              existingMemories,
              'reloadMemories'
            )
          : existingMemories

      const prepared = prepareChatPayload(body, prediction, {
        userName: authUser?.name,
        memories: latestMemories,
        crossChatContext,
        searchResults: searchData.results,
        searchQuery: searchData.query,
      })

      return { prediction, searchData, latestMemories, prepared }
    }

    if (!wantsStream) {
      const { prediction, searchData, latestMemories, prepared } = await prepareTurn()
      if (prepared.error) return json({ error: prepared.error }, 400)

      const hasImageAttachments =
        Array.isArray(body?.attachments) && body.attachments.some((a) => a?.kind === 'image')
      const preferFast =
        !hasImageAttachments && prepared.wantCanvas === 'none' && !prepared.crisis
      const provider = resolveChatProviderConfig(context.env, { preferFast })

      let res = await fetchCompletionWithTimeout(provider, prepared, false).catch(() => null)
      let usedModel = provider.model
      if (!res || !res.ok) {
        const fastProvider = resolveChatProviderConfig(context.env, { preferFast: true })
        usedModel = fastProvider.model
        res = await fetchCompletionWithTimeout(fastProvider, prepared, false, 65000).catch(() => null)
      }

      if (!res || !res.ok) {
        const text = res ? await res.text().catch(() => '') : 'network error'
        console.error('AI API error:', res?.status || 'fetch', text)
        return json({ error: 'AI response unavailable' }, 502)
      }

      const data = await res.json()
      const msg = data.choices?.[0]?.message
      const { reply: cleanedReply, thinking } = extractThinkingAndReply(
        msg?.content,
        prepared.severe,
        msg?.reasoning_content
      )
      const { reply, artifact } = extractCanvasArtifact(cleanedReply)
      if (!reply) return json({ error: 'Empty reply' }, 502)

      const safeThinking = prepared.crisis ? '' : thinking
      const lastUserMsg = [...prepared.messages].reverse().find((m) => m.role === 'user')
      await safePromise(
        syncChatTurn(context.env, {
          ownerId,
          sessionId: body.sessionId,
          title: body.sessionTitle,
          userMessage: lastUserMsg
            ? {
                id: body.lastUserMessageId,
                content: lastUserMsg.content,
                at: Date.now(),
                crisis: prepared.crisis,
              }
            : null,
          assistantMessage: {
            content: reply,
            at: Date.now() + 1,
            options: prepared.crisis ? [] : prediction.options,
            inviteGame: prepared.crisis ? 'none' : prediction.inviteGame,
            inviteBreathing: prepared.crisis ? false : prediction.inviteBreathing,
            artifact: prepared.crisis ? null : artifact,
            thinking: safeThinking || undefined,
          },
          prediction,
        }),
        false,
        'syncChatTurn'
      )

      return json(
        {
          reply,
          thinking: safeThinking || undefined,
          artifact: prepared.crisis ? null : artifact,
          mood: prediction.mood,
          angerScore: prediction.angerScore,
          approach: prediction.approach,
          options: prepared.crisis ? [] : prediction.options,
          inviteGame: prepared.crisis ? 'none' : prediction.inviteGame,
          inviteBreathing: prepared.crisis ? false : prediction.inviteBreathing,
          memories: latestMemories,
          searchSources: prepared.crisis
            ? []
            : searchData.results.map((r) => ({ title: r.title, url: r.url })),
          predictor: prediction.source,
          provider: 'nvidia',
          model: usedModel,
          usage: data.usage ?? null,
        },
        200
      )
    }

    const encoder = new TextEncoder()
    const streamBody = new ReadableStream({
      async start(controller) {
        const emit = (payload) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
        }
        const heartbeatTimer = setInterval(() => {
          try {
            controller.enqueue(encoder.encode(': ping\n\n'))
          } catch {
            clearInterval(heartbeatTimer)
          }
        }, 10000)

        try {
          emit({ type: 'status', stage: 'thinking' })
          const { prediction, searchData, latestMemories, prepared } = await prepareTurn()
          if (prepared.error) {
            clearInterval(heartbeatTimer)
            emit({ type: 'error', error: prepared.error })
            controller.close()
            return
          }

          const hasImageAttachments =
            Array.isArray(body?.attachments) && body.attachments.some((a) => a?.kind === 'image')
          const preferFast =
            !hasImageAttachments && prepared.wantCanvas === 'none' && !prepared.crisis
          const provider = resolveChatProviderConfig(context.env, { preferFast })
          let usedModel = provider.model

          let rawContent = ''
          let rawReasoning = ''
          let usage = null
          const parser = createChatStreamParser({
            onThinking: (delta) => {
              if (!prepared.crisis) emit({ type: 'thinking', delta })
            },
            onReply: (delta) => {
              emit({ type: 'reply', delta })
            },
            onCanvasStart: () => {
              emit({ type: 'status', stage: 'canvas' })
            },
          })

          try {
            const res = await fetchCompletionWithTimeout(provider, prepared, true)
            if (!res.ok || !res.body) {
              throw new Error(`HTTP ${res.status}`)
            }

            const reader = res.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''

            while (true) {
              const { value, done } = await reader.read()
              if (done) break
              buffer += decoder.decode(value, { stream: true })
              const lines = buffer.split('\n')
              buffer = lines.pop() || ''

              for (const rawLine of lines) {
                const line = rawLine.trim()
                if (!line || !line.startsWith('data:')) continue
                const dataStr = line.slice(5).trim()
                if (dataStr === '[DONE]') continue
                let chunk
                try {
                  chunk = JSON.parse(dataStr)
                } catch {
                  continue
                }
                if (chunk?.usage) usage = chunk.usage
                const delta = chunk?.choices?.[0]?.delta
                if (!delta) continue
                if (typeof delta.reasoning_content === 'string' && delta.reasoning_content) {
                  rawReasoning += delta.reasoning_content
                  parser.pushReasoning(delta.reasoning_content)
                }
                if (typeof delta.content === 'string' && delta.content) {
                  rawContent += delta.content
                  parser.pushContent(delta.content)
                }
              }
            }
            parser.flush()
          } catch (streamErr) {
            console.warn('CF primary stream interrupted:', streamErr?.message || streamErr)
            if (rawContent.trim().length < 40) {
              rawContent = ''
              rawReasoning = ''
              const fastCfg = resolveChatProviderConfig(context.env, { preferFast: true })
              usedModel = fastCfg.model
              const fallbackRes = await fetchCompletionWithTimeout(fastCfg, prepared, false, 65000).catch(
                () => null
              )
              if (fallbackRes && fallbackRes.ok) {
                const data = await fallbackRes.json().catch(() => ({}))
                const msg = data.choices?.[0]?.message
                rawContent = msg?.content || ''
                rawReasoning =
                  typeof msg?.reasoning_content === 'string' ? msg.reasoning_content : ''
                usage = data.usage ?? null
              }
            }
          }

          const { reply: cleanedReply, thinking } = extractThinkingAndReply(
            rawContent,
            prepared.severe,
            rawReasoning
          )
          const { reply, artifact } = extractCanvasArtifact(cleanedReply)
          if (!reply) {
            clearInterval(heartbeatTimer)
            emit({ type: 'error', error: 'AI response unavailable' })
            controller.close()
            return
          }

          const safeThinking = prepared.crisis ? '' : thinking
          const lastUserMsg = [...prepared.messages].reverse().find((m) => m.role === 'user')
          await safePromise(
            syncChatTurn(context.env, {
              ownerId,
              sessionId: body.sessionId,
              title: body.sessionTitle,
              userMessage: lastUserMsg
                ? {
                    id: body.lastUserMessageId,
                    content: lastUserMsg.content,
                    at: Date.now(),
                    crisis: prepared.crisis,
                  }
                : null,
              assistantMessage: {
                content: reply,
                at: Date.now() + 1,
                options: prepared.crisis ? [] : prediction.options,
                inviteGame: prepared.crisis ? 'none' : prediction.inviteGame,
                inviteBreathing: prepared.crisis ? false : prediction.inviteBreathing,
                artifact: prepared.crisis ? null : artifact,
                thinking: safeThinking || undefined,
              },
              prediction,
            }),
            false,
            'syncChatTurn'
          )

          clearInterval(heartbeatTimer)
          emit({
            type: 'done',
            reply,
            thinking: safeThinking || undefined,
            artifact: prepared.crisis ? null : artifact,
            mood: prediction.mood,
            angerScore: prediction.angerScore,
            approach: prediction.approach,
            options: prepared.crisis ? [] : prediction.options,
            inviteGame: prepared.crisis ? 'none' : prediction.inviteGame,
            inviteBreathing: prepared.crisis ? false : prediction.inviteBreathing,
            memories: latestMemories,
            searchSources: prepared.crisis
              ? []
              : searchData.results.map((r) => ({ title: r.title, url: r.url })),
            predictor: prediction.source,
            provider: 'nvidia',
            model: usedModel,
            usage,
          })
          controller.close()
        } catch (err) {
          clearInterval(heartbeatTimer)
          console.error('Stream chat error:', err?.message || err)
          emit({ type: 'error', error: 'AI response unavailable' })
          controller.close()
        }
      },
    })

    return new Response(streamBody, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    })
  } catch (err) {
    console.error('Chat error:', err.message)
    return json({ error: 'AI response unavailable' }, 500)
  }
}

function json(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
