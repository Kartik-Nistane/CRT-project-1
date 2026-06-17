import { Router, type Request, type Response } from 'express'
import db from '../db/db.js'
import { nowIso } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { OrderStatus } from '../../shared/types.js'

const router = Router()

const orderedStatuses: OrderStatus[] = [
  'RECEIVED',
  'CUTTING',
  'STITCHING',
  'TRIAL',
  'READY',
  'DELIVERED',
]

function canTransition(from: OrderStatus, to: OrderStatus) {
  const fromIdx = orderedStatuses.indexOf(from)
  const toIdx = orderedStatuses.indexOf(to)
  return fromIdx >= 0 && toIdx >= 0 && toIdx > fromIdx
}

router.get('/', requireAuth, (req: Request, res: Response) => {
  const status = String(req.query.status ?? '').trim()
  const customerIdRaw = String(req.query.customerId ?? '').trim()
  const dueFrom = String(req.query.dueFrom ?? '').trim()
  const dueTo = String(req.query.dueTo ?? '').trim()

  const where: string[] = []
  const params: unknown[] = []

  if (status) {
    where.push('o.status = ?')
    params.push(status)
  }
  if (customerIdRaw) {
    const customerId = Number(customerIdRaw)
    if (!Number.isFinite(customerId)) {
      res.status(400).json({ success: false, error: 'Invalid customer id' })
      return
    }
    where.push('o.customer_id = ?')
    params.push(customerId)
  }
  if (dueFrom) {
    where.push('date(o.delivery_date) >= date(?)')
    params.push(dueFrom)
  }
  if (dueTo) {
    where.push('date(o.delivery_date) <= date(?)')
    params.push(dueTo)
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

  const orders = db
    .prepare(
      `
        SELECT
          o.*,
          c.name as customer_name,
          c.phone as customer_phone,
          e.name as employee_name,
          i.id as invoice_id,
          i.grand_total as invoice_total,
          COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0) as paid_total
        FROM orders o
        JOIN customers c ON c.id = o.customer_id
        LEFT JOIN employees e ON e.id = o.employee_id
        LEFT JOIN invoices i ON i.order_id = o.id
        ${whereSql}
        ORDER BY date(o.delivery_date) ASC, o.id DESC
        LIMIT 200
      `,
    )
    .all(...params)

  res.status(200).json({ success: true, data: { orders } })
})

router.post(
  '/',
  requireAuth,
  requireRole(['OWNER', 'RECEPTION']),
  (req: Request, res: Response) => {
    const customerId = Number(req.body?.customer_id)
    const employeeIdRaw = req.body?.employee_id
    const employeeId =
      employeeIdRaw === null || employeeIdRaw === undefined
        ? null
        : Number(employeeIdRaw)
    const measurementSetIdRaw = req.body?.measurement_set_id
    const measurementSetId =
      measurementSetIdRaw === null || measurementSetIdRaw === undefined
        ? null
        : Number(measurementSetIdRaw)

    const garmentType = String(req.body?.garment_type ?? '').trim()
    const orderType = String(req.body?.order_type ?? '').trim()
    const deliveryDate = String(req.body?.delivery_date ?? '').trim()
    const trialDateRaw = req.body?.trial_date
    const trialDate =
      trialDateRaw === null || trialDateRaw === undefined
        ? null
        : String(trialDateRaw).trim()
    const notes = String(req.body?.notes ?? '').trim()

    if (!Number.isFinite(customerId) || !garmentType || !orderType || !deliveryDate) {
      res.status(400).json({ success: false, error: 'Missing fields' })
      return
    }

    if (!['STITCHING', 'ALTERATION'].includes(orderType)) {
      res.status(400).json({ success: false, error: 'Invalid order type' })
      return
    }

    const receivedAt = nowIso()
    const changedAt = receivedAt
    const userId = req.user!.id

    const tx = db.transaction(() => {
      const result = db
        .prepare(
          `
            INSERT INTO orders (
              customer_id, employee_id, measurement_set_id,
              garment_type, order_type, status,
              received_at, trial_date, delivery_date, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
        )
        .run(
          customerId,
          employeeId,
          measurementSetId,
          garmentType,
          orderType,
          'RECEIVED',
          receivedAt,
          trialDate,
          deliveryDate,
          notes,
        )

      const orderId = Number(result.lastInsertRowid)

      db.prepare(
        'INSERT INTO order_status_events (order_id, from_status, to_status, changed_by_user_id, changed_at) VALUES (?, ?, ?, ?, ?)',
      ).run(orderId, null, 'RECEIVED', userId, changedAt)

      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)

      return { order }
    })

    try {
      const data = tx()
      res.status(201).json({ success: true, data })
    } catch {
      res.status(500).json({ success: false, error: 'Failed to create' })
    }
  },
)

router.get('/:id', requireAuth, (req: Request, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) {
    res.status(400).json({ success: false, error: 'Invalid id' })
    return
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
  if (!order) {
    res.status(404).json({ success: false, error: 'Not found' })
    return
  }

  const customer = db
    .prepare('SELECT id, name, phone, address FROM customers WHERE id = ?')
    .get((order as any).customer_id)

  const employee = (order as any).employee_id
    ? db
        .prepare('SELECT id, name, phone, role, is_active FROM employees WHERE id = ?')
        .get((order as any).employee_id)
    : null

  const measurementSet = (order as any).measurement_set_id
    ? db
        .prepare(
          'SELECT id, customer_id, garment_type, unit, notes, created_at, updated_at FROM measurement_sets WHERE id = ?',
        )
        .get((order as any).measurement_set_id)
    : null

  const measurementItems = measurementSet
    ? db
        .prepare(
          'SELECT key, label, value FROM measurement_items WHERE measurement_set_id = ? ORDER BY id ASC',
        )
        .all((measurementSet as any).id)
    : []

  const statusEvents = db
    .prepare(
      `
        SELECT e.id, e.order_id, e.from_status, e.to_status, e.changed_by_user_id, e.changed_at,
               u.display_name as changed_by_name
        FROM order_status_events e
        JOIN users u ON u.id = e.changed_by_user_id
        WHERE e.order_id = ?
        ORDER BY e.id ASC
      `,
    )
    .all(id)

  const invoice = db
    .prepare('SELECT * FROM invoices WHERE order_id = ?')
    .get(id)

  const payments = invoice
    ? db
        .prepare(
          'SELECT id, invoice_id, amount, method, reference, paid_at FROM payments WHERE invoice_id = ? ORDER BY id ASC',
        )
        .all((invoice as any).id)
    : []

  res.status(200).json({
    success: true,
    data: {
      order,
      customer,
      employee,
      measurementSet: measurementSet ? { ...(measurementSet as any), items: measurementItems } : null,
      statusEvents,
      invoice,
      payments,
    },
  })
})

router.patch(
  '/:id',
  requireAuth,
  requireRole(['OWNER', 'RECEPTION']),
  (req: Request, res: Response) => {
    const id = Number(req.params.id)
    if (!Number.isFinite(id)) {
      res.status(400).json({ success: false, error: 'Invalid id' })
      return
    }

    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as any
    if (!existing) {
      res.status(404).json({ success: false, error: 'Not found' })
      return
    }

    const employeeIdRaw = req.body?.employee_id
    const employeeId =
      employeeIdRaw === undefined
        ? undefined
        : employeeIdRaw === null
          ? null
          : Number(employeeIdRaw)

    const measurementSetIdRaw = req.body?.measurement_set_id
    const measurementSetId =
      measurementSetIdRaw === undefined
        ? undefined
        : measurementSetIdRaw === null
          ? null
          : Number(measurementSetIdRaw)

    const deliveryDate =
      req.body?.delivery_date === undefined ? undefined : String(req.body.delivery_date).trim()
    const trialDate =
      req.body?.trial_date === undefined
        ? undefined
        : req.body.trial_date === null
          ? null
          : String(req.body.trial_date).trim()
    const notes = req.body?.notes === undefined ? undefined : String(req.body.notes).trim()

    const sets: string[] = []
    const values: unknown[] = []

    if (employeeId !== undefined) {
      if (employeeId !== null && !Number.isFinite(employeeId)) {
        res.status(400).json({ success: false, error: 'Invalid employee id' })
        return
      }
      sets.push('employee_id = ?')
      values.push(employeeId)
    }

    if (measurementSetId !== undefined) {
      if (measurementSetId !== null && !Number.isFinite(measurementSetId)) {
        res.status(400).json({ success: false, error: 'Invalid measurement set id' })
        return
      }
      sets.push('measurement_set_id = ?')
      values.push(measurementSetId)
    }

    if (deliveryDate !== undefined) {
      if (!deliveryDate) {
        res.status(400).json({ success: false, error: 'Invalid delivery date' })
        return
      }
      sets.push('delivery_date = ?')
      values.push(deliveryDate)
    }

    if (trialDate !== undefined) {
      sets.push('trial_date = ?')
      values.push(trialDate)
    }

    if (notes !== undefined) {
      sets.push('notes = ?')
      values.push(notes)
    }

    if (sets.length === 0) {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
      res.status(200).json({ success: true, data: { order } })
      return
    }

    values.push(id)
    db.prepare(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`).run(...values)

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
    res.status(200).json({ success: true, data: { order } })
  },
)

router.post('/:id/status', requireAuth, (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const toStatus = String(req.body?.to_status ?? '').trim() as OrderStatus
  if (!Number.isFinite(id) || !toStatus) {
    res.status(400).json({ success: false, error: 'Invalid request' })
    return
  }

  if (!orderedStatuses.includes(toStatus)) {
    res.status(400).json({ success: false, error: 'Invalid status' })
    return
  }

  const existing = db.prepare('SELECT status FROM orders WHERE id = ?').get(id) as
    | { status: OrderStatus }
    | undefined

  if (!existing) {
    res.status(404).json({ success: false, error: 'Not found' })
    return
  }

  if (existing.status === 'DELIVERED') {
    res.status(409).json({ success: false, error: 'Already delivered' })
    return
  }

  if (toStatus === 'DELIVERED') {
    res.status(400).json({ success: false, error: 'Use deliver endpoint' })
    return
  }

  if (!canTransition(existing.status, toStatus)) {
    res.status(400).json({ success: false, error: 'Invalid transition' })
    return
  }

  const changedAt = nowIso()
  const userId = req.user!.id

  const tx = db.transaction(() => {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(toStatus, id)
    db.prepare(
      'INSERT INTO order_status_events (order_id, from_status, to_status, changed_by_user_id, changed_at) VALUES (?, ?, ?, ?, ?)',
    ).run(id, existing.status, toStatus, userId, changedAt)
  })

  try {
    tx()
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
    res.status(200).json({ success: true, data: { order } })
  } catch {
    res.status(500).json({ success: false, error: 'Failed to update status' })
  }
})

router.post('/:id/deliver', requireAuth, (req: Request, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) {
    res.status(400).json({ success: false, error: 'Invalid id' })
    return
  }

  const existing = db.prepare('SELECT status FROM orders WHERE id = ?').get(id) as
    | { status: OrderStatus }
    | undefined

  if (!existing) {
    res.status(404).json({ success: false, error: 'Not found' })
    return
  }

  if (existing.status === 'DELIVERED') {
    res.status(409).json({ success: false, error: 'Already delivered' })
    return
  }

  if (!canTransition(existing.status, 'DELIVERED')) {
    res.status(400).json({ success: false, error: 'Invalid transition' })
    return
  }

  const changedAt = nowIso()
  const userId = req.user!.id

  const tx = db.transaction(() => {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('DELIVERED', id)
    db.prepare(
      'INSERT INTO order_status_events (order_id, from_status, to_status, changed_by_user_id, changed_at) VALUES (?, ?, ?, ?, ?)',
    ).run(id, existing.status, 'DELIVERED', userId, changedAt)
  })

  try {
    tx()
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
    res.status(200).json({ success: true, data: { order } })
  } catch {
    res.status(500).json({ success: false, error: 'Failed to deliver' })
  }
})

export default router
