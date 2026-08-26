import { localStore } from '../config/database.js';

export function generateBillNumber() {
  const today = new Date();
  const dateStr = today.getFullYear().toString() +
    String(today.getMonth() + 1).padStart(2, '0') +
    String(today.getDate()).padStart(2, '0');

  // Count existing bills today
  const existingBills = localStore.data.bills || [];
  const todayBills = existingBills.filter(b => b.bill_number && b.bill_number.includes(dateStr));
  const seq = String(todayBills.length + 1).padStart(4, '0');
  
  return `SKR-${dateStr}-${seq}`;
}

export function generateOrderNumber() {
  const existingOrders = localStore.data.orders || [];
  const seq = String(existingOrders.length + 1).padStart(4, '0');
  return `ORD-${seq}`;
}
