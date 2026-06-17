import { Router, type Request, type Response } from 'express'
import db from '../db/db.js'
import { nowIso } from '../lib/time.js'
import { normalizePhone } from '../lib/phone.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, (req: Request, res: Response) => {
  const query = String(req.query.query ?? '').trim()
  const q = query ? `%${query.toLowerCase()}%` : '%'

  const rows = db
    .prepare(
      `
        SELECT id, name, phone, address, created_at, updated_at
        FROM customers
        WHERE lower(name) LIKE ? OR lower(phone) LIKE ?
        ORDER BY updated_at DESC
        LIMIT 50
      `,
    )
    .all(q, q)

  res.status(200).json({ success: true, data: { customers: rows } })
})

router.post(
  '/',
  requireAuth,
  requireRole(['OWNER', 'RECEPTION']),
  (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim()
    const phone = normalizePhone(String(req.body?.phone ?? ''))
    const address = String(req.body?.address ?? '').trim()

    if (!name || !phone) {
      res.status(400).json({ success: false, error: 'Missing fields' })
      return
    }

    const createdAt = nowIso()

    try {
      const result = db
        .prepare(
          'INSERT INTO customers (name, phone, address, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run(name, phone, address, createdAt, createdAt)

      const customer = db
        .prepare(
          'SELECT id, name, phone, address, created_at, updated_at FROM customers WHERE id = ?',
        )
        .get(result.lastInsertRowid)

      res.status(201).json({ success: true, data: { customer } })
    } catch {
      res.status(409).json({ success: false, error: 'Phone already exists' })
    }
  },
)

router.get('/:id', requireAuth, (req: Request, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) {
    res.status(400).json({ success: false, error: 'Invalid id' })
    return
  }

  const customer = db
    .prepare(
      'SELECT id, name, phone, address, created_at, updated_at FROM customers WHERE id = ?',
    )
    .get(id)

  if (!customer) {
    res.status(404).json({ success: false, error: 'Not found' })
    return
  }

  res.status(200).json({ success: true, data: { customer } })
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

    const existing = db.prepare('SELECT id FROM customers WHERE id = ?').get(id)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Not found' })
      return
    }

    const name = String(req.body?.name ?? '').trim()
    const phoneRaw = req.body?.phone
    const phone = phoneRaw === undefined ? null : normalizePhone(String(phoneRaw))
    const address = String(req.body?.address ?? '').trim()
    const updatedAt = nowIso()

    const sets: string[] = []
    const values: unknown[] = []

    if (name) {
      sets.push('name = ?')
      values.push(name)
    }
    if (phone !== null) {
      if (!phone) {
        res.status(400).json({ success: false, error: 'Invalid phone' })
        return
      }
      sets.push('phone = ?')
      values.push(phone)
    }
    sets.push('address = ?')
    values.push(address)
    sets.push('updated_at = ?')
    values.push(updatedAt)
    values.push(id)

    try {
      db.prepare(`UPDATE customers SET ${sets.join(', ')} WHERE id = ?`).run(
        ...values,
      )
    } catch {
      res.status(409).json({ success: false, error: 'Phone already exists' })
      return
    }

    const customer = db
      .prepare(
        'SELECT id, name, phone, address, created_at, updated_at FROM customers WHERE id = ?',
      )
      .get(id)

    res.status(200).json({ success: true, data: { customer } })
  },
)

export default router

