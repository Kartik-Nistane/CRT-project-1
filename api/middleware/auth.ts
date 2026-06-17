import type { NextFunction, Request, Response } from 'express'
import db from '../db/db.js'

export type AuthedUser = {
  id: number
  username: string
  display_name: string
  role: 'OWNER' | 'RECEPTION' | 'TAILOR'
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthedUser
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization
  const token = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length) : null
  if (!token) {
    res.status(401).json({ success: false, error: 'Unauthorized' })
    return
  }

  const session = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?')
    .get(token) as { user_id: number; expires_at: string } | undefined

  if (!session) {
    res.status(401).json({ success: false, error: 'Unauthorized' })
    return
  }

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    res.status(401).json({ success: false, error: 'Session expired' })
    return
  }

  const user = db
    .prepare(
      'SELECT id, username, display_name, role FROM users WHERE id = ? LIMIT 1',
    )
    .get(session.user_id) as AuthedUser | undefined

  if (!user) {
    res.status(401).json({ success: false, error: 'Unauthorized' })
    return
  }

  req.user = user
  next()
}

export function requireRole(roles: AuthedUser['role'][]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = req.user?.role
    if (!role || !roles.includes(role)) {
      res.status(403).json({ success: false, error: 'Forbidden' })
      return
    }
    next()
  }
}

