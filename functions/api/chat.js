import {
  createChatStreamParser,
  extractCanvasArtifact,
  extractThinkingAndReply,
  prepareChatPayload,
  resolveChatProviderConfig,
} from '../../shared/companion.js'
import { extractStudentMemories, predictStudentState } from '../../shared/clef.js'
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

export async function onRequestPost(context) {
  try {
    const body = await context.request.json()
    const rawMessages = Array.isArray(body?.messages) ? body.messages : []
    if (!rawMessages.length) return json({ error: 'Invalid messages' }, 400)

    const { apiKey } = resolveChatProviderConfig(context.env)
    if (!apiKey) {
      return json({ error: 'AI API key is not configured on the server.' }, 500)
    }

    const authUser = await readAuthUserFromCookieHeader(
      context.request.headers.get('cookie') || '',
      context.env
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
        getMemoriesForOwner(context.env, ownerId),
        getRecentCrossChatContext(context.env, ownerId, body.sessionId),
        predictStudentState({ messages: clefMessages, env: context.env }),
      ])

      const preSafety = detectCrisisFromTurn(clefMessages, body?.attachments)
      const isCrisisPre = body.crisis === true || preSafety.detected
      const skipMemoryExtract = isCrisisPre || prediction.wantCanvas !== 'none'

      const [searchData, extractedMemories] = await Promise.all([
        !isCrisisPre && prediction.needsSearch && prediction.searchQuery
          ? searchWeb({ query: prediction.searchQuery, env: context.env })
          : Promise.resolve({ results: [], provider: 'none', query: '' }),
        !skipMemoryExtract
          ? extractStudentMemories({
              messages: clefMessages,
              existingMemories,
              env: context.env,
            })
          : Promise.resolve([]),
      ])

      if (extractedMemories.length && ownerId) {
        await upsertMemoriesForOwner(context.env, ownerId, extractedMemories)
      }

      const latestMemories =
        extractedMemories.length && ownerId
          ? await getMemoriesForOwner(context.env, ownerId)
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

      const res = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify({
          model: provider.model,
          temperature: prepared.temperature,
          max_tokens: prepared.maxTokens,
          messages: [
            { role: 'system', content: prepared.systemPrompt },
            ...prepared.modelMessages,
          ],
        }),
      })

      if (!res.ok) {
        const text = await res.text()
        console.error('AI API error:', res.status, text)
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
      await syncChatTurn(context.env, {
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
      })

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
          model: provider.model,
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

        try {
          emit({ type: 'status', stage: 'thinking' })
          const { prediction, searchData, latestMemories, prepared } = await prepareTurn()
          if (prepared.error) {
            emit({ type: 'error', error: prepared.error })
            controller.close()
            return
          }

          const hasImageAttachments =
            Array.isArray(body?.attachments) && body.attachments.some((a) => a?.kind === 'image')
          const preferFast =
            !hasImageAttachments && prepared.wantCanvas === 'none' && !prepared.crisis
          const provider = resolveChatProviderConfig(context.env, { preferFast })

          const res = await fetch(`${provider.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${provider.apiKey}`,
            },
            body: JSON.stringify({
              model: provider.model,
              temperature: prepared.temperature,
              max_tokens: prepared.maxTokens,
              stream: true,
              messages: [
                { role: 'system', content: prepared.systemPrompt },
                ...prepared.modelMessages,
              ],
            }),
          })

          if (!res.ok || !res.body) {
            const text = await res.text().catch(() => '')
            console.error('AI stream error:', res.status, text)
            emit({ type: 'error', error: 'AI response unavailable' })
            controller.close()
            return
          }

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

          const { reply: cleanedReply, thinking } = extractThinkingAndReply(
            rawContent,
            prepared.severe,
            rawReasoning
          )
          const { reply, artifact } = extractCanvasArtifact(cleanedReply)
          if (!reply) {
            emit({ type: 'error', error: 'Empty reply' })
            controller.close()
            return
          }

          const safeThinking = prepared.crisis ? '' : thinking
          const lastUserMsg = [...prepared.messages].reverse().find((m) => m.role === 'user')
          await syncChatTurn(context.env, {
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
          })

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
            model: provider.model,
            usage,
          })
          controller.close()
        } catch (err) {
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
