import { chooseChessMoveWithClef } from '../shared/clef.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const fen = typeof body?.fen === 'string' ? body.fen.trim() : ''
    if (!fen) {
      return res.status(400).json({ error: 'Missing board FEN' })
    }

    const result = await chooseChessMoveWithClef({
      fen,
      mood: body.mood || 'calm',
      env: process.env,
    })

    if (result.error) {
      return res.status(400).json({ error: result.error })
    }

    return res.status(200).json(result)
  } catch (err) {
    console.error('Chess API error:', err?.message || err)
    return res.status(500).json({ error: 'Chess move failed' })
  }
}
