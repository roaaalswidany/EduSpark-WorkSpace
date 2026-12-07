import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { switchToStudentAction } from "@/actions/auth/upgrade-role";
import { resetDatabase, createUser } from "./helpers/factories";
import { actAs, resetSession } from "./helpers/session";

const roleOf = async (id: string) => (await db.user.findUniqueOrThrow({ where: { id } })).role;
async function until<T>(fn: () => Promise<T | null | undefined | false>, ms = 4000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v as T;
    if (Date.now() > end) throw new Error("timed out waiting for condition");
    await new Promise((r) => setTimeout(r, 50));
  }
}

beforeEach(async () => { await resetDatabase(); resetSession(); });

describe("switchToStudentAction — the only role change a user can make on their own", () => {
  it("CLIENT → STUDENT works and is written to the audit log", async () => {
    const u = await createUser("CLIENT");
    actAs({ id: u.id, role: "CLIENT" });
    expect(await switchToStudentAction()).toEqual({ success: true });
    expect(await roleOf(u.id)).toBe("STUDENT");
    await until(() => db.auditLog.findFirst({ where: { action: "user.role.switched", targetId: u.id } }));
  });

  it("never changes STUDENT, CREATOR or ADMIN (no privilege can be reached through it)", async () => {
    for (const role of ["STUDENT", "CREATOR", "ADMIN"] as const) {
      const u = await createUser(role);
      actAs({ id: u.id, role });
      expect(await switchToStudentAction()).toMatchObject({ success: false, error: "INVALID_STATE" });
      expect(await roleOf(u.id)).toBe(role);
    }
  });

  it("a forged argument is ignored: the action cannot be steered to ADMIN or CREATOR", async () => {
    const u = await createUser("CLIENT");
    actAs({ id: u.id, role: "CLIENT" });
    const forged = switchToStudentAction as unknown as (role: string) => Promise<unknown>;
    await forged("ADMIN");
    expect(await roleOf(u.id)).toBe("STUDENT"); // the only possible outcome
    const u2 = await createUser("CLIENT");
    actAs({ id: u2.id, role: "CLIENT" });
    await forged("CREATOR");
    expect(await roleOf(u2.id)).toBe("STUDENT");
  });

  it("refuses anonymous callers and suspended accounts", async () => {
    actAs(null);
    expect(await switchToStudentAction()).toMatchObject({ success: false, error: "UNAUTHORIZED" });
    const u = await createUser("CLIENT", { isActive: false });
    actAs({ id: u.id, role: "CLIENT" });
    expect(await switchToStudentAction()).toMatchObject({ success: false, error: "INVALID_STATE" });
    expect(await roleOf(u.id)).toBe("CLIENT");
  });

  it("5 concurrent calls: exactly ONE succeeds (conditional update)", async () => {
    const u = await createUser("CLIENT");
    actAs({ id: u.id, role: "CLIENT" });
    const res = await Promise.all(Array.from({ length: 5 }, () => switchToStudentAction()));
    expect(res.filter((r) => r.success)).toHaveLength(1);
    expect(await roleOf(u.id)).toBe("STUDENT");
  });
});
