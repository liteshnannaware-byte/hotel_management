import express from 'express';
import { query, localStore } from '../config/database.js';

const router = express.Router();

// ================= CATEGORIES =================

// GET all categories
router.get('/categories', async (req, res) => {
  try {
    const result = await query('SELECT * FROM categories ORDER BY display_order ASC');
    res.json({ success: true, categories: result.rows || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE Category
router.post('/categories', async (req, res) => {
  const { name, description, icon = 'Utensils', display_order = 0, is_active = true } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Category name is required' });
  }
  const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
  try {
    const result = await query(
      'INSERT INTO categories (name, slug, description, icon, display_order, is_active) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [name.trim(), slug, description || '', icon, Number(display_order), Boolean(is_active)]
    );
    res.status(201).json({ success: true, category: result.rows[0], message: 'Category created successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE Category
router.put('/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, description, icon = 'Utensils', display_order = 0, is_active = true } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Category name is required' });
  }
  const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
  try {
    const result = await query(
      'UPDATE categories SET name = $1, slug = $2, description = $3, icon = $4, display_order = $5, is_active = $6 WHERE id = $7 RETURNING *',
      [name.trim(), slug, description || '', icon, Number(display_order), Boolean(is_active), id]
    );
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.json({ success: true, category: result.rows[0], message: 'Category updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE Category
router.delete('/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    // Check if category has dishes
    const dishes = localStore.data.dishes.filter(d => d.category_id === id);
    if (dishes.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category: contains ${dishes.length} dishes. Move or delete dishes first.`
      });
    }
    await query('DELETE FROM categories WHERE id = $1', [id]);
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ================= DISHES =================

// GET all dishes (with category name)
router.get('/dishes', async (req, res) => {
  try {
    const { category_id, food_type, available_only } = req.query;
    const result = await query('SELECT d.*, c.name as category_name FROM dishes d LEFT JOIN categories c ON d.category_id = c.id');
    let dishes = result.rows || [];

    if (category_id && category_id !== 'all') {
      dishes = dishes.filter(d => String(d.category_id) === String(category_id));
    }
    if (food_type && food_type !== 'all') {
      dishes = dishes.filter(d => d.food_type === food_type);
    }
    if (available_only === 'true') {
      dishes = dishes.filter(d => d.is_available === true);
    }

    res.json({ success: true, dishes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single dish
router.get('/dishes/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const result = await query('SELECT * FROM dishes WHERE id = $1', [id]);
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Dish not found' });
    }
    res.json({ success: true, dish: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE new dish
router.post('/dishes', async (req, res) => {
  const {
    category_id,
    name,
    description = '',
    price,
    food_type = 'VEG',
    is_available = true,
    prep_time = 15,
    image_url = '',
    is_special = false
  } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Dish name is required' });
  }
  if (price === undefined || isNaN(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ success: false, message: 'Valid price (₹) is required' });
  }

  try {
    const result = await query(
      'INSERT INTO dishes (category_id, name, description, price, food_type, is_available, prep_time, image_url, is_special) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
      [
        Number(category_id || 1),
        name.trim(),
        description.trim(),
        Number(price),
        food_type,
        Boolean(is_available),
        Number(prep_time || 15),
        image_url.trim(),
        Boolean(is_special)
      ]
    );
    res.status(201).json({ success: true, dish: result.rows[0], message: `Dish "${name}" added to menu!` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE dish details
router.put('/dishes/:id', async (req, res) => {
  const id = Number(req.params.id);
  const {
    category_id,
    name,
    description = '',
    price,
    food_type = 'VEG',
    is_available = true,
    prep_time = 15,
    image_url = '',
    is_special = false
  } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Dish name is required' });
  }
  if (price === undefined || isNaN(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ success: false, message: 'Valid price (₹) is required' });
  }

  try {
    const result = await query(
      'UPDATE dishes SET category_id = $1, name = $2, description = $3, price = $4, food_type = $5, is_available = $6, prep_time = $7, image_url = $8, is_special = $9 WHERE id = $10 RETURNING *',
      [
        Number(category_id || 1),
        name.trim(),
        description.trim(),
        Number(price),
        food_type,
        Boolean(is_available),
        Number(prep_time || 15),
        image_url.trim(),
        Boolean(is_special),
        id
      ]
    );

    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Dish not found' });
    }

    res.json({
      success: true,
      dish: result.rows[0],
      message: `Dish "${name}" updated successfully. Note: Price update will only apply to future orders.`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH dish price specifically (Historical Price Integrity Rule)
router.patch('/dishes/:id/price', async (req, res) => {
  const id = Number(req.params.id);
  const { price } = req.body;

  if (price === undefined || isNaN(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ success: false, message: 'Valid price (₹) is required' });
  }

  try {
    const result = await query('UPDATE dishes SET price = $1 WHERE id = $2 RETURNING *', [Number(price), id]);
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Dish not found' });
    }

    res.json({
      success: true,
      dish: result.rows[0],
      message: `Price updated to ₹${Number(price).toFixed(2)}. Existing active orders and past bills remain unchanged.`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH dish stock toggle (Available vs Out of Stock)
router.patch('/dishes/:id/stock', async (req, res) => {
  const id = Number(req.params.id);
  const { is_available } = req.body;

  if (is_available === undefined) {
    return res.status(400).json({ success: false, message: 'is_available (boolean) is required' });
  }

  try {
    const result = await query('UPDATE dishes SET is_available = $1 WHERE id = $2 RETURNING *', [Boolean(is_available), id]);
    if (!result.rows || result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Dish not found' });
    }

    const updatedDish = result.rows[0];
    const statusText = updatedDish.is_available ? 'In Stock (Available)' : 'Out of Stock (Disabled in POS)';

    res.json({
      success: true,
      dish: updatedDish,
      message: `"${updatedDish.name}" is now marked as ${statusText}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE dish
router.delete('/dishes/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    await query('DELETE FROM dishes WHERE id = $1', [id]);
    res.json({ success: true, message: 'Dish deleted successfully from menu' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
