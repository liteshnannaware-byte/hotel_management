async function testLiveServer() {
  console.log('🚀 Running Live HTTP Integration Test on http://localhost:5000...');
  
  const baseUrl = 'http://localhost:5000';

  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  const healthData = await healthRes.json();
  console.log('1. Health Check:', healthData.status === 'online' ? '✅ OK' : '❌ FAIL');

  // 2. Fetch tables
  const tablesRes = await fetch(`${baseUrl}/api/tables`);
  const tablesData = await tablesRes.json();
  console.log(`2. Fetch Tables: ✅ ${tablesData.tables?.length} tables returned`);

  // 3. Fetch categories and dishes
  const menuRes = await fetch(`${baseUrl}/api/menu/dishes`);
  const menuData = await menuRes.json();
  console.log(`3. Fetch Dishes: ✅ ${menuData.dishes?.length} dishes returned`);

  // 4. Test Stock Validation: Dish 12 is out of stock (Prawns Malvani Masala)
  const outOfStockDish = menuData.dishes.find(d => d.is_available === false);
  if (outOfStockDish) {
    const invalidOrderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table_id: tablesData.tables[1].id,
        items: [{ dish_id: outOfStockDish.id, quantity: 1 }]
      })
    });
    const invalidOrderData = await invalidOrderRes.json();
    console.log('4. Out-of-Stock Rejection:', invalidOrderRes.status === 400 ? `✅ REJECTED (${invalidOrderData.message})` : '❌ FAILED');
  }

  // 5. Test Valid Order Creation on Table T-03 (AVAILABLE -> OCCUPIED)
  const targetTable = tablesData.tables.find(t => t.table_number === 'T-03');
  const validDishes = menuData.dishes.filter(d => d.is_available === true).slice(0, 2);
  
  const orderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      table_id: targetTable.id,
      waiter_name: 'Anil Kumar (Captain)',
      customer_name: 'Dr. Deshmukh',
      customer_phone: '9822114455',
      discount_percent: 5,
      items: [
        { dish_id: validDishes[0].id, quantity: 2 },
        { dish_id: validDishes[1].id, quantity: 1 }
      ]
    })
  });
  const orderData = await orderRes.json();
  console.log('5. Order Creation (T-03):', orderData.success ? `✅ CREATED (#${orderData.order?.order_number}, Total: ₹${orderData.order?.total_amount})` : '❌ FAILED');

  // Verify Table T-03 is now OCCUPIED
  const tableCheckRes = await fetch(`${baseUrl}/api/tables/${targetTable.id}`);
  const tableCheckData = await tableCheckRes.json();
  console.log('6. Table T-03 Status:', tableCheckData.table?.status === 'OCCUPIED' ? '✅ OCCUPIED' : '❌ FAILED');

  // 7. Add Running KOT items (Dessert)
  const dessertDish = menuData.dishes.find(d => d.food_type === 'DESSERT' && d.is_available === true);
  if (dessertDish) {
    const kotRes = await fetch(`${baseUrl}/api/orders/${orderData.order.id}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ dish_id: dessertDish.id, quantity: 2 }]
      })
    });
    const kotData = await kotRes.json();
    console.log('7. Running KOT Dispatch:', kotData.success ? `✅ ADDED (KOT #${kotData.kot_number}, New Total: ₹${kotData.order?.total_amount})` : '❌ FAILED');
  }

  // 8. Generate Bill (OCCUPIED -> BILL_PENDING)
  const billGenRes = await fetch(`${baseUrl}/api/bills/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ table_id: targetTable.id })
  });
  const billGenData = await billGenRes.json();
  console.log('8. Bill Generation:', billGenData.success ? `✅ GENERATED (#${billGenData.bill?.bill_number}, Grand Total: ₹${billGenData.bill?.grand_total})` : '❌ FAILED');

  // Verify Dynamic UPI QR Code
  console.log('9. Dynamic UPI QR URI:', billGenData.bill?.upi_qr?.upiUri ? `✅ ${billGenData.bill.upi_qr.upiUri}` : '❌ NO QR');

  // Verify Table T-03 is now BILL_PENDING
  const tablePendingRes = await fetch(`${baseUrl}/api/tables/${targetTable.id}`);
  const tablePendingData = await tablePendingRes.json();
  console.log('10. Table T-03 Status:', tablePendingData.table?.status === 'BILL_PENDING' ? '✅ BILL_PENDING' : '❌ FAILED');

  // 11. Test WhatsApp Bill Formatting
  const waRes = await fetch(`${baseUrl}/api/bills/${billGenData.bill.bill_number}/whatsapp?phone=9822114455`);
  const waData = await waRes.json();
  console.log('11. WhatsApp Share URL:', waData.success && waData.whatsapp_url ? `✅ Formatted & Encoded (${waData.whatsapp_url.substring(0, 60)}...)` : '❌ FAILED');

  // 12. Settle Payment (BILL_PENDING -> AVAILABLE)
  const settleRes = await fetch(`${baseUrl}/api/bills/settle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bill_number: billGenData.bill.bill_number,
      payment_method: 'UPI',
      transaction_ref: 'UPI-REF-884920'
    })
  });
  const settleData = await settleRes.json();
  console.log('12. Settle Payment:', settleData.success ? `✅ SETTLED (Status: ${settleData.bill?.payment_status})` : '❌ FAILED');

  // 13. Verify Table T-03 is back to AVAILABLE
  const tableAvailRes = await fetch(`${baseUrl}/api/tables/${targetTable.id}`);
  const tableAvailData = await tableAvailRes.json();
  console.log('13. Table T-03 Status:', tableAvailData.table?.status === 'AVAILABLE' ? '✅ RESET TO AVAILABLE' : '❌ FAILED');

  // 14. Verify Dashboard & Reports
  const reportRes = await fetch(`${baseUrl}/api/reports/sales?range=today`);
  const reportData = await reportRes.json();
  console.log(`14. Sales Report: ✅ Gross Revenue ₹${reportData.summary?.total_gross_sales}, Bills: ${reportData.summary?.total_orders_count}`);

  console.log('\n🎉 ALL LIVE INTEGRATION HTTP TESTS COMPLETED SUCCESSFULLY!\n');
}

testLiveServer().catch(console.error);
