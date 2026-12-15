import { DEFAULT_NVIDIA_MODEL } from '../../shared/companion.js'
import { getClefKey } from '../../shared/clef.js'
import { isTursoConfigured } from '../../shared/db.js'
import { isAuthConfigured } from '../../shared/auth.js'

export async function onRequestGet(context) {
  return new Response(
    JSON.stringify({
      status: 'ok',
      provider: 'nvidia',
      model: context.env?.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL,
      configured: Boolean(context.env?.NVIDIA_API_KEY),
      clefConfigured: Boolean(getClefKey(context.env)),
      tursoConfigured: isTursoConfigured(context.env),
      authConfigured: isAuthConfigured(context.env),
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  )
}
