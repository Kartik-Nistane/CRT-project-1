import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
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
  employee_name: string | null
  invoice_id: number | null
  invoice_total: number | null
  paid_total: number | null
}

const statuses: OrderStatus[] = ['RECEIVED', 'CUTTING', 'STITCHING', 'TRIAL', 'READY', 'DELIVERED']

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') ?? '').trim()

  const [orders, setOrders] = useState<OrderRow[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    const qs = status ? `?status=${encodeURIComponent(status)}` : ''
    apiFetch(`/api/orders${qs}`)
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
  }, [status])

  const selected = useMemo(() => (statuses.includes(status as any) ? (status as OrderStatus) : null), [status])

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">Orders</h1>
          <div className="mt-1 text-sm text-[var(--muted)]">Track progress by stage and due dates.</div>
        </div>
        <Link
          to="/orders/new"
          className="rounded-2xl bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95"
        >
          New Order
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setParams({})}
          className={cn(
            'rounded-full border border-black/10 px-4 py-2 text-sm font-semibold transition',
            !selected ? 'bg-[var(--ink)] text-[var(--paper)]' : 'bg-white text-[var(--ink)] hover:bg-black/5',
          )}
        >
          All
        </button>
        {statuses.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setParams({ status: s })}
            className={cn(
              'rounded-full border border-black/10 px-4 py-2 text-sm font-semibold transition',
              selected === s ? 'bg-[var(--ink)] text-[var(--paper)]' : 'bg-white text-[var(--ink)] hover:bg-black/5',
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="mt-6 rounded-3xl border border-black/10 bg-white">
        <div className="flex items-center justify-between border-b border-black/10 px-6 py-5">
          <div className="text-xs text-[var(--muted)]">
            Showing {orders.length}
            {isLoading ? ' (loading...)' : ''}
          </div>
        </div>

        <div className="divide-y divide-black/10">
          {orders.length === 0 && !isLoading ? (
            <div className="px-6 py-10 text-sm text-[var(--muted)]">No orders found.</div>
          ) : (
            orders.map((o) => {
              const total = Number(o.invoice_total ?? 0)
              const paid = Number(o.paid_total ?? 0)
              const balance = total - paid
              return (
                <Link
                  key={o.id}
                  to={`/orders/${o.id}`}
                  className="grid grid-cols-1 gap-3 px-6 py-4 transition hover:bg-black/5 lg:grid-cols-[1fr_auto]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <div className="truncate text-sm font-semibold text-[var(--ink)]">
                        #{o.id} · {o.customer_name} · {o.customer_phone}
                      </div>
                      <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-[var(--ink)]">
                        {o.status}
                      </div>
                    </div>
                    <div className="mt-1 truncate text-xs text-[var(--muted)]">
                      {o.garment_type} · {o.order_type}
                      {o.employee_name ? ` · Tailor: ${o.employee_name}` : ''}
                      {o.trial_date ? ` · Trial: ${o.trial_date.slice(0, 10)}` : ''}
                      {o.delivery_date ? ` · Delivery: ${o.delivery_date.slice(0, 10)}` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 justify-self-start lg:justify-self-end">
                    {o.invoice_id ? (
                      <div className="rounded-full border border-black/10 bg-[var(--panel)] px-3 py-1 text-[11px] font-semibold text-[var(--ink)]">
                        Balance: {balance.toFixed(2)}
                      </div>
                    ) : (
                      <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-[var(--muted)]">
                        No invoice
                      </div>
                    )}
                  </div>
                </Link>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

