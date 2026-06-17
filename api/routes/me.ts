import { Router, type Request, type Response } from 'express'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, (req: Request, res: Response) => {
  res.status(200).json({ success: true, data: { user: req.user } })
})

export default router

