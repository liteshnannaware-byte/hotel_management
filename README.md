# 👑 SARKAR HOTEL - Restaurant Management & POS System

> **Royal Taste, Regal Hospitality** • Professional Full-Stack Restaurant Management, Point of Sale (POS), Live Kitchen Order Ticketing (KOT), Table Floor Lifecycle, Dynamic UPI QR Invoicing, and WhatsApp Receipt Sharing System.

Built with **React**, **Node.js (Express)**, and **PostgreSQL**.

---

## 🌟 Key Features

### 1. 📊 Executive Command Dashboard
- **Live Sales Metrics**: Real-time gross sales today, total bills settled, dining table occupancy rate, average order value (AOV).
- **Floor Occupancy Gauge**: Section-wise live table distribution across AC Royal Hall, Family Dining, Rooftop Open Lounge, and Garden Courtyard.
- **Category Sales Share & Peak Trends**: Real-time sales contribution by category (Biryanis, Kebabs, Curries, Breads, Thali, Mocktails).
- **Recent Completed Bills Stream**: Quick access to invoices, reprint receipts, or share on WhatsApp.

### 2. 🪑 Interactive Table Floor Map & State Machine
Strict table lifecycle state machine:
- **`AVAILABLE`** (Green): Ready for seating. Click to open POS ordering.
- **`OCCUPIED`** (Amber): Guests dining. Shows elapsed dining duration timer, active item count, running bill total, and waiter. Supports adding running KOTs and table transfers.
- **`BILL_PENDING`** (Purple Pulsing): Bill requested/generated. Order locked for checkout.
- **`AVAILABLE`** (Green): Payment completed via Cash, UPI, or Card $\to$ Table automatically resets to Available for next guests!

### 3. 🍽️ Menu Management & Historical Price Integrity
- **Dish CRUD**: Add new dishes, edit descriptions, adjust pricing, set food classification (`VEG 🟢`, `NON-VEG 🔴`, `EGG 🟡`, `BEVERAGE 🍹`, `DESSERT 🍨`), prep times, and chef recommendations.
- **Out of Stock Toggle (86'ing)**: 1-click toggle to mark items Available or Out of Stock. **Out of stock dishes are strictly blocked from being ordered in the POS**.
- **Historical Price Snapshot**: When a menu price is changed, all past sales, historical invoices, and existing active dining orders retain their original frozen price snapshot (`order_items.unit_price`). Only subsequent new orders use the updated price.
- **Category Manager**: Add, edit, and organize restaurant menu sections.

### 4. ⚡ Table-Based POS Ordering & Kitchen KOT Engine
- **Touch-Friendly POS Interface**: Category scroll bar, food type filters (Veg/Non-Veg), instant search.
- **Item Modifiers & Cooking Notes**: Quantity steppers (+/-) and special chef instructions (*"Extra Spicy 🌶️"*, *"Less Butter"*, *"Crispy Naan"*).
- **Live Calculation Engine**:
  - Subtotal = $\sum(\text{unit\_price} \times \text{qty})$
  - Customizable Discount (% or Flat ₹ with promo reason)
  - Taxable Subtotal & Indian GST Split (CGST 2.5% + SGST 2.5% = 5.00%)
  - Grand Total (Rounded)
- **Running KOT Support**: Add multiple rounds of dishes (KOT 1, KOT 2, KOT 3) to the same table seamlessly.

### 5. 🧾 Billing, Dynamic UPI QR Code, Print & WhatsApp
- **Unique Bill Numbering**: Sequential format (e.g., `SKR-20260826-0001`).
- **Dynamic NPCI UPI QR Code**: Live QR code rendered on-screen and on receipts encoding exact payable amount and invoice ref (`upi://pay?pa=sarkarhotel@upi&pn=SARKAR+HOTEL&am=...&tr=...`). Customers can scan directly via Google Pay, PhonePe, Paytm, and BHIM!
- **Cash Tendered & Change Calculator**: Instant change calculation with quick denomination helper buttons.
- **Thermal POS 80mm & A4 Print**: Professional printable restaurant invoice with Royal Header, GSTIN, FSSAI License, itemized table, and tax breakup.
- **WhatsApp Bill Sharing**: One-click sharing that pre-formats a digital WhatsApp invoice with emojis and opens direct chat with the customer.

### 6. 👥 Role-Based Access Control (Admin & Staff)
- **Admin**: Full control over Dashboard, Menu (add/edit/delete/price updates), Table management, Billing, Sales Reports, Discounts, and Settings.
- **Staff / Cashier / Waiter**: Order taking, floor map, KOT dispatch, bill generation. Menu view-only.
- **Quick Switcher**: Top-bar role switcher with security PINs for smooth cashier handover during rush hours.

### 7. 📈 Sales & Tax Analytics Reports
- Date range filters: *Today*, *Yesterday*, *Last 7 Days*, *Last 30 Days*, and *Custom Date Range*.
- Gross revenue, net subtotal, discounts given, and CGST/SGST tax breakdown.
- Payment mode split (Cash vs UPI vs Card in ₹ and %).
- Top 10 revenue-generating dishes.
- **Export to CSV**: 1-click download of audit-ready sales records.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, Lucide Icons, Custom Royal Gold POS Design System |
| **Backend** | Node.js (v20+ LTS), Express.js REST API, Morgan |
| **Database** | PostgreSQL (with `pg` connection pool) & zero-setup persistent relational engine (`server/data/sarkar_store.json`) |
| **Integrations** | Dynamic UPI QR Code (`qrcode`), WhatsApp Web API, POS Thermal Print |

---

## 🚀 Quick Start Guide

### 1. Start the Application
Simply double click **`start.bat`** or run:
```powershell
node server/index.js
```
The server will initialize the database, seed authentic Sarkar Hotel delicacies and tables, and serve the application at:
👉 **`http://localhost:5000`**

### 2. (Optional) Run Vite Dev Server for Frontend Development
```powershell
cd client
npm run dev
```
Dev server runs at **`http://localhost:3000`** (with API requests proxied to port 5000).

---

## 🔑 Default User Accounts & Security PINs

| Role | Name | Username | PIN | Permissions |
|---|---|---|---|---|
| **Admin** | Litesh Sarkar (Owner) | `admin` | `1234` | Full Access (Menu, Prices, Reports, Settings) |
| **Cashier** | Rahul Sharma | `cashier` | `2222` | Floor Map, POS, Billing, UPI Settlement |
| **Captain/Waiter** | Anil Kumar | `waiter1` | `3333` | Floor Map, POS Order Taking, KOTs |
| **Staff** | Pooja Verma | `staff` | `4444` | Floor Map, Order Taking, View Menu |

---

## 🗄️ PostgreSQL Setup (Optional Production Database)

By default, the system runs with zero manual configuration using its built-in relational engine. To connect to an external PostgreSQL instance, set the `DATABASE_URL` environment variable in `server/.env`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/sarkar_hotel
```

Apply the schema:
```powershell
psql -U postgres -d sarkar_hotel -f server/db/schema.sql
```

---

## 🧪 Running Automated Integration Tests
```powershell
node server/test_system.js
```
Runs 19 automated assertions validating table state transitions, price freeze integrity, stock locking, UPI QR generation, and role access.
