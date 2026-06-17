import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import { todayYmd } from '@/lib/date'
import { measurementTemplates } from '../../shared/measurement-templates'
import type { Customer, Employee, GarmentType, MeasurementSet, OrderType } from '../../shared/types'

const garmentTypes = Object.keys(measurementTemplates) as GarmentType[]

export default function NewOrder() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const preCustomerId = params.get('customerId') ? Number(params.get('customerId')) : null

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [customerQuery, setCustomerQuery] = useState('')
  const [customerResults, setCustomerResults] = useState<Customer[]>([])

  const [employees, setEmployees] = useState<Employee[]>([])
  const [measurementSets, setMeasurementSets] = useState<MeasurementSet[]>([])

  const [garmentType, setGarmentType] = useState<GarmentType>('SHIRT')
  const [orderType, setOrderType] = useState<OrderType>('STITCHING')
  const [employeeId, setEmployeeId] = useState<string>('')
  const [measurementSetId, setMeasurementSetId] = useState<string>('')
  const [trialDate, setTrialDate] = useState<string>('')
  const [deliveryDate, setDeliveryDate] = useState<string>(todayYmd())
  const [notes, setNotes] = useState('')

  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiFetch('/api/employees')
      .then((json) => setEmployees(json.data.employees ?? []))
      .catch(() => setEmployees([]))
  }, [])

  useEffect(() => {
    if (!preCustomerId || !Number.isFinite(preCustomerId)) return
    apiFetch(`/api/customers/${preCustomerId}`)
      .then((json) => setCustomer(json.data.customer))
      .catch(() => setCustomer(null))
  }, [preCustomerId])

  useEffect(() => {
    if (!customer) return
    apiFetch(`/api/customers/${customer.id}/measurement-sets`)
      .then((json) => {
        const sets = json.data.measurementSets ?? []
        setMeasurementSets(sets)
        if (!measurementSetId && sets.length > 0) setMeasurementSetId(String(sets[0].id))
      })
      .catch(() => setMeasurementSets([]))
  }, [customer, measurementSetId])

  useEffect(() => {
    if (!customerQuery.trim()) {
      setCustomerResults([])
      return
    }
    let cancelled = false
    apiFetch(`/api/customers?query=${encodeURIComponent(customerQuery)}`)
      .then((json) => {
        if (cancelled) return
        setCustomerResults(json.data.customers ?? [])
      })
      .catch(() => {
        if (cancelled) return
        setCustomerResults([])
      })
    return () => {
      cancelled = true
    }
  }, [customerQuery])

  const canSave = useMemo(() => customer && garmentType && orderType && deliveryDate, [customer, garmentType, orderType, deliveryDate])

  async function save() {
    if (!canSave || !customer) return
    setIsSaving(true)
    try {
      const body = {
        customer_id: customer.id,
        garment_type: garmentType,
        order_type: orderType,
        delivery_date: deliveryDate,
        trial_date: trialDate ? trialDate : null,
        employee_id: employeeId ? Number(employeeId) : null,
        measurement_set_id: measurementSetId ? Number(measurementSetId) : null,
        notes,
      }
      const json = await apiFetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const orderId = json.data.order.id
      navigate(`/orders/${orderId}`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">New Order</h1>
          <div className="mt-1 text-sm text-[var(--muted)]">Create stitching or alteration order.</div>
        </div>
        <Link to="/orders" className="rounded-2xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:bg-black/5">
          Back
        </Link>
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[420px_1fr]">
        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <div className="text-sm font-semibold text-[var(--ink)]">Customer</div>

          {customer ? (
            <div className="mt-4 rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3">
              <div className="text-sm font-semibold text-[var(--ink)]">{customer.name}</div>
              <div className="mt-1 text-xs text-[var(--muted)]">{customer.phone}</div>
              <button
                type="button"
                onClick={() => setCustomer(null)}
                className="mt-3 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-black/5"
              >
                Change customer
              </button>
            </div>
          ) : (
            <div className="mt-4">
              <input
                value={customerQuery}
                onChange={(e) => setCustomerQuery(e.target.value)}
                className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                placeholder="Search by name or phone…"
              />
              <div className="mt-3 divide-y divide-black/10 overflow-hidden rounded-2xl border border-black/10">
                {customerResults.length === 0 ? (
                  <div className="px-4 py-4 text-sm text-[var(--muted)]">Type to search.</div>
                ) : (
                  customerResults.slice(0, 8).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCustomer(c)
                        setCustomerQuery('')
                        setCustomerResults([])
                      }}
                      className="w-full px-4 py-3 text-left transition hover:bg-black/5"
                    >
                      <div className="text-sm font-semibold text-[var(--ink)]">{c.name}</div>
                      <div className="mt-0.5 text-xs text-[var(--muted)]">{c.phone}</div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <div className="text-sm font-semibold text-[var(--ink)]">Order details</div>
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Garment type</label>
              <select
                value={garmentType}
                onChange={(e) => setGarmentType(e.target.value as GarmentType)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              >
                {garmentTypes.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Order type</label>
              <select
                value={orderType}
                onChange={(e) => setOrderType(e.target.value as OrderType)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              >
                <option value="STITCHING">STITCHING</option>
                <option value="ALTERATION">ALTERATION</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Delivery date</label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Trial date (optional)</label>
              <input
                type="date"
                value={trialDate}
                onChange={(e) => setTrialDate(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Tailor/worker</label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              >
                <option value="">Unassigned</option>
                {employees
                  .filter((e) => e.is_active)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Measurement set</label>
              <select
                value={measurementSetId}
                onChange={(e) => setMeasurementSetId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                disabled={!customer}
              >
                <option value="">None</option>
                {measurementSets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.garment_type} · {new Date(s.updated_at).toLocaleDateString()} · #{s.id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="text-xs font-medium text-[var(--ink)]">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 min-h-[90px] w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              placeholder="Style notes, special instructions, alterations…"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[var(--muted)]">
              Measurements are in inches. Add/update measurement sets from the customer page.
            </div>
            <button
              type="button"
              disabled={!canSave || isSaving}
              onClick={save}
              className={cn(
                'rounded-2xl bg-[var(--ink)] px-5 py-3 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95',
                (!canSave || isSaving) && 'opacity-60 hover:opacity-60',
              )}
            >
              Create order
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

