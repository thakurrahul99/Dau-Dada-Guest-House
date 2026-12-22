# Shri Dau Dada Guest House

Production-ready hospitality web application and owner-only admin dashboard for **Shri Dau Dada Guest House** (Govardhan Parikrama Marg, Anyor, Braj Bhoomi, Uttar Pradesh, India).

## Project Structure

- `client/` — React + Vite + TypeScript frontend (`/` public bilingual site, `/admin` hidden owner console)
- `server/` — Node.js + Express + Mongoose (MongoDB) REST API, authentication, validation, and Cloudinary/local media upload
- `.env.example` — Environment configuration template (copy to `.env` or `server/.env`)

## Quick Start

1. **Install dependencies**
   ```bash
   npm run install:all
   ```
2. **Configure environment**
   Copy `.env.example` to `.env` and fill in `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `CLOUDINARY_*` keys.
   *(In development, leaving `MONGODB_URI` blank with `USE_MEMORY_DB=true` automatically starts an in-memory MongoDB instance.)*
3. **Run Backend & Frontend**
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   - Public website: `http://localhost:5173/`
   - Owner admin console: `http://localhost:5173/admin`

## Replacing Logos & Property Photos

- **Brand Logos**: Default SVG & transparent PNG variants live in `client/public/brand/` and are referenced via `client/src/config/brandAssets.ts`, or can be overridden directly in **Admin → Property Settings → Logo Overrides**.
- **Property & Room Photographs**: Temporary placeholder SVGs in `client/public/placeholders/` are clearly marked as pending. Upload real photographs via **Admin → Gallery**, **Admin → Rooms**, and **Admin → Nearby Places**.

## Verification

- Backend API & business-rule tests: `npm --prefix server test`
- Production builds: `npm run build`
# Dau-Dada-Guest-House
