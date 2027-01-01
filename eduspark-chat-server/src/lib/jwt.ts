// ============================================================================
// ط§ظ„طھط­ظ‚ظ‘ظ‚ ظ…ظ† JWT ط§ظ„طµط§ط¯ط± ط¹ظ† NextAuth
//
// ط§ظ„ط§ط³طھط±ط§طھظٹط¬ظٹط© ط§ظ„ط£ظ…ظ†ظٹط©:
// NextAuth طھظڈطµط¯ط± JWT ظ…ظˆظ‚ظژظ‘ط¹ط§ظ‹ ط¨ظ€ HMAC-SHA256 ط¨ط§ط³طھط®ط¯ط§ظ… NEXTAUTH_SECRET.
// ط®ط§ط¯ظ… ط§ظ„ط¯ط±ط¯ط´ط© ظٹظڈظپظƒظگظ‘ظƒظ‡ ط¨ظ†ظپط³ ط§ظ„ظ…ظپطھط§ط­ (JWT_SECRET ظپظٹ .env).
// ظ„ط§ ظٹظˆط¬ط¯ ط§طھطµط§ظ„ ط´ط¨ظƒظٹ ط¨ظٹظ† ط§ظ„ط®ط§ط¯ظ…ظژظٹظ† â€” ط§ظ„طھط­ظ‚ظ‘ظ‚ طھط´ظپظٹط±ظٹ ظ…ط­ظ„ظٹ ط¨ط§ظ„ظƒط§ظ…ظ„.
// ============================================================================

import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { logger } from "./logger";
import type { Role } from "@prisma/client";

export interface DecodedNextAuthToken {
  sub: string;           // user.id
  email: string;
  name: string;
  role: Role;
  picture: string | null;
  tokenVersion?: number;  // F-13: session revocation
  iat: number;
  exp: number;
  jti?: string;
}

export type JWTVerificationResult =
  | { success: true; payload: DecodedNextAuthToken }
  | { success: false; reason: "EXPIRED" | "INVALID" | "MALFORMED" | "MISSING_CLAIMS" };

/**
 * ظٹظڈظپظƒظگظ‘ظƒ ظˆظٹطھط­ظ‚ظ‘ظ‚ ظ…ظ† طµط­ط© JWT ط§ظ„طµط§ط¯ط± ط¹ظ† NextAuth
 *
 * ط§ظ„ط£ط³ط¨ط§ط¨ ط§ظ„طھظٹ طھط¬ط¹ظ„ ظ‡ط°ظ‡ ط§ظ„ط¯ط§ظ„ط© ط¢ظ…ظ†ط©:
 * 1. algorithms: ["HS256"] ظٹظ…ظ†ط¹ ظ‡ط¬ظˆظ… Algorithm Confusion
 * 2. ط§ظ„طھط­ظ‚ظ‘ظ‚ ظ…ظ† ط§ظ†طھظ‡ط§ط، ط§ظ„طµظ„ط§ط­ظٹط© exp ظٹط­ط¯ط« طھظ„ظ‚ط§ط¦ظٹط§ظ‹ ظپظٹ jwt.verify
 * 3. ظ†طھط­ظ‚ظ‘ظ‚ ظ…ظ† ط§ظ„ط­ظ‚ظˆظ„ ط§ظ„ط¥ظ„ط²ط§ظ…ظٹط© sub ظˆ role ط¨ط¹ط¯ ط§ظ„ظپظƒظ‘
 */
export function verifyNextAuthToken(rawToken: string): JWTVerificationResult {
  if (!rawToken || typeof rawToken !== "string" || rawToken.split(".").length !== 3) {
    return { success: false, reason: "MALFORMED" };
  }

  try {
    const decoded = jwt.verify(rawToken, env.CHAT_JWT_SECRET, {
      algorithms: ["HS256"],
    }) as DecodedNextAuthToken;

    // ط§ظ„طھط­ظ‚ظ‘ظ‚ ظ…ظ† ط§ظ„ط­ظ‚ظˆظ„ ط§ظ„ط¥ظ„ط²ط§ظ…ظٹط©
    if (!decoded.sub || typeof decoded.sub !== "string") {
      logger.warn("JWT missing sub claim");
      return { success: false, reason: "MISSING_CLAIMS" };
    }

    if (!decoded.role || !["STUDENT", "CLIENT", "CREATOR", "ADMIN"].includes(decoded.role)) {
      logger.warn("JWT has invalid role claim", { role: decoded.role });
      return { success: false, reason: "MISSING_CLAIMS" };
    }

    if (!decoded.email) {
      logger.warn("JWT missing email claim");
      return { success: false, reason: "MISSING_CLAIMS" };
    }

    return { success: true, payload: decoded };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return { success: false, reason: "EXPIRED" };
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return { success: false, reason: "INVALID" };
    }

    logger.error("Unexpected JWT verification error", {
      error: error instanceof Error ? error.message : "unknown",
    });
    return { success: false, reason: "INVALID" };
  }
}

/**
 * ظٹط³طھط®ط±ط¬ ط§ظ„طھظˆظƒظ† ظ…ظ† handshake socket
 * ظٹظ‚ط¨ظ„ ط§ظ„طھظˆظƒظ† ظ…ظ†: auth.token ط£ظˆ Authorization header
 */
export function extractTokenFromHandshake(
  auth: Record<string, unknown>,
  headers: Record<string, string | string[] | undefined>
): string | null {
  // ط§ظ„ظ…طµط¯ط± ط§ظ„ط£ظˆظ‘ظ„: socket.handshake.auth.token (ط§ظ„ط·ط±ظٹظ‚ط© ط§ظ„ظ…ظڈظپط¶ظژظ‘ظ„ط©)
  if (auth["token"] && typeof auth["token"] === "string") {
    return auth["token"];
  }

  // ط§ظ„ظ…طµط¯ط± ط§ظ„ط«ط§ظ†ظٹ: Authorization header (Bearer token)
  const authHeader = headers["authorization"];
  if (authHeader && typeof authHeader === "string") {
    const parts = authHeader.split(" ");
    if (parts.length === 2 && parts[0]?.toLowerCase() === "bearer" && parts[1]) {
      return parts[1];
    }
  }

  return null;
}
