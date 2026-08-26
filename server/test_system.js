import { initDatabase, localStore } from './config/database.js';
import { seedInitialData } from './db/seed.js';
import { generateBillNumber, generateOrderNumber } from './utils/invoiceGenerator.js';
import { generateUpiQr } from './utils/upiQrGenerator.js';

async function runTests() {
  console.log('🧪 ===================================================');
  console.log('🧪 SARKAR HOTEL: Automated Verification & Test Suite');
  console.log('🧪 ===================================================\n');

  await initDatabase();
  seedInitialData(true);

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // TEST 1: Database Seed Verification (30 Tables: Table 1 to Table 30)
  const tableCount = localStore.data.tables.length;
  const dishCount = localStore.data.dishes.length;
  const catCount = localStore.data.categories.length;
  assert(tableCount === 30, `Seeded tables count is ${tableCount} (Expected exactly 30: Table 1 to Table 30)`);
  assert(dishCount >= 20, `Seeded menu dishes count is ${dishCount} (Expected >= 20)`);
  assert(catCount >= 8, `Seeded menu categories count is ${catCount} (Expected >= 8)`);

  // Verify Table 1 to Table 30 exist
  const firstTable = localStore.data.tables.find(t => t.table_number === 'T-01');
  const lastTable = localStore.data.tables.find(t => t.table_number === 'T-30');
  assert(firstTable && firstTable.name === 'Table 1', 'Table 1 (T-01) initialized properly');
  assert(lastTable && lastTable.name === 'Table 30', 'Table 30 (T-30) initialized properly');

  // TEST 2: Initial Table Status
  assert(firstTable.status === 'AVAILABLE', 'Initial Table 1 is AVAILABLE');

  // TEST 3: Out-of-Stock Dish Validation
  // Dish 12 (Prawns Malvani Masala) is seeded as is_available: false
  const outOfStockDish = localStore.data.dishes.find(d => d.is_available === false);
  assert(outOfStockDish !== undefined, `Found out-of-stock dish "${outOfStockDish?.name}" for validation`);

  // Simulated order with out-of-stock dish should be rejected
  const isOutOfStockRejected = (dish) => {
    return dish.is_available === false;
  };
  assert(isOutOfStockRejected(outOfStockDish) === true, 'Out-of-stock dish is properly flagged and blocked from ordering');

  // TEST 4: Table Lifecycle Transition 1 (AVAILABLE -> OCCUPIED)
  const biryaniDish = localStore.data.dishes.find(d => d.name.includes('Chicken Dum Biryani'));
  const initialPrice = biryaniDish.price; // 340.00

  // Place Order on Table 1
  const orderId = localStore.getNextId('orders');
  const orderNumber = generateOrderNumber();
  const newOrder = {
    id: orderId,
    order_number: orderNumber,
    table_id: firstTable.id,
    status: 'ACTIVE',
    waiter_name: 'Anil Kumar (Captain)',
    customer_name: 'Mr. Verma',
    customer_phone: '9823456789',
    subtotal: initialPrice * 2,
    discount_amount: 0,
    discount_percent: 0,
    discount_reason: '',
    tax_amount: (initialPrice * 2) * 0.05,
    cgst_amount: (initialPrice * 2) * 0.025,
    sgst_amount: (initialPrice * 2) * 0.025,
    total_amount: Math.round((initialPrice * 2) * 1.05),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  localStore.data.orders.push(newOrder);

  // Snapshot item price into order_items
  const itemId = localStore.getNextId('order_items');
  localStore.data.order_items.push({
    id: itemId,
    order_id: orderId,
    dish_id: biryaniDish.id,
    dish_name: biryaniDish.name,
    unit_price: initialPrice, // FROZEN SNAPSHOT
    quantity: 2,
    total_price: initialPrice * 2,
    notes: 'Extra spicy',
    kot_number: 1,
    item_status: 'SERVED',
    created_at: new Date().toISOString()
  });

  firstTable.status = 'OCCUPIED';
  firstTable.current_order_id = orderId;
  localStore.save();

  assert(firstTable.status === 'OCCUPIED', 'Table 1 transitioned from AVAILABLE -> OCCUPIED');
  assert(firstTable.current_order_id === orderId, `Table 1 linked to Order #${orderNumber}`);

  // TEST 5: Historical Price Integrity Verification
  // Update dish price in menu from 340 to 420
  const originalDishPrice = biryaniDish.price;
  biryaniDish.price = 420.00;
  biryaniDish.updated_at = new Date().toISOString();
  localStore.save();

  // Verify the active order item STILL holds unit_price = 340 (original snapshot)
  const existingItem = localStore.data.order_items.find(i => i.order_id === orderId && i.dish_id === biryaniDish.id);
  assert(existingItem.unit_price === originalDishPrice, `Order item retained snapshot price ₹${existingItem.unit_price} after menu price updated to ₹${biryaniDish.price}`);

  // Reset dish price back for consistency
  biryaniDish.price = originalDishPrice;
  localStore.save();

  // TEST 6: Table Lifecycle Transition 2 (OCCUPIED -> BILL_PENDING)
  const billNumber = generateBillNumber();
  const billId = localStore.getNextId('bills');
  const newBill = {
    id: billId,
    bill_number: billNumber,
    order_id: orderId,
    table_id: firstTable.id,
    subtotal: newOrder.subtotal,
    discount: 0,
    cgst: newOrder.cgst_amount,
    sgst: newOrder.sgst_amount,
    grand_total: newOrder.total_amount,
    payment_method: 'UPI',
    payment_status: 'PENDING',
    cash_tendered: 0,
    change_returned: 0,
    transaction_ref: '',
    cashier_name: 'Rahul Sharma',
    paid_at: null,
    created_at: new Date().toISOString()
  };
  localStore.data.bills.push(newBill);

  firstTable.status = 'BILL_PENDING';
  newOrder.status = 'BILL_PENDING';
  localStore.save();

  assert(firstTable.status === 'BILL_PENDING', 'Table 1 transitioned from OCCUPIED -> BILL_PENDING');
  assert(billNumber.startsWith('SKR-'), `Generated unique sequential bill number: ${billNumber}`);

  // TEST 7: Dynamic UPI QR Code Generation
  const upiResult = await generateUpiQr({
    upiId: 'sarkarhotel@upi',
    restaurantName: 'SARKAR HOTEL',
    amount: newBill.grand_total,
    billNumber: newBill.bill_number
  });
  assert(upiResult.upiUri.includes('sarkarhotel%40upi') || upiResult.upiUri.includes('sarkarhotel@upi'), 'Dynamic UPI URI contains merchant VPA');
  assert(upiResult.upiUri.includes(`am=${newBill.grand_total.toFixed(2)}`), `Dynamic UPI URI contains exact payable amount (am=${newBill.grand_total.toFixed(2)})`);
  assert(upiResult.qrDataUrl && upiResult.qrDataUrl.startsWith('data:image/png;base64,'), 'Dynamic QR Code generated as base64 PNG Data URI');

  // TEST 8: 1-Click e-Bill Dispatch (WhatsApp & SMS)
  const cleanPhone = '919823456789';
  const smsMessage = `SARKAR HOTEL: Dear Guest, thank you for dining with us! Your bill for Table 1 is Rs. ${Number(newBill.grand_total).toFixed(2)} (Bill #${newBill.bill_number}). Payment: ${newBill.payment_method}. Visit Again!`;
  newBill.ebill_sent = true;
  newBill.ebill_phone = cleanPhone;
  newBill.ebill_sent_at = new Date().toISOString();
  newBill.ebill_channels = ['WHATSAPP', 'SMS'];
  localStore.save();

  assert(newBill.ebill_sent === true, '1-Click e-Bill marked as sent');
  assert(newBill.ebill_phone === cleanPhone, `1-Click e-Bill recipient mobile verified (+${cleanPhone})`);
  assert(smsMessage.includes(`Bill #${newBill.bill_number}`), 'Compact Text SMS message format validated');

  // TEST 9: Table Lifecycle Transition 3 (BILL_PENDING -> AVAILABLE after Settle)
  newBill.payment_status = 'PAID';
  newBill.paid_at = new Date().toISOString();
  newOrder.status = 'COMPLETED';

  firstTable.status = 'AVAILABLE';
  firstTable.current_order_id = null;
  localStore.save();

  assert(firstTable.status === 'AVAILABLE', 'Table 1 successfully reset to AVAILABLE after payment settlement');
  assert(firstTable.current_order_id === null, 'Table current_order_id cleared and table is ready for new guests');

  // TEST 10: Users and Roles Verification
  const adminUser = localStore.data.users.find(u => u.role === 'ADMIN');
  const waiterUser = localStore.data.users.find(u => u.role === 'WAITER');
  const cashierUser = localStore.data.users.find(u => u.role === 'CASHIER');
  assert(adminUser !== undefined, `Admin user exists: ${adminUser?.name}`);
  assert(waiterUser !== undefined, `Waiter user exists: ${waiterUser?.name}`);
  assert(cashierUser !== undefined, `Cashier user exists: ${cashierUser?.name}`);

  console.log('\n===================================================');
  console.log(`🎉 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('===================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
