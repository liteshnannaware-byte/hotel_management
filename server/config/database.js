import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUNDLED_DATA_FILE = path.join(__dirname, '..', 'data', 'sarkar_store.json');
const DATA_DIR = process.env.VERCEL ? '/tmp' : path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'sarkar_store.json');

if (!fs.existsSync(DATA_DIR)) {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
}

if (process.env.VERCEL && !fs.existsSync(DATA_FILE) && fs.existsSync(BUNDLED_DATA_FILE)) {
  try {
    fs.copyFileSync(BUNDLED_DATA_FILE, DATA_FILE);
  } catch (err) {
    console.warn('Could not copy bundled store to /tmp:', err.message);
  }
}

let isPgConnected = false;
let pgPool = null;

// File-based persistent store fallback
class LocalRelationalEngine {
  constructor() {
    this.data = {
      restaurant_settings: [],
      users: [],
      categories: [],
      dishes: [],
      tables: [],
      orders: [],
      order_items: [],
      bills: [],
      sequences: {
        restaurant_settings: 1,
        users: 1,
        categories: 1,
        dishes: 1,
        tables: 1,
        orders: 1,
        order_items: 1,
        bills: 1
      }
    };
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        this.data = { ...this.data, ...parsed };
      }
    } catch (e) {
      console.warn('Local store read fallback initialized:', e.message);
    }
  }

  save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to persist local store:', e.message);
    }
  }

  getNextId(table) {
    if (!this.data.sequences) this.data.sequences = {};
    if (!this.data.sequences[table]) {
      const maxId = this.data[table]?.reduce((max, item) => Math.max(max, item.id || 0), 0) || 0;
      this.data.sequences[table] = maxId + 1;
    }
    const id = this.data.sequences[table]++;
    this.save();
    return id;
  }
}

const localStore = new LocalRelationalEngine();

// Check PostgreSQL connection
async function initDatabase() {
  const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/sarkar_hotel';
  try {
    const pool = new pg.Pool({
      connectionString: dbUrl,
      connectionTimeoutMillis: 2000,
      query_timeout: 5000
    });
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    pgPool = pool;
    isPgConnected = true;
    console.log('🟢 Connected to PostgreSQL database server.');
  } catch (err) {
    console.log('🟡 PostgreSQL server not detected locally, utilizing high-performance persistent relational store (data/sarkar_store.json).');
    isPgConnected = false;
  }
}

export async function query(sql, params = []) {
  if (isPgConnected && pgPool) {
    try {
      const res = await pgPool.query(sql, params);
      return res;
    } catch (err) {
      console.error('PostgreSQL query error:', err.message);
      throw err;
    }
  }

  // Local Relational SQL Interpreter for Postgres-compatible operation
  return executeLocalSql(sql, params, localStore);
}

function executeLocalSql(sql, params, store) {
  const cleanSql = sql.trim().replace(/\s+/g, ' ');
  const upper = cleanSql.toUpperCase();

  // 1. SETTINGS
  if (upper.includes('SELECT * FROM RESTAURANT_SETTINGS')) {
    let rows = [...store.data.restaurant_settings];
    return { rows, rowCount: rows.length };
  }

  if (upper.startsWith('UPDATE RESTAURANT_SETTINGS')) {
    if (store.data.restaurant_settings.length === 0) {
      store.data.restaurant_settings.push({ id: 1, name: 'SARKAR HOTEL' });
    }
    const target = store.data.restaurant_settings[0];
    // parse params: name, tagline, address, phone, email, gstin, fssai, default_tax_rate, upi_id
    if (params.length >= 9) {
      target.name = params[0];
      target.tagline = params[1];
      target.address = params[2];
      target.phone = params[3];
      target.email = params[4];
      target.gstin = params[5];
      target.fssai = params[6];
      target.default_tax_rate = Number(params[7]);
      target.upi_id = params[8];
    }
    store.save();
    return { rows: [target], rowCount: 1 };
  }

  // 2. USERS
  if (upper.startsWith('SELECT * FROM USERS WHERE USERNAME = $1')) {
    const user = store.data.users.find(u => u.username.toLowerCase() === String(params[0]).toLowerCase());
    return { rows: user ? [user] : [], rowCount: user ? 1 : 0 };
  }

  if (upper.startsWith('SELECT * FROM USERS')) {
    return { rows: store.data.users, rowCount: store.data.users.length };
  }

  // 3. CATEGORIES
  if (upper.includes('FROM CATEGORIES') && upper.startsWith('SELECT')) {
    let rows = [...store.data.categories].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    if (upper.includes('WHERE IS_ACTIVE = TRUE')) {
      rows = rows.filter(c => c.is_active !== false);
    }
    return { rows, rowCount: rows.length };
  }

  if (upper.startsWith('INSERT INTO CATEGORIES')) {
    const id = store.getNextId('categories');
    const newCat = {
      id,
      name: params[0],
      slug: params[1],
      description: params[2] || '',
      icon: params[3] || 'Utensils',
      display_order: Number(params[4] || 0),
      is_active: params[5] !== undefined ? Boolean(params[5]) : true,
      created_at: new Date().toISOString()
    };
    store.data.categories.push(newCat);
    store.save();
    return { rows: [newCat], rowCount: 1 };
  }

  if (upper.startsWith('UPDATE CATEGORIES SET NAME = $1')) {
    // $1=name, $2=slug, $3=description, $4=icon, $5=display_order, $6=is_active, $7=id
    const id = Number(params[6]);
    const cat = store.data.categories.find(c => c.id === id);
    if (cat) {
      cat.name = params[0];
      cat.slug = params[1];
      cat.description = params[2];
      cat.icon = params[3];
      cat.display_order = Number(params[4]);
      cat.is_active = Boolean(params[5]);
      store.save();
      return { rows: [cat], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (upper.startsWith('DELETE FROM CATEGORIES WHERE ID = $1')) {
    const id = Number(params[0]);
    store.data.categories = store.data.categories.filter(c => c.id !== id);
    store.save();
    return { rows: [], rowCount: 1 };
  }

  // 4. DISHES
  if (upper.startsWith('SELECT D.*, C.NAME AS CATEGORY_NAME FROM DISHES D LEFT JOIN CATEGORIES C ON D.CATEGORY_ID = C.ID')) {
    let rows = store.data.dishes.map(d => {
      const cat = store.data.categories.find(c => c.id === d.category_id);
      return {
        ...d,
        category_name: cat ? cat.name : 'General'
      };
    });
    if (upper.includes('WHERE D.IS_AVAILABLE = TRUE')) {
      rows = rows.filter(d => d.is_available === true);
    }
    return { rows, rowCount: rows.length };
  }

  if (upper.startsWith('SELECT * FROM DISHES WHERE ID = $1')) {
    const id = Number(params[0]);
    const dish = store.data.dishes.find(d => d.id === id);
    return { rows: dish ? [dish] : [], rowCount: dish ? 1 : 0 };
  }

  if (upper.startsWith('INSERT INTO DISHES')) {
    const id = store.getNextId('dishes');
    const newDish = {
      id,
      category_id: Number(params[0]),
      name: params[1],
      description: params[2] || '',
      price: Number(params[3]),
      food_type: params[4] || 'VEG',
      is_available: params[5] !== undefined ? Boolean(params[5]) : true,
      prep_time: Number(params[6] || 15),
      image_url: params[7] || '',
      is_special: Boolean(params[8] || false),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    store.data.dishes.push(newDish);
    store.save();
    return { rows: [newDish], rowCount: 1 };
  }

  if (upper.startsWith('UPDATE DISHES SET IS_AVAILABLE = $1 WHERE ID = $2')) {
    const id = Number(params[1]);
    const dish = store.data.dishes.find(d => d.id === id);
    if (dish) {
      dish.is_available = Boolean(params[0]);
      dish.updated_at = new Date().toISOString();
      store.save();
      return { rows: [dish], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (upper.startsWith('UPDATE DISHES SET PRICE = $1 WHERE ID = $2')) {
    const id = Number(params[1]);
    const dish = store.data.dishes.find(d => d.id === id);
    if (dish) {
      dish.price = Number(params[0]);
      dish.updated_at = new Date().toISOString();
      store.save();
      return { rows: [dish], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (upper.startsWith('UPDATE DISHES SET CATEGORY_ID = $1')) {
    // $1=category_id, $2=name, $3=description, $4=price, $5=food_type, $6=is_available, $7=prep_time, $8=image_url, $9=is_special, $10=id
    const id = Number(params[9]);
    const dish = store.data.dishes.find(d => d.id === id);
    if (dish) {
      dish.category_id = Number(params[0]);
      dish.name = params[1];
      dish.description = params[2];
      dish.price = Number(params[3]);
      dish.food_type = params[4];
      dish.is_available = Boolean(params[5]);
      dish.prep_time = Number(params[6]);
      dish.image_url = params[7];
      dish.is_special = Boolean(params[8]);
      dish.updated_at = new Date().toISOString();
      store.save();
      return { rows: [dish], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (upper.startsWith('DELETE FROM DISHES WHERE ID = $1')) {
    const id = Number(params[0]);
    store.data.dishes = store.data.dishes.filter(d => d.id !== id);
    store.save();
    return { rows: [], rowCount: 1 };
  }

  // 5. TABLES
  if (upper.startsWith('SELECT * FROM TABLES WHERE ID = $1')) {
    const id = Number(params[0]);
    const tbl = store.data.tables.find(t => t.id === id);
    return { rows: tbl ? [tbl] : [], rowCount: tbl ? 1 : 0 };
  }

  if (upper.startsWith('SELECT * FROM TABLES')) {
    const rows = [...store.data.tables].sort((a, b) => {
      const numA = parseInt(a.table_number.replace(/\D/g, '')) || 0;
      const numB = parseInt(b.table_number.replace(/\D/g, '')) || 0;
      return numA - numB;
    });
    return { rows, rowCount: rows.length };
  }

  if (upper.startsWith('UPDATE TABLES SET STATUS = $1, CURRENT_ORDER_ID = $2 WHERE ID = $3')) {
    const status = params[0];
    const orderId = params[1] !== null && params[1] !== undefined ? Number(params[1]) : null;
    const tableId = Number(params[2]);
    const tbl = store.data.tables.find(t => t.id === tableId);
    if (tbl) {
      tbl.status = status;
      tbl.current_order_id = orderId;
      store.save();
      return { rows: [tbl], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (upper.startsWith('UPDATE TABLES SET STATUS = $1 WHERE ID = $2')) {
    const status = params[0];
    const tableId = Number(params[1]);
    const tbl = store.data.tables.find(t => t.id === tableId);
    if (tbl) {
      tbl.status = status;
      if (status === 'AVAILABLE') {
        tbl.current_order_id = null;
      }
      store.save();
      return { rows: [tbl], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  // 6. ORDERS
  if (upper.startsWith('SELECT * FROM ORDERS WHERE ID = $1')) {
    const id = Number(params[0]);
    const ord = store.data.orders.find(o => o.id === id);
    return { rows: ord ? [ord] : [], rowCount: ord ? 1 : 0 };
  }

  if (upper.startsWith('SELECT * FROM ORDERS WHERE TABLE_ID = $1 AND STATUS IN (\'ACTIVE\', \'BILL_PENDING\')')) {
    const tableId = Number(params[0]);
    const ord = store.data.orders.find(o => o.table_id === tableId && (o.status === 'ACTIVE' || o.status === 'BILL_PENDING'));
    return { rows: ord ? [ord] : [], rowCount: ord ? 1 : 0 };
  }

  if (upper.startsWith('INSERT INTO ORDERS')) {
    const id = store.getNextId('orders');
    // $1=order_number, $2=table_id, $3=status, $4=waiter_name, $5=customer_name, $6=customer_phone, $7=subtotal, $8=discount_amount, $9=discount_percent, $10=discount_reason, $11=tax_amount, $12=cgst_amount, $13=sgst_amount, $14=total_amount, $15=notes
    const newOrder = {
      id,
      order_number: params[0],
      table_id: params[1] ? Number(params[1]) : null,
      status: params[2] || 'ACTIVE',
      waiter_name: params[3] || 'Staff',
      customer_name: params[4] || '',
      customer_phone: params[5] || '',
      subtotal: Number(params[6] || 0),
      discount_amount: Number(params[7] || 0),
      discount_percent: Number(params[8] || 0),
      discount_reason: params[9] || '',
      tax_amount: Number(params[10] || 0),
      cgst_amount: Number(params[11] || 0),
      sgst_amount: Number(params[12] || 0),
      total_amount: Number(params[13] || 0),
      notes: params[14] || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    store.data.orders.push(newOrder);
    store.save();
    return { rows: [newOrder], rowCount: 1 };
  }

  if (upper.startsWith('UPDATE ORDERS SET SUBTOTAL = $1')) {
    // $1=subtotal, $2=discount_amount, $3=discount_percent, $4=discount_reason, $5=tax_amount, $6=cgst_amount, $7=sgst_amount, $8=total_amount, $9=notes, $10=status, $11=id
    const id = Number(params[10]);
    const ord = store.data.orders.find(o => o.id === id);
    if (ord) {
      ord.subtotal = Number(params[0]);
      ord.discount_amount = Number(params[1]);
      ord.discount_percent = Number(params[2]);
      ord.discount_reason = params[3];
      ord.tax_amount = Number(params[4]);
      ord.cgst_amount = Number(params[5]);
      ord.sgst_amount = Number(params[6]);
      ord.total_amount = Number(params[7]);
      ord.notes = params[8];
      if (params[9]) ord.status = params[9];
      ord.updated_at = new Date().toISOString();
      store.save();
      return { rows: [ord], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  if (upper.startsWith('UPDATE ORDERS SET STATUS = $1 WHERE ID = $2')) {
    const status = params[0];
    const id = Number(params[1]);
    const ord = store.data.orders.find(o => o.id === id);
    if (ord) {
      ord.status = status;
      ord.updated_at = new Date().toISOString();
      store.save();
      return { rows: [ord], rowCount: 1 };
    }
    return { rows: [], rowCount: 0 };
  }

  // 7. ORDER ITEMS
  if (upper.startsWith('SELECT * FROM ORDER_ITEMS WHERE ORDER_ID = $1')) {
    const orderId = Number(params[0]);
    const rows = store.data.order_items.filter(i => i.order_id === orderId);
    return { rows, rowCount: rows.length };
  }

  if (upper.startsWith('INSERT INTO ORDER_ITEMS')) {
    const id = store.getNextId('order_items');
    // $1=order_id, $2=dish_id, $3=dish_name, $4=unit_price, $5=quantity, $6=total_price, $7=notes, $8=kot_number, $9=item_status
    const newItem = {
      id,
      order_id: Number(params[0]),
      dish_id: params[1] ? Number(params[1]) : null,
      dish_name: params[2],
      unit_price: Number(params[3]),
      quantity: Number(params[4]),
      total_price: Number(params[5]),
      notes: params[6] || '',
      kot_number: Number(params[7] || 1),
      item_status: params[8] || 'SERVED',
      created_at: new Date().toISOString()
    };
    store.data.order_items.push(newItem);
    store.save();
    return { rows: [newItem], rowCount: 1 };
  }

  if (upper.startsWith('DELETE FROM ORDER_ITEMS WHERE ID = $1')) {
    const id = Number(params[0]);
    store.data.order_items = store.data.order_items.filter(i => i.id !== id);
    store.save();
    return { rows: [], rowCount: 1 };
  }

  if (upper.startsWith('DELETE FROM ORDER_ITEMS WHERE ORDER_ID = $1')) {
    const orderId = Number(params[0]);
    store.data.order_items = store.data.order_items.filter(i => i.order_id !== orderId);
    store.save();
    return { rows: [], rowCount: 1 };
  }

  // 8. BILLS
  if (upper.startsWith('INSERT INTO BILLS')) {
    const id = store.getNextId('bills');
    // $1=bill_number, $2=order_id, $3=table_id, $4=subtotal, $5=discount, $6=cgst, $7=sgst, $8=grand_total, $9=payment_method, $10=payment_status, $11=cash_tendered, $12=change_returned, $13=transaction_ref, $14=cashier_name
    const newBill = {
      id,
      bill_number: params[0],
      order_id: Number(params[1]),
      table_id: params[2] ? Number(params[2]) : null,
      subtotal: Number(params[3]),
      discount: Number(params[4] || 0),
      cgst: Number(params[5] || 0),
      sgst: Number(params[6] || 0),
      grand_total: Number(params[7]),
      payment_method: params[8] || 'CASH',
      payment_status: params[9] || 'PAID',
      cash_tendered: Number(params[10] || 0),
      change_returned: Number(params[11] || 0),
      transaction_ref: params[12] || '',
      cashier_name: params[13] || 'Admin',
      paid_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    store.data.bills.push(newBill);
    store.save();
    return { rows: [newBill], rowCount: 1 };
  }

  if (upper.startsWith('SELECT * FROM BILLS WHERE BILL_NUMBER = $1')) {
    const bill = store.data.bills.find(b => b.bill_number === params[0]);
    return { rows: bill ? [bill] : [], rowCount: bill ? 1 : 0 };
  }

  if (upper.startsWith('SELECT * FROM BILLS WHERE ORDER_ID = $1')) {
    const bill = store.data.bills.find(b => b.order_id === Number(params[0]));
    return { rows: bill ? [bill] : [], rowCount: bill ? 1 : 0 };
  }

  if (upper.startsWith('SELECT * FROM BILLS ORDER BY CREATED_AT DESC') || upper.startsWith('SELECT * FROM BILLS')) {
    const rows = [...store.data.bills].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return { rows, rowCount: rows.length };
  }

  // DEFAULT / UNMATCHED: return empty
  console.log('Local store executed fallback for query:', cleanSql);
  return { rows: [], rowCount: 0 };
}

export { initDatabase, localStore };
export default { query, initDatabase };
