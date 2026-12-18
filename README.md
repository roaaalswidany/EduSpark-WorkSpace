<div align="center">

# EduSpark

### LMS + Gated Marketplace — Bilingual (AR/EN) · RTL · Light/Dark

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)](https://www.typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-7.10-2D3748?logo=prisma)](https://www.prisma.io)
[![next-intl](https://img.shields.io/badge/next--intl-4.x-emerald)](https://next-intl.dev)
[![Tests](https://img.shields.io/badge/tests-243%20passed%20%C2%B7%207%20skipped-brightgreen)](./eduspark/tests)
[![Build](https://img.shields.io/badge/build-72%2F72%20pages-brightgreen)](./eduspark)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**A gated learning + freelance marketplace where proven learners become verified creators.**

[Features](#-features) · [Screenshots](#-screenshots) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [Testing](#-testing)

</div>

---

## Overview

EduSpark is a **full-stack educational platform** that solves the trust problem in freelance marketplaces:

- **Learn** — Take expert-led courses and earn verifiable certificates
- **Certify** — Pass the certification quiz (80%+) of an approved course to unlock a unique credential ID
- **Sell** — Certified learners become verified creators who offer services
- **Bilingual** — Complete AR/EN support with automatic RTL and Light/Dark themes

> **The gated model guarantees quality**: every creator on EduSpark earned their status through the platform's own curriculum — no fake certificates, no external verification.

---

## Screenshots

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
<sub><b>Arabic (RTL)</b></sub>
</td>
</tr>
</table>

### Courses Catalog

<p align="center">
  <img src="./eduspark/docs/screenshots/04-courses-ar.png" alt="Courses Catalog" width="90%" />
</p>

## Architecture

![EduSpark Architecture](./eduspark/docs/Architecture.png)

EduSpark uses a modern monorepo architecture:
- **Next.js 16** (App Router + Server Actions)
- **Socket.IO** chat server with Redis adapter
- **PostgreSQL** with Prisma ORM
- **next-intl** middleware for locale routing
---

## Features

### Multi-Role System

| Role | Access | Dashboard |
|------|--------|-----------|
| **STUDENT** | Courses, quizzes, certificates, career paths | Learning-focused |
| **CREATOR** | All of the above + marketplace | Creator Studio |
| **CLIENT** | Marketplace, orders, projects | Buyer-focused |
| **ADMIN** | Platform overview, moderation | Admin Panel |

**Role promotion**: STUDENT to CREATOR via quiz certification only.

## Database Schema

![EduSpark ERD](./eduspark/docs/ERD.png)

22 migrations · 15+ models (User, Course, Service, Order, Project, Certificate, Review, ...)

### Internationalization

- **next-intl v4** with URL-based locale routing (`/ar/...`, `/en/...`)
- **ICU Pluralization** for Arabic (0/1/2/few/many/other)
- **RTL** automatic via `dir` attribute
- **~140 components** fully translated (AR/EN)

### UI/UX

- **Light / Dark / System** themes
- **Cairo** font for Arabic, **Inter** for English
- **Accessibility** — WCAG AA–oriented: colour contrast, keyboard navigation and ARIA labels (no automated audit report is stored in the repository)
- **Onboarding Tour** (driver.js)
- **Loading Skeletons** on all data pages
- **Confetti celebration** on quiz pass
- **Global Search** (Ctrl/Cmd + K)
- **PWA** — installable on iOS + Android

### Security

- **NextAuth** (JWT) with role claims re-read from DB
- **Rate limiting** on all sensitive actions
- **Privilege escalation guards** — registration never accepts CREATOR/ADMIN
- **Image upload** with byte-level content sniffing

### Real-time Chat

- **Socket.IO** server with Redis adapter for horizontal scaling

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16.4 (App Router + Turbopack + Server Actions) |
| **Language** | TypeScript 5.9 (strict mode) |
| **Database** | PostgreSQL 16 + Prisma 7.10 |
| **Auth** | NextAuth v5 (JWT) |
| **i18n** | next-intl v4 |
| **Styling** | Tailwind CSS v4 + CSS variables |
| **Theme** | `@wrksz/themes` 2.1.2 (React 19 native) |
| **Realtime** | Socket.IO 4 + Redis adapter |
| **AI** | Google Gemini |
| **Testing** | Vitest + 250 tests (243 passing, 7 skipped) |
| **Validation** | Zod v4 |

---

## Quick Start

### Prerequisites

- **Node.js** >= 22
- **PostgreSQL** >= 16
- **Redis** (for chat + rate limiting)

```bash
git clone https://github.com/roaaalswidany/EduSpark-WorkSpace.git
cd EduSpark-WorkSpace
npm install
cp eduspark/.env.example eduspark/.env.local
# Fill in DATABASE_URL, NEXTAUTH_SECRET, REDIS_URL, etc.

cd eduspark
npx prisma migrate deploy
npx prisma generate

# From root — starts Next.js (3000) and chat server (3001)
cd .. && npm run dev
```

---

## Testing

```bash
cd eduspark
npm test              # 250 tests (243 passing, 7 skipped: chat E2E needs a running chat server)
```

**Testing philosophy:**
- **Zero-regression policy** — every refactor keeps the test suite green
- **Business-logic tests** never modified during i18n/UI changes
- **Concurrency tests** — deterministic errors, never SERVER_ERROR
- **Security tests** — role escalation, JWT forging, rate-limit bypasses

---

## Documentation

| File | Description |
|------|-------------|
| `eduspark/docs/i18n-summary.md` | i18n implementation summary |
| `eduspark/docs/ERD.md` | Entity-relationship diagram |
| `eduspark/docs/TESTING.md` | Testing guide |

---

## Author

**Roaa Al-Swidany** — Graduation Project

GitHub: [@roaaalswidany](https://github.com/roaaalswidany)

---

## License

MIT License — see [LICENSE](./LICENSE).