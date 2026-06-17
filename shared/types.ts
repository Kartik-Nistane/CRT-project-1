export type UserRole = 'OWNER' | 'RECEPTION' | 'TAILOR'

export type OrderStatus =
  | 'RECEIVED'
  | 'CUTTING'
  | 'STITCHING'
  | 'TRIAL'
  | 'READY'
  | 'DELIVERED'

export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER'

export type GarmentType =
  | 'SHIRT'
  | 'PANT'
  | 'BLOUSE'
  | 'KURTA'
  | 'SUIT'
  | 'SAREE_FALL_PICO'
  | 'OTHER'

export type OrderType = 'STITCHING' | 'ALTERATION'

export type MeasurementUnit = 'IN'

export type Customer = {
  id: number
  name: string
  phone: string
  address: string
  created_at: string
  updated_at: string
}

export type MeasurementItem = {
  key: string
  label: string
  value: number
}

export type MeasurementSet = {
  id: number
  customer_id: number
  garment_type: GarmentType
  unit: MeasurementUnit
  notes: string
  created_at: string
  updated_at: string
  items: MeasurementItem[]
}

export type Employee = {
  id: number
  name: string
  phone: string
  role: string
  is_active: number
}

export type Order = {
  id: number
  customer_id: number
  employee_id: number | null
  measurement_set_id: number | null
  garment_type: GarmentType
  order_type: OrderType
  status: OrderStatus
  received_at: string
  trial_date: string | null
  delivery_date: string
  notes: string
}

export type OrderStatusEvent = {
  id: number
  order_id: number
  from_status: OrderStatus | null
  to_status: OrderStatus
  changed_by_user_id: number
  changed_at: string
}

export type Invoice = {
  id: number
  order_id: number
  invoice_no: string
  subtotal: number
  discount: number
  cgst_rate: number
  sgst_rate: number
  cgst_amount: number
  sgst_amount: number
  grand_total: number
  created_at: string
}

export type Payment = {
  id: number
  invoice_id: number
  amount: number
  method: PaymentMethod
  reference: string
  paid_at: string
}

