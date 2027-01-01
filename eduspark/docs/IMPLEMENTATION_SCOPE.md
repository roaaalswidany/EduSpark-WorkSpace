# EduSpark â€” Implementation Scope

**Version:** 1.0  
**Last Updated:** 2026-11-10  
**Purpose:** Authoritative reference of what is *actually* implemented in the codebase, what is partial, and what is deferred to future phases. Prevents misrepresentation in demos, documentation, and the thesis defense.

---

## Legend

- âœ… **Implemented** â€” Full lifecycle, server-enforced, tested
- ًںں، **Partial** â€” Basic flow works; advanced features deferred
- âڈ¸ï¸ڈ **Deferred** â€” Schema may exist (prepared), but no business logic
- â‌Œ **Out of Scope** â€” Not part of this project

---

## 1. Learning Management (LMS)

| Feature | Status | Notes |
|---|---|---|
| Course creation (creator) | âœ… | DRAFT â†’ PENDING_REVIEW â†’ PUBLISHED |
| Course review gate (admin) | âœ… | Only admin can move PENDING_REVIEW â†’ PUBLISHED |
| Curriculum editor (sections/lessons) | âœ… | Frozen while course is PENDING_REVIEW for the owner |
| Course thumbnail upload | âœ… | Byte-sniffed (PNG/JPEG/WebP), 2MB cap, rate-limited 20/hr |
| Enrollment (free + paid flow) | âœ… | Paid flow records amount but no gateway integration |
| Lesson completion tracking | âœ… | Student-triggered; not video-playback-verified (see آ§6) |
| Course progress calculation | âœ… | Recomputed transactionally with row lock |
| Course completion transition | âœ… | Compare-and-set on `isPassed`, XP awarded once |
| Curriculum accordion (student view) | âœ… | Free preview support |

---

## 2. Quiz & Certification

| Feature | Status | Notes |
|---|---|---|
| Manual quiz authoring | âœ… | Creator authors questions (draft/published status) |
| AI quiz generation (Gemini) | âœ… | 10/hour, guards run before any paid AI call |
| Minimum quiz size for certification | âœ… | `QUIZ_MIN_QUESTIONS_FOR_CERTIFICATION = 4` |
| Quiz attempt limit | âœ… | 3 per 24h per user (row-lock serialized) |
| **Course completion gate** | âœ… | **Enforced server-side: `COURSE_NOT_COMPLETED` rejection** |
| Passing score | âœ… | Per-quiz (`Quiz.passingScore`), default 80% |
| Answer key leak prevention | âœ… | Feedback returned only after passing |
| Certificate issuance | âœ… | Idempotent (`@@unique([userId, courseId])`) |
| STUDENT â†’ CREATOR upgrade | âœ… | Conditional `updateMany` prevents double-escalation |
| Credential ID format | âœ… | `EDU-<base36-timestamp>-<random-hex>` |
| Public certificate verification | âœ… | `/verify/[credentialId]` + JSON API, 60 req/min |
| QR code for certificate | âœ… | Self-contained SVG |

---

## 3. Marketplace (Gated)

| Feature | Status | Notes |
|---|---|---|
| Service creation | âœ… | New services start as `PENDING_REVIEW` |
| Admin service review | âœ… | Approve / Request changes (with reason) |
| Service edit â†’ re-review | âœ… | Owner edits require re-approval for title/desc/links |
| Service thumbnail upload | âœ… | Same hardening pipeline as courses |
| Service activation | âœ… | Only admin can move PENDING_REVIEW â†’ ACTIVE |
| Owner withdraw submission | âœ… | PENDING_REVIEW â†’ PAUSED |
| Catalog filtering/sort | âœ… | Category, price, search, sort |
| Related services | âœ… | Same category, ordered |

---

## 4. Project Workflow (Client â†” Creator)

| Feature | Status | Notes |
|---|---|---|
| Service ordering | âœ… | Creates project + milestones + chat room atomically |
| Milestone lifecycle | âœ… | PENDING â†’ IN_PROGRESS â†’ REVIEW_REQUESTED â†’ APPROVED |
| Delivery submission | âœ… | Note (â‰¤2000 chars) + URL (https-only, â‰¤500 chars) |
| Revision request flow | âœ… | Client can request changes with â‰¥10 char note |
| Project completion | âœ… | Client approves; status â†’ COMPLETED |
| Project reviews | âœ… | Only client of COMPLETED project; immutable; notifies creator |
| **Financial settlement** | âڈ¸ï¸ڈ | **See آ§7 â€” money is recorded, not moved** |

---

## 5. Real-time & Notifications

| Feature | Status | Notes |
|---|---|---|
| Socket.IO chat | âœ… | Redis adapter for horizontal scaling |
| Chat room auto-provisioning | âœ… | Created with each project/order |
| System messages | âœ… | Milestone events, project completion |
| In-app notifications | âœ… | Real-time via Socket.IO |
| Email (SMTP fallback) | âœ… | EmailJS â†’ SMTP chain |
| Email verification | âœ… | Token single-use, expires |
| Password reset | âœ… | Token single-use, rate-limited (5/hour) |

---

## 6. Gamification

| Feature | Status | Notes |
|---|---|---|
| XP system | âœ… | Awarded on lesson, course, quiz, career path events |
| Levels (Bronze â†’ Platinum) | âœ… | Thresholds in `lib/gamification/levels.ts` |
| Badges | âœ… | 15+ catalog entries, idempotent `upsert` |
| Streaks (daily activity) | âœ… | Persisted; 7-day badge earnable |
| Leaderboard | âœ… | Top 20 by XP, initials-only avatars |
| Career paths | âœ… | AI-generated roadmap + state machine |
| **Career path transitions** | âœ… | **Forward-only, `COMPLETED` terminal, idempotent** |
| Anti-farming | âœ… | XP only on real transitions; retakes after certification earn nothing |

---

## 7. Deferred â€” Financial System

The following are **explicitly deferred** to a future phase. Fields exist in the schema as *preparation*, not implementation.

| Feature | Status | Schema | Business Logic |
|---|---|---|---|
| Payment gateway integration | âڈ¸ï¸ڈ | â€” | â‌Œ |
| Escrow transactions | âڈ¸ï¸ڈ | `Project.escrowAmount` (nullable) | â‌Œ |
| Wallet management | âڈ¸ï¸ڈ | `UserStats` (XP only) | â‌Œ |
| Refund processing | âڈ¸ï¸ڈ | â€” | â‌Œ |
| Financial dispute resolution | âڈ¸ï¸ڈ | `ProjectStatus.DISPUTED` (enum) | â‌Œ |

**Important:** `Project.escrowAmount` and `Order.totalAmount` are recorded but **never debited from a real payment method** nor **credited to a creator**. Any marketing or thesis text must not claim payment processing.

---

## 8. Known Limitations

### 8.1 Video Playback Verification

**Current:** Lesson completion is triggered by the student (button click after watching). The system trusts this signal.

**Impact:** A student who clicks through without watching still advances.

**Fix required:** Server-side playback analytics (YouTube API / Vimeo / self-hosted with signed time-tokens).

### 8.2 MinIO CORS

MinIO does not support `PutBucketCors` via the S3 API. For production deployments where the browser and storage are on different origins, CORS must be configured at the server level:

```yaml
# docker-compose.yml
minio:
  environment:
    MINIO_API_CORS_ALLOW_ORIGIN: "https://yourdomain.com"

---

## 9. Post-Review Fixes (2027-01-01)

Following an independent code review (3 reviewers: ChatGPT, Gemini, Claude), **12 findings** were identified, each verified against the code, and fixed across **5 batches** (PRs #44–#48). All findings are documented with evidence in `/docs/REVIEW_FINDINGS.md`.

| Batch | PR | Findings | Summary |
|-------|-----|----------|---------|
| A | #44 | F-05, F-06, F-08 | Rate-limit hardening + CI chat-server |
| B | #45 | F-02, F-04, F-10 | Data integrity + no user enumeration |
| C | #46 | F-01, F-07 | Stale-JWT guards (actions + WS) |
| D | #47 | F-03, F-09, F-12 | Chat: persist-before-broadcast · secret split · presence filter |
| E | #48 | F-11 | Redis-backed chat rate limiter (horizontally consistent) |

**Impact on this document:**
- §3 Marketplace — service creation now also enforces fresh user check + rate limit
- §4 Project Workflow — `Project.completedAt` now preserved alongside `deadline`
- §5 Real-time — messages persisted **before** broadcast; chat rate limiter is now Redis-backed (shared across instances)
- §6 Gamification — XP/badges unchanged
- §7 Financial — unchanged (still deferred)

**Verification:** 243 tests passed · 7 skipped · 0 regressions · CI green.