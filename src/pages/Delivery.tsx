import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { todayYmd } from '@/lib/date'
import type { OrderStatus } from '../../shared/types'

type OrderRow = {
  id: number
  customer_name: string
  customer_phone: string
  garment_type: string
  order_type: string
  status: OrderStatus
  delivery_date: string
  invoice_id: number | null
  invoice_total: number | null
  paid_total: number | null
}

export default function Delivery() {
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

  const today = todayYmd()

  const due = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'DELIVERED')
      .map((o) => {
        const total = Number(o.invoice_total ?? 0)
        const paid = Number(o.paid_total ?? 0)
        const balance = Math.max(0, total - paid)
        return { ...o, balance }
      })
      .sort((a, b) => (a.delivery_date ?? '').localeCompare(b.delivery_date ?? ''))
  }, [orders])

  const dueToday = useMemo(() => due.filter((o) => o.delivery_date?.slice(0, 10) === today), [due, today])
  const overdue = useMemo(() => due.filter((o) => o.delivery_date?.slice(0, 10) < today), [due, today])

  return (
    <div>
      <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">Delivery</h1>
      <div className="mt-2 text-sm text-[var(--muted)]">
        Due today: {dueToday.length} · Overdue: {overdue.length}
        {loading ? ' (loading...)' : ''}
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      <div className="mt-6 rounded-3xl border border-black/10 bg-white">
        <div className="border-b border-black/10 px-6 py-5">
          <div className="text-xs text-[var(--muted)]">Pending deliveries: {due.length}</div>
        </div>
        <div className="divide-y divide-black/10">
          {due.length === 0 && !loading ? (
            <div className="px-6 py-10 text-sm text-[var(--muted)]">No pending deliveries.</div>
          ) : (
            due.map((o) => (
              <Link
                key={o.id}
                to={`/orders/${o.id}`}
                className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-black/5"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[var(--ink)]">
                    {o.customer_name} · {o.customer_phone}
                  </div>
                  <div className="truncate text-xs text-[var(--muted)]">
                    Order #{o.id} · {o.garment_type} · Due: {o.delivery_date?.slice(0, 10)} · {o.status}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {o.invoice_id ? (
                    <div className="rounded-full border border-black/10 bg-[var(--panel)] px-3 py-1 text-[11px] font-semibold text-[var(--ink)]">
                      Balance: {o.balance.toFixed(2)}
                    </div>
                  ) : (
                    <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-[var(--muted)]">
                      No invoice
                    </div>
                  )}
                  <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-[var(--ink)]">
                    #{o.id}
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

