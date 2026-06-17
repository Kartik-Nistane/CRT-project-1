import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { todayYmd } from '@/lib/date'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '../../shared/types'

type OrderRow = {
  id: number
  customer_name: string
  customer_phone: string
  garment_type: string
  order_type: string
  status: OrderStatus
  delivery_date: string
  trial_date: string | null
  invoice_id: number | null
  invoice_total: number | null
  paid_total: number | null
}

const statusLabels: Record<OrderStatus, string> = {
  RECEIVED: 'Received',
  CUTTING: 'Cutting',
  STITCHING: 'Stitching',
  TRIAL: 'Trial',
  READY: 'Ready',
  DELIVERED: 'Delivered',
}

export default function Dashboard() {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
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
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const counts = useMemo(() => {
    const c: Record<OrderStatus, number> = {
      RECEIVED: 0,
      CUTTING: 0,
      STITCHING: 0,
      TRIAL: 0,
      READY: 0,
      DELIVERED: 0,
    }
    for (const o of orders) c[o.status] = (c[o.status] ?? 0) + 1
    return c
  }, [orders])

  const today = todayYmd()

  const dueToday = useMemo(
    () =>
      orders
        .filter((o) => o.delivery_date?.slice(0, 10) === today && o.status !== 'DELIVERED')
        .slice(0, 8),
    [orders, today],
  )

  const trialsToday = useMemo(
    () =>
      orders
        .filter((o) => o.trial_date?.slice(0, 10) === today && o.status !== 'DELIVERED')
        .slice(0, 8),
    [orders, today],
  )

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Dashboard
          </h1>
          <div className="mt-1 text-sm text-[var(--muted)]">Today: {today}</div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/customers"
            className="rounded-2xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:bg-black/5"
          >
            New Customer
          </Link>
          <Link
            to="/orders/new"
            className="rounded-2xl bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95"
          >
            New Order
          </Link>
        </div>
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-6">
        {Object.entries(statusLabels).map(([key, label]) => {
          const status = key as OrderStatus
          return (
            <Link
              key={status}
              to={`/orders?status=${status}`}
              className={cn(
                'rounded-3xl border border-black/10 bg-white px-4 py-4 transition hover:-translate-y-0.5 hover:shadow-md',
                status === 'READY' && 'bg-[rgba(246,163,0,0.12)]',
              )}
            >
              <div className="text-xs font-medium text-[var(--muted)]">{label}</div>
              <div className="display-font mt-2 text-2xl font-semibold tracking-tight text-[var(--ink)]">
                {counts[status]}
              </div>
            </Link>
          )
        })}
      </div>

      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-black/10 bg-white">
          <div className="flex items-center justify-between border-b border-black/10 px-6 py-5">
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">Due Today</div>
              <div className="text-xs text-[var(--muted)]">Pending deliveries</div>
            </div>
            <Link to="/delivery" className="text-xs font-semibold text-[var(--ink)] hover:underline">
              Open
            </Link>
          </div>
          <div className="divide-y divide-black/10">
            {dueToday.length === 0 ? (
              <div className="px-6 py-8 text-sm text-[var(--muted)]">No deliveries due today.</div>
            ) : (
              dueToday.map((o) => (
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
                      {o.garment_type} · {statusLabels[o.status]}
                    </div>
                  </div>
                  <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                    #{o.id}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-black/10 bg-white">
          <div className="flex items-center justify-between border-b border-black/10 px-6 py-5">
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">Trials Today</div>
              <div className="text-xs text-[var(--muted)]">Customers to call in</div>
            </div>
            <Link to="/orders" className="text-xs font-semibold text-[var(--ink)] hover:underline">
              Open
            </Link>
          </div>
          <div className="divide-y divide-black/10">
            {trialsToday.length === 0 ? (
              <div className="px-6 py-8 text-sm text-[var(--muted)]">No trials scheduled today.</div>
            ) : (
              trialsToday.map((o) => (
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
                      {o.garment_type} · {statusLabels[o.status]}
                    </div>
                  </div>
                  <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                    #{o.id}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {isLoading ? <div className="mt-6 text-sm text-[var(--muted)]">Loading…</div> : null}
    </div>
  )
}

