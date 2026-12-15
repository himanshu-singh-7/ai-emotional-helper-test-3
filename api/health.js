import { DEFAULT_NVIDIA_MODEL } from '../shared/companion.js'
import { getClefKey } from '../shared/clef.js'
import { isTursoConfigured } from '../shared/db.js'
import { isAuthConfigured } from '../shared/auth.js'

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  return res.status(200).json({
    status: 'ok',
    provider: 'nvidia',
    model: process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL,
    configured: Boolean(process.env.NVIDIA_API_KEY),
    clefConfigured: Boolean(getClefKey(process.env)),
    tursoConfigured: isTursoConfigured(process.env),
    authConfigured: isAuthConfigured(process.env),
  })
}
