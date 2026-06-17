## 1. Product Overview
SuiDhaga is a web app for tailoring shops to manage customers, measurements, orders, billing, and deliveries in one place.
It replaces paper registers, reduces mistakes, and improves tracking and customer communication.

## 2. Core Features

### 2.1 User Roles
| Role | Registration Method | Core Permissions |
|------|---------------------|------------------|
| Owner/Admin | Created by system at setup | Full access, settings, reports, employee management |
| Reception/Billing | Admin creates user | Customer, orders, billing, delivery updates, view reports |
| Tailor/Worker | Admin creates user | View assigned orders, update order stage/status, view measurements |

### 2.2 Feature Modules
1. **Login**: role-based sign-in for staff
2. **Dashboard**: today’s deliveries, pending trials, pending balances, quick search
3. **Customers**: create/search customers and view order history
4. **Measurements**: create and update measurement sets per customer and garment type (in inches)
5. **Orders**: create stitching/alteration orders, assign tailor, track status pipeline
6. **Billing**: generate invoice, record advance/payments, show balance, print invoice (A4)
7. **Delivery**: due-date tracking and delivery marking; reminders tracked in-app (manual messaging in MVP)
8. **Employees**: manage tailors/workers and basic task assignment tracking
9. **Inventory (Phase 2)**: stock items, low-stock alerts
10. **Reports (Phase 2)**: daily/weekly/monthly sales, pending orders, profit/expense analysis

### 2.3 Page Details
| Page Name | Module Name | Feature description |
|-----------|-------------|---------------------|
| Login | Role-based sign-in | Username + password, role shown after login |
| Dashboard | Quick metrics | Counts: Received/Cutting/Stitching/Trial/Ready/Delivered, today’s due list, search bar |
| Customers | Customer list/search | Search by name/phone; add/edit customer; view address and history |
| Customer Details | History | Tabs: Profile, Measurements, Orders, Payments |
| Measurements | Measurement sets | Create measurement set: garment type + date + unit + notes; update anytime |
| Orders | New order form | Select customer, garment type, stitching/alteration, delivery date, trial date, notes, images (optional, Phase 2) |
| Order Details | Status pipeline | Stage updates, assigned worker, linked measurement set, timeline of changes |
| Billing | Invoice | GST (simple) with CGST/SGST; discount; advance; pending balance; payment method |
| Invoice Print | A4 print layout | Print-friendly invoice with shop header, customer details, item lines, GST summary |
| Delivery | Due list | Filter by date range/status; mark delivered; record delivery timestamp |
| Employees | Staff directory | Add/edit staff, role, contact, active/inactive; show assigned orders |
| Settings (Admin) | Shop setup | Shop name/address, GST number (optional), invoice numbering prefix |

## 3. Core Process

### 3.1 Typical Workflow
- Customer visits the shop and is added (or searched by phone).
- Measurements are recorded or updated for a garment type.
- A new order is created with delivery date (and optional trial date) and assigned to a tailor.
- Tailor updates the order status through stages until it is ready.
- Reception generates an invoice, records advance/payments, and prints the invoice.
- Order is delivered and marked delivered; balance is collected if pending.

### 3.2 Order Lifecycle Flow (Mermaid)
```mermaid
flowchart TD
  A["Customer arrives"] --> B["Search customer by phone"]
  B -->|Found| C["Open customer profile"]
  B -->|Not found| D["Create customer"]
  C --> E["Add or update measurements"]
  D --> E
  E --> F["Create order"]
  F --> G["Assign tailor/worker"]
  G --> H["Update status: Received"]
  H --> I["Update status: Cutting"]
  I --> J["Update status: Stitching"]
  J --> K["Update status: Trial"]
  K --> L["Update status: Ready for Delivery"]
  L --> M["Generate invoice"]
  M --> N["Record payment"]
  N --> O["Mark delivered"]
```

## 4. User Interface Design

### 4.1 Design Style
- Primary colors: deep ink (neutral dark) + saffron accent + warm paper backgrounds
- Button style: rounded, crisp borders, strong hover states, minimal but characterful
- Typography: distinctive display font for headings + readable serif/sans for body (final selection during implementation)
- Layout: desktop-first, left navigation, dense data tables with quick actions
- Icon style: consistent line icons

### 4.2 Page Design Overview
| Page Name | Module Name | UI Elements |
|-----------|-------------|-------------|
| Dashboard | Metrics + lists | Status pills, due-date list, quick search, “New Order” CTA |
| Customers | Table + detail | Search, table with sticky header, side panel/detail page, order history timeline |
| Measurements | Structured form | Garment type selector, grouped fields, inline validation, “Copy from last set” |
| Orders | Kanban + detail | Status columns (optional), filters, order detail with stage timeline |
| Billing | Invoice builder | Line items, GST summary, payments timeline, print preview |

### 4.3 Responsiveness
- Desktop-first for shop PCs, responsive down to tablet width.
- Mobile support is functional but not optimized for heavy data entry in MVP.

