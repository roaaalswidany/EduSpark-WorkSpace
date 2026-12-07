"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { auditLog, AuditActions } from "@/lib/security/audit";

export type SwitchRoleResult =
  | { success: true }
  | { success: false; error: "UNAUTHORIZED" | "INVALID_STATE" | "SERVER_ERROR" };

/**
 * A client who registered as CLIENT may start learning (CLIENT → STUDENT).
 *
 * SECURITY: a Server Action is a public HTTP endpoint, so this function takes NO input —
 * there is no role value for a caller to forge (the TypeScript type of an argument is not
 * enforced at runtime). The update is conditional (`role = CLIENT`, active account), so no
 * other role can be reached through it: not CREATOR (earned only by a certification) and
 * not ADMIN. Anything else matches zero rows and is refused.
 */
export async function switchToStudentAction(): Promise<SwitchRoleResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return { success: false, error: "UNAUTHORIZED" };
    const userId = session.user.id;

    const res = await db.user.updateMany({
      where: { id: userId, role: "CLIENT", isActive: true },
      data: { role: "STUDENT" },
    });
    if (res.count !== 1) return { success: false, error: "INVALID_STATE" };

    void auditLog({
      action: AuditActions.USER_ROLE_SWITCHED,
      userId,
      targetType: "User",
      targetId: userId,
      metadata: { from: "CLIENT", to: "STUDENT" },
    });
    revalidatePath("/", "layout");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("[SWITCH_TO_STUDENT]", error);
    return { success: false, error: "SERVER_ERROR" };
  }
}
