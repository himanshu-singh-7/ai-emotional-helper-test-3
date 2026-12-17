import OpenAI from 'openai'
import {
  createChatStreamParser,
  extractCanvasArtifact,
  extractThinkingAndReply,
  prepareChatPayload,
  resolveChatProviderConfig,
} from '../shared/companion.js'
import { extractStudentMemories, predictStudentState } from '../shared/clef.js'
import { detectCrisisFromTurn } from '../shared/safety.js'
import { searchWeb } from '../shared/search.js'
import { isAuthConfigured, readAuthUserFromCookieHeader } from '../shared/auth.js'
import {
  getMemoriesForOwner,
  getRecentCrossChatContext,
  isTursoConfigured,
  ownerKeyFor,
  syncChatTurn,
  upsertMemoriesForOwner,
} from '../shared/db.js'

function writeSse(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const rawMessages = Array.isArray(body?.messages) ? body.messages : []
    if (!rawMessages.length) {
      return res.status(400).json({ error: 'Invalid messages' })
    }

    const { apiKey } = resolveChatProviderConfig(process.env)
    if (!apiKey) {
      console.error('Missing NVIDIA_API_KEY / AI_API_KEY environment variable')
      return res.status(500).json({ error: 'AI API key is not configured on the server.' })
    }

    const authUser = await readAuthUserFromCookieHeader(req.headers?.cookie || '', process.env)
    if (!authUser && isAuthConfigured(process.env) && isTursoConfigured(process.env)) {
      return res.status(401).json({ error: 'Please log in or create an account to chat with Ocita.' })
    }
    const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId: body.deviceId })

    const wantsStream = body?.stream === true
    if (wantsStream) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      })
      res.flushHeaders?.()
      writeSse(res, { type: 'status', stage: 'thinking' })
    }

    const clefMessages =
      Array.isArray(body?.attachments) && body.attachments.length > 0
        ? rawMessages.map((m, idx) =>
            idx === rawMessages.length - 1 && m?.role === 'user'
              ? { ...m, attachments: body.attachments }
              : m
          )
        : rawMessages

    // Run prediction and Turso lookups together instead of serially
    const [existingMemories, crossChatContext, prediction] = await Promise.all([
      getMemoriesForOwner(process.env, ownerId),
      getRecentCrossChatContext(process.env, ownerId, body.sessionId),
      predictStudentState({ messages: clefMessages, env: process.env }),
    ])

    const preSafety = detectCrisisFromTurn(clefMessages, body?.attachments)
    const isCrisisPre = body.crisis === true || preSafety.detected
    const skipMemoryExtract = isCrisisPre || prediction.wantCanvas !== 'none'

    const [searchData, extractedMemories] = await Promise.all([
      !isCrisisPre && prediction.needsSearch && prediction.searchQuery
        ? searchWeb({ query: prediction.searchQuery, env: process.env })
        : Promise.resolve({ results: [], provider: 'none', query: '' }),
      !skipMemoryExtract
        ? extractStudentMemories({
            messages: clefMessages,
            existingMemories,
            env: process.env,
          })
        : Promise.resolve([]),
    ])

    if (extractedMemories.length && ownerId) {
      await upsertMemoriesForOwner(process.env, ownerId, extractedMemories)
    }

    const latestMemories =
      extractedMemories.length && ownerId
        ? await getMemoriesForOwner(process.env, ownerId)
        : existingMemories

    const prepared = prepareChatPayload(body, prediction, {
      userName: authUser?.name,
      memories: latestMemories,
      crossChatContext,
      searchResults: searchData.results,
      searchQuery: searchData.query,
    })
    if (prepared.error) {
      if (wantsStream) {
        writeSse(res, { type: 'error', error: prepared.error })
        return res.end()
      }
      return res.status(400).json({ error: prepared.error })
    }

    const hasImageAttachments =
      Array.isArray(body?.attachments) && body.attachments.some((a) => a?.kind === 'image')
    const preferFast =
      !hasImageAttachments && prepared.wantCanvas === 'none' && !prepared.crisis
    const provider = resolveChatProviderConfig(process.env, { preferFast })

    const client = new OpenAI({
      apiKey: provider.apiKey,
      baseURL: provider.baseUrl,
    })

    let rawContent = ''
    let rawReasoning = ''
    let usage = null

    if (wantsStream) {
      const parser = createChatStreamParser({
        onThinking: (delta) => {
          if (!prepared.crisis) writeSse(res, { type: 'thinking', delta })
        },
        onReply: (delta) => {
          writeSse(res, { type: 'reply', delta })
        },
        onCanvasStart: () => {
          writeSse(res, { type: 'status', stage: 'canvas' })
        },
      })

      const stream = await client.chat.completions.create({
        model: provider.model,
        temperature: prepared.temperature,
        max_tokens: prepared.maxTokens,
        stream: true,
        messages: [
          { role: 'system', content: prepared.systemPrompt },
          ...prepared.modelMessages,
        ],
      })

      for await (const chunk of stream) {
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
      parser.flush()
    } else {
      const completion = await client.chat.completions.create({
        model: provider.model,
        temperature: prepared.temperature,
        max_tokens: prepared.maxTokens,
        messages: [
          { role: 'system', content: prepared.systemPrompt },
          ...prepared.modelMessages,
        ],
      })
      usage = completion.usage ?? null
      const msg = completion.choices?.[0]?.message
      rawContent = msg?.content || ''
      rawReasoning = typeof msg?.reasoning_content === 'string' ? msg.reasoning_content : ''
    }

    const { reply: cleanedReply, thinking } = extractThinkingAndReply(
      rawContent,
      prepared.severe,
      rawReasoning
    )
    const { reply, artifact } = extractCanvasArtifact(cleanedReply)

    if (!reply) {
      if (wantsStream) {
        writeSse(res, { type: 'error', error: 'Empty reply' })
        return res.end()
      }
      return res.status(502).json({ error: 'Empty reply' })
    }

    const safeThinking = prepared.crisis ? '' : thinking
    const lastUserMsg = [...prepared.messages].reverse().find((m) => m.role === 'user')

    await syncChatTurn(process.env, {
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

    const payload = {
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
    }

    if (wantsStream) {
      writeSse(res, { type: 'done', ...payload })
      return res.end()
    }
    return res.status(200).json(payload)
  } catch (err) {
    console.error('AI chat error:', err?.status || '', err?.message || err)
    if (res.headersSent) {
      try {
        writeSse(res, { type: 'error', error: 'AI response unavailable' })
        return res.end()
      } catch {
        return
      }
    }
    return res.status(502).json({ error: 'AI response unavailable' })
  }
}
