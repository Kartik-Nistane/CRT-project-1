/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import meRoutes from './routes/me.js'
import customersRoutes from './routes/customers.js'
import customerMeasurementSetsRoutes from './routes/customerMeasurementSets.js'
import measurementSetsRoutes from './routes/measurementSets.js'
import ordersRoutes from './routes/orders.js'
import invoicesRoutes from './routes/invoices.js'
import employeesRoutes from './routes/employees.js'
import { initDb } from './db/init.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

initDb()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/me', meRoutes)
app.use('/api/customers', customersRoutes)
app.use('/api/customers/:customerId/measurement-sets', customerMeasurementSetsRoutes)
app.use('/api/measurement-sets', measurementSetsRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/invoices', invoicesRoutes)
app.use('/api/employees', employeesRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
