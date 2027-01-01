"use server";

import { z } from "zod";
import { randomUUID } from "crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { requireFreshSession } from "@/lib/security/fresh-user";
import { limitByUser } from "@/lib/security/action-guard";
import { RateLimits } from "@/lib/security/rate-limit";
import { Role } from "@prisma/client";
import {
  s3Client,
  UPLOAD_BUCKET,
  MAX_FILE_SIZE_BYTES,
  ALLOWED_MIME_TYPES,
} from "@/lib/s3-client";

// أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬ Schema أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬

const RequestUploadSchema = z.object({
  fileName: z.string().min(1, "File name is required.").max(255),
  mimeType: z.string().refine((v) => ALLOWED_MIME_TYPES.has(v), {
    message: "This file type is not permitted.",
  }),
  fileSizeBytes: z
    .number()
    .int()
    .positive()
    .max(MAX_FILE_SIZE_BYTES, "File exceeds the 25MB limit."),
  context: z.enum(["MILESTONE", "CHAT_ROOM", "LESSON"]),
  contextId: z.string().cuid("Invalid context identifier."),
});

export type RequestUploadInput = z.infer<typeof RequestUploadSchema>;

export type RequestUploadResult =
  | {
      success: true;
      attachmentId: string;
      uploadUrl: string;
      storageKey: string;
      expiresInSeconds: number;
    }
  | {
      success: false;
      error:
        | "UNAUTHORIZED"
        | "INVALID_INPUT"
        | "FORBIDDEN"
        | "CONTEXT_NOT_FOUND"
        | "COURSE_LOCKED"
        | "RATE_LIMITED"
        | "SERVER_ERROR";
      fieldErrors?: Partial<Record<keyof RequestUploadInput, string[]>>;
    };

// أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬ Helpers أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-100);
}

// أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬ Action أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬أ¢â€‌â‚¬

export async function requestUploadAction(
  rawInput: RequestUploadInput
): Promise<RequestUploadResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { success: false, error: "UNAUTHORIZED" };
    const userId = session.user.id;

    const actor = await requireFreshSession(userId, session.user.tokenVersion);
    if (!actor?.isActive) return { success: false, error: "FORBIDDEN" };

    const retryAfter = await limitByUser(RateLimits.UPLOAD_REQUEST, userId);
    if (retryAfter !== null) return { success: false, error: "RATE_LIMITED" };

    const parsed = RequestUploadSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: "INVALID_INPUT",
        fieldErrors: parsed.error.flatten().fieldErrors as Partial<
          Record<keyof RequestUploadInput, string[]>
        >,
      };
    }

    const { fileName, mimeType, fileSizeBytes, context, contextId } = parsed.data;

    // أ¢â€‌â‚¬أ¢â€‌â‚¬ Authorization: check the user can upload to this context أ¢â€‌â‚¬أ¢â€‌â‚¬
    if (context === "MILESTONE") {
      const milestone = await db.milestone.findUnique({
        where: { id: contextId },
        select: {
          project: {
            select: { clientId: true, creatorId: true, status: true },
          },
        },
      });

      if (!milestone) return { success: false, error: "CONTEXT_NOT_FOUND" };

      if (
        milestone.project.status === "COMPLETED" ||
        milestone.project.status === "CANCELLED"
      ) {
        return { success: false, error: "FORBIDDEN" };
      }

      const isParticipant =
        milestone.project.clientId === userId ||
        milestone.project.creatorId === userId;

      if (!isParticipant) return { success: false, error: "FORBIDDEN" };
    } else if (context === "CHAT_ROOM") {
      const participant = await db.chatRoomParticipant.findUnique({
        where: { userId_chatRoomId: { userId, chatRoomId: contextId } },
        select: { userId: true },
      });

      if (!participant) return { success: false, error: "FORBIDDEN" };
    } else if (context === "LESSON") {
      // Only the course creator can attach materials, and only while draft.
      // Admin is a reviewer, not an editor.
      const lesson = await db.lesson.findUnique({
        where: { id: contextId },
        select: {
          section: {
            select: { course: { select: { creatorId: true, status: true } } },
          },
        },
      });

      if (!lesson) return { success: false, error: "CONTEXT_NOT_FOUND" };

      const course = lesson.section.course;
      if (course.creatorId !== userId) return { success: false, error: "FORBIDDEN" };
      if (course.status !== "DRAFT") return { success: false, error: "COURSE_LOCKED" };
    }

    // أ¢â€‌â‚¬أ¢â€‌â‚¬ Unique, hierarchical storage key أ¢â€‌â‚¬أ¢â€‌â‚¬
    const storageKey = `${context.toLowerCase()}/${contextId}/${randomUUID()}-${sanitizeFileName(fileName)}`;

    const command = new PutObjectCommand({
      Bucket: UPLOAD_BUCKET,
      Key: storageKey,
      ContentType: mimeType,
      ContentLength: fileSizeBytes,
    });

    const expiresInSeconds = 300;
    const uploadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: expiresInSeconds,
      signableHeaders: new Set(["content-length", "content-type"]),
    });

    const attachment = await db.attachment.create({
      data: {
        fileName,
        mimeType,
        fileSizeBytes,
        storageKey,
        status: "PENDING",
        uploadedById: userId,
        ...(context === "MILESTONE"
          ? { milestoneId: contextId }
          : context === "CHAT_ROOM"
          ? { chatRoomId: contextId }
          : { lessonId: contextId }),
      },
      select: { id: true },
    });

    return {
      success: true,
      attachmentId: attachment.id,
      uploadUrl,
      storageKey,
      expiresInSeconds,
    };
  } catch (error) {
    console.error("[REQUEST_UPLOAD_ACTION]", error);
    return { success: false, error: "SERVER_ERROR" };
  }
}
