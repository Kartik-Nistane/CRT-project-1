import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Customer } from '../../shared/types'

export default function Customers() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''

  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    apiFetch(`/api/customers?query=${encodeURIComponent(query)}`)
      .then((json) => {
        if (cancelled) return
        setCustomers(json.data.customers ?? [])
        setError(null)
      })
      .catch((e) => {
        if (cancelled) return
        setError((e as Error).message)
      })
      .finally(() => {
        if (cancelled) return
        setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [query])

  const canCreate = useMemo(() => name.trim() && phone.trim(), [name, phone])

  async function createCustomer() {
    if (!canCreate) return
    setCreating(true)
    try {
      await apiFetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, address }),
      })
      setName('')
      setPhone('')
      setAddress('')
      const json = await apiFetch(`/api/customers?query=${encodeURIComponent('')}`)
      setCustomers(json.data.customers ?? [])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Customers
          </h1>
          <div className="mt-1 text-sm text-[var(--muted)]">Search by name or phone.</div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[420px_1fr]">
        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <div className="text-sm font-semibold text-[var(--ink)]">New customer</div>
          <div className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                placeholder="Customer name"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                placeholder="e.g., 98xxxxxx"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 min-h-[88px] w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                placeholder="Optional"
              />
            </div>
            <button
              type="button"
              onClick={createCustomer}
              disabled={!canCreate || creating}
              className={cn(
                'w-full rounded-2xl bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95',
                (!canCreate || creating) && 'opacity-60 hover:opacity-60',
              )}
            >
              Add customer
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-black/10 bg-white">
          <div className="flex flex-wrap items-center gap-3 border-b border-black/10 px-6 py-5">
            <input
              value={query}
              onChange={(e) => setParams({ q: e.target.value })}
              className="w-full max-w-[420px] rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              placeholder="Search customers…"
            />
            <div className="text-xs text-[var(--muted)]">
              Showing {customers.length}
              {isLoading ? ' (loading...)' : ''}
            </div>
          </div>

          {error ? (
            <div className="px-6 py-4 text-sm text-red-800">{error}</div>
          ) : null}

          <div className="divide-y divide-black/10">
            {customers.length === 0 && !isLoading ? (
              <div className="px-6 py-10 text-sm text-[var(--muted)]">No customers found.</div>
            ) : (
              customers.map((c) => (
                <Link
                  key={c.id}
                  to={`/customers/${c.id}`}
                  className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-black/5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--ink)]">{c.name}</div>
                    <div className="truncate text-xs text-[var(--muted)]">
                      {c.phone}
                      {c.address ? ` · ${c.address}` : ''}
                    </div>
                  </div>
                  <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                    #{c.id}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

