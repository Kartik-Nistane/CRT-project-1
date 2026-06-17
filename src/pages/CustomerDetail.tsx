import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import { measurementTemplates } from '../../shared/measurement-templates'
import type { Customer, GarmentType, MeasurementItem, MeasurementSet, OrderStatus } from '../../shared/types'

type OrderRow = {
  id: number
  garment_type: string
  order_type: string
  status: OrderStatus
  delivery_date: string
  trial_date: string | null
}

const garmentTypes = Object.keys(measurementTemplates) as GarmentType[]

export default function CustomerDetail() {
  const { customerId } = useParams()
  const id = Number(customerId)

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [measurementSets, setMeasurementSets] = useState<MeasurementSet[]>([])
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [tab, setTab] = useState<'measurements' | 'orders' | 'profile'>('measurements')
  const [error, setError] = useState<string | null>(null)

  const [creating, setCreating] = useState(false)
  const [garmentType, setGarmentType] = useState<GarmentType>('SHIRT')
  const [notes, setNotes] = useState('')
  const [values, setValues] = useState<Record<string, string>>({})

  const template = measurementTemplates[garmentType] ?? []

  useEffect(() => {
    if (!Number.isFinite(id)) return
    let cancelled = false
    Promise.all([
      apiFetch(`/api/customers/${id}`),
      apiFetch(`/api/customers/${id}/measurement-sets`),
      apiFetch(`/api/orders?customerId=${id}`),
    ])
      .then(([c, m, o]) => {
        if (cancelled) return
        setCustomer(c.data.customer)
        setMeasurementSets(m.data.measurementSets ?? [])
        setOrders(o.data.orders ?? [])
        setError(null)
      })
      .catch((e) => {
        if (cancelled) return
        setError((e as Error).message)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const canCreateMeasurement = useMemo(() => {
    for (const t of template) {
      const v = values[t.key]
      if (v === undefined || v === '') return false
      if (!Number.isFinite(Number(v))) return false
    }
    return true
  }, [template, values])

  async function createMeasurementSet() {
    if (!Number.isFinite(id) || !canCreateMeasurement) return
    setCreating(true)
    try {
      const items: MeasurementItem[] = template.map((t) => ({
        key: t.key,
        label: t.label,
        value: Number(values[t.key]),
      }))

      await apiFetch(`/api/customers/${id}/measurement-sets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ garment_type: garmentType, notes, items }),
      })

      const refreshed = await apiFetch(`/api/customers/${id}/measurement-sets`)
      setMeasurementSets(refreshed.data.measurementSets ?? [])
      setNotes('')
      setValues({})
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  if (!Number.isFinite(id)) {
    return <div className="text-sm text-[var(--muted)]">Invalid customer.</div>
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="display-font truncate text-2xl font-semibold tracking-tight text-[var(--ink)]">
            {customer?.name ?? `Customer #${id}`}
          </h1>
          <div className="mt-1 truncate text-sm text-[var(--muted)]">
            {customer?.phone ?? ''}
            {customer?.address ? ` · ${customer.address}` : ''}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to={`/orders/new?customerId=${id}`}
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

      <div className="mt-6 flex flex-wrap gap-2">
        {(['measurements', 'orders', 'profile'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'rounded-full border border-black/10 px-4 py-2 text-sm font-semibold transition',
              tab === t ? 'bg-[var(--ink)] text-[var(--paper)]' : 'bg-white text-[var(--ink)] hover:bg-black/5',
            )}
          >
            {t === 'measurements' ? 'Measurements' : t === 'orders' ? 'Orders' : 'Profile'}
          </button>
        ))}
      </div>

      {tab === 'measurements' ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[420px_1fr]">
          <div className="rounded-3xl border border-black/10 bg-white p-6">
            <div className="text-sm font-semibold text-[var(--ink)]">New measurement set</div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-[var(--ink)]">Garment type</label>
                <select
                  value={garmentType}
                  onChange={(e) => {
                    const gt = e.target.value as GarmentType
                    setGarmentType(gt)
                    setValues({})
                  }}
                  className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                >
                  {garmentTypes.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <div className="mt-1 text-xs text-[var(--muted)]">Unit: inches</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {template.map((t) => (
                  <div key={t.key}>
                    <label className="text-xs font-medium text-[var(--ink)]">{t.label}</label>
                    <input
                      value={values[t.key] ?? ''}
                      onChange={(e) => setValues((prev) => ({ ...prev, [t.key]: e.target.value }))}
                      className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                      inputMode="decimal"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--ink)]">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 min-h-[80px] w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                />
              </div>

              <button
                type="button"
                disabled={!canCreateMeasurement || creating}
                onClick={createMeasurementSet}
                className={cn(
                  'w-full rounded-2xl bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95',
                  (!canCreateMeasurement || creating) && 'opacity-60 hover:opacity-60',
                )}
              >
                Save measurements
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-black/10 bg-white">
            <div className="border-b border-black/10 px-6 py-5">
              <div className="text-sm font-semibold text-[var(--ink)]">Saved measurement sets</div>
              <div className="text-xs text-[var(--muted)]">Most recent first</div>
            </div>
            <div className="divide-y divide-black/10">
              {measurementSets.length === 0 ? (
                <div className="px-6 py-10 text-sm text-[var(--muted)]">
                  No measurements yet. Create the first set on the left.
                </div>
              ) : (
                measurementSets.map((s) => (
                  <div key={s.id} className="px-6 py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-[var(--ink)]">
                          {s.garment_type} · {new Date(s.updated_at).toLocaleDateString()}
                        </div>
                        <div className="mt-1 text-xs text-[var(--muted)]">{s.notes || '—'}</div>
                      </div>
                      <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                        Set #{s.id}
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-3">
                      {s.items.slice(0, 9).map((it) => (
                        <div key={it.key} className="rounded-2xl border border-black/10 bg-[var(--panel)] px-3 py-2">
                          <div className="text-[11px] font-medium text-[var(--muted)]">{it.label}</div>
                          <div className="text-sm font-semibold text-[var(--ink)]">{it.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'orders' ? (
        <div className="mt-6 rounded-3xl border border-black/10 bg-white">
          <div className="border-b border-black/10 px-6 py-5">
            <div className="text-sm font-semibold text-[var(--ink)]">Orders</div>
            <div className="text-xs text-[var(--muted)]">Latest first</div>
          </div>
          <div className="divide-y divide-black/10">
            {orders.length === 0 ? (
              <div className="px-6 py-10 text-sm text-[var(--muted)]">No orders yet.</div>
            ) : (
              orders
                .slice()
                .sort((a, b) => b.id - a.id)
                .map((o) => (
                  <Link
                    key={o.id}
                    to={`/orders/${o.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-black/5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--ink)]">
                        {o.garment_type} · {o.order_type}
                      </div>
                      <div className="truncate text-xs text-[var(--muted)]">
                        Delivery: {o.delivery_date?.slice(0, 10)}
                        {o.trial_date ? ` · Trial: ${o.trial_date.slice(0, 10)}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                        {o.status}
                      </div>
                      <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                        #{o.id}
                      </div>
                    </div>
                  </Link>
                ))
            )}
          </div>
        </div>
      ) : null}

      {tab === 'profile' ? (
        <div className="mt-6 rounded-3xl border border-black/10 bg-white p-6">
          <div className="text-sm font-semibold text-[var(--ink)]">Profile</div>
          <div className="mt-3 text-sm text-[var(--muted)]">
            Editing customer profile is available via the Customers list in this MVP.
          </div>
        </div>
      ) : null}
    </div>
  )
}

