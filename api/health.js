export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  return res.status(200).json({
    status: 'ok',
    provider: 'nvidia',
    configured: Boolean(process.env.NVIDIA_API_KEY),
  })
}
