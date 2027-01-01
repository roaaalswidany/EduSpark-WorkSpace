import { db } from "@/lib/db";
import type { Role } from "@prisma/client";

/**
 * Authoritative role/status read straight from the database.
 *
 * The role inside the NextAuth JWT is a snapshot taken at login and can be up
 * to 30 days stale. Anything that grants privileges (admin mutations, creating
 * services) must use this instead of trusting `session.user.role`.
 */
export interface FreshUser {
  role: Role;
  isActive: boolean;
  emailVerified: Date | null;
  tokenVersion: number;
}

export async function getFreshUser(
  userId: string
): Promise<FreshUser | null> {
  return db.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      isActive: true,
      emailVerified: true,
      tokenVersion: true,
    },
  });
}

/**
 * F-13: Session revocation check.
 *
 * Verifies BOTH:
 *   1. The account is still active (F-01)
 *   2. The session has not been revoked (F-13) — e.g. after a password
 *      change or an admin ban, the DB tokenVersion is incremented and
 *      every older JWT becomes stale.
 *
 * Returns the fresh user, or null if the session must be rejected.
 * Callers should treat `null` as FORBIDDEN / UNAUTHORIZED.
 */
export async function requireFreshSession(
  userId: string,
  sessionTokenVersion: number | undefined
): Promise<FreshUser | null> {
  const fresh = await getFreshUser(userId);
  if (!fresh?.isActive) return null;
  if ((sessionTokenVersion ?? 0) !== fresh.tokenVersion) return null;
  return fresh;
}