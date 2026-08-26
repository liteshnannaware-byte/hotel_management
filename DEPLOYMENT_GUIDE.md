# 🚀 SARKAR HOTEL — 24/7 Always-On Deployment Guide

> Complete guide to deploying the **SARKAR HOTEL** Restaurant Management & POS system to the cloud with **ZERO SLEEP / 24/7 uptime**.

---

## 🏆 Top Recommended Cloud Platforms (Ranked for Never-Sleep)

| Platform | Sleep Policy | Cost | Best For |
|---|---|---|---|
| **1. Vercel** *(Top Pick)* | **NEVER SLEEPS** (Global Serverless Edge) | **100% Free Forever** | Lightning-fast Mumbai edge CDN, free custom domain, instant builds |
| **2. Railway.app** | **NEVER SLEEPS** (Always active container) | Free $5 Trial / $5 mo | Zero setup, persistent volume |
| **3. Render.com** + Keep-Alive | **Never Sleeps** (via Built-In Ping) | **100% Free** | 1-click Docker or Node web service |
| **4. Cloud VPS (Hostinger / DigitalOcean)** | **Dedicated 24/7 Server** | $4 - $6 / mo | Full independence, PM2 background daemon |

---

## ⚡ Method 1: Deploy to Vercel (100% Free & Never Sleeps)

Vercel runs on **Global Serverless Edge**, meaning it **NEVER goes to sleep**, has zero cold-start delay in India (Mumbai Edge), and provides free HTTPS with custom domains (e.g. `pos.sarkarhotel.com`).

### Step 1: Push your code to GitHub
```powershell
$env:PATH = "C:\Users\Litesh Nannaware\tools\git\cmd;" + $env:PATH
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/Hotel_Sarkar.git
git push -u origin main
```

### Step 2: Import into Vercel
1. Go to **[vercel.com](https://vercel.com)** $\to$ Log in with your GitHub account.
2. Click **"Add New..."** $\to$ **"Project"**.
3. Select your **`Hotel_Sarkar`** repository $\to$ Click **"Import"**.
4. Vercel will automatically detect the pre-configured `vercel.json`.
5. Click **"Deploy"**!

### Step 3: Connect Free Permanent PostgreSQL (Recommended for Vercel)
Because Vercel serverless functions have a read-only disk, connect a **100% Free Cloud Database** so all orders, bills, and sales are permanently saved forever:
1. Create a free database at **[Neon.tech](https://neon.tech)** (or **[Supabase.com](https://supabase.com)** / **Vercel Postgres**).
2. Copy your Connection String (e.g. `postgresql://neondb_owner:xyz@ep-cool-fog-123.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`).
3. In Vercel Project $\to$ **Settings** $\to$ **Environment Variables**:
   - Add **`DATABASE_URL`** = `your_neon_connection_string`
4. Click **Redeploy** $\to$ Your POS is permanently live with cloud database!

---

## ⚡ Method 2: Deploy to Railway.app (Never Sleeps)

1. Go to **[Railway.app](https://railway.app)** $\to$ Log in with GitHub.
2. Click **"+ New Project"** $\to$ **"Deploy from GitHub repo"** $\to$ Select **`Hotel_Sarkar`**.
3. In **Variables**, add:
   - `PORT` = `5000`
   - `NODE_ENV` = `production`
4. Under **Settings** $\to$ **Networking** $\to$ Click **"Generate Domain"**.
5. 🎉 **Your POS is live 24/7 with zero sleep!**

---

## ⚡ Method 3: Deploy to Render.com (100% Free + Anti-Sleep Heartbeat)

1. Go to **[Render.com](https://render.com)** $\to$ **"New +"** $\to$ **"Web Service"** $\to$ Select **`Hotel_Sarkar`**.
2. Configure:
   - **Build Command**: `cd client && npm install && npm run build && cd ../server && npm install`
   - **Start Command**: `cd server && node index.js`
   - **Plan**: `Free`
3. Environment Variables:
   - `PORT` = `5000`
   - `NODE_ENV` = `production`
   - `APP_URL` = `https://your-app-name.onrender.com`
4. Click **"Create Web Service"**.

---

## 🧹 How to Reset Database Anytime (Clear Test Data)

### Local:
- Double click `reset.bat` or run `npm run reset`.

### Live Production:
Send an authenticated POST request with your Admin PIN `1234`:
```bash
curl -X POST https://your-app-domain.com/api/admin/reset-data -H "Content-Type: application/json" -d "{\"pin\": \"1234\"}"
```
