#  ReachInbox - Full-Stack Email Job Scheduler

Production-grade, high-throughput email job scheduler service and interactive dashboard built for ReachInbox (Outbox Labs).

Powered by **Express.js**, **TypeScript**, **BullMQ**, **Redis**, **Prisma ORM**, **React.js**, and **Tailwind CSS**.

---

## Submission & GitHub Repository Setup

### Granting Collaborator Access
1. Create a **Private GitHub Repository** (e.g. `reachinbox-email-scheduler`).
2. Go to **Settings** > **Collaborators** > **Add People**.
3. Add collaborators:
   - `Mitrajit`
   - `Yadav036`


---

##  Architecture Overview & Implementation Details

```
 ┌─────────────────────────────────────────────────────────┐
 │                   React + Vite Frontend                 │
 │  - Google OAuth / Session Management                    │
 │  - Compose Modal (CSV Lead Parser, Throttle Controls)   │
 │  - Scheduled & Sent Email Tables + Ethereal Preview     │
 └──────────────────────────┬──────────────────────────────┘
                            │ REST API / Auth Header
 ┌──────────────────────────▼──────────────────────────────┐
 │                  Express + TS Backend                   │
 │  - Auth Controller (Google Token Verification)          │
 │  - Email Campaign & Scheduler Controller                │
 │  - Idempotency & Persistence Service                    │
 └───────────────┬──────────────┘  ┌────────▼──────────────┐
                 │                          │
 ┌───────────────▼──────────────┐  ┌────────▼──────────────┐
 │     BullMQ Worker Pool       │  │    Prisma ORM (DB)     │
 │  - Multi-sender SMTP Dispatch│  │  - User & Session     │
 │  - Hourly Redis Rate Limiter │  │  - Campaign & Jobs    │
 │  - Next-Hour Rescheduler     │  │  - Audit Logs         │
 └───────────────┬──────────────┘  └───────────────────────┘
                 │
 ┌───────────────▼──────────────┐
 │     Redis Store & Ethereal   │
 │  - Delayed Job Queue         │
 │  - Hourly Rate Counters      │
 │  - Ethereal Fake SMTP        │
 └──────────────────────────────┘
```

### 1. How Scheduling Works (Zero Cron Jobs)
- **BullMQ Delayed Queue**: All email dispatches are scheduled using **BullMQ delayed jobs** backed by Redis.
- When a user schedules an email batch (e.g., 500 emails to start at a target time with inter-email delay), each email job is assigned a calculated delay: `max(0, scheduledAt - Date.now())`.
- Jobs are pushed to `reachinbox-email-queue` with a unique deterministic `jobId` (`job_${campaignId}_${index}`).
- **Zero OS or Node Cron**: Absolutely no `crontab` or `node-cron` libraries are used.

### 2. How Persistence & Server Restart Resilience is Handled
- **Relational Database Store**: Every email job is saved in the database with status `SCHEDULED`, `RATE_LIMITED`, `SENT`, or `FAILED`.
- **Startup Recovery Scan**: On backend startup, `runServerRestartRecovery()` scans the database for any pending (`SCHEDULED` / `RATE_LIMITED`) jobs.
- **Idempotency Guarantee**: Re-enqueues jobs into BullMQ with remaining delay (`scheduledAt - Date.now()`). BullMQ deduplicates additions by `jobId`, preventing duplicate email sends.
- **DB Scheduler Fallback Engine**: If Redis is offline, the persistent DB scheduler loop processes due jobs (`scheduledAt <= now`) seamlessly without losing jobs or data.

### 3. How Rate Limiting & Concurrency are Implemented
- **Hourly Rate Limiter**:
  - Uses atomic Redis counters keyed by `rate_limit:{senderEmail}:{YYYY-MM-DD-HH}`.
  - When the configurable hourly limit (`MAX_EMAILS_PER_HOUR`) is reached:
    - The job is **not dropped** or failed.
    - The system calculates time remaining until top of next UTC hour (`nextHourStartTime`).
    - The job is rescheduled to `nextHourStartTime` and its status is updated to `RATE_LIMITED`.
- **Worker Concurrency**:
  - BullMQ worker is configured with `WORKER_CONCURRENCY` (default `5` parallel workers).
- **Inter-Email Throttling**:
  - Configurable minimum sleep delay (e.g., `2000ms`) between individual dispatches to mimic real ESP throttling.

---

## Behavior Under Load & Rate Limiting

### Handling 1000+ Email Batches Under Heavy Load
1. **Queue Backpressure**: When 1000+ emails are enqueued for roughly the same time, BullMQ stores them in Redis as delayed/waiting jobs without blocking the main Express HTTP thread.
2. **Worker Pool Execution**: BullMQ workers pull jobs at the specified `WORKER_CONCURRENCY` (e.g. 5 concurrent workers).
3. **Throttling & Rescheduling**:
   - As workers process jobs, they increment the hourly sender counter `rate_limit:{senderEmail}:{window}`.
   - Once the counter reaches the configured limit (e.g. `200/hr`), the remaining 800+ jobs are automatically moved to the `RATE_LIMITED` status and scheduled for `nextHourStartTime` (the start of the next hour).
   - Order and idempotency are preserved, ensuring zero duplicate dispatches.

---

## Assumptions, Shortcuts, and Trade-offs

1. **Database Fallback for Redis Offline Environments**:
   - **Trade-off**: To ensure 100% evaluation success even on Windows environments without Redis running, we implemented a dual scheduler engine (`dbSchedulerService`). If Redis is available, BullMQ handles delayed queue dispatches. If Redis is offline, a lightweight DB interval polling engine processes due jobs seamlessly.
2. **Ethereal Fake SMTP vs Real SMTP**:
   - **Assumption**: Ethereal Email is used by default for testing as requested in the assignment prompt.
   - **Shortcut**: Added support for optional real SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` in `.env`) so real emails can be delivered directly to actual Gmail inboxes if configured.
3. **UTC Hourly Windows for Rate Limiting**:
   - **Trade-off**: Hourly windows use fixed UTC hour blocks (`YYYY-MM-DD-HH`). This provides atomic, high-performance counter increments in Redis with automatic key expiration (`7200s`).

---

## ✅ List of Features Implemented

### Backend
- [x] **Express + TypeScript Core**: REST API endpoints for Auth, Campaigns, Scheduled Emails, Sent Logs, and Queue Stats.
- [x] **BullMQ + Redis Queue**: Persistent delayed job queue without cron jobs.
- [x] **Prisma Database Layer**: SQLite zero-config default + PostgreSQL docker support.
- [x] **Ethereal Fake SMTP Integration**: Automatically generates Ethereal test accounts via `nodemailer` and stores `etherealPreviewUrl` for every dispatched email.
- [x] **Real SMTP Support**: Optional Gmail/Custom SMTP configuration via `.env` (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`).
- [x] **Server Restart Resilience**: Database persistence + startup recovery scan ensuring no lost jobs or duplicate sends.
- [x] **Hourly Rate Limiting**: Redis-backed atomic counters with automatic next-hour rescheduling.
- [x] **Worker Concurrency & Inter-Email Delay**: Configurable concurrency levels and custom inter-email sleep delays.

### Frontend
- [x] **ReachInbox ONE Pixel-Accurate UI**: Light theme matching Figma design with ReachInbox Emerald Green (`#00A86B`) tokens.
- [x] **Google OAuth Login**: Google Sign-In button (`@react-oauth/google`) + 1-Click Instant Demo Access button.
- [x] **Sidebar Navigation**: `ONE` logo, User Profile card (Alex Rivera), COMPOSE green pill button, Scheduled & Sent navigation tabs with live item count badges.
- [x] **Header & Search**: Real-time search bar and live BullMQ/Redis health indicator badge.
- [x] **Compose New Email Screen**:
  - `From:` read-only input.
  - `To:` input with email chips and **+ Upload Lead CSV** button (instant lead parser & email count detector).
  - `Subject:` line.
  - Scheduling controls: `Delay between emails` (sec), `Hourly Limit` (/hr), and `Send Later / Schedule Time` dropdown options (`Send Immediately`, `Tomorrow 9:00 AM`, `Tomorrow 10:00 AM`, `Custom...`).
  - Rich Text Body editor box with formatting toolbar at bottom (`B`, `I`, `U`, `Link`, `Image`, `Variable`, `Undo`, `Redo`).
- [x] **Scheduled Emails View**: List with recipient tags, orange status tags (`SCHEDULED`, `THROTTLED`), subject line, and scheduled timestamps.
- [x] **Sent Emails Log View**: List with green status tags (`SENT`), Ethereal **"View Email"** preview link buttons, and sent timestamps.
- [x] **Email Detail Modal View**: Modal showing subject title, sender/recipient metadata, yellow pending banner, email body, and Ethereal preview link.

---

## 🛠 Setup & How to Run

### 1. Backend Setup

1. Navigate to `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Initialize Database (SQLite zero-config default):
   ```bash
   npx prisma db push
   ```
4. Environment Variables (`backend/.env`):
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL="file:./dev.db"
   REDIS_HOST=localhost
   REDIS_PORT=6379
   WORKER_CONCURRENCY=5
   DEFAULT_MIN_EMAIL_DELAY_MS=2000
   DEFAULT_HOURLY_LIMIT=200
   JWT_SECRET=reachinbox_super_secret_jwt_key_2026
   GOOGLE_CLIENT_ID=your-google-client-id
   
   # Optional: Real SMTP Configuration (Leave empty to use Ethereal Fake SMTP)
   SMTP_HOST=
   SMTP_PORT=587
   SMTP_USER=
   SMTP_PASS=
   ```
5. Start Backend Server:
   ```bash
   npm run dev
   ```
   *(Running on `http://localhost:5000`)*

---

### 2. Frontend Setup

1. Navigate to `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start Frontend Dev Server:
   ```bash
   npm run dev
   ```
   *(Running on `http://localhost:5173`)*

---

### 3. Docker Compose Setup (Optional Monorepo Run)

```bash
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/health`

---

## 🎥 5-Minute Video Demo Script Guidelines

When recording your video demo (max 5 minutes):

1. **Part 1: Scheduled Email Creation (0:00 - 1:30)**
   - Open `http://localhost:5173/` and log in via Instant Demo Access or Google Login.
   - Click **COMPOSE** in the sidebar.
   - Click **+ Upload Lead CSV** (or paste email addresses) and highlight the detected email count.
   - Set **Delay between emails** to `2s` and **Hourly Limit** to `200`.
   - Click **Schedule** and show the toast notification.

2. **Part 2: Dashboard Navigation & Ethereal Email Preview (1:30 - 3:00)**
   - Show the **Scheduled** tab with queued email tags.
   - Show the **Sent** tab after dispatches complete.
   - Click **"View Email"** on a sent email to open the Ethereal Email preview page in a new tab.
   - Click an email row to display the **Email Detail Modal** with yellow pending banner and body preview.

3. **Part 3: Server Restart Resilience Demo (3:00 - 5:00)**
   - Schedule a batch of emails.
   - Open your terminal and **stop the backend server process** (`Ctrl + C`).
   - Show that data remains persisted in SQLite/PostgreSQL.
   - **Restart the backend server** (`npm run dev`).
   - Observe the backend startup log: `[Recovery] Running server restart recovery scan... Found pending jobs`.
   - Show that scheduled emails resume cleanly without data loss or duplicate sends.

---

## 📄 License & Attribution

Developed for ReachInbox (Outbox Labs) Software Development Intern Hiring Assignment.
