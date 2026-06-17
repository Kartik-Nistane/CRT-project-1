import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Invoice, Order, OrderStatus, OrderStatusEvent, Payment } from '../../shared/types'

type OrderDetailResponse = {
  order: Order
  customer: { id: number; name: string; phone: string; address: string }
  employee: { id: number; name: string } | null
  measurementSet:
    | {
        id: number
        garment_type: string
        unit: string
        notes: string
        items: Array<{ key: string; label: string; value: number }>
      }
    | null
  statusEvents: Array<OrderStatusEvent & { changed_by_name: string }>
  invoice: Invoice | null
  payments: Payment[]
}

const orderedStatuses: OrderStatus[] = ['RECEIVED', 'CUTTING', 'STITCHING', 'TRIAL', 'READY', 'DELIVERED']

export default function OrderDetail() {
  const { orderId } = useParams()
  const id = Number(orderId)
  const navigate = useNavigate()

  const [data, setData] = useState<OrderDetailResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const [subtotal, setSubtotal] = useState('0')
  const [discount, setDiscount] = useState('0')
  const [cgstRate, setCgstRate] = useState('2.5')
  const [sgstRate, setSgstRate] = useState('2.5')
  const [creatingInvoice, setCreatingInvoice] = useState(false)

  async function refresh() {
    if (!Number.isFinite(id)) return
    setLoading(true)
    try {
      const json = await apiFetch(`/api/orders/${id}`)
      setData(json.data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const balance = useMemo(() => {
    if (!data?.invoice) return null
    const total = data.invoice.grand_total
    const paid = (data.payments ?? []).reduce((sum, p) => sum + p.amount, 0)
    return Math.max(0, total - paid)
  }, [data])

  const nextStatuses = useMemo(() => {
    const current = data?.order?.status
    if (!current) return []
    const idx = orderedStatuses.indexOf(current)
    if (idx < 0) return []
    return orderedStatuses.slice(idx + 1).filter((s) => s !== 'DELIVERED')
  }, [data])

  async function updateStatus(toStatus: OrderStatus) {
    if (!Number.isFinite(id)) return
    try {
      await apiFetch(`/api/orders/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to_status: toStatus }),
      })
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function deliver() {
    if (!Number.isFinite(id)) return
    try {
      await apiFetch(`/api/orders/${id}/deliver`, { method: 'POST' })
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function createInvoice() {
    if (!data?.order) return
    setCreatingInvoice(true)
    try {
      const json = await apiFetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: data.order.id,
          subtotal: Number(subtotal),
          discount: Number(discount),
          cgst_rate: Number(cgstRate),
          sgst_rate: Number(sgstRate),
        }),
      })
      navigate(`/invoices/${json.data.invoice.id}`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCreatingInvoice(false)
    }
  }

  if (!Number.isFinite(id)) return <div className="text-sm text-[var(--muted)]">Invalid order.</div>

  const order = data?.order
  const customer = data?.customer

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="display-font truncate text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Order #{id}
          </h1>
          <div className="mt-1 truncate text-sm text-[var(--muted)]">
            {customer ? `${customer.name} · ${customer.phone}` : ''}
            {order?.delivery_date ? ` · Delivery: ${order.delivery_date.slice(0, 10)}` : ''}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/orders"
            className="rounded-2xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:bg-black/5"
          >
            Back
          </Link>
          {customer ? (
            <Link
              to={`/customers/${customer.id}`}
              className="rounded-2xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:bg-black/5"
            >
              Customer
            </Link>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_420px]">
        <div className="rounded-3xl border border-black/10 bg-white">
          <div className="border-b border-black/10 px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[var(--ink)]">Status</div>
                <div className="mt-1 text-xs text-[var(--muted)]">
                  Current: {order?.status ?? '—'}
                  {data?.employee?.name ? ` · Tailor: ${data.employee.name}` : ''}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {nextStatuses.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateStatus(s)}
                    className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)] transition hover:bg-black/5"
                  >
                    Move to {s}
                  </button>
                ))}
                {order?.status !== 'DELIVERED' ? (
                  <button
                    type="button"
                    onClick={deliver}
                    className="rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-semibold text-[var(--paper)] transition hover:opacity-95"
                  >
                    Mark delivered
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="px-6 py-5">
            <div className="text-sm font-semibold text-[var(--ink)]">Timeline</div>
            <div className="mt-3 space-y-2">
              {(data?.statusEvents ?? []).length === 0 ? (
                <div className="text-sm text-[var(--muted)]">No status events.</div>
              ) : (
                data!.statusEvents.map((e) => (
                  <div key={e.id} className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-[var(--ink)]">
                        {e.from_status ? `${e.from_status} → ` : ''}
                        {e.to_status}
                      </div>
                      <div className="text-xs text-[var(--muted)]">{new Date(e.changed_at).toLocaleString()}</div>
                    </div>
                    <div className="mt-1 text-xs text-[var(--muted)]">By {e.changed_by_name}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {data?.measurementSet ? (
            <div className="border-t border-black/10 px-6 py-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[var(--ink)]">Measurements</div>
                  <div className="mt-1 text-xs text-[var(--muted)]">
                    Set #{data.measurementSet.id} · {data.measurementSet.garment_type} · {data.measurementSet.unit}
                  </div>
                </div>
                <div className="text-xs text-[var(--muted)]">{data.measurementSet.notes || '—'}</div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-3">
                {data.measurementSet.items.map((it) => (
                  <div key={it.key} className="rounded-2xl border border-black/10 bg-white px-3 py-2">
                    <div className="text-[11px] font-medium text-[var(--muted)]">{it.label}</div>
                    <div className="text-sm font-semibold text-[var(--ink)]">{it.value}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <div className="text-sm font-semibold text-[var(--ink)]">Billing</div>

          {data?.invoice ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3">
                <div className="text-sm font-semibold text-[var(--ink)]">{data.invoice.invoice_no}</div>
                <div className="mt-1 text-xs text-[var(--muted)]">
                  Total: {data.invoice.grand_total.toFixed(2)}
                  {balance !== null ? ` · Balance: ${balance.toFixed(2)}` : ''}
                </div>
              </div>
              <Link
                to={`/invoices/${data.invoice.id}`}
                className="block rounded-2xl bg-[var(--ink)] px-4 py-3 text-center text-sm font-semibold text-[var(--paper)] transition hover:opacity-95"
              >
                Open invoice
              </Link>
            </div>
          ) : (
            <div className="mt-4">
              <div className="text-xs text-[var(--muted)]">Create invoice for this order.</div>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-medium text-[var(--ink)]">Subtotal</label>
                  <input
                    value={subtotal}
                    onChange={(e) => setSubtotal(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                    inputMode="decimal"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--ink)]">Discount</label>
                  <input
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                    inputMode="decimal"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-[var(--ink)]">CGST %</label>
                    <input
                      value={cgstRate}
                      onChange={(e) => setCgstRate(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                      inputMode="decimal"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[var(--ink)]">SGST %</label>
                    <input
                      value={sgstRate}
                      onChange={(e) => setSgstRate(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                      inputMode="decimal"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={createInvoice}
                  disabled={creatingInvoice}
                  className={cn(
                    'w-full rounded-2xl bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95',
                    creatingInvoice && 'opacity-60 hover:opacity-60',
                  )}
                >
                  Create invoice
                </button>
              </div>
            </div>
          )}

          {loading ? <div className="mt-6 text-sm text-[var(--muted)]">Loading…</div> : null}
        </div>
      </div>
    </div>
  )
}

