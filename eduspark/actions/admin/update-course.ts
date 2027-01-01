"use server";

import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { requireFreshSession } from "@/lib/security/fresh-user";
import { db } from "@/lib/db";
import { CourseStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { cacheInvalidatePattern } from "@/lib/cache";
import { CacheKeys } from "@/lib/cache-keys";
import { sendMail } from "@/lib/email/mailer";
import { courseArchivedEmail } from "@/lib/email/templates";
import { auditLog, AuditActions } from "@/lib/security/audit";
import { checkCourseReadiness } from "@/lib/lms/course-review";

const UpdateCourseSchema = z.object({
  courseId: z.string().cuid(),
  action: z.enum(["CHANGE_STATUS"]),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  // Optional rationale recorded in the audit log; required for archiving.
  reason: z.string().trim().max(500).optional(),
});

export type UpdateCourseResult =
  | { success: true }
  | {
      success: false;
      error:
        | "UNAUTHORIZED"
        | "FORBIDDEN"
        | "NOT_FOUND"
        | "INVALID_INPUT"
        | "CANNOT_PUBLISH_EMPTY_COURSE"
        | "QUIZ_TOO_SHORT"
        | "SERVER_ERROR";
    };

export async function updateCourseAction(
  input: z.infer<typeof UpdateCourseSchema>
): Promise<UpdateCourseResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { success: false, error: "UNAUTHORIZED" };
    const actor = await requireFreshSession(session.user.id, session.user.tokenVersion);
    if (!actor?.isActive || actor.role !== "ADMIN") {
      return { success: false, error: "FORBIDDEN" };
    }

    const parsed = UpdateCourseSchema.safeParse(input);
    if (!parsed.success) return { success: false, error: "INVALID_INPUT" };

    const { courseId, action, status, reason } = parsed.data;

    const course = await db.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        title: true,
        status: true,
        creator: { select: { email: true, name: true } },
      },
    });
    if (!course) return { success: false, error: "NOT_FOUND" };

    if (action === "CHANGE_STATUS" && status) {
      const oldStatus = course.status;

      // Archiving requires a rationale (only when transitioning TO ARCHIVED).
      if (
        status === "ARCHIVED" &&
        oldStatus !== "ARCHIVED" &&
        !reason?.trim()
      ) {
        return { success: false, error: "INVALID_INPUT" };
      }

      // Publishing (even by an admin) must meet the same objective rules as a review approval.
      if (status === "PUBLISHED" && oldStatus !== "PUBLISHED") {
        const notReady = await checkCourseReadiness(courseId);
        if (notReady) return { success: false, error: notReady };
      }

      await db.course.update({
        where: { id: courseId },
        data: {
          status: status as CourseStatus,
          ...(status === "PUBLISHED" && oldStatus !== "PUBLISHED"
            ? { reviewedAt: new Date(), reviewedById: session.user.id }
            : {}),
        },
      });

      // ── Audit trail — every status change is recorded ──
      void auditLog({
        action: AuditActions.ADMIN_COURSE_STATUS_CHANGED,
        userId: session.user.id,
        targetType: "Course",
        targetId: courseId,
        metadata: {
          title: course.title,
          previousStatus: oldStatus,
          newStatus: status,
          reason: reason?.trim() ?? null,
        },
        severity: "CRITICAL",
      });

      // Notify creator only on transition TO ARCHIVED
      if (status === "ARCHIVED" && oldStatus !== "ARCHIVED") {
        void sendMail(
          courseArchivedEmail(
            course.creator.email,
            course.creator.name,
            course.title,
            reason?.trim()
          )
        ).catch((err) => console.error("[ADMIN_EMAIL_COURSE]", err));
      }
    }

    // ── Invalidate Redis cache so next visit fetches fresh data ──
    await cacheInvalidatePattern(CacheKeys.patterns.allCourses);

    revalidatePath("/dashboard/admin/courses");
    revalidatePath("/courses");
    revalidatePath("/dashboard/student/courses");
    return { success: true };
  } catch (error) {
    console.error("[UPDATE_COURSE_ACTION]", error);
    return { success: false, error: "SERVER_ERROR" };
  }
}
