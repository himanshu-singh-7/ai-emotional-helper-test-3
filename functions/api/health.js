export async function onRequestGet(context) {
  return new Response(
    JSON.stringify({
      status: 'ok',
      provider: 'nvidia',
      configured: Boolean(context.env?.NVIDIA_API_KEY),
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  )
}
