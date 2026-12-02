import {
  error,
  getConfig,
  int,
  isAdmin,
  json,
  listAll,
  phoneDigits,
  randomId,
  readJson,
  store,
  str,
} from '../lib/shared.mjs'

/**
 * Rotas do painel (todas exigem token):
 *  GET    ?action=data                      -> { config, rsvps, guests }
 *  POST   ?action=guests   { guests: [...] }  -> cria convidados (1 ou vários)
 *  PUT    ?action=guest    { token, ... }     -> edita convidado
 *  DELETE ?action=guest&token=...           -> remove convidado (e a resposta dele)
 *  DELETE ?action=rsvp&id=...               -> remove resposta
 */
export default async (req) => {
  if (!isAdmin(req)) return error('Não autorizado', 401)

  const url = new URL(req.url)
  const action = url.searchParams.get('action')
  const guests = store('guests')
  const rsvps = store('rsvps')

  if (req.method === 'GET' && action === 'data') {
    const [config, allRsvps, allGuests] = await Promise.all([getConfig(), listAll('rsvps'), listAll('guests')])
    return json({ config, rsvps: allRsvps.map(({ editKey, ...r }) => r), guests: allGuests })
  }

  if (req.method === 'POST' && action === 'guests') {
    const body = await readJson(req)
    const list = Array.isArray(body?.guests) ? body.guests.slice(0, 500) : []
    const created = []
    for (const g of list) {
      const name = str(g.name, 120)
      if (!name) continue
      const guest = {
        token: randomId(7),
        name,
        phone: phoneDigits(g.phone),
        maxPeople: int(g.maxPeople, 1, 30, 2),
        group: str(g.group, 60),
        createdAt: new Date().toISOString(),
      }
      await guests.setJSON(guest.token, guest)
      created.push(guest)
    }
    if (!created.length) return error('Nenhum convidado válido.')
    return json({ created })
  }

  if (req.method === 'PUT' && action === 'guest') {
    const body = await readJson(req)
    const token = str(body?.token, 60)
    const current = token && (await guests.get(token, { type: 'json' }))
    if (!current) return error('Convidado não encontrado', 404)
    const guest = {
      ...current,
      name: str(body.name, 120) || current.name,
      phone: body.phone !== undefined ? phoneDigits(body.phone) : current.phone,
      maxPeople: body.maxPeople !== undefined ? int(body.maxPeople, 1, 30, current.maxPeople) : current.maxPeople,
      group: body.group !== undefined ? str(body.group, 60) : current.group,
    }
    await guests.setJSON(token, guest)
    return json({ guest })
  }

  if (req.method === 'DELETE' && action === 'guest') {
    const token = str(url.searchParams.get('token'), 60)
    if (!token) return error('Token ausente')
    await Promise.all([guests.delete(token), rsvps.delete(`inv_${token}`)])
    return json({ ok: true })
  }

  if (req.method === 'DELETE' && action === 'rsvp') {
    const id = str(url.searchParams.get('id'), 80)
    if (!id) return error('ID ausente')
    await rsvps.delete(id)
    return json({ ok: true })
  }

  return error('Rota não encontrada', 404)
}
