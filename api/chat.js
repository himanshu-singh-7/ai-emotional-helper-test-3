import OpenAI from 'openai'
import {
  DEFAULT_NVIDIA_MODEL,
  NVIDIA_BASE_URL,
  applyCrisisBackstop,
  prepareChatPayload,
} from '../shared/companion.js'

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
    const prepared = prepareChatPayload(body)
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
        ...prepared.messages,
      ],
    })

    const reply = applyCrisisBackstop(
      completion.choices?.[0]?.message?.content,
      prepared.severe
    )

    if (!reply) {
      return res.status(502).json({ error: 'Empty reply' })
    }

    return res.status(200).json({
      reply,
      provider: 'nvidia',
      model,
      usage: completion.usage ?? null,
    })
  } catch (err) {
    console.error('NVIDIA NIM chat error:', err?.status || '', err?.message || err)
    return res.status(502).json({ error: 'AI response unavailable' })
  }
}
