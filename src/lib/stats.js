import { dayjs } from './utils'

/** Consolida respostas e convites em números para o dashboard */
export function computeStats(config, rsvps, guests) {
  const events = config.events.filter((e) => e.enabled)
  const byEvent = Object.fromEntries(
    events.map((e) => [e.id, { ...e, yesPeople: 0, yesResponses: 0, noResponses: 0 }]),
  )

  for (const r of rsvps) {
    for (const [id, resp] of Object.entries(r.responses || {})) {
      const ev = byEvent[id]
      if (!ev) continue
      if (resp.attending) {
        ev.yesPeople += resp.count || 0
        ev.yesResponses += 1
      } else ev.noResponses += 1
    }
  }

  const answeredTokens = new Set(rsvps.filter((r) => r.guestToken).map((r) => r.guestToken))
  const pendingGuests = guests.filter((g) => !answeredTokens.has(g.token))

  const attendingAny = rsvps.filter((r) => Object.values(r.responses || {}).some((x) => x.attending))
  const decliningAll = rsvps.filter((r) => {
    const v = Object.values(r.responses || {})
    return v.length && v.every((x) => !x.attending)
  })

  // Pico de pessoas em um único evento
  const peakPeople = Math.max(0, ...Object.values(byEvent).map((e) => e.yesPeople))

  // Linha do tempo: respostas acumuladas por dia (por hora se tudo ocorreu em até 2 dias)
  const times = rsvps.map((r) => dayjs(r.createdAt))
  const span = times.length ? Math.max(...times.map((t) => t.valueOf())) - Math.min(...times.map((t) => t.valueOf())) : 0
  const hourly = span < 2 * 864e5
  const keyFmt = hourly ? 'YYYY-MM-DD HH' : 'YYYY-MM-DD'
  const buckets = {}
  for (const t of times) {
    const k = t.format(keyFmt)
    buckets[k] = (buckets[k] || 0) + 1
  }
  let keys = Object.keys(buckets).sort()
  // Garante pelo menos dois pontos para desenhar a curva
  if (keys.length === 1) {
    const first = dayjs(keys[0].length > 10 ? `${keys[0]}:00` : keys[0]).subtract(1, hourly ? 'hour' : 'day').format(keyFmt)
    buckets[first] = 0
    keys = [first, ...keys]
  }
  let acc = 0
  const timeline = keys.map((k) => {
    acc += buckets[k]
    const d = dayjs(k.length > 10 ? `${k}:00` : k)
    return { label: d.format(hourly ? 'DD/MM HH[h]' : 'DD/MM'), count: buckets[k], total: acc }
  })

  // Duplicidades prováveis (mesmo telefone)
  const phoneCount = {}
  for (const r of rsvps) if (r.phone) phoneCount[r.phone] = (phoneCount[r.phone] || 0) + 1
  const duplicates = new Set(Object.keys(phoneCount).filter((p) => phoneCount[p] > 1))

  const responseRate = guests.length ? Math.round(((guests.length - pendingGuests.length) / guests.length) * 100) : null

  return {
    events: Object.values(byEvent),
    totalResponses: rsvps.length,
    attendingAny: attendingAny.length,
    decliningAll: decliningAll.length,
    peakPeople,
    pendingGuests,
    responseRate,
    timeline,
    duplicates,
    messages: rsvps
      .filter((r) => r.message)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((r) => ({ name: r.name, message: r.message, at: r.updatedAt })),
    recent: [...rsvps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  }
}
