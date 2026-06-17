import { NavLink, Outlet } from 'react-router-dom'
import { ClipboardList, Home, NotebookPen, Package, Receipt, Scissors, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth'

const nav = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/measurements', label: 'Measurements', icon: NotebookPen },
  { to: '/billing', label: 'Billing', icon: Receipt },
  { to: '/delivery', label: 'Delivery', icon: Scissors },
  { to: '/employees', label: 'Employees', icon: Package },
]

export default function AppShell() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <div className="mx-auto grid min-h-screen max-w-[1400px] grid-cols-[260px_1fr] gap-0 px-6 py-6">
        <aside className="rounded-3xl border border-black/10 bg-[var(--panel)] shadow-[0_20px_60px_-40px_rgba(0,0,0,0.6)]">
          <div className="flex items-center justify-between px-5 py-5">
            <div>
              <div className="text-lg font-semibold tracking-tight">SuiDhaga</div>
              <div className="text-xs text-black/55">Tailoring Operations</div>
            </div>
            <div className="h-9 w-9 rounded-2xl bg-[radial-gradient(circle_at_30%_30%,rgba(255,170,0,0.6),rgba(20,20,25,0.85))]" />
          </div>

          <nav className="px-3 pb-5">
            {nav.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'group mb-1 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition',
                      isActive
                        ? 'bg-[var(--ink)] text-[var(--paper)] shadow-sm'
                        : 'text-black/70 hover:bg-black/5',
                    )
                  }
                >
                  <Icon className="h-4 w-4 opacity-90" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-auto border-t border-black/10 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{user?.display_name ?? 'User'}</div>
                <div className="truncate text-xs text-black/55">{user?.role ?? ''}</div>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                className="rounded-xl border border-black/10 bg-white/60 px-3 py-2 text-xs font-medium text-black/70 transition hover:bg-white"
              >
                Logout
              </button>
            </div>
          </div>
        </aside>

        <main className="rounded-3xl border border-black/10 bg-[var(--paper)] shadow-[0_20px_60px_-40px_rgba(0,0,0,0.6)]">
          <div className="px-7 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

