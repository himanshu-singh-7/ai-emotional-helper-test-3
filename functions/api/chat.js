import {
  DEFAULT_NVIDIA_MODEL,
  NVIDIA_BASE_URL,
  cleanModelReply,
  prepareChatPayload,
} from '../../shared/companion.js'
import { extractStudentMemories, predictStudentState } from '../../shared/clef.js'
import { readAuthUserFromCookieHeader } from '../../shared/auth.js'
import {
  getMemoriesForOwner,
  getRecentCrossChatContext,
  ownerKeyFor,
  syncChatTurn,
  upsertMemoriesForOwner,
} from '../../shared/db.js'

export async function onRequestPost(context) {
  try {
    const apiKey = context.env.NVIDIA_API_KEY
    if (!apiKey) {
      return json({ error: 'NVIDIA API key is not configured on the server.' }, 500)
    }

    const body = await context.request.json()
    const rawMessages = Array.isArray(body?.messages) ? body.messages : []
    if (!rawMessages.length) return json({ error: 'Invalid messages' }, 400)

    const authUser = await readAuthUserFromCookieHeader(
      context.request.headers.get('cookie') || '',
      context.env
    )
    const ownerId = ownerKeyFor({ userId: authUser?.id, deviceId: body.deviceId })

    const [existingMemories, crossChatContext] = await Promise.all([
      getMemoriesForOwner(context.env, ownerId),
      getRecentCrossChatContext(context.env, ownerId, body.sessionId),
    ])

    const [prediction, extractedMemories] = await Promise.all([
      predictStudentState({ messages: rawMessages, env: context.env }),
      extractStudentMemories({
        messages: rawMessages,
        existingMemories,
        env: context.env,
      }),
    ])

    if (extractedMemories.length && ownerId) {
      await upsertMemoriesForOwner(context.env, ownerId, extractedMemories)
    }

    const latestMemories = extractedMemories.length && ownerId
      ? await getMemoriesForOwner(context.env, ownerId)
      : existingMemories

    const prepared = prepareChatPayload(body, prediction, {
      userName: authUser?.name,
      memories: latestMemories,
      crossChatContext,
    })
    if (prepared.error) return json({ error: prepared.error }, 400)

    const model = context.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL

    const res = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: prepared.temperature,
        max_tokens: prepared.maxTokens,
        messages: [
          { role: 'system', content: prepared.systemPrompt },
          ...prepared.messages,
        ],
      }),
    })

    if (!res.ok) {
      const text = await res.text()
      console.error('NVIDIA NIM error:', res.status, text)
      return json({ error: 'AI response unavailable' }, 502)
    }

    const data = await res.json()
    const reply = cleanModelReply(data.choices?.[0]?.message?.content, prepared.severe)
    if (!reply) return json({ error: 'Empty reply' }, 502)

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
            crisis: body.crisis === true,
          }
        : null,
      assistantMessage: {
        content: reply,
        at: Date.now() + 1,
        options: body.crisis ? [] : prediction.options,
        inviteGame: body.crisis ? 'none' : prediction.inviteGame,
        inviteBreathing: body.crisis ? false : prediction.inviteBreathing,
      },
      prediction,
    })

    return json(
      {
        reply,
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
        usage: data.usage ?? null,
      },
      200
    )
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
