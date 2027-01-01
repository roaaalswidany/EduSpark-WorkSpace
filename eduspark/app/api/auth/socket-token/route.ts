import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { getFreshUser } from "@/lib/security/fresh-user";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    // getToken WITHOUT raw returns the DECODED payload (NextAuth handles
    // the JWE decryption internally using NEXTAUTH_SECRET).
    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token) {
      return NextResponse.json(
        { error: "No active session found." },
        { status: 401 }
      );
    }

    // Re-sign as a standard JWS (HS256) â€” 3 parts â€” that the chat server
    // can verify with jsonwebtoken using the same secret.
    // F-07: verify the account is still active (stale JWT protection)
    const userId = (token.id ?? token.sub) as string | undefined;
    if (!userId) {
      return NextResponse.json(
        { error: "Missing user id in session." },
        { status: 401 }
      );
    }
    const fresh = await getFreshUser(userId);
    if (!fresh?.isActive) {
      return NextResponse.json(
        { error: "Account has been disabled." },
        { status: 403 }
      );
    }

    // F-13: verify session has not been revoked (password change / ban)
    if ((token.tokenVersion ?? 0) !== fresh.tokenVersion) {
      return NextResponse.json(
        { error: "Session has been revoked. Please sign in again." },
        { status: 403 }
      );
    }

    // F-09: sign chat tokens with CHAT_JWT_SECRET (isolated from NEXTAUTH_SECRET).
    // Fallback to NEXTAUTH_SECRET only in dev/test — production requires explicit config.
    const secret =
      process.env.CHAT_JWT_SECRET ??
      (process.env.NODE_ENV !== "production"
        ? process.env.NEXTAUTH_SECRET
        : undefined);
    if (!secret) {
      return NextResponse.json(
        { error: "Server misconfiguration: CHAT_JWT_SECRET missing." },
        { status: 500 }
      );
    }

    const chatToken = jwt.sign(
  {
    sub: token.sub ?? token.id,
    id: token.id ?? token.sub,
    name: token.name,
    email: token.email,
    role: token.role,
    picture: token.picture,
    tokenVersion: fresh.tokenVersion,  // F-13
  },
  secret,
  { algorithm: "HS256", expiresIn: "1h" }
);

    return NextResponse.json(
      { token: chatToken },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  } catch (error) {
    console.error("[SOCKET_TOKEN_ROUTE]", error);
    return NextResponse.json(
      { error: "Failed to retrieve authentication token." },
      { status: 500 }
    );
  }
}
