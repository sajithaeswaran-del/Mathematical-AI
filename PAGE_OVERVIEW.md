# Mathematical AI — Complete Page & Feature Overview

## FILE STRUCTURE AT A GLANCE
```
mathematical-ai-web/
│
├── index.html          ← Landing / marketing page
├── login.html          ← Sign in
├── register.html       ← Create account (with Student ID preview)
├── forgot.html         ← Password reset flow
├── app.html            ← Main web application (SPA — 9 sections)
├── admin.html          ← Admin panel (7 sections)
│
├── css/
│   ├── landing.css     ← Landing page styles
│   ├── auth.css        ← Auth pages (login, register, forgot)
│   └── app.css         ← Full app + admin styles
│
├── js/
│   ├── landing.js      ← Canvas constellation + animations
│   ├── auth.js         ← Form handling + API calls
│   └── app.js          ← Full SPA engine (1,100+ lines)
│
├── backend/
│   ├── package.json
│   ├── Dockerfile
│   ├── .env.example
│   └── src/
│       ├── server.js
│       ├── app.js
│       ├── config/db.js
│       ├── models/         (User, Chat, Message, Recording, Formula, Progress, Notification, Document)
│       ├── controllers/    (auth, chat)
│       ├── middleware/     (auth JWT, errorHandler)
│       ├── routes/         (auth, user, chat, recording, document, formula, stats, search, news)
│       └── services/       (aiTutor, ocr, document, email)
│
├── docker-compose.yml
├── nginx.conf
├── .github/workflows/ci-cd.yml
└── README.md
```

---

## PAGE 1 — LANDING (index.html)

**Design:** Dark cosmic theme · Deep space `#070B14` · Animated math constellation canvas

### Sections:
| Section | Content |
|---|---|
| **Navbar** | Logo · Features / Levels / How it works · Sign in · Start free (sticky on scroll, glass blur) |
| **Hero** | Title with gradient · Subtitle · CTA buttons · Live stats (11 levels, 30+ topics, ∞ solved) · Floating animated chat preview card with typewriter typing animation |
| **Trust Bar** | Learning levels scroll: LKG → PhD |
| **Features Grid** | 8 cards: Adaptive AI Tutor, Live Graphs, Animated Explanations, Photo OCR, Formula Library, Session Recording, PDF Export, Learning Analytics |
| **Levels Track** | 8 clickable level cards (LKG to Research) with active state highlight |
| **How It Works** | 3-step flow: Type/snap/speak → AI classifies & teaches → See it, save it |
| **Demo Preview** | Full dashboard mockup: sidebar + stats cards + recent sessions |
| **Topics Cloud** | 22 math topic pills (calculus, algebra, topology, etc.) |
| **CTA Section** | Full-width call-to-action with gradient glow effect |
| **Footer** | Links: Product, Account, Legal · Brand tagline |

**JS Features:**
- Floating math symbol constellation (canvas — ∫ ∑ ∂ π √ ∞ Δ etc.)
- Scroll-triggered entrance animations (IntersectionObserver)
- Typewriter animation in chat preview input
- Sticky nav with glass backdrop on scroll
- Mobile hamburger menu

---

## PAGE 2 — LOGIN (login.html)

**Design:** Split panel · Left = branding, Right = form

### Features:
- Email + password fields with validation
- Password show/hide toggle
- Forgot password link → forgot.html
- Google / GitHub social login buttons (with "coming soon" notice)
- Error/success alert box
- Demo mode fallback (works even without backend)
- On success → redirects to app.html with JWT stored in localStorage

---

## PAGE 3 — REGISTER (register.html)

**Design:** Split panel · Left = branding + live Student ID card preview

### Features:
- Name, Email, Level selector (11 options), Password + Confirm
- **Live Student ID card** — updates in real-time as user types name/selects level
- Password strength meter (4 levels: Weak/Fair/Good/Strong with colour bar)
- Password show/hide toggle
- Minor account toggle → reveals Parent/Guardian email field (COPPA/GDPR)
- Terms & Privacy checkbox
- Full client-side validation before submit
- Server registration → JWT stored, redirect to app.html
- Demo mode fallback

---

## PAGE 4 — FORGOT PASSWORD (forgot.html)

### Features:
- Step 1: Enter email → POST /api/auth/forgot-password
- Step 2: "Check your inbox" confirmation with resend link
- Always shows step 2 regardless (security — never reveals whether email exists)
- 15-minute token expiry communicated to user

---

## PAGE 5 — MAIN APP (app.html) — 9 SECTIONS

**Design:** Sidebar SPA · 240px fixed sidebar · Topbar · Scrollable main content

### Sidebar:
- Logo + Admin/Student badge
- Level selector (dropdown — changes AI teaching depth)
- Nav: Dashboard, AI Chat, Previous Chats | Formula Library, Recordings, Projects | Analytics, News
- Profile + Sign out

### Topbar:
- Mobile hamburger
- Global search (⌘K shortcut → sends query to AI chat)
- New chat button
- User avatar + name

---

### SECTION 1 — DASHBOARD
- **Greeting** — personalised with name + level + time of day
- **4 Stat Cards:** Problems solved (+trend), Day streak 🔥, Accuracy %, Time this week
- **Quick Practice panel** — 6 topic buttons that instantly start an AI chat session
- **Recent Sessions panel** — last 4 sessions with topic colour dots, clickable to re-open

---

### SECTION 2 — AI CHAT (core feature)
**Layout:** Messages area (flex scroll) + fixed input area at bottom

**Empty state:** Logo icon + prompt + 4 suggestion buttons

**User message bubble:**
- Right-aligned, indigo gradient
- User initials avatar
- Timestamp

**AI message bubble:**
- Left-aligned, dark card
- `∑` avatar with brand gradient
- Topic classification tag (cyan pill)
- Step-by-step breakdown with numbered circles
- **KaTeX-rendered LaTeX** (inline `$...$` and display `$$...$$`)
- Formula block → teal border, "View details" → opens Formula Drawer
- Graph block → placeholder with expression + range info
- Action row: 👍 Like · 📋 Copy · 📤 Export · 🔗 Share · 🔄 Regenerate

**Input area:**
- Auto-growing textarea (max 180px, 4000 char limit + counter)
- Toolbar: 📷 Upload image · 📎 Upload doc · √ Formula editor · ⏺ Record
- Image preview bar (with thumbnail + remove)
- Recording bar (🔴 pulsing dot + timer + Stop button)
- Send button (enabled only when input has content)
- "AI can make mistakes" disclaimer

**Formula Editor Modal:**
- LaTeX input with live KaTeX preview
- Quick-insert snippets: ∫ ∑ a/b √ lim ∞ ∂ ∇
- "Insert into chat" button

**Formula Detail Drawer (right slide-in):**
- Full formula rendered large
- Derivation steps numbered
- Symbol glossary (symbol → explanation)

**AI Engine (backend):**
- Adaptive system prompt per level (11 different teaching styles)
- JSON fenced blocks: ` ```graph ``` ` and ` ```formula ``` ` parsed and separated
- SSE streaming endpoint for token-by-token display
- OCR via Mathpix for image inputs
- Demo mode AI responses built in (no backend needed)

---

### SECTION 3 — PREVIOUS CHATS
- Search bar (real-time filter)
- Filter pills: All / Calculus / Algebra / Geometry / Statistics / ⭐ Favourites
- Session cards: topic icon · title · message count · topic tag · time
- Per-card actions: ⭐ Favourite · 📄 Export PDF · 🗑 Delete
- Click any session → reopens in AI Chat

---

### SECTION 4 — FORMULA LIBRARY
- Grid of formula cards (auto-fill, min 280px)
- Each card: topic tag · KaTeX-rendered formula · name · subject
- Click → opens Formula Drawer with full derivation + glossary
- Formulas auto-collected from every AI response

---

### SECTION 5 — RECORDINGS
- Grid of recording cards
- Each card: play thumbnail · title · topic + duration · date · Download button
- New recordings appear instantly after stopping in-chat recording
- Empty state with CTA to start a session

---

### SECTION 6 — PROJECTS
- Grid layout (scaffold — ready to implement)
- Empty state with "Create first project" CTA
- Projects = long-form multi-session assignments saved by topic

---

### SECTION 7 — ANALYTICS
- **Week chart** — Chart.js bar chart (problems solved, last 7 days)
- **Topic chart** — Chart.js doughnut (% split: Calculus/Algebra/Linear Algebra/Stats/Geometry)
- **Mastery bars** — 5 topics with % accuracy + colour-coded progress bars

---

### SECTION 8 — NEWS
- Grid of news cards
- Fields: tag pill · title · summary · date
- Topics: Research, Education, Tools
- Seeded with 6 real-style math/STEM news items
- Backend serves from `/api/news` (extensible to NewsAPI.org)

---

### SECTION 9 — PROFILE
- **Student ID card** (left panel): avatar with change button · name · level · Student ID code (monospace, cyan) · tier badges
- **Personal info form**: name · email (read-only) · level selector → Save changes
- **Appearance**: Dark / Light / System theme toggle
- **Danger zone**: Delete account button

---

## PAGE 6 — ADMIN PANEL (admin.html) — 7 SECTIONS

**Access:** Admin role only (enforced server-side via `requireAdmin` middleware)

### SECTION 1 — DASHBOARD
- 4 metric cards: Total users · Chat sessions · AI messages · Revenue
- Chart.js line chart: Daily Active Users (14 days)
- Chart.js bar chart: AI messages per day (14 days)

### SECTION 2 — USER MANAGEMENT
- Live search filter by name/Student ID
- Table: Student · Student ID (monospace cyan) · Level · Tier pill · Status pill · Joined date
- Per-row actions: View · Suspend
- Export CSV button

### SECTION 3 — CHAT SESSIONS
- Table: User · Topic · Level · Message count · Duration · Date · View action

### SECTION 4 — AI USAGE MONITORING
- 3 metrics: Tokens today · API cost · Avg response time
- Chart.js line chart: Token usage per hour

### SECTION 5 — PLATFORM ANALYTICS
- Chart.js doughnut: Users by learning level
- Chart.js horizontal bar: Top 5 requested topics

### SECTION 6 — FEEDBACK
- 3 metrics: Positive reactions · Negative reactions · Satisfaction %
- Recent comments list with user avatar, star rating, comment text, timestamp

### SECTION 7 — SYSTEM SETTINGS
- AI Model config: model selector · max tokens · temperature
- Rate limits: free tier / premium tier / global IP limits
- Email / SMTP config: host, port, sender address
- Maintenance mode toggle

---

## BACKEND API — ALL 30 ENDPOINTS

| Method | Route | Description |
|---|---|---|
| POST | /api/auth/register | Register + auto Student ID + welcome email |
| POST | /api/auth/login | Login → JWT access + refresh tokens |
| POST | /api/auth/refresh | Rotate refresh token |
| POST | /api/auth/logout | Invalidate refresh token |
| POST | /api/auth/forgot-password | Send password reset email |
| POST | /api/auth/reset-password | Apply new password (SHA-256 token) |
| GET  | /api/user/profile | Get current user (safe JSON) |
| PUT  | /api/user/profile | Update name / level / avatar / prefs |
| DELETE | /api/user/profile | Delete account |
| POST | /api/chat/message | Send message → Claude AI → structured response |
| POST | /api/chat/send | Alias for /chat/message |
| GET  | /api/chat/:id/stream | SSE streaming AI response (token-by-token) |
| GET  | /api/chat/history | List sessions (search, topic, favorite filters) |
| GET  | /api/chat/:id | Full session with messages |
| POST | /api/chat/edit | Edit a message + regenerate AI response |
| POST | /api/chat/message/:id/like | Like a message |
| POST | /api/chat/message/:id/comment | Comment on a message |
| DELETE | /api/chat/:id | Delete session + all messages |
| POST | /api/record/start | Start recording |
| POST | /api/record/pause/:id | Pause recording |
| POST | /api/record/save/:id | Save file URL + duration |
| GET  | /api/record/list | List recordings (filterable by topic) |
| GET  | /api/record/:id | Get single recording |
| POST | /api/export/generate | Generate PDF or DOCX from session |
| GET  | /api/export/download/:file | Download generated file |
| GET  | /api/export/list | List user's documents |
| GET  | /api/formulas | All user formulas (filterable by topic) |
| GET  | /api/formulas/:messageId | Formula for a specific AI message |
| GET  | /api/stats/user | Learning analytics (progress record) |
| GET  | /api/search?q= | Search chats + formulas |
| GET  | /api/news | Math/STEM news feed |
| GET  | /health | Server health check |

---

## DATABASE SCHEMAS (MongoDB)

| Collection | Key Fields |
|---|---|
| **users** | studentId · name · email · passwordHash · level · role · tier · isMinor · parentEmail · isEmailVerified · refreshTokens · preferences |
| **chats** | user · title · topic · level · isFavorite · isArchived |
| **messages** | chat · sender · content · attachments · meta (topic/difficulty/steps) · formulaRefs · graphData · likes · comments · editedFrom |
| **recordings** | user · chat · title · topic · status · fileUrl · durationSeconds |
| **documents** | user · chat · format · fileUrl · title |
| **formulas** | message · user · latex · name · derivationSteps · termExplanations · topic |
| **progress** | user · topicsMastered · totalQuestionsSolved · totalTimeSpentMinutes · streaks · lastActiveDate |
| **notifications** | user · type · title · body · read |

---

## QUICK START GUIDE

### Demo (no setup needed)
```
1. Unzip the project
2. Open index.html in any modern browser
3. Click "Start free" → Register (any email/password)
4. Explore all 9 app sections — AI chat works in demo mode
```

### Full Stack (with real AI)
```bash
# 1. Add your Anthropic API key
cp backend/.env.example backend/.env
# Edit backend/.env → set ANTHROPIC_API_KEY=sk-ant-...

# 2. Start with Docker (recommended)
docker-compose up -d

# 3. Seed demo data
docker exec mathai-backend node src/utils/seed.js

# 4. Open http://localhost
# Admin: admin@mathematicalai.app / password123
# Student: aditya@example.com / password123
```

### Manual (Node.js + MongoDB locally)
```bash
cd backend && npm install && npm run dev   # backend on :4000
# Open index.html via any static server on :3000
```

---

## SECURITY IMPLEMENTATION

| Feature | Implementation |
|---|---|
| Password hashing | bcryptjs cost=12 (never stored plain) |
| JWT access tokens | 7-day expiry, signed with JWT_SECRET |
| Refresh tokens | 30-day expiry, rotation on use, stored hashed |
| Password reset | SHA-256 hashed token, 15-min expiry |
| Rate limiting | 200 req/15 min per IP (express-rate-limit) |
| HTTP headers | Helmet.js (CSP, HSTS, X-Frame-Options etc.) |
| COPPA/GDPR | isMinor flag + parentEmail + parental consent email |
| Input validation | express-validator on all mutation routes |
| Admin routes | requireAdmin middleware checks user.role === 'admin' |
| Error messages | Generic 500 errors in production (no stack traces) |
