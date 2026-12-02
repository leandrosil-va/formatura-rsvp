import { error, json, readJson, safeEqual, signToken, verifyToken } from '../lib/shared.mjs'

// POST { password } -> { token }
// GET  (Authorization: Bearer) -> { ok }
export default async (req) => {
  if (req.method === 'GET') {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
    return json({ ok: verifyToken(token) })
  }
  if (req.method !== 'POST') return error('Método não permitido', 405)

  const expected = process.env.ADMIN_PASSWORD
  if (!expected) return error('ADMIN_PASSWORD não configurada na Netlify.', 500)

  const body = await readJson(req)
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!password || !safeEqual(password, expected)) {
    await new Promise((r) => setTimeout(r, 700)) // desacelera força bruta
    return error('Senha incorreta', 401)
  }
  return json({ token: signToken() })
}
