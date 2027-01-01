"use server";

import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import {
  ProjectStatus,
  MilestoneStatus,
  ChatRoomType,
  ServiceStatus,
  Role,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { emitNotification } from "@/lib/notifications/emit";
import { awardXP } from "@/lib/gamification/award";
import { getFreshUser } from "@/lib/security/fresh-user";
import { emailVerificationOk } from "@/lib/auth/email-policy";
import { limitByUser } from "@/lib/security/action-guard";
import { RateLimits } from "@/lib/security/rate-limit";

// ─── Utility ──────────────────────────────────────────────────────────────────

function addCalendarDays(from: Date, days: number): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d;
}

// ─── Schema ───────────────────────────────────────────────────────────────────

const OrderServiceSchema = z.object({
  serviceId: z.string().cuid("Invalid service ID."),
  requirements: z
    .string()
    .min(20, "Please describe your requirements in at least 20 characters.")
    .max(2000, "Requirements must be at most 2000 characters.")
    .trim(),
});

export type OrderServiceInput = z.infer<typeof OrderServiceSchema>;

export type OrderServiceResult =
  | { success: true; projectId: string; chatRoomId: string }
  | {
      success: false;
      error:
        | "UNAUTHORIZED"
        | "STALE_SESSION"
        | "ACCOUNT_DISABLED"
        | "EMAIL_NOT_VERIFIED"
        | "RATE_LIMITED"
        | "INVALID_INPUT"
        | "SERVICE_NOT_FOUND"
        | "SERVICE_INACTIVE"
        | "SELF_ORDER"
        | "SERVER_ERROR"
        | "CANNOT_ENROLL_OWN_COURSE"
        | "ADMIN_CANNOT_PARTICIPATE"
        | "INVALID_INPUT"
        | "SERVER_ERROR";
        
      fieldErrors?: Partial<Record<keyof OrderServiceInput, string[]>>;
    };

// ─── Action ───────────────────────────────────────────────────────────────────

export async function orderServiceAction(
  rawInput: OrderServiceInput
): Promise<OrderServiceResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { success: false, error: "UNAUTHORIZED" };

    const { id: clientId, name: clientName } = session.user;

    if (session.user.role === Role.ADMIN) {
  return { success: false, error: "ADMIN_CANNOT_PARTICIPATE" };
}

    // ── Guard: verify session user still exists in DB ─────────────────────────
    // Handles stale JWT sessions after DB reset / re-seed.
    const client = await getFreshUser(clientId);

    if (!client) {
      console.warn(
        `[ORDER_SERVICE_ACTION] Stale session for userId=${clientId} — user not found in DB`
      );
      return { success: false, error: "STALE_SESSION" };
    }

    // A suspended account must not place orders (JWT may still be valid).
    if (!client.isActive) return { success: false, error: "ACCOUNT_DISABLED" };

    // F-13: verify session has not been revoked (password change / ban)
    if ((session.user.tokenVersion ?? 0) !== client.tokenVersion) {
      return { success: false, error: "STALE_SESSION" };
    }
    if (!emailVerificationOk(client)) return { success: false, error: "EMAIL_NOT_VERIFIED" };

    const retryAfter = await limitByUser(RateLimits.ORDER_CREATE, clientId);
    if (retryAfter !== null) return { success: false, error: "RATE_LIMITED" };

    const parsed = OrderServiceSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: "INVALID_INPUT",
        fieldErrors: parsed.error.flatten().fieldErrors as Partial<
          Record<keyof OrderServiceInput, string[]>
        >,
      };
    }

    const { serviceId, requirements } = parsed.data;

    // ── Fetch service with creator ────────────────────────────────────────────
    const service = await db.service.findUnique({
      where: { id: serviceId },
      select: {
        id: true,
        title: true,
        price: true,
        deliveryDays: true,
        status: true,
        creatorId: true,
        creator: { select: { id: true, name: true, isActive: true } },
      },
    });

    if (!service) return { success: false, error: "SERVICE_NOT_FOUND" };
    if (service.status !== ServiceStatus.ACTIVE) {
      return { success: false, error: "SERVICE_INACTIVE" };
    }
    if (!service.creator.isActive) {
      return { success: false, error: "SERVICE_INACTIVE" };
    }
    if (service.creatorId === clientId) {
      return { success: false, error: "SELF_ORDER" };
    }

    const deliveryDeadline = addCalendarDays(new Date(), service.deliveryDays);
    const deadlineFmt = deliveryDeadline.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    // ── Atomic transaction ────────────────────────────────────────────────────
    //   ① Create Project
    //   ② Create default Milestone
    //   ③ Create ChatRoom (PROJECT type)
    //   ④ Add both parties as participants
    //   ⑤ Post system message
    //   ⑥ Create DB notification for creator

    const result = await db.$transaction(async (tx) => {
      // ① Project
      const project = await tx.project.create({
        data: {
          title: `${service.title} — Order`,
          description: requirements,
          budget: service.price,
          deadline: deliveryDeadline,
          status: ProjectStatus.PENDING,
          tags: [],
          clientId,
          creatorId: service.creatorId,
          serviceId,
        },
        select: { id: true },
      });

      // ② Default milestone
      await tx.milestone.create({
        data: {
          title: "Final Delivery",
          description: `Complete and deliver all requirements for "${service.title}".`,
          dueDate: deliveryDeadline,
          status: MilestoneStatus.PENDING,
          order: 1,
          amount: service.price,
          projectId: project.id,
        },
      });

      // ③ ChatRoom
      const chatRoom = await tx.chatRoom.create({
        data: { type: ChatRoomType.PROJECT, projectId: project.id },
        select: { id: true },
      });

      // ④ Participants
      await tx.chatRoomParticipant.createMany({
        data: [
          { userId: clientId, chatRoomId: chatRoom.id },
          { userId: service.creatorId, chatRoomId: chatRoom.id },
        ],
        skipDuplicates: true,
      });

      // ⑤ System message
      await tx.chatMessage.create({
        data: {
          chatRoomId: chatRoom.id,
          senderId: clientId,
          isSystem: true,
          content: `Project created. Delivery expected by ${deadlineFmt}.`,
        },
      });

      // ⑥ Creator notification (DB row)
      const notification = await tx.notification.create({
        data: {
          userId: service.creatorId,
          title: "New Project Order 🎯",
          body: `${clientName ?? "A client"} ordered "${service.title}". Review the requirements and begin work.`,
          link: `/dashboard/projects/${project.id}`,
        },
        select: {
          id: true,
          title: true,
          body: true,
          link: true,
          isRead: true,
          createdAt: true,
        },
      });

      return { project, chatRoom, notification };
    });

    // ── Emit real-time notification to creator (fire-and-forget) ─────────────
        // ── Award XP to seller (fire-and-forget) ────────────────────────
    void awardXP(service.creatorId, "ORDER_RECEIVED").catch((err) =>
      console.error("[GAMIFICATION] order received XP:", err)
    );

    void emitNotification({
      userId: service.creatorId,
      notification: {
        id: result.notification.id,
        title: result.notification.title,
        body: result.notification.body,
        link: result.notification.link,
        isRead: result.notification.isRead,
        createdAt: result.notification.createdAt.toISOString(),
      },
    });

    revalidatePath("/dashboard/projects");
    revalidatePath("/dashboard/orders");
    revalidatePath("/dashboard/creator/orders");

    return {
      success: true,
      projectId: result.project.id,
      chatRoomId: result.chatRoom.id,
    };
  } catch (error) {
    console.error("[ORDER_SERVICE_ACTION]", error);
    return { success: false, error: "SERVER_ERROR" };
  }
}
