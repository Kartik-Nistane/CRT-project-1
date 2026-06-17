import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import AppShell from '@/components/AppShell'
import Billing from '@/pages/Billing'
import CustomerDetail from '@/pages/CustomerDetail'
import Customers from '@/pages/Customers'
import Dashboard from '@/pages/Dashboard'
import Delivery from '@/pages/Delivery'
import Employees from '@/pages/Employees'
import InvoiceDetail from '@/pages/InvoiceDetail'
import Login from '@/pages/Login'
import Measurements from '@/pages/Measurements'
import NewOrder from '@/pages/NewOrder'
import OrderDetail from '@/pages/OrderDetail'
import Orders from '@/pages/Orders'
import { useAuthStore } from '@/stores/auth'

function RequireAuth() {
  const init = useAuthStore((s) => s.init)
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const hasUsers = useAuthStore((s) => s.hasUsers)
  const isLoading = useAuthStore((s) => s.isLoading)

  useEffect(() => {
    init()
  }, [init])

  if (hasUsers === false) return <Navigate to="/login" replace />

  if (token && !user) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--paper)]">
        <div className="mx-auto flex min-h-screen max-w-[1100px] items-center px-6">
          <div className="rounded-3xl border border-white/10 bg-white/5 px-6 py-5 text-sm backdrop-blur">
            Loading…
          </div>
        </div>
      </div>
    )
  }

  if (!token || !user) return <Navigate to="/login" replace />

  return <Outlet />
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/:customerId" element={<CustomerDetail />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/new" element={<NewOrder />} />
            <Route path="/orders/:orderId" element={<OrderDetail />} />
            <Route path="/invoices/:invoiceId" element={<InvoiceDetail />} />
            <Route path="/measurements" element={<Measurements />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/delivery" element={<Delivery />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </Router>
  )
}
