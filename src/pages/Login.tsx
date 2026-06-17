import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth'
import { cn } from '@/lib/utils'

export default function Login() {
  const navigate = useNavigate()
  const init = useAuthStore((s) => s.init)
  const hasUsers = useAuthStore((s) => s.hasUsers)
  const isLoading = useAuthStore((s) => s.isLoading)
  const error = useAuthStore((s) => s.error)
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const login = useAuthStore((s) => s.login)
  const bootstrapOwner = useAuthStore((s) => s.bootstrapOwner)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')

  useEffect(() => {
    init()
  }, [init])

  useEffect(() => {
    if (token && user) navigate('/', { replace: true })
  }, [token, user, navigate])

  const mode = useMemo(() => {
    if (hasUsers === null) return 'loading'
    return hasUsers ? 'login' : 'bootstrap'
  }, [hasUsers])

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <div className="mx-auto flex min-h-screen max-w-[1100px] items-center px-6 py-10">
        <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-[rgba(20,20,26,0.5)] p-8 shadow-[0_30px_90px_-60px_rgba(0,0,0,1)] backdrop-blur">
            <div className="inline-flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-[radial-gradient(circle_at_30%_30%,rgba(246,163,0,0.95),rgba(20,20,26,0.85))]" />
              <div>
                <div className="display-font text-2xl font-semibold tracking-tight text-[var(--paper)]">
                  SuiDhaga
                </div>
                <div className="text-xs text-white/65">Tailoring shop operations, digitized.</div>
              </div>
            </div>

            <div className="mt-8 space-y-3 text-sm text-white/75">
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                Track orders by stage: Received → Cutting → Stitching → Trial → Ready → Delivered
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                Store customer measurements in inches by garment type
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                Simple GST invoices + payment tracking + A4 printing
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-black/10 bg-[var(--paper)] p-8 shadow-[0_30px_90px_-60px_rgba(0,0,0,1)]">
            <div className="display-font text-xl font-semibold tracking-tight text-[var(--ink)]">
              {mode === 'bootstrap' ? 'Create Owner Account' : 'Sign In'}
            </div>
            <div className="mt-2 text-sm text-[var(--muted)]">
              {mode === 'bootstrap'
                ? 'First-time setup. Create the shop owner account.'
                : 'Use your staff username and password.'}
            </div>

            <form
              className="mt-7 space-y-4"
              onSubmit={async (e) => {
                e.preventDefault()
                if (mode === 'bootstrap') {
                  await bootstrapOwner({ username, password, displayName })
                  return
                }
                await login({ username, password })
              }}
            >
              {mode === 'bootstrap' ? (
                <div>
                  <label className="text-xs font-medium text-[var(--ink)]">Display name</label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none ring-0 transition focus:border-black/30"
                    placeholder="e.g., Shop Owner"
                    autoComplete="name"
                  />
                </div>
              ) : null}

              <div>
                <label className="text-xs font-medium text-[var(--ink)]">Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none ring-0 transition focus:border-black/30"
                  placeholder="e.g., owner"
                  autoComplete="username"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--ink)]">Password</label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none ring-0 transition focus:border-black/30"
                  autoComplete={mode === 'bootstrap' ? 'new-password' : 'current-password'}
                />
              </div>

              {error ? (
                <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isLoading || mode === 'loading'}
                className={cn(
                  'w-full rounded-2xl bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--paper)] transition',
                  (isLoading || mode === 'loading') && 'opacity-60',
                )}
              >
                {mode === 'bootstrap' ? 'Create owner' : 'Sign in'}
              </button>
            </form>

            <div className="mt-6 text-xs text-[var(--muted)]">
              Reminders (SMS/WhatsApp) are manual in the MVP. This app stores due lists and balance
              due to help staff message customers quickly.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

