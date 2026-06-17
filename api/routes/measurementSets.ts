import { Router, type Request, type Response } from 'express'
import db from '../db/db.js'
import { nowIso } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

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

    const existing = db
      .prepare('SELECT id FROM measurement_sets WHERE id = ?')
      .get(id)

    if (!existing) {
      res.status(404).json({ success: false, error: 'Not found' })
      return
    }

    const notes = String(req.body?.notes ?? '').trim()
    const items = Array.isArray(req.body?.items) ? (req.body.items as any[]) : []
    const updatedAt = nowIso()

    const tx = db.transaction(() => {
      db.prepare('UPDATE measurement_sets SET notes = ?, updated_at = ? WHERE id = ?').run(
        notes,
        updatedAt,
        id,
      )

      db.prepare('DELETE FROM measurement_items WHERE measurement_set_id = ?').run(id)

      const insertItem = db.prepare(
        'INSERT INTO measurement_items (measurement_set_id, key, label, value) VALUES (?, ?, ?, ?)',
      )

      for (const item of items) {
        const key = String(item?.key ?? '').trim()
        const label = String(item?.label ?? '').trim()
        const value = Number(item?.value ?? NaN)
        if (!key || !label || !Number.isFinite(value)) continue
        insertItem.run(id, key, label, value)
      }

      const measurementSet = db
        .prepare(
          'SELECT id, customer_id, garment_type, unit, notes, created_at, updated_at FROM measurement_sets WHERE id = ?',
        )
        .get(id)

      const savedItems = db
        .prepare(
          'SELECT key, label, value FROM measurement_items WHERE measurement_set_id = ? ORDER BY id ASC',
        )
        .all(id)

      return { measurementSet: { ...(measurementSet as any), items: savedItems } }
    })

    try {
      const data = tx()
      res.status(200).json({ success: true, data })
    } catch {
      res.status(500).json({ success: false, error: 'Failed to update' })
    }
  },
)

export default router

