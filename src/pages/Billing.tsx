import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import type { OrderStatus } from '../../shared/types'

type OrderRow = {
  id: number
  customer_name: string
  customer_phone: string
  garment_type: string
  order_type: string
  status: OrderStatus
  invoice_id: number | null
  invoice_total: number | null
  paid_total: number | null
  delivery_date: string
}

export default function Billing() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    apiFetch('/api/orders')
      .then((json) => {
        if (cancelled) return
        setOrders(json.data.orders ?? [])
        setError(null)
      })
      .catch((e) => {
        if (cancelled) return
        setError((e as Error).message)
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const invoiced = useMemo(() => orders.filter((o) => o.invoice_id), [orders])
  const pending = useMemo(
    () =>
      invoiced
        .map((o) => {
          const total = Number(o.invoice_total ?? 0)
          const paid = Number(o.paid_total ?? 0)
          return { ...o, balance: Math.max(0, total - paid) }
        })
        .filter((o) => o.balance > 0.0001)
        .sort((a, b) => b.balance - a.balance),
    [invoiced],
  )

  return (
    <div>
      <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">Billing</h1>
      <div className="mt-2 text-sm text-[var(--muted)]">Invoices and pending balances.</div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      <div className="mt-6 rounded-3xl border border-black/10 bg-white">
        <div className="border-b border-black/10 px-6 py-5">
          <div className="text-xs text-[var(--muted)]">
            Pending balances: {pending.length}
            {loading ? ' (loading...)' : ''}
          </div>
        </div>

        <div className="divide-y divide-black/10">
          {pending.length === 0 && !loading ? (
            <div className="px-6 py-10 text-sm text-[var(--muted)]">No pending balances.</div>
          ) : (
            pending.map((o) => (
              <Link
                key={o.id}
                to={o.invoice_id ? `/invoices/${o.invoice_id}` : `/orders/${o.id}`}
                className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-black/5"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[var(--ink)]">
                    {o.customer_name} · {o.customer_phone}
                  </div>
                  <div className="truncate text-xs text-[var(--muted)]">
                    Order #{o.id} · {o.garment_type} · Delivery: {o.delivery_date?.slice(0, 10)}
                  </div>
                </div>
                <div className="rounded-full bg-[rgba(246,163,0,0.18)] px-4 py-2 text-xs font-semibold text-[var(--ink)]">
                  Balance: {o.balance.toFixed(2)}
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

