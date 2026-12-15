import OpenAI from 'openai'
import {
  DEFAULT_NVIDIA_MODEL,
  NVIDIA_BASE_URL,
  cleanModelReply,
  extractCanvasArtifact,
  prepareChatPayload,
} from '../shared/companion.js'
import { extractStudentMemories, predictStudentState } from '../shared/clef.js'
import { isAuthConfigured, readAuthUserFromCookieHeader } from '../shared/auth.js'
import {
  getMemoriesForOwner,
  getRecentCrossChatContext,
  isTursoConfigured,
  ownerKeyFor,
  syncChatTurn,
  upsertMemoriesForOwner,
} from '../shared/db.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.NVIDIA_API_KEY
  if (!apiKey) {
    console.error('Missing NVIDIA_API_KEY environment variable')
    return res.status(500).json({ error: 'NVIDIA API key is not configured on the server.' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const rawMessages = Array.isArray(body?.messages) ? body.messages : []
    if (!rawMessages.length) {
      return res.status(400).json({ error: 'Invalid messages' })
    }

    const authUser = await readAuthUserFromCookieHeader(req.headers?.cookie || '', process.env)
    if (!authUser && isAuthConfigured(process.env) && isTursoConfigured(process.env)) {
      return res.status(401).json({ error: 'Please log in or create an account to chat with Ocita.' })
    }
    const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId: body.deviceId })

    const [existingMemories, crossChatContext] = await Promise.all([
      getMemoriesForOwner(process.env, ownerId),
      getRecentCrossChatContext(process.env, ownerId, body.sessionId),
    ])

    const clefMessages = Array.isArray(body?.attachments) && body.attachments.length > 0
      ? rawMessages.map((m, idx) =>
          idx === rawMessages.length - 1 && m?.role === 'user'
            ? { ...m, attachments: body.attachments }
            : m
        )
      : rawMessages

    const [prediction, extractedMemories] = await Promise.all([
      predictStudentState({ messages: clefMessages, env: process.env }),
      extractStudentMemories({
        messages: clefMessages,
        existingMemories,
        env: process.env,
      }),
    ])

    if (extractedMemories.length && ownerId) {
      await upsertMemoriesForOwner(process.env, ownerId, extractedMemories)
    }

    const latestMemories = extractedMemories.length && ownerId
      ? await getMemoriesForOwner(process.env, ownerId)
      : existingMemories

    const prepared = prepareChatPayload(body, prediction, {
      userName: authUser?.name,
      memories: latestMemories,
      crossChatContext,
    })
    if (prepared.error) {
      return res.status(400).json({ error: prepared.error })
    }

    const client = new OpenAI({
      apiKey,
      baseURL: NVIDIA_BASE_URL,
    })

    const model = process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL
    const completion = await client.chat.completions.create({
      model,
      temperature: prepared.temperature,
      max_tokens: prepared.maxTokens,
      messages: [
        { role: 'system', content: prepared.systemPrompt },
        ...prepared.modelMessages,
      ],
    })

    const rawReply = cleanModelReply(
      completion.choices?.[0]?.message?.content,
      prepared.severe
    )
    const { reply, artifact } = extractCanvasArtifact(rawReply)

    if (!reply) {
      return res.status(502).json({ error: 'Empty reply' })
    }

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
            crisis: body.crisis === true,
          }
        : null,
      assistantMessage: {
        content: reply,
        at: Date.now() + 1,
        options: body.crisis ? [] : prediction.options,
        inviteGame: body.crisis ? 'none' : prediction.inviteGame,
        inviteBreathing: body.crisis ? false : prediction.inviteBreathing,
        artifact: body.crisis ? null : artifact,
      },
      prediction,
    })

    return res.status(200).json({
      reply,
      artifact: body.crisis ? null : artifact,
      mood: prediction.mood,
      angerScore: prediction.angerScore,
      approach: prediction.approach,
      options: body.crisis ? [] : prediction.options,
      inviteGame: body.crisis ? 'none' : prediction.inviteGame,
      inviteBreathing: body.crisis ? false : prediction.inviteBreathing,
      memories: latestMemories,
      predictor: prediction.source,
      provider: 'nvidia',
      model,
      usage: completion.usage ?? null,
    })
  } catch (err) {
    console.error('NVIDIA NIM chat error:', err?.status || '', err?.message || err)
    return res.status(502).json({ error: 'AI response unavailable' })
  }
}
