# Easy Bazar — Vercel Deployment Guide

Because **Easy Bazar** has separate `backend/` (Express.js + MongoDB + Better Auth + JWT) and `frontend/` (Next.js) folders, deploy them as **2 Vercel projects** from the same GitHub repository.

---

## Step 1: MongoDB Atlas Network Access
1. Open your **MongoDB Atlas** dashboard → **Network Access**.
2. Click **Add IP Address** → **Allow Access from Anywhere (`0.0.0.0/0`)** → Confirm.
   *(Required because Vercel serverless functions use dynamic IPs.)*

---

## Step 2: Deploy Backend (`backend/`) on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Set **Root Directory** to `backend`.
3. Leave Framework Preset as **Other** (it automatically uses `backend/vercel.json` + `backend/api/index.js`).
4. Add these **Environment Variables**:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `FRONTEND_URL` = `https://your-frontend.vercel.app` *(update after Step 3)*
   - `BETTER_AUTH_URL` = `https://your-backend.vercel.app` *(update with your deployed backend URL)*
   - `BETTER_AUTH_SECRET` = any random 32+ character string
   - `JWT_SECRET` = any random 32+ character string
   - `JWT_EXPIRES_IN` = `7d`
   - `IMGBB_API_KEY` = your ImgBB API key
   - `NODE_ENV` = `production`
5. Click **Deploy**.
6. Test `https://your-backend.vercel.app/api/health` — it should return `{"status":"ok", ...}`.

---

## Step 3: Deploy Frontend (`frontend/`) on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import the **same** GitHub repository again.
2. Set **Root Directory** to `frontend`.
3. Framework Preset will auto-detect **Next.js**.
4. Add this **Environment Variable**:
   - `NEXT_PUBLIC_API_URL` = `https://your-backend.vercel.app` *(no trailing slash)*
5. Click **Deploy**.
6. Copy your live Frontend URL (e.g. `https://easy-bazar.vercel.app`), go back to your **Backend** Vercel project → Settings → Environment Variables → update `FRONTEND_URL` to your live Frontend URL, and redeploy Backend.

---

## Default Accounts
- **Full Admin**: `admin@easybazar.com` / `12345678` (via `/login`)
- **Demo Admin (View Only)**: `demo@easybazar.com` / `12345678` (via `/login`)
