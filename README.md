# AI Powered Decentralized Disaster Response Network (Demo — fully vibe-coded, works offline)

A full-stack MERN application for emergency disaster reporting, AI-powered analysis, blockchain verification, and real-time rescue team tracking.

> **Demo mode:** everything *feels* live with zero API keys and zero internet on localhost.
> AI (keyword-aware mock Gemini), SMS (simulated to the user's mobile), geocoding
> (offline address → lat/lng), sockets (with polling fallback) and maps (local pins)
> all work out of the box.

## Two hero roles

- **End User (citizen):** reports emergencies, watches the green-tick rescue pipeline,
  gets in-app + simulated-SMS notifications with crew name/contact/members on their mobile.
- **Mediator (mediator/admin):** live queue desk — every report shows green ticks per
  stage (Reported → AI Verified → Assigned → In Progress → Resolved), assigns crews in
  one click, manages teams/users. (`admin` is kept as a mediator alias.)
- Also: Rescue Team Member, Government Observer.

## Tech Stack

- **Frontend:** React.js (Vite), Leaflet Maps, Chart.js, Socket.io
- **Backend:** Node.js, Express.js, Socket.io
- **Database:** MongoDB (Mongoose) — boots in offline-demo mode if Mongo is down
- **AI:** Google Gemini Vision API **or keyword-aware mock (no key needed)**
- **Blockchain:** SHA-256 hash chain simulation
- **Auth:** JWT

## Features

- User registration with **name + mobile number** (strict phone validation, SMS-ready)
- Emergency report submission with image upload + **address auto-geocodes to lat/lng offline**
- Clickable map + **Use My Current Location** + reverse-geocode
- AI disaster detection (**real Gemini if key set, else staged mock with progress steps**)
- Blockchain-based report integrity verification
- Interactive map (Leaflet; **no CDN marker icons — works offline**, OSM tiles cached/graceful)
- Real-time notifications via Socket.io **+ polling fallback + simulated SMS to mobile**
- **Separate Mediator Desk vs End-User dashboards** with green-tick pipeline
- Rescue team assignment → citizen instantly notified with crew contact/members
- Double validation: client business rules **+ server validation middleware** (strength, geo, duplicates)
- PDF report generation
- Analytics charts + offline demo store (localStorage) so the site runs on localhost without internet

## Prerequisites

- Node.js (v16+)
- MongoDB (running locally or MongoDB Atlas)
- (Optional) Google Gemini API key for real AI analysis

## Setup & Installation

### 1. Clone and install dependencies

```bash
# Backend
cd backend
cp .env.example .env
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

Edit `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/disaster-response
JWT_SECRET=your-secret-key-change-this
GEMINI_API_KEY=your-gemini-api-key        # Optional - uses mock data if not set
```

> **Note:** The app works without a Gemini API key. It uses mock AI analysis for demo purposes.

### 3. Start the application

```bash
# Terminal 1 - Start backend
cd backend
npm run dev

# Terminal 2 - Start frontend
cd frontend
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

## User Roles

| Role | Access |
|------|--------|
| **Citizen** | Submit disaster reports, track rescue status, view map |
| **Rescue** | View assignments, accept/reject tasks, update status |
| **Admin** | Full access - manage users, teams, reports, analytics |
| **Government** | Monitor disasters, view analytics, resource overview |

## Demo Workflow

1. **Register** as a citizen
2. **Login** with your email and password
3. **Submit a disaster report** with images and GPS location
4. **AI analyzes** the image and detects disaster type/severity
5. **Blockchain hash** is generated for the report
6. **Admin** can assign rescue teams to the report
7. **Rescue team** accepts and updates status
8. **Download PDF** report with all details

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login

### Reports
- `POST /api/reports` - Create report (multipart/form-data)
- `GET /api/reports` - List reports
- `GET /api/reports/:id` - Get report details
- `GET /api/reports/:id/pdf` - Download PDF

### Rescue
- `GET /api/rescue/teams` - List teams
- `POST /api/rescue/assign` - Assign team to report
- `GET /api/rescue/assignments` - List assignments

### Admin
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/analytics` - Analytics data
- `GET /api/admin/users` - List users

## Project Structure

```
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Route handlers
│   ├── middleware/       # Auth middleware
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API routes
│   ├── utils/           # Blockchain, AI, PDF utilities
│   ├── uploads/         # Uploaded images
│   └── server.js        # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── context/     # Auth context provider
│   │   ├── pages/       # Page components
│   │   └── utils/       # API client, socket
│   └── index.html
└── README.md
```
