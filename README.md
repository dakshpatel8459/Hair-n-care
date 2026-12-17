# HairVision AI — Client-Side React Application

HairVision AI is a 100% client-side React web application for private, consent-based hair and scalp visual observation powered by a built-in on-device HairVision AI Analyst (HTML5 canvas visual feature extraction & rule-based hair-care assistant), client-side PDF report generation via `jsPDF`, progress tracking, and browser `localStorage` persistence. No backend server, external AI APIs, or MongoDB database are used.

> **Important Non-Medical Disclaimer:** HairVision AI describes visible hair and scalp characteristics from user-submitted photographs and offers general hair-care suggestions. It does **not** diagnose medical conditions, measure clinical follicle density, or replace an examination by a dermatologist.

---

## Project Structure

```text
HairVision-AI/
├── client/                  # React + Vite + Tailwind + Recharts + jsPDF frontend
│   ├── public/
│   ├── src/
│   │   ├── components/      # Navbar, Footer, DashboardLayout, ProtectedRoute, AdminRoute, etc.
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── hooks/           # useAuth, useToast, usePageMetadata
│   │   ├── pages/           # Home, Login, Register, Dashboard, Upload, Analysis, ReportDetail, History, Progress, Assistant, Profile, AdminDashboard
│   │   ├── services/        # localStore.js, aiService.js, pdfService.js, api.js
│   │   ├── utils/           # Formatting & asset URL helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── .env.example
├── package.json             # Root scripts for client Vite dev/build/preview
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** 18+ (LTS recommended)

---

## Installation & Running

Install dependencies:

```bash
npm run install:all
```

Run the Vite React app in development mode:

```bash
npm run dev
```

Build the React frontend for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

---

## Deploying to Vercel

This project includes `vercel.json` at the root (and `client/vercel.json` if you set Vercel's Root Directory to `client`), configured with SPA routing rewrites for React Router.

### Option 1: Vercel CLI
```bash
npx vercel
# For production:
npx vercel --prod
```

### Option 2: Vercel Dashboard (GitHub / GitLab / Bitbucket)
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Keep the Root Directory as `.` (or set it to `client` with Vite preset).
4. Click **Deploy** — Vercel will automatically use `vercel.json` (`npm --prefix client install`, `npm --prefix client run build`, output `client/dist`).

