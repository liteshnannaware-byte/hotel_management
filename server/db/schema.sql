-- SARKAR HOTEL Database Schema (PostgreSQL Compliant)

-- 1. Restaurant Settings
CREATE TABLE IF NOT EXISTS restaurant_settings (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) DEFAULT 'SARKAR HOTEL',
    tagline VARCHAR(200) DEFAULT 'Royal Taste, Regal Hospitality',
    address TEXT DEFAULT 'Station Road, Near Royal Heritage Square, Nagpur, Maharashtra',
    phone VARCHAR(20) DEFAULT '+91 98234 56789',
    email VARCHAR(100) DEFAULT 'contact@sarkarhotel.com',
    gstin VARCHAR(50) DEFAULT '27AAACH1234F1Z5',
    fssai VARCHAR(50) DEFAULT '11521055000123',
    default_tax_rate DECIMAL(5,2) DEFAULT 5.00,
    upi_id VARCHAR(100) DEFAULT 'sarkarhotel@upi',
    currency_symbol VARCHAR(10) DEFAULT '₹',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users (Staff & Admin)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'STAFF', 'CASHIER', 'WAITER')),
    pin VARCHAR(10) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Menu Categories
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    icon VARCHAR(50) DEFAULT 'Utensils',
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Dishes (Menu Items)
CREATE TABLE IF NOT EXISTS dishes (
    id SERIAL PRIMARY KEY,
    category_id INT REFERENCES categories(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    food_type VARCHAR(20) DEFAULT 'VEG' CHECK (food_type IN ('VEG', 'NON_VEG', 'EGG', 'BEVERAGE', 'DESSERT')),
    is_available BOOLEAN DEFAULT TRUE,
    prep_time INT DEFAULT 15,
    image_url TEXT,
    is_special BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Restaurant Tables
CREATE TABLE IF NOT EXISTS tables (
    id SERIAL PRIMARY KEY,
    table_number VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(50) NOT NULL,
    capacity INT DEFAULT 4,
    section VARCHAR(50) DEFAULT 'AC_HALL' CHECK (section IN ('AC_HALL', 'NON_AC', 'ROOFTOP', 'GARDEN', 'FAMILY')),
    status VARCHAR(20) DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'BILL_PENDING')),
    current_order_id INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Orders
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    table_id INT REFERENCES tables(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'BILL_PENDING', 'COMPLETED', 'CANCELLED')),
    waiter_name VARCHAR(100) DEFAULT 'Staff',
    customer_name VARCHAR(100),
    customer_phone VARCHAR(20),
    subtotal DECIMAL(10,2) DEFAULT 0.00,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    discount_percent DECIMAL(5,2) DEFAULT 0.00,
    discount_reason VARCHAR(100),
    tax_amount DECIMAL(10,2) DEFAULT 0.00,
    cgst_amount DECIMAL(10,2) DEFAULT 0.00,
    sgst_amount DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Order Items (Snapshot Price Frozen at Order Time)
CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INT REFERENCES orders(id) ON DELETE CASCADE,
    dish_id INT REFERENCES dishes(id) ON DELETE SET NULL,
    dish_name VARCHAR(150) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    total_price DECIMAL(10,2) NOT NULL,
    notes VARCHAR(200),
    kot_number INT DEFAULT 1,
    item_status VARCHAR(20) DEFAULT 'SERVED' CHECK (item_status IN ('NEW', 'COOKING', 'READY', 'SERVED', 'CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Bills
CREATE TABLE IF NOT EXISTS bills (
    id SERIAL PRIMARY KEY,
    bill_number VARCHAR(50) UNIQUE NOT NULL,
    order_id INT REFERENCES orders(id) ON DELETE CASCADE,
    table_id INT REFERENCES tables(id) ON DELETE SET NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    discount DECIMAL(10,2) DEFAULT 0.00,
    cgst DECIMAL(10,2) DEFAULT 0.00,
    sgst DECIMAL(10,2) DEFAULT 0.00,
    grand_total DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('CASH', 'UPI', 'CARD', 'SPLIT')),
    payment_status VARCHAR(20) DEFAULT 'PAID' CHECK (payment_status IN ('PAID', 'PENDING')),
    cash_tendered DECIMAL(10,2) DEFAULT 0.00,
    change_returned DECIMAL(10,2) DEFAULT 0.00,
    transaction_ref VARCHAR(100),
    cashier_name VARCHAR(100) DEFAULT 'Admin',
    paid_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
