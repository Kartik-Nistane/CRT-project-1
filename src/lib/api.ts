import { useAuthStore } from '@/stores/auth'

export async function apiFetch(path: string, init?: RequestInit) {
  const token = useAuthStore.getState().token
  const headers = new Headers(init?.headers ?? {})
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const res = await fetch(path, { ...init, headers })
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    const message = String(json?.error ?? json?.message ?? 'Request failed')
    throw new Error(message)
  }
  return json
}

