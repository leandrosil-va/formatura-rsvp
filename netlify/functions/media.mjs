import { error, isAdmin, json, randomId, store } from '../lib/shared.mjs'

const MAX_BYTES = 4 * 1024 * 1024
const TYPES = ['image/webp', 'image/jpeg', 'image/png']

/**
 * GET  ?key=KEY           -> imagem (pública, cache longo)
 * POST (admin, binário)   -> { url }
 */
export default async (req) => {
  const media = store('media')

  if (req.method === 'GET') {
    const key = (new URL(req.url).searchParams.get('key') || '').replace(/[^a-zA-Z0-9_-]/g, '')
    if (!key) return error('Chave ausente')
    const entry = await media.getWithMetadata(key, { type: 'arrayBuffer' })
    if (!entry) return new Response('Not found', { status: 404 })
    return new Response(entry.data, {
      headers: {
        'content-type': entry.metadata?.contentType || 'image/webp',
        'cache-control': 'public, max-age=31536000, immutable',
      },
    })
  }

  if (req.method === 'POST') {
    if (!isAdmin(req)) return error('Não autorizado', 401)
    const contentType = (req.headers.get('content-type') || '').split(';')[0]
    if (!TYPES.includes(contentType)) return error('Envie uma imagem WEBP, JPEG ou PNG.')
    const data = await req.arrayBuffer()
    if (!data.byteLength || data.byteLength > MAX_BYTES) return error('Imagem vazia ou maior que 4 MB.')
    const key = randomId(12)
    await media.set(key, data, { metadata: { contentType } })
    return json({ url: `/.netlify/functions/media?key=${key}` })
  }

  return error('Método não permitido', 405)
}
