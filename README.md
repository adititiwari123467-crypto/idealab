# Career Intelligence Platform

An AI-powered full-stack MERN platform that unifies academic management, entrance admissions guidance, statistical performance prediction, ATS resume analysis, career discovery, adaptive learning roadmaps, and mock interview preparation powered by Google Gemini.

---

## 1. Architecture & Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS (Dark Navy & Royal Purple SaaS theme + Light mode), Recharts, Lucide React, jsPDF
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Zod validation, Multer, `pdf-parse`, `mammoth`, Helmet, `express-rate-limit`
- **Database:** MongoDB with 20 indexed Mongoose collections (`Users`, `StudentProfiles`, `FacultyProfiles`, `Departments`, `Courses`, `Subjects`, `Attendance`, `AcademicRecords`, `Assignments`, `Exams`, `AdmissionProfiles`, `Colleges`, `CutoffRecords`, `Resumes`, `ResumeAnalyses`, `CareerRecommendations`, `LearningRoadmaps`, `LearningProgress`, `InterviewSessions`, `Notifications`)
- **AI Layer:** Reusable backend Google Gemini REST service (`server/src/services/ai/`) with structured JSON enforcement, Zod schema validation, rate-limit retries, configurable model selection, and honest error/unconfigured reporting (never fabricates hardcoded responses as AI outputs)

---

## 2. Environment Variable Template (`.env`)

Copy `.env.example` to `.env` at the project root (or inside `server/.env`):

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

# MongoDB Connection (Local or Atlas)
MONGODB_URI=mongodb://127.0.0.1:27017/career_intelligence
# Optional local demo fallback if no external MongoDB server is running (requires VC++ Redistributable on Windows)
USE_MEMORY_DB=false

# JWT Authentication
JWT_SECRET=replace-with-a-strong-64-char-random-secret-in-production
JWT_EXPIRES_IN=7d

# Google Gemini AI (kept strictly on backend)
GEMINI_API_KEY=your-google-gemini-api-key
GEMINI_DEFAULT_MODEL=gemini-2.5-flash
GEMINI_ALLOWED_MODELS=gemini-2.5-flash,gemini-2.5-pro,gemini-2.0-flash

# Uploads & Rate Limits
MAX_RESUME_SIZE_MB=5
UPLOAD_DIR=./uploads
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=300
AI_RATE_LIMIT_MAX_REQUESTS=40
```

---

## 3. MongoDB Setup Instructions

### Option A: Local MongoDB Community Server
1. Install MongoDB Community Server (v7+) and start the `mongod` service (`mongodb://127.0.0.1:27017`).
2. Set `MONGODB_URI=mongodb://127.0.0.1:27017/career_intelligence` in `.env`.
3. Seed initial departments, courses, subjects, verified Indian college cutoffs, and demo accounts:
   ```bash
   npm run seed
   ```

### Option B: MongoDB Atlas (Cloud)
1. Create a free M0 cluster on MongoDB Atlas and whitelist your IP.
2. Copy the connection string into `MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/career_intelligence`.
3. Run `npm run seed`.

---

## 4. Running the Application Locally

```bash
# 1. Install backend and frontend dependencies
npm run install:all

# 2. Configure .env from .env.example
cp .env.example .env

# 3. Seed database (optional, server also auto-seeds empty DB unless AUTO_SEED=false)
npm run seed

# 4. Run both backend (port 5000) and frontend (port 5173)
npm run dev
```

### Seeded Demo Accounts (Development)
| Role | Email | Password |
|------|-------|----------|
| Student | `student@careerintel.edu` | `Student@123` |
| Faculty | `faculty@careerintel.edu` | `Faculty@123` |
| Admin | `admin@careerintel.edu` | `Admin@123` |

---

## 5. Testing Instructions

```bash
# Run backend unit, security, RBAC, parser, prediction, admission & AI schema validation tests
npm --prefix server test

# Run full MongoDB + Supertest integration suite (requires local MongoDB / VC++ Redistributable for MongoMemoryServer)
npm --prefix server run test:db

# Build production frontend bundle
npm --prefix client run build
```

---

## 6. Deployment Guide

1. **Backend (`server/`):**
   - Deploy to Render, Railway, Fly.io, or AWS ECS/EC2 with Node 20+.
   - Set `NODE_ENV=production`, `MONGODB_URI` (Atlas), a strong `JWT_SECRET`, `CLIENT_URL` (your deployed frontend domain), and `GEMINI_API_KEY`.
   - Start command: `npm start` (runs `node src/server.js`).
   - Health check endpoint: `GET /api/v1/health`.
2. **Frontend (`client/`):**
   - Build static bundle with `npm --prefix client run build` (`client/dist`).
   - Deploy `client/dist` to Vercel, Netlify, or Cloudflare Pages.
   - Set `VITE_API_URL=https://your-api-domain.com/api/v1` in frontend build environment variables.

---

## 7. Completed Features & Current Limitations

### Completed Features
- Full JWT + bcrypt authentication, registration (blocking self-registered `admin`), role-based access control (`student`, `faculty`, `admin`), input sanitization, Zod validation, and rate limiting.
- **Module 1 (Admission Assistant):** Verified Indian college & cutoff matching for JEE Main, JEE Advanced, and CUET (including Home State/Other State quotas, comparison table, transparent disclaimers, and Gemini counselling strategy).
- **Module 2 (Smart Student Management):** Role-specific dashboards, attendance marking & alerts, marks & automatic grading, assignment submission & grading, academic calendar, notifications, admin governance console, and jsPDF Progress Report export.
- **Module 3 (Performance Prediction):** Transparent weighted statistical predictor with OLS trend slope, explicit data-sufficiency checks, weak/strong subject detection, cohort support monitor, and AI improvement plan generator.
- **Module 4 (AI Resume Analyzer):** PDF/DOCX Multer upload, automatic PII redaction (email, phone, profile URLs), deterministic ATS & JD keyword scoring, Radar breakdown chart, Gemini bullet rewrites, and downloadable PDF report.
- **Module 5 (Career Recommendation Engine):** Multi-signal AI recommendations with match percentages, skill gaps, projects, certifications, and role opportunities.
- **Module 6 (Personalized Learning Path):** Beginner-to-advanced milestone roadmaps, weekly/monthly targets, interactive milestone completion tracking, and adaptive roadmap updates.
- **Module 7 (AI Interview Preparation):** Configurable mock interviews (Java, Python, C++, DSA, DBMS, OS, CN, OOP, Web Dev, HR, Resume-based) with AI rubric evaluation and readiness tracking.

### Current Limitations
- Live AI enrichment requires a valid `GEMINI_API_KEY` on the backend; without it, AI-dependent endpoints return HTTP `503 AI_NOT_CONFIGURED` rather than simulating AI output.
- Scanned image-only PDF resumes without an embedded text layer cannot be parsed without an OCR engine.
- Local MongoDB integration tests (`npm run test:db`) require either a running MongoDB instance or the Microsoft Visual C++ Redistributable (`vcruntime140_1.dll`) on Windows for `mongodb-memory-server`.
