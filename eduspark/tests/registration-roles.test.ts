import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { registerAction } from "@/actions/auth/register";
import { resetDatabase } from "./helpers/factories";
import { resetSession } from "./helpers/session";

const PW = "Str0ng!Pass";
beforeEach(async () => { await resetDatabase(); resetSession(); });

async function register(role: unknown, n = 1) {
  const email = `reg${n}-${Date.now()}@test.local`;
  const res = await registerAction({ name: "Reg User", email, password: PW, confirmPassword: PW, role } as Parameters<typeof registerAction>[0]);
  const user = await db.user.findUnique({ where: { email } });
  return { res, user };
}

describe("registration: the client may choose only CLIENT or STUDENT", () => {
  it("CLIENT is accepted", async () => {
    const { res, user } = await register("CLIENT");
    expect(res.success).toBe(true);
    expect(user?.role).toBe("CLIENT");
  });

  it("STUDENT is accepted", async () => {
    const { res, user } = await register("STUDENT");
    expect(res.success).toBe(true);
    expect(user?.role).toBe("STUDENT");
  });

  it.each(["ADMIN", "CREATOR", "admin", "", "SUPERUSER", undefined])(
    "a privileged or unknown value (%s) becomes STUDENT, never ADMIN/CREATOR",
    async (value) => {
      const { res, user } = await register(value);
      expect(res.success).toBe(true);
      expect(user?.role).toBe("STUDENT");
    }
  );

  it.each([null, 7, { role: "ADMIN" }])("a non-string value (%j) is rejected and no account is created", async (value) => {
    const { res, user } = await register(value);
    expect(res.success).toBe(false);
    expect(user).toBeNull();
  });
});
