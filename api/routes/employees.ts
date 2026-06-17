import { Router, type Request, type Response } from 'express'
import db from '../db/db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, (req: Request, res: Response) => {
  const employees = db
    .prepare('SELECT id, name, phone, role, is_active FROM employees ORDER BY name ASC')
    .all()
  res.status(200).json({ success: true, data: { employees } })
})

router.post(
  '/',
  requireAuth,
  requireRole(['OWNER', 'RECEPTION']),
  (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim()
    const phone = String(req.body?.phone ?? '').trim()
    const role = String(req.body?.role ?? 'TAILOR').trim()
    const isActive = req.body?.is_active === undefined ? 1 : Number(req.body.is_active) ? 1 : 0

    if (!name) {
      res.status(400).json({ success: false, error: 'Missing name' })
      return
    }

    const result = db
      .prepare('INSERT INTO employees (name, phone, role, is_active) VALUES (?, ?, ?, ?)')
      .run(name, phone, role, isActive)

    const employee = db
      .prepare('SELECT id, name, phone, role, is_active FROM employees WHERE id = ?')
      .get(result.lastInsertRowid)

    res.status(201).json({ success: true, data: { employee } })
  },
)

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

    const existing = db.prepare('SELECT id FROM employees WHERE id = ?').get(id)
    if (!existing) {
      res.status(404).json({ success: false, error: 'Not found' })
      return
    }

    const name = String(req.body?.name ?? '').trim()
    const phone = String(req.body?.phone ?? '').trim()
    const role = String(req.body?.role ?? '').trim()
    const isActive =
      req.body?.is_active === undefined ? null : Number(req.body.is_active) ? 1 : 0

    const sets: string[] = []
    const values: unknown[] = []

    if (name) {
      sets.push('name = ?')
      values.push(name)
    }
    if (req.body?.phone !== undefined) {
      sets.push('phone = ?')
      values.push(phone)
    }
    if (role) {
      sets.push('role = ?')
      values.push(role)
    }
    if (isActive !== null) {
      sets.push('is_active = ?')
      values.push(isActive)
    }

    if (sets.length === 0) {
      const employee = db
        .prepare('SELECT id, name, phone, role, is_active FROM employees WHERE id = ?')
        .get(id)
      res.status(200).json({ success: true, data: { employee } })
      return
    }

    values.push(id)
    db.prepare(`UPDATE employees SET ${sets.join(', ')} WHERE id = ?`).run(...values)

    const employee = db
      .prepare('SELECT id, name, phone, role, is_active FROM employees WHERE id = ?')
      .get(id)

    res.status(200).json({ success: true, data: { employee } })
  },
)

export default router

