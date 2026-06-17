## 1. Navigation Structure
- Left sidebar (desktop)
  - Dashboard
  - Customers
  - Measurements
  - Orders
  - Billing
  - Delivery
  - Employees
  - Reports (Phase 2)
  - Inventory (Phase 2)
  - Settings (Admin)

## 2. Page Designs

### 2.1 Login
- Fields: username, password
- Secondary: “Remember me” (optional, Phase 2)
- Error states: invalid credentials, disabled user
- Success: redirect based on role

### 2.2 Dashboard
- Top row: 6 status counters (Received, Cutting, Stitching, Trial, Ready, Delivered)
- Today panel
  - “Due Today” list (customer, phone, garment, balance badge)
  - “Trials Today” list
- Quick actions
  - New Customer
  - New Order
  - Search (name/phone/order id)

### 2.3 Customers (List)
- Search bar with debounce
- Filters: “Has pending orders”, “Has balance due”
- Table columns: Name, Phone, Last Order Date, Pending Orders, Balance Due, Quick actions
- Row click opens Customer Details

### 2.4 Customer Details
- Header: name, phone, address, last visit
- Tabs
  - Profile: edit details
  - Measurements: list of measurement sets, “Add new”, “Copy latest”
  - Orders: list with status pills and due dates
  - Payments: list of invoice payments (computed from invoices)

### 2.5 Measurements
- Create measurement set
  - Customer selector (search)
  - Garment type selector
  - Unit fixed to inches (MVP)
  - Notes
  - Measurement grid
    - Grouped sections (e.g., upper body, lower body) depending on garment
    - Each row: label, value, helper hint (optional)
- Update measurement set
  - Inline save or explicit Save button
  - Change history (Phase 2)

### 2.6 Orders (List)
- Filters: status, assigned tailor, delivery date range, trial date range
- Views
  - Table view (default): best for reception
  - Board view (Phase 2): kanban by status
- Table columns: Order #, Customer, Garment, Type, Status, Tailor, Trial Date, Delivery Date, Balance, Actions
- Bulk actions (Phase 2): mark ready, print due list

### 2.7 New Order
- Customer search + quick-create shortcut
- Garment type
- Order type: stitching / alteration
- Measurement link
  - Pick existing set
  - “Create new set” shortcut (modal)
- Dates
  - Received date auto = today
  - Trial date optional
  - Delivery date required
- Assignment
  - Tailor dropdown
- Notes
- Submit creates order with status RECEIVED and a status event

### 2.8 Order Details
- Order header: status, due date, assigned tailor, balance badge
- Status timeline
  - Events with timestamp and changed-by user
  - Quick status update buttons in sequence
- Linked entities
  - Customer
  - Measurement set
  - Invoice (if created)
- Actions
  - Generate invoice
  - Mark delivered (only when status READY or already DELIVERED)

### 2.9 Billing / Invoice Detail
- Invoice header: invoice no, date, customer, linked order
- Pricing
  - Subtotal
  - Discount
  - CGST % and SGST %
  - Tax amounts (computed)
  - Grand total
- Payments
  - Add payment: amount, method, reference (optional)
  - Payments list
  - Balance due
- Print
  - “Print (A4)” opens print-friendly view

### 2.10 Delivery
- Due list
  - Filters: due today, due this week, overdue
  - Columns: customer, garment, due date, status, balance, phone
- Reminder tracking (manual)
  - Button “Mark reminder sent” stores a timestamp note (Phase 2)
- Delivered list
  - Delivery date range filter

### 2.11 Employees
- Employee list with status active/inactive
- Employee detail
  - Assigned orders list
  - Basic productivity metrics (counts by status) (Phase 2)
- Wages/commissions (Phase 2)

### 2.12 Settings (Admin)
- Shop profile
  - Shop name, address, phone
  - GSTIN (optional)
- Invoice settings
  - Prefix, next number
  - Default CGST/SGST rates
- Users
  - Create user, role assignment, reset password

## 3. Print (A4) Invoice Layout
- Header
  - Shop name + address + phone
  - GSTIN (if set)
- Invoice meta
  - Invoice no, date
  - Customer name + phone + address
- Order summary
  - Garment type, order type, delivery date
- Amount section
  - Subtotal, discount, CGST/SGST breakdown, grand total
  - Payments summary: paid, balance
- Footer
  - Thank you line
  - Authorized signature area

