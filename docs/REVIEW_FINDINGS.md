# EduSpark — Code Review Findings

**Date:** 2026-01-01  
**Scope:** Full workspace review (EduSpark GP1)  
**Reviews:** ChatGPT, Gemini, Claude (3 independent)  
**Decision:** All 12 findings FIX_NOW (startup-grade)  
**Status:** ✅ 13/13 findings fixed — 12 via PRs #44-#51 (2027-01-01), F-13 via PR #52 (2027-01-02)

---

## Methodology

Each finding:
1. Reported by ≥1 independent reviewer
2. Verified against actual code (file + line)
3. Confirmed ✅ or marked False Positive ❌
4. Prioritized (P0/P1/P2)
5. Assigned to fix batch (A–E)

---

## Summary — ALL 13 FIXED ✅

| ID | P | Finding | Commit | PR | Status |
|----|---|---------|--------|-----|--------|
| F-01 | P0 | update-project missing getFreshUser | `63f2ad0` | #46 | ✅ Done |
| F-02 | P0 | deadline → completedAt | `782def1` | #45 | ✅ Done |
| F-03 | P0 | Broadcast-before-Persist | `6fc5319` | #47 | ✅ Done |
| F-04 | P0 | Dashboard reads empty Order | `1de382b` | #45 | ✅ Done |
| F-05 | P1 | AUTH_LOGIN_IP 5→30 | `65463be` | #44 | ✅ Done |
| F-06 | P1 | Redis fail-closed in prod | `65463be` | #44 | ✅ Done |
| F-07 | P1 | socket-token/socket-auth missing isActive | `6169ae6` | #46 | ✅ Done |
| F-08 | P1 | CI missing chat server | `bea7825` | #44 | ✅ Done |
| F-09 | P2 | JWT_SECRET shared with NextAuth | `d479b77` | #47 | ✅ Done |
| F-10 | P2 | User Enumeration | `8d9d7b4` | #45 | ✅ Done |
| F-11 | P2 | Chat rate limiter local (Map) | `b238b68` | #48 | ✅ Done |
| F-12 | P2 | Presence misleading | `65408b0` | #47 | ✅ Done |
| **F-13** | **P1** | **Session revocation via tokenVersion** | `55c4286` (10 commits) | **#52** | **✅ Done** |

**12 findings merged at `3560663` (2027-01-01). F-13 merged via PR #52 (2027-01-02).**

### Verification

- **Tests:** 243 passed · 7 skipped (after every batch)
- **Typecheck (eduspark):** 0 errors
- **Typecheck + Build (chat-server):** 0 errors · 32.7kb bundle
- **CI:** all 5 PRs green (GitHub Actions)
- **Regressions:** 0

### Batch → PR map

| Batch | PR | Findings |
|-------|-----|----------|
| A | #44 | F-05 · F-06 · F-08 |
| B | #45 | F-02 · F-04 · F-10 |
| C | #46 | F-01 · F-07 |
| D | #47 | F-03 · F-09 · F-12 |
| E | #48 | F-11 |
| F | #52 | F-13 |

---

## Detailed Findings

### F-01: update-project.ts missing getFreshUser
**Priority:** P0 · **Batch:** C  
**File:** eduspark/actions/projects/update-project.ts  
**Functions:** startMilestoneAction (L60), requestMilestoneReviewAction (L170), requestMilestoneRevisionAction (L321), approveProjectCompletionAction (L435)

**Problem:** None call getFreshUser / limitByUser / isActive. Banned user with stale JWT (up to 30 days) can continue to modify projects.

**Fix:** Add at top of each function:
- const actor = await getFreshUser(userId)
- if (!actor?.isActive) return FORBIDDEN
- const retryAfter = await limitByUser(RateLimits.ACTION_SENSITIVE, userId)
- if (retryAfter !== null) return RATE_LIMITED

---

### F-02: deadline overwritten on project completion
**Priority:** P0 · **Batch:** B  
**File:** eduspark/actions/projects/update-project.ts (L502)  
**Problem:** approveProjectCompletionAction sets deadline: now — wipes original deadline. Project model has no completedAt field.

**Fix:**
1. Add completedAt DateTime? to Project model + migration
2. Change deadline: now → completedAt: now

---

### F-03: Broadcast-before-Persist
**Priority:** P0 · **Batch:** D  
**File:** eduspark-chat-server/src/handlers/message.ts (L179-215)  
**Problem:** emit("message_new") + callback(ok:true) happen BEFORE persistMessageToDatabase. If DB fails: phantom message to receiver, ACK to sender, no DB record.

**Fix:** await persistMessageToDatabase BEFORE io.to().emit() + callback. Wrap in try/catch, return SERVER_ERROR on failure.

---

### F-04: Dashboard reads empty Order table
**Priority:** P0 · **Batch:** B  
**Files:** dashboard/admin/page.tsx (L52, L96), dashboard/page.tsx (L65)  
**Problem:** order-service.ts creates Project (L154), not Order. So db.order.aggregate / db.order.count always return 0. Metrics don't move during demo.

**Fix:** Replace db.order.aggregate with db.project.aggregate (where serviceId not null, status COMPLETED). Replace db.order.count with db.project.count. Update label "Revenue" → "Completed Projects Value".

---

### F-05: AUTH_LOGIN_IP too strict for production
**Priority:** P1 · **Batch:** A  
**File:** eduspark/lib/security/rate-limit.ts (L85)  
**Problem:** limit: IS_PROD ? 5 : 100. 5 attempts per 15 min per IP — OWASP standard for per-USER, not per-IP. Office/shared IP with multiple users locked out.

**Fix:** IS_PROD ? 30 : 100. Keep email limit at 5 (per-user standard).

---

### F-06: Redis fail-open in production
**Priority:** P1 · **Batch:** A  
**File:** eduspark/lib/security/rate-limit.ts (L12)  
**Problem:** const FAIL_CLOSED = process.env.RATE_LIMIT_FAIL_CLOSED === "true". If env var not set → fail-open. In production with Redis down → all rate limits bypassed.

**Fix:** const FAIL_CLOSED = process.env.NODE_ENV === "production" || process.env.RATE_LIMIT_FAIL_CLOSED === "true".

---

### F-07: socket-token/socket-auth missing isActive
**Priority:** P1 · **Batch:** C  
**Files:** api/auth/socket-token/route.ts, chat-server/src/middleware/socket-auth.ts  
**Problem:** Neither checks isActive in DB when issuing/verifying socket token. Banned user keeps WS access.

**Fix:** Call getFreshUser in socket-token route; reject with 403 if !isActive. In socket-auth, verify user exists + isActive before accepting connection.

---

### F-08: CI missing chat server
**Priority:** P1 · **Batch:** A  
**File:** .github/workflows/test.yml  
**Problem:** Lint + typecheck + build only run for eduspark. Chat server never checked in CI.

**Fix:** Add after "Build" step:
- name: Chat server type check
  run: npm --prefix eduspark-chat-server run typecheck
- name: Chat server build
  run: npm --prefix eduspark-chat-server run build

---

### F-09: JWT_SECRET shared with NextAuth
**Priority:** P2 · **Batch:** D  
**File:** api/auth/socket-token/route.ts  
**Problem:** Socket token signed with NEXTAUTH_SECRET. Compromise of chat server → forge NextAuth sessions.

**Fix:** Introduce CHAT_JWT_SECRET (env var) with fallback to NEXTAUTH_SECRET in dev only. Update chat-server JWT_SECRET to match.

---

### F-10: User Enumeration
**Priority:** P2 · **Batch:** B  
**File:** api/auth/[...nextauth]/route.ts (L110-137)  
**Problem:** Different errors: NO_ACCOUNT, INVALID_PASSWORD, ACCOUNT_DISABLED, OAUTH_ACCOUNT. Attacker can probe registered emails.

**Fix:** Unify to INVALID_CREDENTIALS for !user || !passwordMatch. Keep ACCOUNT_DISABLED for isActive (or unify too — decision). Use dummy bcrypt hash to prevent timing leak.

---

### F-11: Chat rate limiter is local Map
**Priority:** P2 · **Batch:** E  
**File:** eduspark-chat-server/src/handlers/message.ts  
**Problem:** rateLimitMap is in-memory per process. With horizontal scaling, limit is multiplied by N instances. Also state/rate-limiter.ts exists (SlidingWindowRateLimiter) but is dead code.

**Fix:** Move rate limiter to Redis Lua script (reuse pattern from lib/security/rate-limit.ts). Delete dead state/rate-limiter.ts.

---

### F-12: Presence misleading
**Priority:** P2 · **Batch:** D  
**File:** eduspark-chat-server/src/handlers/room.ts  
**Problem:** join_room returns ALL participants as online with connectedAt: now. Doesn't check presenceStore.isOnline.

**Fix:** Filter by presenceStore.isOnline(p.user.id) or add isOnline field per user.

---

## Batch Plan

### Batch A — Zero Risk (now)
- F-08: CI
- F-06: Redis fail-closed
- F-05: AUTH_LOGIN_IP

### Batch B — Data Integrity
- F-04: Dashboard queries
- F-10: User enumeration
- F-02: deadline → completedAt (migration)

### Batch C — Security Guards
- F-01: getFreshUser in update-project
- F-07: isActive in socket-token + socket-auth

### Batch D — Chat Server
- F-03: Broadcast-before-Persist
- F-12: Presence filter
- F-09: JWT_SECRET split

### Batch E — Complex
- F-11: Chat rate limiter → Redis

---

## Testing Protocol

After EVERY fix:
1. cd eduspark && npm test — 243 tests must stay green
2. cd eduspark && npm run typecheck — no new errors
3. cd eduspark && npm run build — 72 routes build
4. Manual verification of the fixed feature

## Commit Protocol

One commit per fix:
- git checkout -b fix/F-XX-short-name
- Apply fix
- npm test
- git add -A
- git commit -m "fix(F-XX): short description"
- git push -u origin fix/F-XX-short-name
- Merge to main (or PR)

---

## F-13 — Session revocation via tokenVersion (2027-01-02)

**Priority:** P1 · **PR:** #52 · **Commits:** 10 on ``feat/f-13-session-revocation``

### Problem
After an admin ban or password change, ``getFreshUser`` rejects *new* actions — but the existing JWT stays valid until natural expiry (up to 30 days). A stolen JWT continues to work.

### Fix
``User.tokenVersion Int @default(0)`` — increments on password change and admin ban. ``requireFreshSession(userId, sessionTokenVersion)`` returns the fresh user only if ``isActive && tokenVersion matches``.

### Scope
- Schema + migration ``20270101204417_add_user_token_version``
- Types: ``Session.user.tokenVersion`` (via next-auth augmentation)
- Auth: ``authorize`` + ``jwt`` + ``session`` callbacks
- Increments: ``change-password.ts``, ``admin/update-user.ts`` (ban)
- Enforced in 25 server actions + socket auth (chat-server)
- Socket: ``socket-token/route.ts`` emits ``tokenVersion``; ``socket-auth.ts`` rejects with ``SESSION_REVOKED``

### Special cases
- ``order-service.ts`` — 3 error codes preserved: ``STALE_SESSION`` (missing user) / ``ACCOUNT_DISABLED`` (banned) / ``STALE_SESSION`` (revoked, new)
- ``global-search.ts`` — conditional (anonymous search unaffected)

### Verification
243 tests pass · 0 typecheck errors · chat-server build clean · no new deps