/* eslint-disable @typescript-eslint/no-unused-vars */
import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { CourseStatus, ServiceStatus } from "@prisma/client";
import { routing } from "@/i18n/routing";

export const revalidate = 3600;

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static routes — always present, never depend on DB
  const staticPaths = ["", "/courses", "/marketplace", "/about", "/privacy", "/terms"];
  const staticRoutes: MetadataRoute.Sitemap = routing.locales.flatMap((locale) =>
    staticPaths.map((path) => ({
      url: `${BASE_URL}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: (path === "" ? "daily" : "weekly") as "daily" | "weekly",
      priority: path === "" ? 1 : 0.8,
    }))
  );

  // Dynamic routes — wrap in try/catch so CI/Docker builds without DB don't fail.
  try {
    const [courses, services] = await Promise.all([
      db.course.findMany({
        where: { status: CourseStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
        take: 5000,
      }),
      db.service.findMany({
        where: { status: ServiceStatus.ACTIVE },
        select: { slug: true, updatedAt: true },
        take: 5000,
      }),
    ]);

    const courseRoutes: MetadataRoute.Sitemap = routing.locales.flatMap((locale) =>
      courses.map((c) => ({
        url: `${BASE_URL}/${locale}/courses/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }))
    );

    const serviceRoutes: MetadataRoute.Sitemap = routing.locales.flatMap((locale) =>
      services.map((s) => ({
        url: `${BASE_URL}/${locale}/marketplace/services/${s.slug}`,
        lastModified: s.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      }))
    );

    return [...staticRoutes, ...courseRoutes, ...serviceRoutes];
  } catch (error) {
    // DB unavailable (e.g., Docker CI without DATABASE_URL) — return static only.
    // Runtime will regenerate with full data thanks to `revalidate`.
    console.warn("[sitemap] DB unavailable, returning static routes only.");
    return staticRoutes;
  }
}