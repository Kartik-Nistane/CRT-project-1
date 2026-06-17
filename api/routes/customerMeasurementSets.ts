import { Router, type Request, type Response } from 'express'
import db from '../db/db.js'
import { nowIso } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { measurementTemplates } from '../../shared/measurement-templates.js'

const router = Router({ mergeParams: true })

router.get('/', requireAuth, (req: Request, res: Response) => {
  const customerId = Number(req.params.customerId)
  if (!Number.isFinite(customerId)) {
    res.status(400).json({ success: false, error: 'Invalid customer id' })
    return
  }

  const sets = db
    .prepare(
      `
        SELECT id, customer_id, garment_type, unit, notes, created_at, updated_at
        FROM measurement_sets
        WHERE customer_id = ?
        ORDER BY updated_at DESC
      `,
    )
    .all(customerId) as Array<Record<string, unknown>>

  const setIds = sets.map((s) => Number(s.id)).filter((id) => Number.isFinite(id))
  const itemsBySetId = new Map<number, Array<Record<string, unknown>>>()

  if (setIds.length > 0) {
    const placeholders = setIds.map(() => '?').join(', ')
    const items = db
      .prepare(
        `SELECT measurement_set_id, key, label, value FROM measurement_items WHERE measurement_set_id IN (${placeholders}) ORDER BY id ASC`,
      )
      .all(...setIds) as Array<Record<string, unknown>>

    for (const item of items) {
      const sid = Number(item.measurement_set_id)
      const arr = itemsBySetId.get(sid) ?? []
      arr.push(item)
      itemsBySetId.set(sid, arr)
    }
  }

  const measurementSets = sets.map((s) => ({
    ...s,
    items: itemsBySetId.get(Number(s.id)) ?? [],
  }))

  res.status(200).json({ success: true, data: { measurementSets } })
})

router.post(
  '/',
  requireAuth,
  requireRole(['OWNER', 'RECEPTION']),
  (req: Request, res: Response) => {
    const customerId = Number(req.params.customerId)
    if (!Number.isFinite(customerId)) {
      res.status(400).json({ success: false, error: 'Invalid customer id' })
      return
    }

    const garmentType = String(req.body?.garment_type ?? '').trim() as keyof typeof measurementTemplates
    const notes = String(req.body?.notes ?? '').trim()
    const items = Array.isArray(req.body?.items) ? (req.body.items as any[]) : []

    if (!garmentType || !(garmentType in measurementTemplates)) {
      res.status(400).json({ success: false, error: 'Invalid garment type' })
      return
    }

    const createdAt = nowIso()

    const tx = db.transaction(() => {
      const result = db
        .prepare(
          'INSERT INTO measurement_sets (customer_id, garment_type, unit, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(customerId, garmentType, 'IN', notes, createdAt, createdAt)

      const setId = Number(result.lastInsertRowid)

      const insertItem = db.prepare(
        'INSERT INTO measurement_items (measurement_set_id, key, label, value) VALUES (?, ?, ?, ?)',
      )

      for (const item of items) {
        const key = String(item?.key ?? '').trim()
        const label = String(item?.label ?? '').trim()
        const value = Number(item?.value ?? NaN)
        if (!key || !label || !Number.isFinite(value)) continue
        insertItem.run(setId, key, label, value)
      }

      const measurementSet = db
        .prepare(
          'SELECT id, customer_id, garment_type, unit, notes, created_at, updated_at FROM measurement_sets WHERE id = ?',
        )
        .get(setId)

      const savedItems = db
        .prepare(
          'SELECT key, label, value FROM measurement_items WHERE measurement_set_id = ? ORDER BY id ASC',
        )
        .all(setId)

      return { measurementSet: { ...(measurementSet as any), items: savedItems } }
    })

    try {
      const data = tx()
      res.status(201).json({ success: true, data })
    } catch {
      res.status(500).json({ success: false, error: 'Failed to create' })
    }
  },
)

export default router

