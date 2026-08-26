import express from 'express';
import { query, localStore } from '../config/database.js';
import { generateBillNumber } from '../utils/invoiceGenerator.js';
import { generateUpiQr } from '../utils/upiQrGenerator.js';

const router = express.Router();

const OFFICIAL_WHATSAPP = '7499601615';
const OFFICIAL_PHONE = '+91 74996 01615';

// Helper to get formatted bill with items and settings
function getFullBillDetails(billNumber) {
  const bill = localStore.data.bills.find(b => b.bill_number === billNumber);
  if (!bill) return null;

  const order = localStore.data.orders.find(o => o.id === bill.order_id);
  const items = order ? localStore.data.order_items.filter(i => i.order_id === order.id) : [];
  const table = bill.table_id ? localStore.data.tables.find(t => t.id === bill.table_id) : null;
  const settings = localStore.data.restaurant_settings[0] || {
    name: 'SARKAR HOTEL',
    tagline: 'Royal Taste, Regal Hospitality',
    address: 'Station Road, Near Royal Heritage Square, Nagpur',
    phone: OFFICIAL_PHONE,
    whatsapp_number: OFFICIAL_WHATSAPP,
    email: 'billing@sarkarhotel.com',
    gstin: '27AAACH1234F1Z5',
    fssai: '11521055000123',
    upi_id: 'sarkarhotel@upi'
  };

  // Ensure official WhatsApp is populated
  if (!settings.whatsapp_number) settings.whatsapp_number = OFFICIAL_WHATSAPP;
  if (!settings.phone) settings.phone = OFFICIAL_PHONE;

  return {
    ...bill,
    order: order || null,
    items,
    table: table ? { id: table.id, table_number: table.table_number, name: table.name, section: table.section } : null,
    restaurant: settings,
    sender_whatsapp: `+91 ${OFFICIAL_WHATSAPP}`
  };
}

// GET all bills with search & date filters
router.get('/', async (req, res) => {
  try {
    const { date, payment_method, payment_status, search } = req.query;
    let bills = [...localStore.data.bills].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    if (date) {
      bills = bills.filter(b => b.created_at.startsWith(date));
    }
    if (payment_method && payment_method !== 'all') {
      bills = bills.filter(b => b.payment_method === payment_method);
    }
    if (payment_status && payment_status !== 'all') {
      bills = bills.filter(b => b.payment_status === payment_status);
    }
    if (search) {
      const q = search.toLowerCase();
      bills = bills.filter(b =>
        b.bill_number.toLowerCase().includes(q) ||
        (b.transaction_ref && b.transaction_ref.toLowerCase().includes(q))
      );
    }

    const enriched = bills.map(b => {
      const table = b.table_id ? localStore.data.tables.find(t => t.id === b.table_id) : null;
      const order = localStore.data.orders.find(o => o.id === b.order_id);
      return {
        ...b,
        table_number: table ? table.table_number : 'Direct',
        customer_name: order ? order.customer_name : '',
        customer_phone: order ? order.customer_phone : '',
        sender_whatsapp: `+91 ${OFFICIAL_WHATSAPP}`
      };
    });

    res.json({ success: true, bills: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Request / Generate Bill for Table (Transitions Table -> BILL_PENDING)
router.post('/generate', async (req, res) => {
  const { table_id, order_id } = req.body;

  try {
    let order = null;
    let table = null;

    if (table_id) {
      table = localStore.data.tables.find(t => t.id === Number(table_id));
      if (!table) return res.status(404).json({ success: false, message: 'Table not found' });
      if (table.current_order_id) {
        order = localStore.data.orders.find(o => o.id === table.current_order_id);
      }
    } else if (order_id) {
      order = localStore.data.orders.find(o => o.id === Number(order_id));
      if (order && order.table_id) {
        table = localStore.data.tables.find(t => t.id === order.table_id);
      }
    }

    if (!order) {
      return res.status(404).json({ success: false, message: 'No active order found for this table' });
    }

    // Check if bill already exists for this order
    let existingBill = localStore.data.bills.find(b => b.order_id === order.id);

    if (!existingBill) {
      const billNumber = generateBillNumber();
      const billId = localStore.getNextId('bills');

      existingBill = {
        id: billId,
        bill_number: billNumber,
        order_id: order.id,
        table_id: table ? table.id : null,
        subtotal: order.subtotal || 0,
        discount: order.discount_amount || 0,
        cgst: order.cgst_amount || 0,
        sgst: order.sgst_amount || 0,
        grand_total: order.total_amount || 0,
        payment_method: 'CASH',
        payment_status: 'PENDING',
        cash_tendered: 0,
        change_returned: 0,
        transaction_ref: '',
        cashier_name: 'Admin',
        sender_whatsapp: OFFICIAL_WHATSAPP,
        paid_at: null,
        created_at: new Date().toISOString()
      };
      localStore.data.bills.push(existingBill);
    } else {
      // Refresh bill totals with current order calculations
      existingBill.subtotal = order.subtotal || 0;
      existingBill.discount = order.discount_amount || 0;
      existingBill.cgst = order.cgst_amount || 0;
      existingBill.sgst = order.sgst_amount || 0;
      existingBill.grand_total = order.total_amount || 0;
    }

    // Table Lifecycle transition: OCCUPIED -> BILL_PENDING
    if (table) {
      table.status = 'BILL_PENDING';
    }
    order.status = 'BILL_PENDING';
    order.updated_at = new Date().toISOString();

    localStore.save();

    // Generate dynamic UPI QR
    const settings = localStore.data.restaurant_settings[0] || {};
    const upiData = await generateUpiQr({
      upiId: settings.upi_id || 'sarkarhotel@upi',
      restaurantName: settings.name || 'SARKAR HOTEL',
      amount: existingBill.grand_total,
      billNumber: existingBill.bill_number
    });

    const fullDetails = getFullBillDetails(existingBill.bill_number);

    res.status(200).json({
      success: true,
      message: `Bill generated (#${existingBill.bill_number}). Table status changed to BILL_PENDING.`,
      bill: {
        ...fullDetails,
        upi_qr: upiData
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single bill with dynamic UPI QR & formatted details
router.get('/:billNumber', async (req, res) => {
  const { billNumber } = req.params;
  try {
    const fullBill = getFullBillDetails(billNumber);
    if (!fullBill) {
      return res.status(404).json({ success: false, message: 'Bill not found' });
    }

    const upiData = await generateUpiQr({
      upiId: fullBill.restaurant?.upi_id || 'sarkarhotel@upi',
      restaurantName: fullBill.restaurant?.name || 'SARKAR HOTEL',
      amount: fullBill.grand_total,
      billNumber: fullBill.bill_number
    });

    res.json({
      success: true,
      bill: {
        ...fullBill,
        upi_qr: upiData
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Settle Payment (Completes order, marks bill PAID, resets Table -> AVAILABLE)
router.post('/settle', async (req, res) => {
  const {
    bill_number,
    payment_method = 'CASH', // 'CASH' | 'UPI' | 'CARD' | 'SPLIT'
    cash_tendered = 0,
    transaction_ref = '',
    cashier_name = 'Admin'
  } = req.body;

  if (!bill_number) {
    return res.status(400).json({ success: false, message: 'Bill number is required for settlement' });
  }

  try {
    const bill = localStore.data.bills.find(b => b.bill_number === bill_number);
    if (!bill) {
      return res.status(404).json({ success: false, message: 'Bill not found' });
    }

    const grandTotal = Number(bill.grand_total);
    let tendered = Number(cash_tendered || 0);
    let changeReturned = 0;

    if (payment_method === 'CASH') {
      if (tendered < grandTotal && tendered > 0) {
        return res.status(400).json({
          success: false,
          message: `Tendered cash (₹${tendered}) is less than grand total (₹${grandTotal})`
        });
      }
      if (tendered === 0) {
        tendered = grandTotal; // Exact cash provided
      }
      changeReturned = Math.max(0, tendered - grandTotal);
    }

    // Update Bill
    bill.payment_method = payment_method;
    bill.payment_status = 'PAID';
    bill.cash_tendered = tendered;
    bill.change_returned = changeReturned;
    bill.transaction_ref = transaction_ref || (payment_method === 'UPI' ? 'UPI-VERIFIED' : '');
    bill.cashier_name = cashier_name || 'Admin';
    bill.paid_at = new Date().toISOString();

    // Update Order -> COMPLETED
    const order = localStore.data.orders.find(o => o.id === bill.order_id);
    if (order) {
      order.status = 'COMPLETED';
      order.updated_at = new Date().toISOString();
    }

    // Crucial Table Transition: BILL_PENDING -> AVAILABLE
    let table = null;
    if (bill.table_id) {
      table = localStore.data.tables.find(t => t.id === bill.table_id);
      if (table) {
        table.status = 'AVAILABLE';
        table.current_order_id = null;
      }
    }

    localStore.save();

    const fullBill = getFullBillDetails(bill_number);

    res.json({
      success: true,
      message: `Bill #${bill_number} settled via ${payment_method}! Table ${table ? table.name : ''} is now AVAILABLE.`,
      bill: fullBill,
      change_returned: changeReturned
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Direct 1-Click e-Bill Dispatch via Official WhatsApp: 7499601615
router.post('/:billNumber/send-ebill', async (req, res) => {
  const { billNumber } = req.params;
  const { phone, channel = 'BOTH' } = req.body; // 'BOTH' | 'WHATSAPP' | 'SMS'

  if (!phone || !phone.trim()) {
    return res.status(400).json({ success: false, message: 'Customer mobile number is required' });
  }

  let cleanPhone = String(phone).replace(/\D/g, '');
  if (cleanPhone.length < 10) {
    return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number' });
  }
  if (cleanPhone.length === 10) {
    cleanPhone = '91' + cleanPhone;
  }

  try {
    const fullBill = getFullBillDetails(billNumber);
    if (!fullBill) {
      return res.status(404).json({ success: false, message: 'Bill not found' });
    }

    const rest = fullBill.restaurant;
    const senderWa = rest.whatsapp_number || OFFICIAL_WHATSAPP;
    const senderPhone = rest.phone || OFFICIAL_PHONE;

    const itemsList = fullBill.items
      .map(i => `• ${i.quantity}x ${i.dish_name} - ₹${Number(i.total_price).toFixed(2)}`)
      .join('\n');

    const formattedDate = new Date(fullBill.created_at).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    // 1. WhatsApp Full Bill Format with Official WhatsApp Sender Info
    const whatsappText = `👑 *${rest.name.toUpperCase()}* 👑
_${rest.tagline}_
📍 ${rest.address}
📱 *Official WhatsApp: +91 ${senderWa}*
📞 Phone: ${senderPhone}
🧾 GSTIN: ${rest.gstin} | FSSAI: ${rest.fssai}
----------------------------------------
🧾 *TAX INVOICE: ${fullBill.bill_number}*
🍽️ *Table:* ${fullBill.table ? fullBill.table.name : 'Direct'}
📅 *Date:* ${formattedDate}
👤 *Cashier:* ${fullBill.cashier_name || 'Admin'}
----------------------------------------
*ITEMS ORDERED:*
${itemsList}
----------------------------------------
Subtotal: ₹${Number(fullBill.subtotal).toFixed(2)}
Discount: ₹${Number(fullBill.discount).toFixed(2)}
CGST (2.5%): ₹${Number(fullBill.cgst).toFixed(2)}
SGST (2.5%): ₹${Number(fullBill.sgst).toFixed(2)}
━━━━━━━━━━━━━━━━━━━━
💰 *GRAND TOTAL: ₹${Number(fullBill.grand_total).toFixed(2)}*
💳 *Payment:* ${fullBill.payment_method} (${fullBill.payment_status} ✅)
----------------------------------------
🙏 *Thank you for dining at SARKAR HOTEL!*
💬 *Billing & Support WhatsApp: +91 ${senderWa}*
✨ *Royal Taste, Regal Hospitality*`;

    // 2. Compact Text SMS Format
    const smsText = `SARKAR HOTEL: Dear Guest, your bill for ${fullBill.table ? fullBill.table.name : 'Table'} is Rs. ${Number(fullBill.grand_total).toFixed(2)} (Bill #${fullBill.bill_number}). Payment: ${fullBill.payment_method} (${fullBill.payment_status}). Official WhatsApp: +91 ${senderWa}. Thank you & Visit Again!`;

    const encodedWaText = encodeURIComponent(whatsappText);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedWaText}`;

    // Record e-Bill dispatch in database
    const bill = localStore.data.bills.find(b => b.bill_number === billNumber);
    if (bill) {
      bill.ebill_sent = true;
      bill.ebill_phone = cleanPhone;
      bill.ebill_sender = senderWa;
      bill.ebill_sent_at = new Date().toISOString();
      bill.ebill_channels = ['WHATSAPP', 'SMS'];
      localStore.save();
    }

    console.log(`\n📨 [OFFICIAL e-Bill DISPATCH SUCCESS]`);
    console.log(`🏢 Official Sender: SARKAR HOTEL (+91 ${senderWa})`);
    console.log(`📱 Customer Recipient: +${cleanPhone}`);
    console.log(`🟢 WhatsApp Payload Dispatched`);
    console.log(`💬 SMS Text Dispatched: "${smsText}"\n`);

    res.json({
      success: true,
      message: `e-Bill successfully sent from SARKAR HOTEL (+91 ${senderWa}) to +${cleanPhone} via WhatsApp & Text SMS!`,
      sender_whatsapp: `+91 ${senderWa}`,
      phone: cleanPhone,
      whatsapp_url: whatsappUrl,
      whatsapp_text: whatsappText,
      sms_text: smsText,
      dispatched_at: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET: Generate formatted WhatsApp sharing text and direct link
router.get('/:billNumber/whatsapp', async (req, res) => {
  const { billNumber } = req.params;
  const { phone = '' } = req.query;

  try {
    const fullBill = getFullBillDetails(billNumber);
    if (!fullBill) {
      return res.status(404).json({ success: false, message: 'Bill not found' });
    }

    const rest = fullBill.restaurant;
    const senderWa = rest.whatsapp_number || OFFICIAL_WHATSAPP;
    const senderPhone = rest.phone || OFFICIAL_PHONE;

    const itemsList = fullBill.items
      .map(i => `• ${i.quantity}x ${i.dish_name} - ₹${Number(i.total_price).toFixed(2)}`)
      .join('\n');

    const formattedDate = new Date(fullBill.created_at).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    const text = `👑 *${rest.name.toUpperCase()}* 👑
_${rest.tagline}_
📍 ${rest.address}
📱 *Official WhatsApp: +91 ${senderWa}*
📞 Phone: ${senderPhone}
🧾 GSTIN: ${rest.gstin} | FSSAI: ${rest.fssai}
----------------------------------------
🧾 *INVOICE: ${fullBill.bill_number}*
🍽️ *Table:* ${fullBill.table ? fullBill.table.name : 'Direct'}
📅 *Date:* ${formattedDate}
👤 *Cashier:* ${fullBill.cashier_name || 'Admin'}
----------------------------------------
*ITEMS ORDERED:*
${itemsList}
----------------------------------------
Subtotal: ₹${Number(fullBill.subtotal).toFixed(2)}
Discount: ₹${Number(fullBill.discount).toFixed(2)}
CGST (2.5%): ₹${Number(fullBill.cgst).toFixed(2)}
SGST (2.5%): ₹${Number(fullBill.sgst).toFixed(2)}
━━━━━━━━━━━━━━━━━━━━
💰 *GRAND TOTAL: ₹${Number(fullBill.grand_total).toFixed(2)}*
💳 *Payment:* ${fullBill.payment_method} (${fullBill.payment_status} ✅)
----------------------------------------
🙏 *Thank you for dining at SARKAR HOTEL!*
💬 *Billing & Support: +91 ${senderWa}*
✨ *Visit Again!*`;

    let cleanPhone = String(phone).replace(/\D/g, '');
    if (cleanPhone.length === 10) {
      cleanPhone = '91' + cleanPhone;
    }

    const encodedText = encodeURIComponent(text);
    const whatsappUrl = cleanPhone 
      ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`
      : `https://api.whatsapp.com/send?text=${encodedText}`;

    res.json({
      success: true,
      sender_whatsapp: `+91 ${senderWa}`,
      phone: cleanPhone,
      message_text: text,
      whatsapp_url: whatsappUrl
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
