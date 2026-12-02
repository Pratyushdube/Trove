# Trove — Personal MERN Vault

A responsive, single-user MERN (`MongoDB`, `Express`, `React`, `Node.js`) personal command center built to store everything important and surface what matters **today** at a glance across desktop, tablet, and mobile.

## Features

1. **Today (At-a-Glance Homescreen)**: Monthly lifestyle budget gauge, next countdowns, overdue alerts, live/upcoming sales radar, primary resume quick download, pinned finance thumb rules, and pinned vault snippets.
2. **Finance Vault**: Store financial thumb rules with formulas and examples, important finance links, and a starter Spending & Investments ledger ready for Phase 2 expansion.
3. **Lifestyle (Wishlist & Budget Pacing)**: Shopping wishlist tracked against a monthly sweet-spot budget with over-spending and under-spending insights, category breakdown, and automatic sale overlaps.
4. **Money Dial (Budget Engine)**: Interactive parameter lab (income split vs. fixed monthly cap, minimum utilization floor, soft/hard caps, rollover policy, big-ticket threshold) that dynamically drives all Lifestyle & Today calculations.
5. **Career & Document Vault**: Primary resume hero card, local file uploads & downloads, Google Drive link auto-conversion, and masked ID reference cards (PAN, Aadhaar, Passport) with copy & reveal toggles.
6. **Calendar & Countdowns**: Tasks, reminders, live countdown badges, prep checklists, month grid, and Google Calendar sync via private `.ics` feed (with `.env` OAuth readiness for full two-way sync later).
7. **Sales Calendar & Blog Extractor**: Track upcoming brand/marketplace sales with automatic wishlist matching, plus a built-in text/blog extractor (`/api/sales/extract`) ready to expand when you supply target blogs.
8. **Vault Box & Global Search (`Ctrl+K`)**: Store anything (notes, checklists, snippets, links) and search across every vault section instantly.

## Quick Start

```bash
# 1. Install root, server, and client dependencies
npm run install:all

# 2. Configure MongoDB (optional for local dev — falls back cleanly to server/data/trove-db.json if MongoDB isn't running)
# Edit server/.env and set MONGODB_URI=mongodb://127.0.0.1:27017/trove (or MongoDB Atlas URI)

# 3. Start both Express API (port 5000) and Vite React UI (port 5173)
npm run dev
```

## Accessing on Your Phone (Same Wi-Fi)

Vite is configured with `--host` and proxies `/api` and `/uploads` to the backend. Open `http://<your-computer-local-ip>:5173` on your phone browser, or build production static assets (`npm run build`) and run `npm start` on port `5000`.
