"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { requireFreshSession } from "@/lib/security/fresh-user";
import { emailVerificationOk } from "@/lib/auth/email-policy";
import { db } from "@/lib/db";
import { Role, ServiceStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { cacheInvalidatePattern } from "@/lib/cache";
import { CacheKeys } from "@/lib/cache-keys";
import {
  CreateServiceSchema,
  type CreateServiceInput,
  type CreateServiceResult,
} from "./create-service-schema";
import { scanUrls } from "@/lib/virustotal";
import { limitByUser } from "@/lib/security/action-guard";
import { RateLimits } from "@/lib/security/rate-limit";
import { notifyAdmins } from "@/lib/notifications/notify-admins";

// ─── Slug Utilities ───────────────────────────────────────────────

function toBaseSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

async function resolveUniqueSlug(base: string): Promise<string> {
  let candidate = base;
  let n = 1;
  while (true) {
    const conflict = await db.service.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!conflict) return candidate;
    candidate = `${base}-${n++}`;
  }
}

// ─── Server Action ────────────────────────────────────────────────

export async function createServiceAction(
  rawInput: CreateServiceInput
): Promise<CreateServiceResult> {
  try {
    // 1. Authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { success: false, error: "UNAUTHORIZED" };

    const userId = session.user.id;
    // Authoritative role from DB (JWT role may be stale after upgrade/suspension)
    const fresh = await requireFreshSession(userId, session.user.tokenVersion);
    const role = fresh?.isActive ? fresh.role : undefined;
    if (fresh?.isActive && !emailVerificationOk(fresh)) {
      return { success: false, error: "EMAIL_NOT_VERIFIED" };
    }

    // 2. Role gate: only CREATOR and ADMIN may create services
    if (role !== Role.CREATOR && role !== Role.ADMIN) {
      return { success: false, error: "FORBIDDEN_ROLE" };
    }

    const retryAfter = await limitByUser(RateLimits.SERVICE_WRITE, userId);
    if (retryAfter !== null) return { success: false, error: "RATE_LIMITED" };

    // 3. Input validation
    const parsed = CreateServiceSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: "INVALID_INPUT",
        fieldErrors: parsed.error.flatten().fieldErrors as Partial<
          Record<keyof CreateServiceInput, string[]>
        >,
      };
    }

    const {
      courseId,
      categoryId: userCategoryId,
      title,
      description,
      price,
      deliveryDays,
      revisions,
      tags,
      portfolioLinks,
    } = parsed.data;

    // The category is DERIVED from the certificate's course (creators)
    // or taken from user input (admins). Default to user input.
    let effectiveCategoryId: string | null = userCategoryId;

    // 4. Certificate ownership gate
    // Admins bypass certificate requirement and keep their chosen category.
    if (role !== Role.ADMIN) {
      const certificate = await db.certificate.findUnique({
        where: {
          userId_courseId: { userId, courseId },
        },
        select: {
          id: true,
          course: {
            select: { categoryId: true },
          },
        },
      });

      if (!certificate) {
        return { success: false, error: "NO_CERTIFICATE" };
      }

      // 🔒 Lock the category to the certificate's course category.
      // This prevents a creator from offering a service in a category
      // they have not been certified in.
      if (certificate.course.categoryId) {
        effectiveCategoryId = certificate.course.categoryId;
      } else {
        // If the certified course has no category, force null
        // rather than accepting an arbitrary user-supplied category.
        effectiveCategoryId = null;
      }
    }

    // 4.5. Security scan — block malicious portfolio links (fail-closed)
    // Errors/timeouts are fail-open (logged, not blocked) to protect the demo
    // if VirusTotal is unreachable or the quota is exhausted.
    const scanResults = await scanUrls(portfolioLinks.filter(Boolean));
    const malicious = scanResults.filter((r) => r.status === "malicious");
    if (malicious.length > 0) {
      return {
        success: false,
        error: "MALICIOUS_URL_BLOCKED",
        fieldErrors: {
          portfolioLinks: [
            `Blocked by VirusTotal: ${malicious.map((r) => r.url).join(", ")}`,
          ],
        },
      };
    }
    scanResults
      .filter((r) => r.status === "error" || r.status === "disabled" || r.status === "unknown")
      .forEach((r) =>
        console.warn(
          "[CREATE_SERVICE] URL scan did not complete (fail-open):",
          r.url,
          r.status,
          r.errorMessage
        )
      );

    // 5. Unique slug generation
    const slug = await resolveUniqueSlug(toBaseSlug(title));

    // 6. Persist service
    const service = await db.service.create({
      data: {
        title,
        slug,
        description,
        price,
        deliveryDays,
        revisions,
        tags,
        portfolioLinks,
        status: ServiceStatus.PENDING_REVIEW,
        creatorId: userId,
        categoryId: effectiveCategoryId,
      },
      select: { id: true, slug: true },
    });

    // New services start in PENDING_REVIEW: tell the admins there is something to review.
    await notifyAdmins({
      title: "Service awaiting review",
      body: `"${title}" was submitted for review.`,
      link: "/dashboard/admin/services?status=PENDING_REVIEW",
      exceptUserId: userId,
    });

    revalidatePath("/marketplace");
    revalidatePath("/dashboard/creator/services");

    await cacheInvalidatePattern(CacheKeys.patterns.allServices);

    return { success: true, serviceId: service.id, slug: service.slug };
  } catch (error) {
    console.error("[CREATE_SERVICE_ACTION]", error);
    return { success: false, error: "SERVER_ERROR" };
  }
}
