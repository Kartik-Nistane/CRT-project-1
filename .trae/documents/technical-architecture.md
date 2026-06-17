## 1. Architecture Design
```mermaid
flowchart TB
  UI["Frontend (React)"] --> API["Backend API (Express)"]
  API --> DB["Database (SQLite for MVP)"]
  API --> FS["File Storage (local uploads, Phase 2)"]
  UI --> BrowserPrint["Browser Print (A4 invoice)"]
```

## 2. Technology Description
- Frontend: React@18 + TypeScript + react-router-dom + tailwindcss@3 + zustand
- Initialization Tool: vite-init
- Backend: Express@4 (TypeScript + ESM)
- Database: SQLite (MVP)
- External Services: None in MVP (manual reminders); SMS/WhatsApp integration planned for later

## 3. Route Definitions
| Route | Purpose |
|-------|---------|
| /login | Staff sign-in |
| / | Dashboard |
| /customers | Customer list + search |
| /customers/:customerId | Customer profile, measurements, order history |
| /orders | Orders list + filters |
| /orders/new | Create new order |
| /orders/:orderId | Order detail, status timeline, assignment |
| /invoices/:invoiceId | Invoice detail + print view |
| /employees | Staff management (admin/reception) |
| /settings | Shop setup (admin) |

## 4. API Definitions

### 4.1 Type Definitions (shared)
```ts
export type UserRole = "OWNER" | "RECEPTION" | "TAILOR"

export type OrderStatus =
  | "RECEIVED"
  | "CUTTING"
  | "STITCHING"
  | "TRIAL"
  | "READY"
  | "DELIVERED"

export type PaymentMethod = "CASH" | "UPI" | "CARD" | "BANK_TRANSFER"

export type GarmentType =
  | "SHIRT"
  | "PANT"
  | "BLOUSE"
  | "KURTA"
  | "SUIT"
  | "SAREE_FALL_PICO"
  | "OTHER"
```

### 4.2 Endpoints (MVP)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/auth/login | Create session/token |
| POST | /api/auth/logout | End session |
| GET | /api/me | Current user + role |
| GET | /api/customers?query= | Search customers |
| POST | /api/customers | Create customer |
| GET | /api/customers/:id | Customer details |
| PATCH | /api/customers/:id | Update customer |
| GET | /api/customers/:id/measurement-sets | List measurement sets |
| POST | /api/customers/:id/measurement-sets | Create measurement set |
| PATCH | /api/measurement-sets/:id | Update measurement set |
| GET | /api/orders?status=&dueFrom=&dueTo= | List orders |
| POST | /api/orders | Create order |
| GET | /api/orders/:id | Order details |
| PATCH | /api/orders/:id | Update order (dates, notes, assignment) |
| POST | /api/orders/:id/status | Append status change |
| POST | /api/invoices | Create invoice for order |
| GET | /api/invoices/:id | Invoice details |
| POST | /api/invoices/:id/payments | Add payment |
| POST | /api/orders/:id/deliver | Mark delivered |
| GET | /api/employees | List employees |
| POST | /api/employees | Create employee |
| PATCH | /api/employees/:id | Update employee |

### 4.3 Validation Rules (high-level)
- Phone number must be unique per customer (normalized).
- An order must reference a customer; it may reference a measurement set (recommended).
- DELIVERED status can only be set once; delivery timestamp stored.
- Invoice totals must equal: subtotal - discount + taxes.
- Payment total must not exceed invoice grand total.

## 5. Server Architecture Diagram
```mermaid
flowchart LR
  R["Route (Express)"] --> C["Controller"]
  C --> S["Service"]
  S --> Repo["Repository"]
  Repo --> DB["SQLite"]
```

## 6. Data Model

### 6.1 Data Model Definition (Mermaid ER)
```mermaid
erDiagram
  USERS ||--o{ SESSIONS : "has"
  CUSTOMERS ||--o{ MEASUREMENT_SETS : "has"
  CUSTOMERS ||--o{ ORDERS : "places"
  EMPLOYEES ||--o{ ORDERS : "assigned"
  ORDERS ||--o{ ORDER_STATUS_EVENTS : "has"
  ORDERS ||--o| INVOICES : "billed_by"
  INVOICES ||--o{ PAYMENTS : "has"

  USERS {
    int id PK
    string username
    string password_hash
    string role
    string display_name
    string created_at
  }

  SESSIONS {
    int id PK
    int user_id FK
    string token
    string created_at
    string expires_at
  }

  CUSTOMERS {
    int id PK
    string name
    string phone
    string address
    string created_at
    string updated_at
  }

  MEASUREMENT_SETS {
    int id PK
    int customer_id FK
    string garment_type
    string unit
    string notes
    string created_at
    string updated_at
  }

  MEASUREMENT_ITEMS {
    int id PK
    int measurement_set_id FK
    string key
    string label
    number value
  }

  EMPLOYEES {
    int id PK
    string name
    string phone
    string role
    string is_active
  }

  ORDERS {
    int id PK
    int customer_id FK
    int employee_id FK
    int measurement_set_id FK
    string garment_type
    string order_type
    string status
    string received_at
    string trial_date
    string delivery_date
    string notes
  }

  ORDER_STATUS_EVENTS {
    int id PK
    int order_id FK
    string from_status
    string to_status
    int changed_by_user_id FK
    string changed_at
  }

  INVOICES {
    int id PK
    int order_id FK
    string invoice_no
    number subtotal
    number discount
    number cgst_rate
    number sgst_rate
    number cgst_amount
    number sgst_amount
    number grand_total
    string created_at
  }

  PAYMENTS {
    int id PK
    int invoice_id FK
    number amount
    string method
    string reference
    string paid_at
  }
```

### 6.2 Data Definition Language (SQLite DDL)
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('OWNER','RECEPTION','TAILOR')),
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  address TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE measurement_sets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  garment_type TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'IN',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE measurement_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  measurement_set_id INTEGER NOT NULL,
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  value REAL NOT NULL,
  FOREIGN KEY (measurement_set_id) REFERENCES measurement_sets(id)
);

CREATE INDEX idx_measurement_items_set ON measurement_items(measurement_set_id);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'TAILOR',
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  employee_id INTEGER,
  measurement_set_id INTEGER,
  garment_type TEXT NOT NULL,
  order_type TEXT NOT NULL CHECK (order_type IN ('STITCHING','ALTERATION')),
  status TEXT NOT NULL CHECK (status IN ('RECEIVED','CUTTING','STITCHING','TRIAL','READY','DELIVERED')),
  received_at TEXT NOT NULL,
  trial_date TEXT,
  delivery_date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (employee_id) REFERENCES employees(id),
  FOREIGN KEY (measurement_set_id) REFERENCES measurement_sets(id)
);

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_delivery_date ON orders(delivery_date);

CREATE TABLE order_status_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by_user_id INTEGER NOT NULL,
  changed_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id)
);

CREATE INDEX idx_order_status_events_order ON order_status_events(order_id);

CREATE TABLE invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE,
  invoice_no TEXT NOT NULL UNIQUE,
  subtotal REAL NOT NULL,
  discount REAL NOT NULL DEFAULT 0,
  cgst_rate REAL NOT NULL DEFAULT 0,
  sgst_rate REAL NOT NULL DEFAULT 0,
  cgst_amount REAL NOT NULL DEFAULT 0,
  sgst_amount REAL NOT NULL DEFAULT 0,
  grand_total REAL NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('CASH','UPI','CARD','BANK_TRANSFER')),
  reference TEXT NOT NULL DEFAULT '',
  paid_at TEXT NOT NULL,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id)
);

CREATE INDEX idx_payments_invoice ON payments(invoice_id);
```

