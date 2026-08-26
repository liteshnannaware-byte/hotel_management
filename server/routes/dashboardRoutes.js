import express from 'express';
import { localStore } from '../config/database.js';

const router = express.Router();

router.get('/stats', async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];

    // Bills today
    const allBills = localStore.data.bills || [];
    const todayBills = allBills.filter(b => b.created_at && b.created_at.startsWith(todayStr) && b.payment_status === 'PAID');
    const todaySales = todayBills.reduce((sum, b) => sum + Number(b.grand_total || 0), 0);
    const totalBillsCount = todayBills.length;
    const avgOrderValue = totalBillsCount > 0 ? Math.round(todaySales / totalBillsCount) : 0;

    // Tables occupancy (30 tables)
    const tables = localStore.data.tables || [];
    const totalTables = tables.length;
    const availableTables = tables.filter(t => t.status === 'AVAILABLE').length;
    const occupiedTables = tables.filter(t => t.status === 'OCCUPIED').length;
    const billPendingTables = tables.filter(t => t.status === 'BILL_PENDING').length;
    const occupancyRate = totalTables > 0 ? Math.round(((occupiedTables + billPendingTables) / totalTables) * 100) : 0;

    // Active Orders
    const orders = localStore.data.orders || [];
    const activeOrders = orders.filter(o => o.status === 'ACTIVE' || o.status === 'BILL_PENDING');

    // Out of Stock dishes count
    const dishes = localStore.data.dishes || [];
    const outOfStockDishes = dishes.filter(d => d.is_available === false);

    // Table Groups breakdown (Tables 1-10, Tables 11-20, Tables 21-30)
    const tableRanges = [
      { label: 'Tables 1 - 10', min: 1, max: 10 },
      { label: 'Tables 11 - 20', min: 11, max: 20 },
      { label: 'Tables 21 - 30', min: 21, max: 30 }
    ];

    const rangeStats = tableRanges.map(rg => {
      const rangeTables = tables.filter(t => {
        const num = parseInt(t.table_number.replace(/\D/g, '')) || 0;
        return num >= rg.min && num <= rg.max;
      });
      const occ = rangeTables.filter(t => t.status === 'OCCUPIED' || t.status === 'BILL_PENDING').length;
      return {
        label: rg.label,
        total: rangeTables.length,
        occupied: occ,
        available: rangeTables.length - occ
      };
    });

    // Recent 6 Bills
    const recentBills = [...allBills]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 6)
      .map(b => {
        const tbl = b.table_id ? tables.find(t => t.id === b.table_id) : null;
        return {
          id: b.id,
          bill_number: b.bill_number,
          table_number: tbl ? tbl.table_number : 'Direct',
          grand_total: b.grand_total,
          payment_method: b.payment_method,
          payment_status: b.payment_status,
          ebill_sent: b.ebill_sent || false,
          created_at: b.created_at
        };
      });

    // Category Sales breakdown
    const categoryTotals = {};
    const categories = localStore.data.categories || [];
    categories.forEach(c => { categoryTotals[c.name] = 0; });

    // Aggregate from order items of paid bills
    const paidOrderIds = new Set(todayBills.map(b => b.order_id));
    const items = localStore.data.order_items || [];
    items.forEach(item => {
      if (paidOrderIds.has(item.order_id)) {
        const dish = dishes.find(d => d.id === item.dish_id);
        if (dish) {
          const cat = categories.find(c => c.id === dish.category_id);
          const catName = cat ? cat.name : 'Other';
          categoryTotals[catName] = (categoryTotals[catName] || 0) + Number(item.total_price || 0);
        }
      }
    });

    res.json({
      success: true,
      stats: {
        today_sales: todaySales,
        today_orders_count: totalBillsCount,
        active_orders_count: activeOrders.length,
        avg_order_value: avgOrderValue,
        total_tables: totalTables,
        available_tables: availableTables,
        occupied_tables: occupiedTables,
        bill_pending_tables: billPendingTables,
        occupancy_rate: occupancyRate,
        out_of_stock_count: outOfStockDishes.length,
        out_of_stock_items: outOfStockDishes.map(d => ({ id: d.id, name: d.name, price: d.price })),
        range_stats: rangeStats,
        all_tables_mini: tables.map(t => ({ id: t.id, table_number: t.table_number, name: t.name, status: t.status })),
        recent_bills: recentBills,
        category_sales: Object.entries(categoryTotals).map(([name, value]) => ({ name, value }))
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
