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
  // 1️⃣ Static routes — always present, no DB needed
  const staticPaths = ["", "/courses", "/marketplace", "/about", "/privacy", "/terms"];
  const staticRoutes: MetadataRoute.Sitemap = routing.locales.flatMap((locale) =>
    staticPaths.map((path) => ({
      url: `${BASE_URL}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: (path === "" ? "daily" : "weekly") as "daily" | "weekly",
      priority: path === "" ? 1 : 0.8,
    }))
  );

  // 2️⃣ Dynamic routes — try DB, fall back to static-only if unavailable
  //    (happens in Docker CI without DATABASE_URL; safe for Vercel production)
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
    // DB unavailable at build time (Docker CI, preview environments).
    // Vercel production will regenerate with full data after the first hour.
    console.warn(
      "[sitemap] Database unreachable, returning static routes only. " +
        "Dynamic routes will appear once DATABASE_URL is available."
    );
    return staticRoutes;
  }
}