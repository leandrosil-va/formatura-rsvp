const FN = '/.netlify/functions'
const TOKEN_KEY = 'rsvp_admin_token'

export const adminToken = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request(path, { method = 'GET', body, admin = false, raw, contentType } = {}) {
  const headers = {}
  if (body !== undefined && !raw) headers['content-type'] = 'application/json'
  if (contentType) headers['content-type'] = contentType
  if (admin) headers.authorization = `Bearer ${adminToken.get()}`

  const res = await fetch(`${FN}/${path}`, {
    method,
    headers,
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && admin) {
      adminToken.clear()
      window.dispatchEvent(new Event('admin-logout'))
    }
    throw new Error(data.error || `Erro ${res.status}`)
  }
  return data
}

export const api = {
  config: () => request('config'),
  saveConfig: (config) => request('config', { method: 'PUT', body: config, admin: true }),

  invite: (token) => request(`rsvp?invite=${encodeURIComponent(token)}`),
  myRsvp: (id, key) => request(`rsvp?id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`),
  submitRsvp: (payload) => request('rsvp', { method: 'POST', body: payload }),

  login: (password) => request('auth', { method: 'POST', body: { password } }),
  checkAuth: () => request('auth', { admin: true }),

  adminData: () => request('admin?action=data', { admin: true }),
  createGuests: (guests) => request('admin?action=guests', { method: 'POST', body: { guests }, admin: true }),
  updateGuest: (guest) => request('admin?action=guest', { method: 'PUT', body: guest, admin: true }),
  deleteGuest: (token) => request(`admin?action=guest&token=${token}`, { method: 'DELETE', admin: true }),
  deleteRsvp: (id) => request(`admin?action=rsvp&id=${id}`, { method: 'DELETE', admin: true }),

  uploadImage: (blob) => request('media', { method: 'POST', raw: blob, contentType: blob.type, admin: true }),
}
