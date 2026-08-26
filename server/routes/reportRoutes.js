import express from 'express';
import { localStore } from '../config/database.js';

const router = express.Router();

router.get('/sales', async (req, res) => {
  try {
    const { range = 'today', start_date, end_date, payment_method } = req.query;

    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();

    if (range === 'today') {
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else if (range === 'yesterday') {
      startDate.setDate(now.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      endDate.setDate(now.getDate() - 1);
      endDate.setHours(23, 59, 59, 999);
    } else if (range === '7days') {
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else if (range === '30days' || range === 'month') {
      startDate.setDate(now.getDate() - 29);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else if (range === 'custom' && start_date && end_date) {
      startDate = new Date(start_date);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(end_date);
      endDate.setHours(23, 59, 59, 999);
    } else {
      // Default: All time
      startDate = new Date(2020, 0, 1);
    }

    let bills = (localStore.data.bills || []).filter(b => {
      const bDate = new Date(b.created_at);
      const inRange = bDate >= startDate && bDate <= endDate;
      const isPaid = b.payment_status === 'PAID';
      const methodMatch = !payment_method || payment_method === 'all' || b.payment_method === payment_method;
      return inRange && isPaid && methodMatch;
    });

    const totalGrossSales = bills.reduce((sum, b) => sum + Number(b.grand_total || 0), 0);
    const totalSubtotal = bills.reduce((sum, b) => sum + Number(b.subtotal || 0), 0);
    const totalDiscount = bills.reduce((sum, b) => sum + Number(b.discount || 0), 0);
    const totalCgst = bills.reduce((sum, b) => sum + Number(b.cgst || 0), 0);
    const totalSgst = bills.reduce((sum, b) => sum + Number(b.sgst || 0), 0);
    const totalTax = totalCgst + totalSgst;
    const totalOrdersCount = bills.length;
    const avgBillValue = totalOrdersCount > 0 ? Math.round(totalGrossSales / totalOrdersCount) : 0;

    // Payment Mode Breakdown
    const paymentBreakdown = {
      CASH: { amount: 0, count: 0 },
      UPI: { amount: 0, count: 0 },
      CARD: { amount: 0, count: 0 },
      SPLIT: { amount: 0, count: 0 }
    };

    bills.forEach(b => {
      const method = b.payment_method || 'CASH';
      if (paymentBreakdown[method]) {
        paymentBreakdown[method].amount += Number(b.grand_total || 0);
        paymentBreakdown[method].count += 1;
      }
    });

    // Top Selling Dishes in this range
    const billOrderIds = new Set(bills.map(b => b.order_id));
    const itemMap = {};

    (localStore.data.order_items || []).forEach(item => {
      if (billOrderIds.has(item.order_id) && item.item_status !== 'CANCELLED') {
        if (!itemMap[item.dish_name]) {
          itemMap[item.dish_name] = {
            name: item.dish_name,
            dish_id: item.dish_id,
            quantity: 0,
            revenue: 0,
            unit_price: item.unit_price
          };
        }
        itemMap[item.dish_name].quantity += Number(item.quantity || 1);
        itemMap[item.dish_name].revenue += Number(item.total_price || 0);
      }
    });

    const topDishes = Object.values(itemMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Enriched bill list for detailed table
    const tableLookup = {};
    (localStore.data.tables || []).forEach(t => { tableLookup[t.id] = t.table_number; });

    const billDetails = bills.map(b => ({
      ...b,
      table_number: b.table_id ? tableLookup[b.table_id] || 'Direct' : 'Direct'
    }));

    res.json({
      success: true,
      range,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      summary: {
        total_gross_sales: totalGrossSales,
        total_subtotal: totalSubtotal,
        total_discount: totalDiscount,
        total_cgst: totalCgst,
        total_sgst: totalSgst,
        total_tax: totalTax,
        total_orders_count: totalOrdersCount,
        avg_bill_value: avgBillValue
      },
      payment_breakdown: paymentBreakdown,
      top_dishes: topDishes,
      bills: billDetails
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
