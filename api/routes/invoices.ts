import { Router, type Request, type Response } from 'express'
import db from '../db/db.js'
import { nowIso } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { PaymentMethod } from '../../shared/types.js'

const router = Router()

function generateInvoiceNo() {
  const year = new Date().getFullYear()
  const row = db.prepare('SELECT COUNT(*) as count FROM invoices').get() as { count: number }
  const seq = row.count + 1
  return `INV-${year}-${String(seq).padStart(4, '0')}`
}

router.post(
  '/',
  requireAuth,
  requireRole(['OWNER', 'RECEPTION']),
  (req: Request, res: Response) => {
    const orderId = Number(req.body?.order_id)
    const subtotal = Number(req.body?.subtotal)
    const discount = Number(req.body?.discount ?? 0)
    const cgstRate = Number(req.body?.cgst_rate ?? 0)
    const sgstRate = Number(req.body?.sgst_rate ?? 0)

    if (!Number.isFinite(orderId) || !Number.isFinite(subtotal)) {
      res.status(400).json({ success: false, error: 'Missing fields' })
      return
    }
    if (![discount, cgstRate, sgstRate].every((n) => Number.isFinite(n))) {
      res.status(400).json({ success: false, error: 'Invalid fields' })
      return
    }

    const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(orderId)
    if (!order) {
      res.status(404).json({ success: false, error: 'Order not found' })
      return
    }

    const existing = db.prepare('SELECT id FROM invoices WHERE order_id = ?').get(orderId)
    if (existing) {
      res.status(409).json({ success: false, error: 'Invoice already exists' })
      return
    }

    const taxable = Math.max(0, subtotal - discount)
    const cgstAmount = (taxable * cgstRate) / 100
    const sgstAmount = (taxable * sgstRate) / 100
    const grandTotal = taxable + cgstAmount + sgstAmount

    const createdAt = nowIso()
    const invoiceNo = generateInvoiceNo()

    try {
      const result = db
        .prepare(
          `
            INSERT INTO invoices (
              order_id, invoice_no,
              subtotal, discount,
              cgst_rate, sgst_rate, cgst_amount, sgst_amount,
              grand_total, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
        )
        .run(
          orderId,
          invoiceNo,
          subtotal,
          discount,
          cgstRate,
          sgstRate,
          cgstAmount,
          sgstAmount,
          grandTotal,
          createdAt,
        )

      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(result.lastInsertRowid)
      res.status(201).json({ success: true, data: { invoice } })
    } catch {
      res.status(500).json({ success: false, error: 'Failed to create invoice' })
    }
  },
)

router.get('/:id', requireAuth, (req: Request, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) {
    res.status(400).json({ success: false, error: 'Invalid id' })
    return
  }

  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id)
  if (!invoice) {
    res.status(404).json({ success: false, error: 'Not found' })
    return
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get((invoice as any).order_id)
  const customer = order
    ? db
        .prepare('SELECT id, name, phone, address FROM customers WHERE id = ?')
        .get((order as any).customer_id)
    : null

  const payments = db
    .prepare(
      'SELECT id, invoice_id, amount, method, reference, paid_at FROM payments WHERE invoice_id = ? ORDER BY id ASC',
    )
    .all(id)

  res.status(200).json({ success: true, data: { invoice, order, customer, payments } })
})

router.post(
  '/:id/payments',
  requireAuth,
  requireRole(['OWNER', 'RECEPTION']),
  (req: Request, res: Response) => {
    const invoiceId = Number(req.params.id)
    const amount = Number(req.body?.amount)
    const method = String(req.body?.method ?? '').trim() as PaymentMethod
    const reference = String(req.body?.reference ?? '').trim()

    if (!Number.isFinite(invoiceId) || !Number.isFinite(amount) || amount <= 0 || !method) {
      res.status(400).json({ success: false, error: 'Invalid fields' })
      return
    }

    if (!['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'].includes(method)) {
      res.status(400).json({ success: false, error: 'Invalid method' })
      return
    }

    const invoice = db.prepare('SELECT grand_total FROM invoices WHERE id = ?').get(invoiceId) as
      | { grand_total: number }
      | undefined

    if (!invoice) {
      res.status(404).json({ success: false, error: 'Invoice not found' })
      return
    }

    const paidRow = db
      .prepare('SELECT COALESCE(SUM(amount), 0) as paid FROM payments WHERE invoice_id = ?')
      .get(invoiceId) as { paid: number }

    if (paidRow.paid + amount > invoice.grand_total + 0.0001) {
      res.status(409).json({ success: false, error: 'Payment exceeds total' })
      return
    }

    const paidAt = nowIso()
    const result = db
      .prepare(
        'INSERT INTO payments (invoice_id, amount, method, reference, paid_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(invoiceId, amount, method, reference, paidAt)

    const payment = db
      .prepare('SELECT id, invoice_id, amount, method, reference, paid_at FROM payments WHERE id = ?')
      .get(result.lastInsertRowid)

    res.status(201).json({ success: true, data: { payment } })
  },
)

export default router

