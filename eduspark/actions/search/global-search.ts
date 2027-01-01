"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { CourseStatus, ServiceStatus } from "@prisma/client";
import { headers } from "next/headers";
import { checkRateLimit, RateLimits, getClientIdentifier } from "@/lib/security/rate-limit";
import { requireFreshSession } from "@/lib/security/fresh-user";

export type SearchResultType = "course" | "service" | "user";

export interface SearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle?: string;
  href: string;
}

export interface SearchResponse {
  courses: SearchResult[];
  services: SearchResult[];
  users: SearchResult[];
}

const EMPTY: SearchResponse = { courses: [], services: [], users: [] };

export async function globalSearchAction(query: string): Promise<SearchResponse> {
  const q = query.trim();
  if (q.length < 2 || q.length > 100) return EMPTY;

  const session = await getServerSession(authOptions);
  // Public endpoint that runs ILIKE scans: rate-limit per user, or per IP when anonymous.
  const limit = await checkRateLimit(
    RateLimits.SEARCH,
    getClientIdentifier(await headers(), session?.user?.id)
  );
  if (!limit.allowed) return EMPTY;

  // The admin-only user search must not trust a stale JWT role: read it from the database.
  const actor = session?.user?.id ? await requireFreshSession(session.user.id, session.user.tokenVersion) : null;
  const isAdmin = !!actor?.isActive && actor.role === "ADMIN";

  try {
    const [courses, services, users] = await Promise.all([
      db.course.findMany({
        where: {
          status: CourseStatus.PUBLISHED,
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        },
        select: { id: true, title: true, slug: true, level: true },
        take: 5,
        orderBy: { totalRating: "desc" },
      }),
      db.service.findMany({
        where: {
          status: ServiceStatus.ACTIVE,
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        },
        select: { id: true, title: true, slug: true, price: true },
        take: 5,
        orderBy: { createdAt: "desc" },
      }),
      isAdmin
        ? db.user.findMany({
            where: {
              isActive: true,
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { headline: { contains: q, mode: "insensitive" } },
              ],
            },
            select: { id: true, name: true, headline: true },
            take: 5,
          })
        : Promise.resolve([]),
    ]);

    return {
      courses: courses.map((c) => ({
        id: c.id,
        type: "course" as const,
        title: c.title,
        subtitle: c.level,
        href: `/courses/${c.slug}`,
      })),
      services: services.map((s) => ({
        id: s.id,
        type: "service" as const,
        title: s.title,
        subtitle: `$${Number(s.price).toFixed(0)}`,
        href: `/marketplace/services/${s.slug}`,
      })),
      users: users.map((u) => ({
        id: u.id,
        type: "user" as const,
        title: u.name,
        subtitle: u.headline ?? undefined,
        href: `/profile/${u.id}`,
      })),
    };
  } catch (err) {
    console.error("[GLOBAL_SEARCH]", err);
    return EMPTY;
  }
}
