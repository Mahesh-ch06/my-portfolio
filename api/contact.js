// Vercel route. The visitor supplies message fields only. The server owns the recipient.
const topics = new Set(['A role or internship', 'A question about a project', 'Something else'])
const projects = new Set(['SRU Buddy', 'CampusOS', 'UniSync'])
const line = (value, max) => typeof value === 'string' && !!value.trim() &&
  value.length <= max && !/[\r\n]/.test(value)

export default async function contact(req, res) {
  const reply = (status) => res.status(status).json({success: status === 200})
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return reply(405)
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return reply(415)
  if (req.headers.origin !== 'https://' + req.headers.host) return reply(403)
  const key = process.env.WEB3FORMS_ACCESS_KEY
  if (!key) return reply(503)
  const { name, email, topic, project = '', message, botcheck } = req.body || {}
  if (botcheck || !line(name, 100) || !line(email, 254) || !/^[^\s@]+@[^\s@]+$/.test(email) ||
      !topics.has(topic) || (project !== '' && (!projects.has(project) || topic !== 'A question about a project')) ||
      typeof message !== 'string' || !message.trim() || message.length > 5000) return reply(400)
  try {
    const delivery = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify({
        access_key: key, from_name: 'Portfolio contact form',
        subject: 'Portfolio: ' + [topic, project].filter(Boolean).join(' · '),
        name, email, topic, project, message,
      }),
      signal: AbortSignal.timeout(9000),
    })
    if (delivery.ok && (await delivery.json()).success === true) return reply(200)
  } catch {
    // Never echo or log submitted content, upstream responses or configuration.
  }
  return reply(502)
}
