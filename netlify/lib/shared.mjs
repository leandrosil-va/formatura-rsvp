import { getStore } from '@netlify/blobs'
import crypto from 'node:crypto'

/* ----------------------------------------------------------------------------
 * Infra
 * ------------------------------------------------------------------------- */
export const store = (name) => getStore({ name, consistency: 'strong' })

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

export const error = (message, status = 400) => json({ error: message }, status)

export async function readJson(req) {
  try {
    return await req.json()
  } catch {
    return null
  }
}

export const randomId = (bytes = 9) => crypto.randomBytes(bytes).toString('base64url')

/* ----------------------------------------------------------------------------
 * Sanitização
 * ------------------------------------------------------------------------- */
export const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export const int = (v, min, max, fallback = min) => {
  const n = Number.parseInt(v, 10)
  if (Number.isNaN(n)) return fallback
  return Math.min(max, Math.max(min, n))
}
export const bool = (v) => v === true || v === 'true'
export const phoneDigits = (v) => str(v, 40).replace(/\D/g, '').slice(0, 15)

/* ----------------------------------------------------------------------------
 * Autenticação do admin (token HMAC sem estado, expira em 7 dias)
 * ------------------------------------------------------------------------- */
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000

function secret() {
  const s = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD
  if (!s) throw new Error('Defina ADMIN_PASSWORD (e opcionalmente ADMIN_SECRET) nas variáveis de ambiente da Netlify.')
  return s
}

const hmac = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url')

export function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest()
  const hb = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(ha, hb)
}

export function signToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TOKEN_TTL_MS })).toString('base64url')
  return `${payload}.${hmac(payload)}`
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false
  const [payload, sig] = token.split('.')
  if (!safeEqual(sig, hmac(payload))) return false
  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString())
    return typeof exp === 'number' && exp > Date.now()
  } catch {
    return false
  }
}

export function isAdmin(req) {
  const auth = req.headers.get('authorization') || ''
  return verifyToken(auth.replace(/^Bearer\s+/i, ''))
}

/* ----------------------------------------------------------------------------
 * Configuração do evento
 * ------------------------------------------------------------------------- */
export const DEFAULT_CONFIG = {
  honoree: 'Seu Nome',
  classYear: String(new Date().getFullYear()),
  course: 'Bacharelado em Engenharia',
  institution: 'Universidade',
  headline: 'Eu me formei!',
  message:
    'Depois de anos de estudo, noites em claro e muito apoio de vocês, chegou a hora de celebrar. Sua presença vai deixar esse momento ainda mais especial.',
  thankYouMessage: 'Obrigado por confirmar! Mal posso esperar para celebrar com você.',
  coverImage: '',
  avatarImage: '',
  gallery: [],
  deadline: '',
  allowOpenLink: true,
  maxPeopleOpen: 5,
  requirePhone: true,
  theme: {
    preset: 'marfim',
    background: '#f7f2e7',
    surface: '#ffffff',
    primary: '#14284b',
    accent: '#b8893b',
    text: '#1a2238',
  },
  events: [
    {
      id: 'colacao',
      enabled: true,
      icon: 'scroll',
      name: 'Colação de Grau',
      date: '',
      venue: '',
      address: '',
      dressCode: 'Social',
      notes: '',
      capacity: 0,
    },
    {
      id: 'jantar',
      enabled: true,
      icon: 'utensils',
      name: 'Jantar',
      date: '',
      venue: '',
      address: '',
      dressCode: 'Esporte fino',
      notes: '',
      capacity: 0,
    },
    {
      id: 'formatura',
      enabled: true,
      icon: 'party',
      name: 'Baile de Formatura',
      date: '',
      venue: '',
      address: '',
      dressCode: 'Traje de gala',
      notes: '',
      capacity: 0,
    },
  ],
}

const HEX = /^#[0-9a-fA-F]{6}$/
const color = (v, fallback) => (typeof v === 'string' && HEX.test(v) ? v : fallback)
const ICONS = ['scroll', 'utensils', 'party', 'church', 'music', 'camera', 'glass', 'star']
const IMG = (v) => {
  const s = str(v, 500)
  return s.startsWith('/.netlify/functions/media?key=') || s.startsWith('https://') ? s : ''
}

/** Normaliza a configuração recebida do painel (nunca confia no cliente). */
export function sanitizeConfig(input = {}) {
  const d = DEFAULT_CONFIG
  const t = input.theme || {}
  const events = Array.isArray(input.events) ? input.events.slice(0, 8) : d.events
  return {
    honoree: str(input.honoree, 120) || d.honoree,
    classYear: str(input.classYear, 20),
    course: str(input.course, 160),
    institution: str(input.institution, 160),
    headline: str(input.headline, 120) || d.headline,
    message: str(input.message, 1500),
    thankYouMessage: str(input.thankYouMessage, 500) || d.thankYouMessage,
    coverImage: IMG(input.coverImage),
    avatarImage: IMG(input.avatarImage),
    gallery: (Array.isArray(input.gallery) ? input.gallery : [])
      .slice(0, 24)
      .map((g) => ({ url: IMG(g?.url), caption: str(g?.caption, 120) }))
      .filter((g) => g.url),
    deadline: str(input.deadline, 25),
    allowOpenLink: input.allowOpenLink === undefined ? true : bool(input.allowOpenLink),
    maxPeopleOpen: int(input.maxPeopleOpen, 1, 30, d.maxPeopleOpen),
    requirePhone: input.requirePhone === undefined ? true : bool(input.requirePhone),
    theme: {
      preset: str(t.preset, 40),
      background: color(t.background, d.theme.background),
      surface: color(t.surface, d.theme.surface),
      primary: color(t.primary, d.theme.primary),
      accent: color(t.accent, d.theme.accent),
      text: color(t.text, d.theme.text),
    },
    events: events.map((e, i) => ({
      id: (str(e.id, 40).replace(/[^a-z0-9_-]/gi, '') || `evento${i + 1}`).toLowerCase(),
      enabled: e.enabled === undefined ? true : bool(e.enabled),
      icon: ICONS.includes(e.icon) ? e.icon : 'star',
      name: str(e.name, 80) || `Evento ${i + 1}`,
      date: str(e.date, 25),
      venue: str(e.venue, 120),
      address: str(e.address, 250),
      dressCode: str(e.dressCode, 80),
      notes: str(e.notes, 500),
      capacity: int(e.capacity, 0, 100000, 0),
    })),
  }
}

export async function getConfig() {
  const saved = await store('config').get('main', { type: 'json' })
  return saved ? sanitizeConfig({ ...DEFAULT_CONFIG, ...saved }) : DEFAULT_CONFIG
}

export const deadlinePassed = (config) => {
  if (!config.deadline) return false
  const end = new Date(config.deadline.length <= 10 ? `${config.deadline}T23:59:59-03:00` : config.deadline)
  return !Number.isNaN(end.getTime()) && Date.now() > end.getTime()
}

/* ----------------------------------------------------------------------------
 * Leitura em lote
 * ------------------------------------------------------------------------- */
export async function listAll(storeName) {
  const s = store(storeName)
  const { blobs } = await s.list()
  const out = []
  const CHUNK = 25
  for (let i = 0; i < blobs.length; i += CHUNK) {
    const part = await Promise.all(blobs.slice(i, i + CHUNK).map((b) => s.get(b.key, { type: 'json' })))
    out.push(...part.filter(Boolean))
  }
  return out
}
