import express from 'express';
import { query } from '../config/database.js';

const router = express.Router();

// Get available users / quick switch list
router.get('/users', async (req, res) => {
  try {
    const result = await query('SELECT * FROM users');
    const safeUsers = (result.rows || []).map(u => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      is_active: u.is_active
    }));
    res.json({ success: true, users: safeUsers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Login or Switch Role with PIN
router.post('/login', async (req, res) => {
  const { username, pin } = req.body;
  try {
    const result = await query('SELECT * FROM users WHERE username = $1', [username]);
    if (!result.rows || result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid username or user not found' });
    }

    const user = result.rows[0];
    if (user.pin !== String(pin)) {
      return res.status(401).json({ success: false, message: 'Incorrect security PIN' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      },
      message: `Welcome back, ${user.name} (${user.role})`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Verify Admin PIN for sensitive tasks (e.g. price change, discount > 20%)
router.post('/verify-pin', async (req, res) => {
  const { pin, requiredRole = 'ADMIN' } = req.body;
  try {
    const result = await query('SELECT * FROM users WHERE pin = $1', [pin]);
    const validUser = (result.rows || []).find(u => requiredRole === 'ADMIN' ? u.role === 'ADMIN' : true);
    
    if (validUser) {
      return res.json({ success: true, verified: true, user: { name: validUser.name, role: validUser.role } });
    }
    return res.status(403).json({ success: false, verified: false, message: 'Invalid PIN or unauthorized role' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
