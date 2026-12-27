// Hasil build memanggil API di folder tempat halaman dibuka, mis. /kasir-kafe%202/api.
const HERE = import.meta.env.PROD ? new URL('.', location.href).pathname : ''
const BASE = (import.meta.env.VITE_API_URL || HERE).replace(/\/$/, '')
const TOKEN_KEY = 'kasir.token'

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
export const setToken = (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY) } catch { /* abaikan */ } }

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message)
    this.status = status
    this.errors = errors || {}
  }
}

/** Panggil API backend. body objek -> JSON, FormData -> multipart. */
export async function api(path, { method = 'GET', body, query } = {}) {
  const headers = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  let payload
  if (body instanceof FormData) payload = body
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }

  const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString() : ''
  let res
  try {
    res = await fetch(`${BASE}/api${path}${qs}`, { method, headers, body: payload })
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server. Pastikan backend berjalan.', 0)
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && path !== '/login') onUnauthorized()
    const first = data?.errors ? Object.values(data.errors)[0]?.[0] : null
    throw new ApiError(first || data?.message || `Terjadi kesalahan (${res.status})`, res.status, data?.errors)
  }
  return data
}
