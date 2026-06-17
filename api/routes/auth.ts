import { Router, type Request, type Response } from 'express'
import db from '../db/db.js'
import { createToken, hashPassword, verifyPassword } from '../lib/auth.js'
import { addDaysIso, nowIso } from '../lib/time.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/bootstrap-status', (req: Request, res: Response) => {
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get() as {
    count: number
  }
  res.status(200).json({ success: true, data: { hasUsers: row.count > 0 } })
})

router.post('/bootstrap', (req: Request, res: Response) => {
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get() as {
    count: number
  }
  if (row.count > 0) {
    res.status(409).json({ success: false, error: 'Already initialized' })
    return
  }

  const username = String(req.body?.username ?? '').trim()
  const password = String(req.body?.password ?? '')
  const displayName = String(req.body?.displayName ?? '').trim()

  if (!username || !password || !displayName) {
    res.status(400).json({ success: false, error: 'Missing fields' })
    return
  }

  const createdAt = nowIso()
  const passwordHash = hashPassword(password)

  const result = db
    .prepare(
      'INSERT INTO users (username, password_hash, role, display_name, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(username, passwordHash, 'OWNER', displayName, createdAt)

  res.status(201).json({
    success: true,
    data: { userId: Number(result.lastInsertRowid) },
  })
})

router.post('/login', (req: Request, res: Response) => {
  const username = String(req.body?.username ?? '').trim()
  const password = String(req.body?.password ?? '')

  if (!username || !password) {
    res.status(400).json({ success: false, error: 'Missing fields' })
    return
  }

  const user = db
    .prepare(
      'SELECT id, username, password_hash, role, display_name FROM users WHERE username = ? LIMIT 1',
    )
    .get(username) as
    | {
        id: number
        username: string
        password_hash: string
        role: 'OWNER' | 'RECEPTION' | 'TAILOR'
        display_name: string
      }
    | undefined

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ success: false, error: 'Invalid credentials' })
    return
  }

  const token = createToken()
  const createdAt = nowIso()
  const expiresAt = addDaysIso(14)

  db.prepare(
    'INSERT INTO sessions (user_id, token, created_at, expires_at) VALUES (?, ?, ?, ?)',
  ).run(user.id, token, createdAt, expiresAt)

  res.status(200).json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        role: user.role,
      },
    },
  })
})

router.post('/logout', requireAuth, (req: Request, res: Response) => {
  const auth = req.headers.authorization
  const token = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length) : null
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
  res.status(200).json({ success: true })
})

router.post(
  '/users',
  requireAuth,
  requireRole(['OWNER']),
  (req: Request, res: Response) => {
    const username = String(req.body?.username ?? '').trim()
    const password = String(req.body?.password ?? '')
    const displayName = String(req.body?.displayName ?? '').trim()
    const role = String(req.body?.role ?? '').trim() as
      | 'OWNER'
      | 'RECEPTION'
      | 'TAILOR'

    if (!username || !password || !displayName || !role) {
      res.status(400).json({ success: false, error: 'Missing fields' })
      return
    }

    if (!['OWNER', 'RECEPTION', 'TAILOR'].includes(role)) {
      res.status(400).json({ success: false, error: 'Invalid role' })
      return
    }

    const passwordHash = hashPassword(password)
    const createdAt = nowIso()

    try {
      const result = db
        .prepare(
          'INSERT INTO users (username, password_hash, role, display_name, created_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run(username, passwordHash, role, displayName, createdAt)

      res.status(201).json({
        success: true,
        data: { userId: Number(result.lastInsertRowid) },
      })
    } catch {
      res.status(409).json({ success: false, error: 'Username already exists' })
    }
  },
)

export default router
