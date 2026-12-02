import dayjs from 'dayjs'
import 'dayjs/locale/pt-br'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.locale('pt-br')
dayjs.extend(relativeTime)

export { dayjs }

export const cx = (...c) => c.filter(Boolean).join(' ')

export const fmtDate = (iso) => (iso ? dayjs(iso).format('dddd, D [de] MMMM [de] YYYY') : 'Data a definir')
export const fmtTime = (iso) => (iso && iso.includes('T') ? dayjs(iso).format('HH[h]mm') : '')
export const fromNow = (iso) => dayjs(iso).fromNow()

export function fmtPhone(digits = '') {
  const d = String(digits).replace(/\D/g, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return d
}

/** Máscara progressiva para input de telefone BR */
export function maskPhone(v) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

export const mapsUrl = (ev) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([ev.venue, ev.address].filter(Boolean).join(', '))}`

export function whatsappLink(phone, text) {
  const d = String(phone || '').replace(/\D/g, '')
  const to = d ? (d.length <= 11 ? `55${d}` : d) : ''
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`
}

/** Gera e baixa um arquivo .ics (calendário) para o evento */
export function downloadIcs(ev, honoree) {
  if (!ev.date) return
  const start = dayjs(ev.date)
  const end = start.add(4, 'hour')
  const f = (d) => d.toDate().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const esc = (s = '') => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//formatura-rsvp//PT-BR',
    'BEGIN:VEVENT',
    `UID:${ev.id}-${start.valueOf()}@formatura`,
    `DTSTAMP:${f(dayjs())}`,
    `DTSTART:${f(start)}`,
    `DTEND:${f(end)}`,
    `SUMMARY:${esc(`${ev.name} · ${honoree}`)}`,
    `LOCATION:${esc([ev.venue, ev.address].filter(Boolean).join(' - '))}`,
    `DESCRIPTION:${esc([ev.dressCode && `Traje: ${ev.dressCode}`, ev.notes].filter(Boolean).join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${ev.id}.ics` })
  a.click()
  URL.revokeObjectURL(url)
}

/** Redimensiona e converte imagem para WEBP antes do upload */
export async function compressImage(file, maxSide = 1800, quality = 0.85) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
}

export const inviteUrl = (token) => `${window.location.origin}/c/${token}`
export const openUrl = () => `${window.location.origin}/`
