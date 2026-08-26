import express from 'express';
import { query, localStore } from '../config/database.js';
import { generateOrderNumber } from '../utils/invoiceGenerator.js';

const router = express.Router();

// Helper to recalculate order totals
function calculateOrderTotals(orderId, discountInput = null) {
  const items = localStore.data.order_items.filter(i => i.order_id === orderId && i.item_status !== 'CANCELLED');
  const subtotal = items.reduce((sum, item) => sum + Number(item.total_price || 0), 0);

  const order = localStore.data.orders.find(o => o.id === orderId);
  if (!order) return null;

  let discountPercent = discountInput?.discount_percent !== undefined ? Number(discountInput.discount_percent) : (order.discount_percent || 0);
  let discountAmount = discountInput?.discount_amount !== undefined ? Number(discountInput.discount_amount) : (order.discount_amount || 0);
  let discountReason = discountInput?.discount_reason !== undefined ? discountInput.discount_reason : (order.discount_reason || '');

  // If percent specified, calculate amount
  if (discountPercent > 0) {
    discountAmount = Math.min(subtotal, (subtotal * discountPercent) / 100);
  } else if (discountAmount > 0) {
    discountAmount = Math.min(subtotal, discountAmount);
    discountPercent = subtotal > 0 ? (discountAmount / subtotal) * 100 : 0;
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxRate = 5.0; // 5% GST (2.5% CGST + 2.5% SGST)
  const cgstAmount = Math.round((taxableAmount * 0.025) * 100) / 100;
  const sgstAmount = Math.round((taxableAmount * 0.025) * 100) / 100;
  const taxAmount = cgstAmount + sgstAmount;
  const totalAmount = Math.round(taxableAmount + taxAmount);

  order.subtotal = subtotal;
  order.discount_percent = discountPercent;
  order.discount_amount = discountAmount;
  order.discount_reason = discountReason;
  order.tax_amount = taxAmount;
  order.cgst_amount = cgstAmount;
  order.sgst_amount = sgstAmount;
  order.total_amount = totalAmount;
  order.updated_at = new Date().toISOString();

  localStore.save();
  return order;
}

// GET all active orders
router.get('/active', async (req, res) => {
  try {
    const activeOrders = localStore.data.orders.filter(o => o.status === 'ACTIVE' || o.status === 'BILL_PENDING');
    const enriched = activeOrders.map(order => {
      const table = localStore.data.tables.find(t => t.id === order.table_id);
      const items = localStore.data.order_items.filter(i => i.order_id === order.id);
      return {
        ...order,
        table_number: table ? table.table_number : 'N/A',
        table_section: table ? table.section : 'N/A',
        items
      };
    });
    res.json({ success: true, orders: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single order by ID
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const order = localStore.data.orders.find(o => o.id === id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const table = localStore.data.tables.find(t => t.id === order.table_id);
    const items = localStore.data.order_items.filter(i => i.order_id === order.id);

    res.json({
      success: true,
      order: {
        ...order,
        table_number: table ? table.table_number : 'N/A',
        table_name: table ? table.name : 'N/A',
        items
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Create New Order (Starts table dining, verifies stock, freezes item prices)
router.post('/', async (req, res) => {
  const {
    table_id,
    waiter_name = 'Staff',
    customer_name = '',
    customer_phone = '',
    items = [],
    notes = '',
    discount_percent = 0,
    discount_amount = 0,
    discount_reason = ''
  } = req.body;

  if (!table_id) {
    return res.status(400).json({ success: false, message: 'Table ID is required to place an order' });
  }
  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Order must contain at least one dish' });
  }

  try {
    const table = localStore.data.tables.find(t => t.id === Number(table_id));
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    // 1. STOCK VALIDATION: Out-of-stock items cannot be ordered!
    for (const item of items) {
      const dish = localStore.data.dishes.find(d => d.id === Number(item.dish_id));
      if (!dish) {
        return res.status(400).json({ success: false, message: `Dish with ID ${item.dish_id} not found in menu` });
      }
      if (dish.is_available === false) {
        return res.status(400).json({
          success: false,
          message: `Dish "${dish.name}" is currently OUT OF STOCK and cannot be ordered!`
        });
      }
      if (!item.quantity || Number(item.quantity) <= 0) {
        return res.status(400).json({ success: false, message: `Invalid quantity for ${dish.name}` });
      }
    }

    // 2. Create Order Record
    const orderNumber = generateOrderNumber();
    const orderId = localStore.getNextId('orders');

    const newOrder = {
      id: orderId,
      order_number: orderNumber,
      table_id: table.id,
      status: 'ACTIVE',
      waiter_name: waiter_name || 'Staff',
      customer_name: customer_name.trim(),
      customer_phone: customer_phone.trim(),
      subtotal: 0,
      discount_amount: Number(discount_amount || 0),
      discount_percent: Number(discount_percent || 0),
      discount_reason: discount_reason || '',
      tax_amount: 0,
      cgst_amount: 0,
      sgst_amount: 0,
      total_amount: 0,
      notes: notes || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    localStore.data.orders.push(newOrder);

    // 3. Create Order Items (Freeze snapshot price from dish table)
    for (const item of items) {
      const dish = localStore.data.dishes.find(d => d.id === Number(item.dish_id));
      const unitPrice = Number(dish.price); // Snapshot current price!
      const qty = Number(item.quantity);
      const totalPrice = unitPrice * qty;
      const itemId = localStore.getNextId('order_items');

      localStore.data.order_items.push({
        id: itemId,
        order_id: orderId,
        dish_id: dish.id,
        dish_name: dish.name,
        unit_price: unitPrice,
        quantity: qty,
        total_price: totalPrice,
        notes: item.notes || '',
        kot_number: 1,
        item_status: 'SERVED',
        created_at: new Date().toISOString()
      });
    }

    // 4. Update Table Status: AVAILABLE -> OCCUPIED
    table.status = 'OCCUPIED';
    table.current_order_id = orderId;

    // 5. Calculate Totals & Save
    const calculatedOrder = calculateOrderTotals(orderId, { discount_percent, discount_amount, discount_reason });

    localStore.save();

    const orderItems = localStore.data.order_items.filter(i => i.order_id === orderId);

    res.status(201).json({
      success: true,
      message: `Order #${orderNumber} created for Table ${table.table_number}. Table is now OCCUPIED.`,
      order: {
        ...calculatedOrder,
        table_number: table.table_number,
        items: orderItems
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Add items to running order (KOT 2, KOT 3, etc.)
router.post('/:id/items', async (req, res) => {
  const orderId = Number(req.params.id);
  const { items = [], waiter_name } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Must provide items to add' });
  }

  try {
    const order = localStore.data.orders.find(o => o.id === orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.status === 'COMPLETED' || order.status === 'CANCELLED') {
      return res.status(400).json({ success: false, message: `Cannot add items: Order is already ${order.status}` });
    }

    // Determine highest existing KOT number
    const existingItems = localStore.data.order_items.filter(i => i.order_id === orderId);
    const maxKot = existingItems.reduce((max, i) => Math.max(max, i.kot_number || 1), 1);
    const nextKotNumber = maxKot + 1;

    // Verify stock for all items
    for (const item of items) {
      const dish = localStore.data.dishes.find(d => d.id === Number(item.dish_id));
      if (!dish) {
        return res.status(400).json({ success: false, message: `Dish with ID ${item.dish_id} not found` });
      }
      if (dish.is_available === false) {
        return res.status(400).json({
          success: false,
          message: `Dish "${dish.name}" is OUT OF STOCK and cannot be ordered!`
        });
      }
    }

    // Insert new order items with snapshot price
    for (const item of items) {
      const dish = localStore.data.dishes.find(d => d.id === Number(item.dish_id));
      const unitPrice = Number(dish.price); // Price snapshot
      const qty = Number(item.quantity || 1);
      const totalPrice = unitPrice * qty;
      const itemId = localStore.getNextId('order_items');

      localStore.data.order_items.push({
        id: itemId,
        order_id: orderId,
        dish_id: dish.id,
        dish_name: dish.name,
        unit_price: unitPrice,
        quantity: qty,
        total_price: totalPrice,
        notes: item.notes || '',
        kot_number: nextKotNumber,
        item_status: 'SERVED',
        created_at: new Date().toISOString()
      });
    }

    if (waiter_name) {
      order.waiter_name = waiter_name;
    }

    // If order was in BILL_PENDING and customer orders more, revert to OCCUPIED
    if (order.status === 'BILL_PENDING') {
      order.status = 'ACTIVE';
      const table = localStore.data.tables.find(t => t.id === order.table_id);
      if (table) table.status = 'OCCUPIED';
    }

    const calculatedOrder = calculateOrderTotals(orderId);
    localStore.save();

    const allItems = localStore.data.order_items.filter(i => i.order_id === orderId);

    res.json({
      success: true,
      message: `Added ${items.length} items to KOT #${nextKotNumber}`,
      kot_number: nextKotNumber,
      order: {
        ...calculatedOrder,
        items: allItems
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH: Update Order (Discounts, notes, customer name)
router.patch('/:id', async (req, res) => {
  const orderId = Number(req.params.id);
  const { discount_percent, discount_amount, discount_reason, notes, customer_name, customer_phone } = req.body;

  try {
    const order = localStore.data.orders.find(o => o.id === orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (customer_name !== undefined) order.customer_name = customer_name.trim();
    if (customer_phone !== undefined) order.customer_phone = customer_phone.trim();
    if (notes !== undefined) order.notes = notes;

    const updated = calculateOrderTotals(orderId, { discount_percent, discount_amount, discount_reason });
    localStore.save();

    res.json({ success: true, order: updated, message: 'Order updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE: Remove item from order
router.delete('/:orderId/items/:itemId', async (req, res) => {
  const orderId = Number(req.params.orderId);
  const itemId = Number(req.params.itemId);

  try {
    const itemIndex = localStore.data.order_items.findIndex(i => i.id === itemId && i.order_id === orderId);
    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: 'Order item not found' });
    }

    localStore.data.order_items.splice(itemIndex, 1);
    const updatedOrder = calculateOrderTotals(orderId);
    localStore.save();

    res.json({ success: true, order: updatedOrder, message: 'Item removed from order' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
