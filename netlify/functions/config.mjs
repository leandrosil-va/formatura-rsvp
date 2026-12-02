import { deadlinePassed, error, getConfig, isAdmin, json, readJson, sanitizeConfig, store } from '../lib/shared.mjs'

// GET -> configuração pública | PUT (admin) -> salva configuração
export default async (req) => {
  if (req.method === 'GET') {
    const config = await getConfig()
    return json({ ...config, closed: deadlinePassed(config) })
  }
  if (req.method === 'PUT') {
    if (!isAdmin(req)) return error('Não autorizado', 401)
    const body = await readJson(req)
    if (!body) return error('JSON inválido')
    const config = sanitizeConfig(body)
    const ids = config.events.map((e) => e.id)
    if (new Set(ids).size !== ids.length) return error('Há eventos com o mesmo identificador.')
    await store('config').setJSON('main', config)
    return json(config)
  }
  return error('Método não permitido', 405)
}
