<div align="center">

# ⚡ EduSpark

### LMS + Gated Marketplace — Bilingual (AR/EN) · RTL · Light/Dark

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)](https://www.typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-7.10-2D3748?logo=prisma)](https://www.prisma.io)
[![next-intl](https://img.shields.io/badge/next--intl-4.x-emerald)](https://next-intl.dev)
[![Tests](https://img.shields.io/badge/tests-207%20passed-brightgreen)](./eduspark/tests)
[![Build](https://img.shields.io/badge/build-70%2F70%20pages-brightgreen)](./eduspark)
[![Accessibility](https://img.shields.io/badge/A11y-100%2F100-brightgreen)](./eduspark)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**A gated learning + freelance marketplace where proven learners become verified creators.**

[Features](#-features) · [Screenshots](#-screenshots) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [Testing](#-testing)

</div>

---

## 📖 Overview

EduSpark is a **full-stack educational platform** that solves the trust problem in freelance marketplaces:

- 🎓 **Learn** — Take expert-led courses and earn verifiable certificates
- 🏆 **Certify** — Pass a proctored quiz (≥70%) to unlock a unique credential ID
- 🛒 **Sell** — Certified learners become verified creators who offer services
- 🌍 **Bilingual** — Complete AR/EN support with automatic RTL and Light/Dark themes

> **The gated model guarantees quality**: every creator on EduSpark earned their status through the platform's own curriculum — no fake certificates, no external verification.

---

## 📸 Screenshots

### Landing Page

<table>
<tr>
<td align="center" width="50%">
<img src="./eduspark/docs/screenshots/01-landing-en-dark.png" alt="Landing Page (English)" width="100%" />
<br />
<sub><b>English (LTR)</b></sub>
</td>
<td align="center" width="50%">
<img src="./eduspark/docs/screenshots/02-landing-ar-dark.png" alt="Landing Page (Arabic)" width="100%" />
<br />
<sub><b>العربية (RTL)</b></sub>
</td>
</tr>
</table>

### Courses Catalog

<p align="center">
  <img src="./eduspark/docs/screenshots/04-courses-ar.png" alt="Courses Catalog" width="90%" />
</p>

---

## ✨ Features

### 🎯 Multi-Role System

| Role | Access | Dashboard |
|------|--------|-----------|
| **STUDENT** | Courses, quizzes, certificates, career paths | Learning-focused |
| **CREATOR** | All of the above + marketplace (publish services, receive orders) | Creator Studio |
| **CLIENT** | Marketplace, orders, projects (hire creators) | Buyer-focused |
| **ADMIN** | Platform overview, user/course/service moderation | Admin Panel |

**Role promotion**: `STUDENT → CREATOR` via quiz certification only. `CLIENT → STUDENT` via account upgrade button.

### 🌍 Internationalization

- **next-intl v4** with URL-based locale routing (`/ar/...`, `/en/...`)
- **ICU Pluralization** for Arabic (0/1/2/few/many/other)
- **RTL** automatic via `dir` attribute
- **~140 components** fully translated (AR/EN)
- **SEO-friendly** — separate URLs per locale

### 🎨 UI/UX

- **Light / Dark / System** themes via CSS variables
- **Cairo** font for Arabic, **Inter** for English
- **Fully responsive** (mobile-first with `sm:` `md:` `lg:` breakpoints)
- **Accessibility 100/100** (Lighthouse) — WCAG AA compliant
- **Onboarding Tour** for new users (driver.js)
- **Loading Skeletons** on all data-fetching pages
- **Confetti celebration** on quiz pass
- **Global Search** (Ctrl/Cmd + K)
- **PWA** — installable on iOS + Android

### 🤖 AI-Powered

- **AI Assistant** — answers questions, recommends courses (Gemini)
- **Career Path** — generates personalized learning plans
- **Quiz Generation** — creators can auto-generate draft questions

### 🔒 Security

- **NextAuth** (JWT) with role claims re-read from DB (no stale JWT trust)
- **Rate limiting** on all sensitive actions (auth, orders, uploads)
- **Privilege escalation guards** — registration never accepts `CREATOR`/`ADMIN` from client
- **Image upload** with byte-level content sniffing (PNG/JPEG/WebP only)
- **URL scanning** (VirusTotal) on service portfolio links

### 💬 Real-time Chat

- **Socket.IO** server (`eduspark-chat-server/`) with Redis adapter for horizontal scaling
- Course rooms, project rooms, and direct messages

---

## 🏗️ Architecture

```
eduspark-workspace/
├── eduspark/                    # Next.js 16 App Router + Turbopack
│   ├── app/[locale]/           # Locale-based routes
│   │   ├── (public)/           # Home, courses, marketplace, profile, verify
│   │   ├── auth/               # 7 auth pages
│   │   └── dashboard/          # Role-aware dashboards
│   ├── actions/                # Server Actions (business logic)
│   ├── components/             # Reusable UI
│   ├── i18n/                   # next-intl config
│   ├── messages/               # en.json + ar.json (~1500 keys)
│   ├── prisma/                 # Schema + 22 migrations
│   ├── proxy.ts                # NextAuth + next-intl middleware
│   └── tests/                  # 207 Vitest tests
│
├── eduspark-chat-server/       # Socket.IO server
│   └── src/
│       ├── lib/                # JWT, Redis, logger
│       └── types/              # UserRole, events
│
└── eduspark-infra/             # Docker / Nginx / deployment configs
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16.4 (App Router + Turbopack + Server Actions) |
| **Language** | TypeScript 5.9 (strict mode) |
| **Database** | PostgreSQL 16 + Prisma 7.10 |
| **Auth** | NextAuth v5 (JWT) |
| **i18n** | next-intl v4 |
| **Styling** | Tailwind CSS v4 + CSS variables |
| **Realtime** | Socket.IO 4 + Redis adapter |
| **AI** | `@google/genai` (Gemini) |
| **Testing** | Vitest + 207 unit/integration tests |
| **Validation** | Zod v4 |
| **UI Extras** | driver.js (onboarding), canvas-confetti, cmdk |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 22
- **PostgreSQL** ≥ 16
- **Redis** (for chat server + rate limiting)

### Installation

```bash
# 1. Clone
git clone https://github.com/roaaalswidany/EduSpark-WorkSpace.git
cd EduSpark-WorkSpace

# 2. Install all workspaces
npm install

# 3. Environment variables
cp eduspark/.env.example eduspark/.env.local
# Then fill in: DATABASE_URL, NEXTAUTH_SECRET, REDIS_URL, GOOGLE_API_KEY, etc.
```

### Database Setup

```bash
cd eduspark
npx prisma migrate deploy    # Apply 22 migrations
npx prisma generate          # Generate Prisma Client
npm run db:seed              # Seed demo data (optional)
```

### Run Development

```bash
# From root — starts both Next.js (3000) and chat server (3001)
npm run dev
```

Open **http://localhost:3000** — you'll be redirected to `/ar` or `/en` based on your browser.

---

## 🧪 Testing

```bash
cd eduspark
npm test              # 207 tests
npm run test:watch    # watch mode
```

**Testing philosophy:**
- **Zero-regression policy** — every refactor keeps all 207 tests green
- **Business-logic tests** are never modified during i18n/UI changes
- **Concurrency tests** — 8 concurrent enrollments, 5 concurrent reviews return deterministic errors
- **Security tests** — role escalation, JWT forging, rate-limit bypasses

---

## 🌐 Deployment

| Component | Platform |
|-----------|----------|
| Next.js | Vercel / Docker |
| PostgreSQL | Supabase / Neon / RDS |
| Redis | Upstash / Redis Cloud |
| Chat Server | Railway / Fly.io / Docker |

See `eduspark-infra/` for Docker + Nginx examples.

---

## 📚 Documentation

| File | Description |
|------|-------------|
| [`eduspark/docs/i18n-summary.md`](./eduspark/docs/i18n-summary.md) | i18n implementation summary |
| [`eduspark/docs/ERD.md`](./eduspark/docs/ERD.md) | Entity-relationship diagram |
| [`eduspark/docs/TESTING.md`](./eduspark/docs/TESTING.md) | Testing guide |
| [`eduspark/docs/BACKUP.md`](./eduspark/docs/BACKUP.md) | Backup procedures |

---

## 👩‍💻 Author

**Roaa Al-Swidany** — Graduation Project

GitHub: [@roaaalswidany](https://github.com/roaaalswidany)

---

## 📄 License

This project is licensed under the **MIT License** — see [LICENSE](./LICENSE).

---

<div align="center">

**⭐ If you find this project useful, please give it a star!**

</div>