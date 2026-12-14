import {
  DEFAULT_NVIDIA_MODEL,
  NVIDIA_BASE_URL,
  applyCrisisBackstop,
  prepareChatPayload,
} from '../../shared/companion.js'

export async function onRequestPost(context) {
  try {
    const apiKey = context.env.NVIDIA_API_KEY
    if (!apiKey) {
      return json({ error: 'NVIDIA API key is not configured on the server.' }, 500)
    }

    const body = await context.request.json()
    const prepared = prepareChatPayload(body)
    if (prepared.error) {
      return json({ error: prepared.error }, 400)
    }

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
    const reply = applyCrisisBackstop(data.choices?.[0]?.message?.content, prepared.severe)
    if (!reply) return json({ error: 'Empty reply' }, 502)

    return json({ reply, provider: 'nvidia', model, usage: data.usage ?? null }, 200)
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
