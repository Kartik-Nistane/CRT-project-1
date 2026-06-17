import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Invoice, Payment, PaymentMethod } from '../../shared/types'

type InvoiceResponse = {
  invoice: Invoice
  order: any
  customer: any
  payments: Payment[]
}

const methods: PaymentMethod[] = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']

export default function InvoiceDetail() {
  const { invoiceId } = useParams()
  const id = Number(invoiceId)

  const [data, setData] = useState<InvoiceResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('CASH')
  const [reference, setReference] = useState('')
  const [savingPayment, setSavingPayment] = useState(false)

  async function refresh() {
    if (!Number.isFinite(id)) return
    setLoading(true)
    try {
      const json = await apiFetch(`/api/invoices/${id}`)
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

  const paid = useMemo(() => (data?.payments ?? []).reduce((s, p) => s + p.amount, 0), [data])
  const balance = useMemo(() => (data ? Math.max(0, data.invoice.grand_total - paid) : null), [data, paid])

  async function addPayment() {
    if (!data) return
    const n = Number(amount)
    if (!Number.isFinite(n) || n <= 0) return
    setSavingPayment(true)
    try {
      await apiFetch(`/api/invoices/${data.invoice.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: n, method, reference }),
      })
      setAmount('')
      setReference('')
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSavingPayment(false)
    }
  }

  if (!Number.isFinite(id)) return <div className="text-sm text-[var(--muted)]">Invalid invoice.</div>

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">Invoice</h1>
          <div className="mt-1 text-sm text-[var(--muted)]">{data?.invoice.invoice_no ?? `#${id}`}</div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to={data?.order?.id ? `/orders/${data.order.id}` : '/orders'}
            className="rounded-2xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:bg-black/5"
          >
            Back
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-2xl bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95"
          >
            Print (A4)
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800 print:hidden">
          {error}
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_420px] print:block print:mt-0 print:gap-0">
        <div className="print-area rounded-3xl border border-black/10 bg-white p-6 print:rounded-none print:border-0 print:p-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">
                SuiDhaga Tailoring
              </div>
              <div className="mt-1 text-sm text-[var(--muted)]">Invoice</div>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold text-[var(--ink)]">{data?.invoice.invoice_no ?? '—'}</div>
              <div className="mt-1 text-xs text-[var(--muted)]">
                {data?.invoice.created_at ? new Date(data.invoice.created_at).toLocaleDateString() : ''}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3">
              <div className="text-xs font-medium text-[var(--muted)]">Bill To</div>
              <div className="mt-1 text-sm font-semibold text-[var(--ink)]">{data?.customer?.name ?? '—'}</div>
              <div className="mt-1 text-xs text-[var(--muted)]">{data?.customer?.phone ?? ''}</div>
              <div className="mt-1 text-xs text-[var(--muted)]">{data?.customer?.address ?? ''}</div>
            </div>
            <div className="rounded-2xl border border-black/10 bg-[var(--panel)] px-4 py-3">
              <div className="text-xs font-medium text-[var(--muted)]">Order</div>
              <div className="mt-1 text-sm font-semibold text-[var(--ink)]">#{data?.order?.id ?? '—'}</div>
              <div className="mt-1 text-xs text-[var(--muted)]">
                {data?.order?.garment_type ?? ''} · {data?.order?.order_type ?? ''}
              </div>
              <div className="mt-1 text-xs text-[var(--muted)]">
                Delivery: {data?.order?.delivery_date?.slice(0, 10) ?? ''}
              </div>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-black/10">
            <div className="grid grid-cols-[1fr_160px] border-b border-black/10 bg-white px-4 py-3 text-xs font-semibold text-[var(--muted)]">
              <div>Description</div>
              <div className="text-right">Amount</div>
            </div>
            <div className="grid grid-cols-[1fr_160px] px-4 py-4 text-sm">
              <div className="font-semibold text-[var(--ink)]">
                {data?.order?.garment_type ?? 'Garment'} ({data?.order?.order_type ?? 'Work'})
              </div>
              <div className="text-right font-semibold text-[var(--ink)]">
                {data?.invoice.subtotal.toFixed(2) ?? ''}
              </div>
            </div>
          </div>

          {data ? (
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-black/10 bg-white px-4 py-3">
                <div className="text-xs font-semibold text-[var(--muted)]">Payments</div>
                <div className="mt-2 space-y-2">
                  {data.payments.length === 0 ? (
                    <div className="text-sm text-[var(--muted)]">No payments recorded.</div>
                  ) : (
                    data.payments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-sm">
                        <div className="text-[var(--ink)]">
                          {p.method}
                          {p.reference ? ` · ${p.reference}` : ''}
                        </div>
                        <div className="font-semibold text-[var(--ink)]">{p.amount.toFixed(2)}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white px-4 py-3">
                <div className="text-xs font-semibold text-[var(--muted)]">Summary</div>
                <div className="mt-2 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <div className="text-[var(--muted)]">Subtotal</div>
                    <div className="font-semibold text-[var(--ink)]">{data.invoice.subtotal.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-[var(--muted)]">Discount</div>
                    <div className="font-semibold text-[var(--ink)]">{data.invoice.discount.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-[var(--muted)]">
                      CGST ({data.invoice.cgst_rate}%)
                    </div>
                    <div className="font-semibold text-[var(--ink)]">{data.invoice.cgst_amount.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-[var(--muted)]">
                      SGST ({data.invoice.sgst_rate}%)
                    </div>
                    <div className="font-semibold text-[var(--ink)]">{data.invoice.sgst_amount.toFixed(2)}</div>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-black/10 pt-3">
                    <div className="text-[var(--ink)]">Grand total</div>
                    <div className="display-font text-lg font-semibold text-[var(--ink)]">
                      {data.invoice.grand_total.toFixed(2)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-[var(--muted)]">Paid</div>
                    <div className="font-semibold text-[var(--ink)]">{paid.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-[var(--muted)]">Balance</div>
                    <div className="font-semibold text-[var(--ink)]">{balance?.toFixed(2) ?? '—'}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-8 border-t border-black/10 pt-6 text-xs text-[var(--muted)]">
            Thank you. Please keep this invoice for your records.
          </div>
        </div>

        <div className="rounded-3xl border border-black/10 bg-white p-6 print:hidden">
          <div className="text-sm font-semibold text-[var(--ink)]">Add payment</div>
          <div className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Amount</label>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                inputMode="decimal"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Method</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              >
                {methods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Reference (optional)</label>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                placeholder="UPI ref / last 4 digits"
              />
            </div>
            <button
              type="button"
              onClick={addPayment}
              disabled={savingPayment}
              className={cn(
                'w-full rounded-2xl bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95',
                savingPayment && 'opacity-60 hover:opacity-60',
              )}
            >
              Add payment
            </button>
          </div>

          {loading ? <div className="mt-6 text-sm text-[var(--muted)]">Loading…</div> : null}
        </div>
      </div>
    </div>
  )
}

