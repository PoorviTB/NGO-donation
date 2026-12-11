# Verdant Hope — NGO Donation Management System

A full-stack NGO Donation Management System built with **React + TypeScript + Tailwind CSS** for the frontend, a **Python Flask + SQLAlchemy + MySQL** backend package (`backend/`), and an integrated Node/Express runtime (`server.ts`) so the entire application runs interactively in preview right away.

---

## Five-Member Student Team Module Breakdown

| Team Member | Ownership Area | Key Files |
| :--- | :--- | :--- |
| **Member 1** | **Database & Security** | `backend/database/schema.sql`, `backend/database/seed.sql`, `backend/models/ngo_models.py` |
| **Member 2** | **Auth & Donor Portal Backend** | `backend/routes/auth_routes.py`, `backend/routes/donor_routes.py`, `backend/app.py` |
| **Member 3** | **Admin & Analytics Backend** | `backend/routes/admin_routes.py`, `backend/routes/public_routes.py`, CSV & receipt endpoints |
| **Member 4** | **Public NGO UI & Donation Flow** | `src/components/Navbar.tsx`, `LandingPage.tsx`, `CampaignsPage.tsx`, `DonationModal.tsx`, `ReceiptModal.tsx` |
| **Member 5** | **Dashboards & API Integration** | `src/services/api.ts`, `src/types/ngo.ts`, `DonorDashboard.tsx`, `AdminDashboard.tsx`, `AuthModal.tsx` |

---

## Folder Structure

```text
├── backend/                     # Modular Python Flask + MySQL backend
│   ├── app.py                   # Application factory & blueprint registration
│   ├── config.py                # MySQL & JWT configuration
│   ├── extensions.py            # SQLAlchemy, JWT, CORS extensions
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example             # MySQL & secret environment variables
│   ├── database/
│   │   ├── schema.sql           # Normalized MySQL 8.0 DDL
│   │   └── seed.sql             # Initial NGO profile & campaign seed data
│   ├── models/
│   │   └── ngo_models.py        # ORM models (NgoInfo, User, Campaign, Donation)
│   └── routes/
│       ├── auth_routes.py       # Registration, login, admin bootstrap, RBAC
│       ├── public_routes.py     # Public NGO info, campaigns, impact stats
│       ├── donor_routes.py      # Profile management, simulated checkout, receipts
│       └── admin_routes.py      # Analytics, donor/donation management, campaign CRUD
├── src/                         # React + TypeScript frontend
│   ├── components/              # Modular UI pages, modals, and dashboards
│   ├── services/api.ts          # Typed REST client (in-memory Bearer token)
│   ├── types/ngo.ts             # Shared TypeScript interfaces
│   ├── App.tsx                  # Root SPA router & state orchestration
│   └── index.css                # Tailwind CSS v4 & print stylesheet for receipts
├── server.ts                    # Express preview API mirroring the Flask routes
└── package.json
```

---

## Local Setup Instructions (React + Python Flask + MySQL)

### 1. MySQL Database Setup
```bash
mysql -u root -p < backend/database/schema.sql
mysql -u root -p < backend/database/seed.sql
```

### 2. Python Flask Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # Fill in MYSQL_PASSWORD and JWT_SECRET_KEY
python app.py                   # Runs on http://localhost:5000
```

### 3. React + TypeScript Frontend Setup (Connected to Flask)
In the project root, set `VITE_API_BASE_URL=http://localhost:5000/api` in `.env.local` and start Vite:
```bash
npm install
npx vite --port=3000
```

> **Simulated Payment Safety**: All donation flows use simulated payment channels (`Simulated Card`, `Simulated Bank Transfer`, `Simulated Digital Wallet`). No sensitive card numbers, CVVs, or banking credentials are collected or stored in the database.
