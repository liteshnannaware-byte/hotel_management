import express from 'express';
import { query, localStore } from '../config/database.js';

const router = express.Router();

// GET all tables with live active order details
router.get('/', async (req, res) => {
  try {
    const tablesRes = await query('SELECT * FROM tables ORDER BY table_number');
    const tables = tablesRes.rows || [];

    const enriched = tables.map(table => {
      let activeOrder = null;
      let itemsCount = 0;
      let runningTotal = 0;
      let orderTime = null;
      let waiter = null;
      let customer = null;

      if (table.current_order_id) {
        const order = localStore.data.orders.find(o => o.id === table.current_order_id);
        if (order && (order.status === 'ACTIVE' || order.status === 'BILL_PENDING')) {
          activeOrder = order;
          const items = localStore.data.order_items.filter(i => i.order_id === order.id);
          itemsCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
          runningTotal = order.total_amount || order.subtotal || 0;
          orderTime = order.created_at;
          waiter = order.waiter_name;
          customer = order.customer_name;
        }
      }

      return {
        ...table,
        active_order: activeOrder,
        items_count: itemsCount,
        running_total: runningTotal,
        order_time: orderTime,
        waiter_name: waiter,
        customer_name: customer
      };
    });

    res.json({ success: true, tables: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single table by ID with full order and items
router.get('/:id', async (req, res) => {
  const tableId = Number(req.params.id);
  try {
    const tableRes = await query('SELECT * FROM tables WHERE id = $1', [tableId]);
    if (!tableRes.rows || tableRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }
    const table = tableRes.rows[0];

    let activeOrder = null;
    let orderItems = [];

    if (table.current_order_id) {
      const order = localStore.data.orders.find(o => o.id === table.current_order_id);
      if (order) {
        orderItems = localStore.data.order_items.filter(i => i.order_id === order.id);
        activeOrder = {
          ...order,
          items: orderItems
        };
      }
    }

    res.json({
      success: true,
      table: {
        ...table,
        active_order: activeOrder,
        order_items: orderItems
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH table status (AVAILABLE, OCCUPIED, BILL_PENDING)
router.patch('/:id/status', async (req, res) => {
  const tableId = Number(req.params.id);
  const { status } = req.body;

  const validStatuses = ['AVAILABLE', 'OCCUPIED', 'BILL_PENDING'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
  }

  try {
    const result = await query('UPDATE tables SET status = $1 WHERE id = $2', [status, tableId]);
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }
    res.json({ success: true, table: result.rows[0], message: `Table status updated to ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Clear table manually (resets to AVAILABLE)
router.post('/:id/clear', async (req, res) => {
  const tableId = Number(req.params.id);
  try {
    const tbl = localStore.data.tables.find(t => t.id === tableId);
    if (!tbl) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    // Cancel or complete active order if any
    if (tbl.current_order_id) {
      const ord = localStore.data.orders.find(o => o.id === tbl.current_order_id);
      if (ord && ord.status !== 'COMPLETED') {
        ord.status = 'CANCELLED';
        ord.updated_at = new Date().toISOString();
      }
    }

    tbl.status = 'AVAILABLE';
    tbl.current_order_id = null;
    localStore.save();

    res.json({ success: true, table: tbl, message: `Table ${tbl.table_number} cleared and is now AVAILABLE` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Transfer order from one table to another
router.post('/:id/transfer', async (req, res) => {
  const sourceTableId = Number(req.params.id);
  const { targetTableId } = req.body;

  try {
    const sourceTable = localStore.data.tables.find(t => t.id === sourceTableId);
    const targetTable = localStore.data.tables.find(t => t.id === Number(targetTableId));

    if (!sourceTable || !targetTable) {
      return res.status(404).json({ success: false, message: 'Source or target table not found' });
    }

    if (targetTable.status !== 'AVAILABLE') {
      return res.status(400).json({ success: false, message: `Target table ${targetTable.table_number} is not available (${targetTable.status})` });
    }

    if (!sourceTable.current_order_id) {
      return res.status(400).json({ success: false, message: `Source table ${sourceTable.table_number} has no active order` });
    }

    const order = localStore.data.orders.find(o => o.id === sourceTable.current_order_id);
    if (order) {
      order.table_id = targetTable.id;
      order.notes = (order.notes || '') + ` (Transferred from ${sourceTable.table_number} to ${targetTable.table_number})`;
      order.updated_at = new Date().toISOString();
    }

    targetTable.status = sourceTable.status;
    targetTable.current_order_id = sourceTable.current_order_id;

    sourceTable.status = 'AVAILABLE';
    sourceTable.current_order_id = null;

    localStore.save();

    res.json({
      success: true,
      message: `Successfully transferred order from ${sourceTable.table_number} to ${targetTable.table_number}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
