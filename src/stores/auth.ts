import { create } from 'zustand'
import type { UserRole } from '../../shared/types'

export type AuthedUser = {
  id: number
  username: string
  display_name: string
  role: UserRole
}

type AuthState = {
  token: string | null
  user: AuthedUser | null
  hasUsers: boolean | null
  isLoading: boolean
  error: string | null

  init: () => Promise<void>
  refreshBootstrapStatus: () => Promise<void>
  bootstrapOwner: (input: {
    username: string
    password: string
    displayName: string
  }) => Promise<void>
  login: (input: { username: string; password: string }) => Promise<void>
  logout: () => Promise<void>
}

const tokenKey = 'suidhaga_token'

function getStoredToken() {
  try {
    return localStorage.getItem(tokenKey)
  } catch {
    return null
  }
}

function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(tokenKey, token)
    else localStorage.removeItem(tokenKey)
  } catch {
    return
  }
}

async function jsonOrThrow(res: Response) {
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const message = String(data?.error ?? data?.message ?? 'Request failed')
    throw new Error(message)
  }
  return data
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: getStoredToken(),
  user: null,
  hasUsers: null,
  isLoading: false,
  error: null,

  init: async () => {
    set({ isLoading: true, error: null })
    try {
      await get().refreshBootstrapStatus()
      const token = get().token
      if (token) {
        const res = await fetch('/api/me', {
          headers: { Authorization: `Bearer ${token}` },
        })
        const json = await jsonOrThrow(res)
        set({ user: json.data.user, isLoading: false, error: null })
        return
      }
      set({ user: null, isLoading: false, error: null })
    } catch (e) {
      set({ user: null, isLoading: false, error: (e as Error).message })
    }
  },

  refreshBootstrapStatus: async () => {
    const res = await fetch('/api/auth/bootstrap-status')
    const json = await jsonOrThrow(res)
    set({ hasUsers: Boolean(json.data.hasUsers) })
  },

  bootstrapOwner: async ({ username, password, displayName }) => {
    set({ isLoading: true, error: null })
    try {
      const res = await fetch('/api/auth/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, displayName }),
      })
      await jsonOrThrow(res)
      await get().refreshBootstrapStatus()
      set({ isLoading: false })
    } catch (e) {
      set({ isLoading: false, error: (e as Error).message })
    }
  },

  login: async ({ username, password }) => {
    set({ isLoading: true, error: null })
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const json = await jsonOrThrow(res)
      const token = String(json.data.token)
      setStoredToken(token)
      set({ token, user: json.data.user, isLoading: false, error: null })
    } catch (e) {
      setStoredToken(null)
      set({ token: null, user: null, isLoading: false, error: (e as Error).message })
    }
  },

  logout: async () => {
    const token = get().token
    set({ isLoading: true, error: null })
    try {
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        })
      }
    } finally {
      setStoredToken(null)
      set({ token: null, user: null, isLoading: false })
    }
  },
}))

