# Mathematical AI — Web Application

> AI-powered mathematics tutoring from LKG to PhD research level.
> Built with Node.js · MongoDB · Claude AI · KaTeX · Chart.js

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Quick Start](#quick-start)
6. [Configuration](#configuration)
7. [API Reference](#api-reference)
8. [Pages & Sections](#pages--sections)
9. [Deployment](#deployment)
10. [Security Notes](#security-notes)

---

## Overview

Mathematical AI is a full-stack web application that provides an AI-powered mathematics tutoring experience across 11 learning levels — from kindergarten counting to PhD-level research mathematics.

The application adapts its teaching style, vocabulary, and depth based on the user's selected level, and provides:
- Step-by-step solutions with rendered LaTeX
- Interactive graph visualizations
- Animated walkthroughs (via Manim, optional)
- Session recordings
- PDF/DOCX document export
- Personal learning analytics

---

## Features

### Authentication
- Email + password registration with JWT tokens
- Auto-generated unique Student ID (`MATHAI-XXXXXX`)
- Parental consent flow for minor accounts (COPPA/GDPR)
- Password reset via email token
- Refresh token rotation

### AI Chat
- Multi-modal input: text, image (OCR), PDF, file upload
- Streaming AI responses via Server-Sent Events
- Per-message: like, comment, copy, regenerate, export
- LaTeX formula detection and rendering (KaTeX)
- Graph data extracted from AI responses (JSON spec → Chart.js/Plotly)
- Edit & re-generate any message

### Formula Library
- Every formula auto-extracted from AI responses
- Full derivations, step-by-step breakdowns
- Symbol glossary (tap any symbol for explanation)
- Searchable by topic

### Recordings
- Record any tutoring session (start/pause/stop)
- Auto-organised by topic and date
- Download recordings as files

### Document Export
- Auto-convert any session to PDF or DOCX
- Formatted equations, steps, topic headers
- Download from Previous Chats or in-chat export

### Analytics Dashboard
- Problems solved, accuracy trends, study streaks
- Topic distribution chart (doughnut)
- Weekly activity bar chart
- Per-topic mastery progress bars

### Learning Levels
LKG · UKG · Primary · Middle School · High School ·
Competitive Exams · Diploma · Undergraduate · Postgraduate ·
Engineering Mathematics · Research / PhD

---

## Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| HTML/CSS/JS | Vanilla (no framework — instant load, zero build) |
| Math Rendering | KaTeX 0.16 (LaTeX → HTML, sub-ms) |
| Charts | Chart.js 4.4 |
| Icons | Font Awesome 6 |
| Fonts | Space Grotesk · Inter · JetBrains Mono |

### Backend
| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Framework | Express.js 4 |
| Database | MongoDB 7 + Mongoose 8 |
| Auth | JWT (access + refresh tokens), bcryptjs |
| AI | Anthropic Claude API (`claude-sonnet-4-6`) |
| Math OCR | Mathpix API (optional) |
| PDF Export | PDFKit |
| DOCX Export | docx library |
| Storage | Local FS (dev) / AWS S3 / Firebase (prod) |

### Infrastructure
| Layer | Technology |
|---|---|
| Containerisation | Docker + Docker Compose |
| Web Server | nginx (static files + reverse proxy) |
| CI/CD | GitHub Actions (template included) |

---

## Project Structure

```
mathematical-ai-web/
├── index.html           # Landing / marketing page
├── login.html           # Authentication — sign in
├── register.html        # Authentication — create account
├── app.html             # Main web application (SPA)
│
├── css/
│   ├── landing.css      # Landing page styles
│   ├── auth.css         # Login / register styles
│   └── app.css          # Dashboard / app styles
│
├── js/
│   ├── landing.js       # Math constellation canvas + interactions
│   ├── auth.js          # Login / register form handling
│   └── app.js           # Full SPA — routing, chat, analytics, etc.
│
├── backend/
│   ├── package.json
│   ├── Dockerfile
│   ├── .env.example
│   └── src/
│       ├── server.js            # Entry point
│       ├── app.js               # Express app + middleware
│       ├── config/db.js         # MongoDB connection
│       ├── models/
│       │   ├── User.js          # User, Student ID, parental consent
│       │   ├── Chat.js          # Chat sessions + Messages
│       │   ├── Recording.js     # Session recordings
│       │   └── Misc.js          # Documents, Formulas, Progress, Notifications
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   └── chat.controller.js
│       ├── middleware/
│       │   ├── auth.js          # JWT authenticate + requireAdmin
│       │   └── errorHandler.js  # Centralized error handler
│       ├── routes/
│       │   ├── auth.routes.js   # POST /api/auth/*
│       │   ├── user.routes.js   # GET/PUT /api/user/profile
│       │   ├── chat.routes.js   # POST /api/chat/message + SSE stream
│       │   ├── recording.routes.js
│       │   ├── document.routes.js
│       │   ├── formula.routes.js
│       │   ├── stats.routes.js
│       │   ├── search.routes.js
│       │   └── news.routes.js
│       └── services/
│           ├── aiTutor.service.js    # Claude API + adaptive system prompts
│           ├── ocr.service.js        # Mathpix image-to-LaTeX
│           └── document.service.js   # PDF + DOCX generation
│
├── docker-compose.yml
├── nginx.conf
└── README.md
```

---

## Quick Start

### Option A — Demo mode (no backend required)

Open `index.html` directly in any browser. The app runs entirely in demo mode with mock AI responses.

```bash
# Just open in browser
open index.html
```

### Option B — Full stack with Docker

```bash
# 1. Clone / unzip the project
cd mathematical-ai-web

# 2. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env — add your ANTHROPIC_API_KEY

# 3. Start all services
docker-compose up -d

# App: http://localhost
# API: http://localhost:4000
# MongoDB: localhost:27017
```

### Option C — Manual local development

```bash
# Terminal 1: Start MongoDB (requires MongoDB installed)
mongod

# Terminal 2: Start backend
cd backend
cp .env.example .env
# Add ANTHROPIC_API_KEY to .env
npm install
npm run dev   # runs on http://localhost:4000

# Terminal 3: Serve frontend
# Any static server works:
npx serve .            # npm i -g serve
# or:
python3 -m http.server 3000
# Open http://localhost:3000
```

---

## Configuration

Copy `backend/.env.example` to `backend/.env` and fill in:

```env
PORT=4000
MONGO_URI=mongodb://localhost:27017/mathematical_ai

# Required for AI tutoring
ANTHROPIC_API_KEY=your_key_here

# Optional: Math OCR (Mathpix) for image input
MATHPIX_APP_ID=
MATHPIX_APP_KEY=

# JWT secrets (use long random strings)
JWT_SECRET=your_long_jwt_secret_here
JWT_REFRESH_SECRET=your_long_refresh_secret_here

# Email (for password reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your_app_password
```

---

## API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register (name, email, password, level) |
| POST | `/api/auth/login` | Login → returns accessToken + refreshToken |
| POST | `/api/auth/refresh` | Rotate refresh token |
| POST | `/api/auth/logout` | Invalidate refresh token |
| POST | `/api/auth/forgot-password` | Send reset email |
| POST | `/api/auth/reset-password` | Apply new password |

### User
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/user/profile` | Get current user |
| PUT | `/api/user/profile` | Update name / level / avatar |

### Chat
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat/message` | Send message → AI response |
| GET | `/api/chat/:id/stream` | SSE stream of AI tokens |
| GET | `/api/chat/history` | List user's chat sessions |
| GET | `/api/chat/:id` | Full session with messages |
| POST | `/api/chat/edit` | Edit a message + regenerate |
| POST | `/api/chat/message/:id/like` | Like/unlike a message |
| POST | `/api/chat/message/:id/comment` | Comment on a message |
| DELETE | `/api/chat/:id` | Delete a session |

### Documents & Export
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/export/generate` | Generate PDF or DOCX from a chat |
| GET | `/api/export/download/:file` | Download generated file |
| GET | `/api/export/list` | List user's exported documents |

### Recordings
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/record/start` | Start recording session |
| POST | `/api/record/save/:id` | Save recording file URL |
| GET | `/api/record/list` | List recordings |

### Other
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/formulas` | User's formula library |
| GET | `/api/formulas/:messageId` | Formula for a specific message |
| GET | `/api/stats/user` | Learning analytics |
| GET | `/api/search?q=` | Search chats + formulas |
| GET | `/api/news` | Math/STEM news feed |

---

## Pages & Sections

### Landing (`index.html`)
- Animated math constellation hero (canvas)
- Chat preview with typing animation
- Features grid, learning levels, how-it-works
- Topics cloud, demo preview, CTA

### Login / Register (`login.html`, `register.html`)
- Split-panel design: branding left, form right
- Register: live Student ID card preview
- Password strength meter
- Parental consent flow for minors
- Demo-mode fallback when backend is offline

### App (`app.html`) — Sections
| Section | What it contains |
|---|---|
| Dashboard | Stats cards, quick topics, recent sessions |
| AI Chat | Full chat UI with LaTeX, graph blocks, formula drawer |
| Previous Chats | Searchable, filterable session history with export |
| Formula Library | All extracted formulas rendered with KaTeX |
| Recordings | Session recordings grid with download |
| Projects | Long-form assignments (scaffold) |
| Analytics | Chart.js bar + doughnut + mastery bars |
| News | Math/STEM news cards |
| Profile | Student ID card, settings, theme, danger zone |

---

## Deployment

### Vercel / Netlify (frontend only)
Drop the root folder (index.html, css/, js/) onto Vercel. Backend must be deployed separately.

### Railway / Render (backend)
```bash
# Set these environment variables in the dashboard:
ANTHROPIC_API_KEY=...
MONGO_URI=mongodb+srv://...  # MongoDB Atlas
JWT_SECRET=...
JWT_REFRESH_SECRET=...
```

### Full Docker deployment (VPS)
```bash
# On your server:
git clone / scp the project
cd mathematical-ai-web
cp backend/.env.example backend/.env && nano backend/.env
docker-compose up -d --build
```

---

## Security Notes

- Passwords are hashed with **bcryptjs** (cost 12) — never stored in plain text
- JWT access tokens expire in **7 days**, refresh tokens in **30 days**
- Refresh token rotation on every use (old token invalidated)
- Password reset tokens are **SHA-256 hashed** server-side before storage
- Rate limiting: 200 requests per 15 minutes per IP
- Helmet.js for standard HTTP security headers
- COPPA/GDPR: `isMinor` flag + `parentalConsentGiven` + parental email required for under-18 accounts
- Input validation via express-validator on all mutation endpoints
- File uploads restricted by MIME type (images / PDFs / DOCX only)
