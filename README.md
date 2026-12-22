# Shri Dau Dada Guest House

Bilingual (English & Hindi) hospitality web application and owner-only admin console for **Shri Dau Dada Guest House**, Govardhan Parikrama Marg, Anyor, Mathura, Uttar Pradesh.

## Architecture Overview

- **`client/`** — React 19 + Vite + TypeScript frontend (`/` bilingual public site, `/privacy-policy` policy page, `/admin` owner management dashboard)
- **`server/`** — Node.js + Express 5 + Mongoose REST API, JWT HttpOnly auth, image compression (`sharp`), Cloudinary/local upload handling, rate limiting, and non-blocking SMTP enquiry alerts
- **`.github/workflows/ci.yml`** — Automated build and test verification on push and pull requests
- **`vercel.json` / `render.yaml`** — Deployment blueprints for split or unified hosting

---

## Step-by-Step Local Development

1. **Install dependencies**
   ```bash
   npm run install:all
   ```
2. **Create `.env` from `.env.example`**
   ```bash
   cp .env.example .env
   ```
   Set a strong `ADMIN_PASSWORD` (minimum 12 characters with uppercase, lowercase, and a number or symbol).
   *(When `MONGODB_URI` is left blank with `USE_MEMORY_DB=true`, an in-memory MongoDB server starts automatically for local testing.)*
3. **Run development servers**
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   - Public website: `http://localhost:5173/`
   - Owner Admin dashboard: `http://localhost:5173/admin`

---

## Step-by-Step Production Hosting Guide

### Step 1: Database (MongoDB Atlas)
1. Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with Read/Write permissions and a strong password.
3. Under **Network Access**, allow your Render backend outbound IPs (or `0.0.0.0/0` if dynamic IPs are used on Render Free/Starter).
4. Copy the connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/shridaudada?retryWrites=true&w=majority`).

### Step 2: Image Storage (Cloudinary)
1. Sign up for a free account at [Cloudinary](https://cloudinary.com/).
2. From the Console Dashboard, note your:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
3. Keep `CLOUDINARY_API_SECRET` strictly on the backend (never prefix with `VITE_`). Public property photos are validated, compressed with `sharp`, and served with `f_auto,q_auto` responsive sizing. Guest identity images use Cloudinary's authenticated delivery type, are never put in public media folders, and can only be downloaded through the authenticated admin API. Cloudinary credentials are required for production so these private files remain durable.

### Step 3: Backend API (Render)
1. Create a new **Web Service** on [Render](https://render.com/) connected to your GitHub repository (or use `render.yaml` Blueprint).
2. Configure:
   - **Build Command**: `npm --prefix server install && npm --prefix server run build`
   - **Start Command**: `npm --prefix server run start`
   - **Health Check Path**: `/api/health`
3. Add environment variables:
   - `NODE_ENV=production`
   - `USE_MEMORY_DB=false`
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `JWT_SECRET=<64-char-random-hex-secret>`
   - `ADMIN_EMAIL=<owner-email>`
   - `ADMIN_PASSWORD=<strong-12+-char-password>`
   - `CLIENT_ORIGIN=https://your-frontend-domain.com` (comma-separated if multiple)
   - `SITE_URL=https://your-frontend-domain.com`
   - `COOKIE_SAME_SITE=none` *(required when frontend on Vercel and backend on Render have different domains)*
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Optional SMTP notifications: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `OWNER_NOTIFY_EMAIL`

> **Security note**: The production server refuses to start if `ADMIN_PASSWORD` is missing, weak, or equal to old defaults (`ChangeMe@Braj2026!`). After first login at `/admin`, you can rotate your password anytime via **Change Password** (which also invalidates older sessions).
>
> **Identity document retention**: Submitted ID images are deleted 30 days after the requested check-out date. Unsubmitted temporary uploads expire after 24 hours. The running API performs cleanup every 15 minutes; do not disable that server process if private ID documents are in use.

### Step 4: Frontend Web App (Vercel)
1. Import the repository on [Vercel](https://vercel.com/) (`vercel.json` is already configured at repo root).
2. Set environment variables in Vercel Project Settings:
   - `VITE_API_URL=https://your-render-backend.onrender.com`
   - `VITE_SITE_URL=https://your-frontend-domain.com`
3. Deploy. Copy your live Vercel URL back into Render's `CLIENT_ORIGIN` and `SITE_URL` variables and redeploy Render if changed.

### Step 5: First-Time Owner Content Setup
1. Visit `https://your-frontend-domain.com/admin` and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. In **Rooms & Inventory**, configure AC and Non-AC counts (combined max `27`), tariffs, and room photos + amenities.
3. In **Gallery**, upload real property photos (once uploaded, `"Illustrative image"` labels disappear automatically).
4. In **Stay, Yatra & FAQ**, enter verified check-in/out timings, ID/cancellation policies, parikrama notes, darshan timings (with last-verified date), nearby transit distances, and FAQs. Unfilled items remain hidden publicly.

---

## Verification Commands

- **TypeScript + Production Builds**: `npm run build`
- **Backend API & Security Tests**: `npm --prefix server test`
