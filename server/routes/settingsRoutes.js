import express from 'express';
import { query, localStore } from '../config/database.js';

const router = express.Router();

// GET restaurant settings
router.get('/', async (req, res) => {
  try {
    const result = await query('SELECT * FROM restaurant_settings');
    const settings = result.rows && result.rows.length > 0 ? result.rows[0] : {
      id: 1,
      name: 'SARKAR HOTEL',
      tagline: 'Royal Taste, Regal Hospitality',
      address: 'Station Road, Near Royal Heritage Square, Nagpur, Maharashtra 440001',
      phone: '+91 7499601615',
      whatsapp_number: '7499601615',
      email: 'billing@sarkarhotel.com',
      gstin: '27AAACH1234F1Z5',
      fssai: '11521055000123',
      default_tax_rate: 5.00,
      upi_id: 'sarkarhotel@upi',
      currency_symbol: '₹'
    };
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE restaurant settings
router.put('/', async (req, res) => {
  const {
    name = 'SARKAR HOTEL',
    tagline = 'Royal Taste, Regal Hospitality',
    address,
    phone = '+91 7499601615',
    whatsapp_number = '7499601615',
    email,
    gstin,
    fssai,
    default_tax_rate = 5.00,
    upi_id = 'sarkarhotel@upi'
  } = req.body;

  try {
    const cleanWhatsApp = String(whatsapp_number || '7499601615').replace(/\D/g, '').slice(-10);

    if (localStore.data.restaurant_settings && localStore.data.restaurant_settings.length > 0) {
      const s = localStore.data.restaurant_settings[0];
      s.name = name.trim();
      s.tagline = tagline.trim();
      s.address = (address || '').trim();
      s.phone = (phone || '').trim();
      s.whatsapp_number = cleanWhatsApp;
      s.email = (email || '').trim();
      s.gstin = (gstin || '').trim();
      s.fssai = (fssai || '').trim();
      s.default_tax_rate = Number(default_tax_rate);
      s.upi_id = (upi_id || '').trim();
      localStore.save();

      return res.json({
        success: true,
        message: 'Settings updated successfully. Official WhatsApp set to +91 ' + cleanWhatsApp,
        settings: s
      });
    }

    res.json({
      success: true,
      settings: {
        name, tagline, address, phone, whatsapp_number: cleanWhatsApp, email, gstin, fssai, default_tax_rate, upi_id
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
