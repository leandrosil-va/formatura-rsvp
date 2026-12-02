import {
  deadlinePassed,
  error,
  getConfig,
  int,
  json,
  phoneDigits,
  randomId,
  readJson,
  safeEqual,
  store,
  str,
} from '../lib/shared.mjs'

/**
 * GET  ?invite=TOKEN            -> { guest, rsvp }   (convite individual)
 * GET  ?id=ID&key=EDITKEY       -> { rsvp }          (resposta via link aberto, para editar)
 * POST { invite?, id?, key?, name, phone, message, responses: { [eventId]: { attending, count } } }
 */
export default async (req) => {
  const url = new URL(req.url)
  const rsvps = store('rsvps')
  const guests = store('guests')

  if (req.method === 'GET') {
    const invite = url.searchParams.get('invite')
    if (invite) {
      const guest = await guests.get(cleanToken(invite), { type: 'json' })
      if (!guest) return error('Convite não encontrado', 404)
      const rsvp = await rsvps.get(`inv_${guest.token}`, { type: 'json' })
      return json({ guest: publicGuest(guest), rsvp: rsvp ? publicRsvp(rsvp) : null })
    }
    const id = url.searchParams.get('id')
    const key = url.searchParams.get('key')
    if (id && key) {
      const rsvp = await rsvps.get(cleanToken(id), { type: 'json' })
      if (!rsvp || !rsvp.editKey || !safeEqual(rsvp.editKey, key)) return error('Resposta não encontrada', 404)
      return json({ rsvp: publicRsvp(rsvp) })
    }
    return error('Parâmetros ausentes')
  }

  if (req.method !== 'POST') return error('Método não permitido', 405)

  const config = await getConfig()
  if (deadlinePassed(config)) return error('O prazo para confirmação foi encerrado.', 403)

  const body = await readJson(req)
  if (!body) return error('JSON inválido')

  // Honeypot anti-bot: campo invisível no formulário
  if (str(body.website)) return json({ ok: true })

  const name = str(body.name, 120)
  const phone = phoneDigits(body.phone)
  if (name.length < 2) return error('Informe seu nome.')
  if (config.requirePhone && phone.length < 10) return error('Informe um telefone válido com DDD.')

  // Limite de pessoas por evento depende do tipo de link
  let guest = null
  let id
  let editKey
  let existing = null
  let maxPeople = config.maxPeopleOpen

  if (body.invite) {
    guest = await guests.get(cleanToken(body.invite), { type: 'json' })
    if (!guest) return error('Convite inválido', 404)
    id = `inv_${guest.token}`
    maxPeople = guest.maxPeople
    existing = await rsvps.get(id, { type: 'json' })
  } else {
    if (!config.allowOpenLink) return error('As confirmações estão disponíveis apenas por convite individual.', 403)
    if (body.id && body.key) {
      existing = await rsvps.get(cleanToken(body.id), { type: 'json' })
      if (!existing || !safeEqual(existing.editKey || '', body.key)) return error('Resposta não encontrada para edição', 404)
      id = existing.id
      editKey = existing.editKey
    } else {
      id = `open_${randomId()}`
      editKey = randomId(18)
    }
  }

  const enabled = config.events.filter((e) => e.enabled)
  const input = body.responses && typeof body.responses === 'object' ? body.responses : {}
  const responses = {}
  for (const ev of enabled) {
    const r = input[ev.id]
    if (!r || typeof r.attending !== 'boolean') return error(`Responda se vai a: ${ev.name}`)
    responses[ev.id] = { attending: r.attending, count: r.attending ? int(r.count, 1, maxPeople, 1) : 0 }
  }

  const now = new Date().toISOString()
  const rsvp = {
    id,
    source: guest ? 'invite' : 'open',
    guestToken: guest?.token || null,
    guestName: guest?.name || null,
    editKey: editKey || null,
    name,
    phone,
    message: str(body.message, 600),
    responses,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    history: [...(existing?.history || []).slice(-9), ...(existing ? [{ at: existing.updatedAt, responses: existing.responses }] : [])],
  }
  await rsvps.setJSON(id, rsvp)

  return json({ ok: true, id, key: editKey || undefined, rsvp: publicRsvp(rsvp) })
}

const cleanToken = (t) => String(t).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60)

const publicGuest = (g) => ({ name: g.name, phone: g.phone, maxPeople: g.maxPeople })

const publicRsvp = (r) => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  message: r.message,
  responses: r.responses,
  updatedAt: r.updatedAt,
})
