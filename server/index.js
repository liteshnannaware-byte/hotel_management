import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import http from 'http';
import https from 'https';
import { fileURLToPath } from 'url';

import { initDatabase } from './config/database.js';
import { seedInitialData } from './db/seed.js';

import authRoutes from './routes/authRoutes.js';
import tableRoutes from './routes/tableRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import billRoutes from './routes/billRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Initialize Database & Seed
await initDatabase();
seedInitialData();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);

// Health check endpoint (for Cloud Load Balancers, Uptime Monitors, Keep-Alive)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'SARKAR HOTEL Restaurant Management & POS',
    version: '1.0.0-PROD',
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()) + ' seconds'
  });
});

// Database Wipe / Reset Endpoint (Admin only)
app.post('/api/admin/reset-data', async (req, res) => {
  const { pin } = req.body;
  if (pin !== '1234') {
    return res.status(401).json({ success: false, message: 'Invalid Admin Security PIN' });
  }
  try {
    const { resetToProductionFresh } = await import('./reset_data.js');
    resetToProductionFresh();
    res.json({ success: true, message: 'Database reset to clean production state successfully!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Serve frontend build if present
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// 24/7 Always-On Self-Heartbeat Cron (Never Sleep)
function startKeepAliveEngine() {
  const appUrl = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || (process.env.RAILWAY_STATIC_URL ? `https://${process.env.RAILWAY_STATIC_URL}` : null);
  
  if (appUrl) {
    console.log(`💓 [Keep-Alive Engine] Active for URL: ${appUrl}`);
    const client = appUrl.startsWith('https') ? https : http;

    // Ping every 9 minutes (540,000 ms) before the 15-minute inactivity sleep threshold
    setInterval(() => {
      try {
        const pingUrl = `${appUrl.replace(/\/$/, '')}/api/health`;
        client.get(pingUrl, (res) => {
          console.log(`💓 [Keep-Alive Ping] Sent to ${pingUrl} | Status: ${res.statusCode} | Time: ${new Date().toLocaleTimeString()}`);
        }).on('error', (e) => {
          console.warn(`⚠️ [Keep-Alive Ping Warning]: ${e.message}`);
        });
      } catch (err) {
        console.error('Keep-alive ping error:', err.message);
      }
    }, 9 * 60 * 1000);
  }
}

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`👑 SARKAR HOTEL Restaurant Management & POS Server`);
    console.log(`🚀 System Online: http://localhost:${PORT}`);
    console.log(`======================================================\n`);

    startKeepAliveEngine();
  });
}

export default app;
