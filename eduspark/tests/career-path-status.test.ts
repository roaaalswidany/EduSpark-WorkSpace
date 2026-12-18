import { describe, it, expect, beforeEach, vi } from "vitest";
import { db } from "@/lib/db";
import { updateStepStatusAction } from "@/actions/career-path/update-step-status";
import { getServerSession } from "next-auth";
import { enroll } from "./helpers/factories";

// ✅ Mock كامل — يشمل getServerSession + default
vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
  default: vi.fn(() => ({
    GET: vi.fn(),
    POST: vi.fn(),
  })),
}));

describe("career path step status — integrity", () => {
  let userId: string;
  let pathId: string;
  let stepId: string;

  beforeEach(async () => {
    // Unique user per test to avoid cross-test pollution
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const user = await db.user.create({
      data: {
        email: `cptest-${stamp}@test.local`,
        name: "CP Test User",
        role: "STUDENT",
        isActive: true,
        emailVerified: new Date(),
        password: "hashed-irrelevant",
      },
    });
    userId = user.id;

    // ✅ All required fields provided
    const path = await db.careerPath.create({
      data: {
        userId,
        goal: "Become a full-stack developer",
        level: "BEGINNER",
        estimatedWeeks: 12,
        status: "ACTIVE",
        steps: {
          create: {
            title: "Learn HTML",
            description: "Master the basics of HTML5",
            estimatedWeeks: 2,
            skills: ["html", "css"],
            order: 1,
            status: "PENDING",
          },
        },
      },
      include: { steps: true },
    });
    pathId = path.id;
    stepId = path.steps[0].id;

    // Mock session for this test
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: userId, email: "test@test.local", role: "STUDENT" },
    } as never);
  });

  it("transitions PENDING → IN_PROGRESS → COMPLETED successfully", async () => {
    const r1 = await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });
    expect(r1.success).toBe(true);
    if (r1.success) expect(r1.statusChanged).toBe(true);

    const r2 = await updateStepStatusAction({ stepId, status: "COMPLETED" });
    expect(r2.success).toBe(true);
    if (r2.success) expect(r2.statusChanged).toBe(true);

    const final = await db.careerPathStep.findUnique({
      where: { id: stepId },
      select: { status: true },
    });
    expect(final?.status).toBe("COMPLETED");
  });

  it("idempotent: same status = no change, no XP", async () => {
    await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });
    const r = await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });

    expect(r.success).toBe(true);
    if (r.success) expect(r.statusChanged).toBe(false);
  });

  it("rejects backwards transition COMPLETED → PENDING", async () => {
    await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });
    await updateStepStatusAction({ stepId, status: "COMPLETED" });

    const r = await updateStepStatusAction({ stepId, status: "PENDING" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toBe("INVALID_TRANSITION");
  });

  it("rejects IN_PROGRESS → PENDING, so start/pause cycling cannot farm STEP_STARTED XP", async () => {
    expect((await updateStepStatusAction({ stepId, status: "IN_PROGRESS" })).success).toBe(true);
    const xpAfterStart = (await db.userStats.findUnique({ where: { userId } }))?.xp ?? 0;
    expect(xpAfterStart).toBeGreaterThan(0);

    for (let i = 0; i < 3; i++) {
      const back = await updateStepStatusAction({ stepId, status: "PENDING" });
      expect(back.success).toBe(false);
      if (!back.success) expect(back.error).toBe("INVALID_TRANSITION");
      const again = await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });
      expect(again.success).toBe(true);
      if (again.success) expect(again.statusChanged).toBe(false); // already IN_PROGRESS
    }

    expect((await db.userStats.findUnique({ where: { userId } }))?.xp).toBe(xpAfterStart);
    expect((await db.careerPathStep.findUnique({ where: { id: stepId } }))?.status).toBe("IN_PROGRESS");
  });

  it("awards each step's XP exactly once over its whole life (start, then completion)", async () => {
    await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });
    const started = (await db.userStats.findUnique({ where: { userId } }))?.xp ?? 0;
    await updateStepStatusAction({ stepId, status: "COMPLETED" });
    const completed = (await db.userStats.findUnique({ where: { userId } }))?.xp ?? 0;
    expect(completed).toBeGreaterThan(started);

    // Nothing can be repeated or undone afterwards: no more XP.
    for (const status of ["IN_PROGRESS", "COMPLETED", "PENDING"] as const) {
      await updateStepStatusAction({ stepId, status });
    }
    expect((await db.userStats.findUnique({ where: { userId } }))?.xp).toBe(completed);
  });

  it("rejects PENDING → COMPLETED (must go through IN_PROGRESS)", async () => {
    const r = await updateStepStatusAction({ stepId, status: "COMPLETED" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toBe("INVALID_TRANSITION");
  });

  it("only ONE of 8 concurrent transitions succeeds (no double XP)", async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }).map(() =>
        updateStepStatusAction({ stepId, status: "IN_PROGRESS" })
      )
    );

    const changed = results.filter((r) => r.success && r.statusChanged);
    expect(changed).toHaveLength(1);

    const final = await db.careerPathStep.findUnique({
      where: { id: stepId },
      select: { status: true },
    });
    expect(final?.status).toBe("IN_PROGRESS");
  });

  it("forbids updating another user's step", async () => {
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: "different-user-id",
        email: "other@test.local",
        role: "STUDENT",
      },
    } as never);

    const r = await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toBe("FORBIDDEN");
  });
});

// ──────────────────────────────────────────────────────────────────────────
// Prerequisite gating (Sequential Learning Path)
// ──────────────────────────────────────────────────────────────────────────

describe("career path prerequisite gating (Sequential Learning)", () => {
  /**
   * Creates a path with N steps in ascending `order`, all PENDING.
   * Sets a fresh session for the created user.
   */
  async function createMultiStepPath(orders: number[]) {
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const user = await db.user.create({
      data: {
        email: `cp-prereq-${stamp}@test.local`,
        name: "CP Prereq User",
        role: "STUDENT",
        isActive: true,
        emailVerified: new Date(),
        password: "hashed-irrelevant",
      },
    });
    const path = await db.careerPath.create({
      data: {
        userId: user.id,
        goal: "Sequential Learning Path",
        level: "BEGINNER",
        estimatedWeeks: 12,
        status: "ACTIVE",
        steps: {
          create: orders.map((order) => ({
            title: `Step ${order}`,
            description: `Description ${order}`,
            estimatedWeeks: 2,
            skills: [`skill-${order}`],
            order,
            status: "PENDING" as const,
          })),
        },
      },
      include: { steps: { orderBy: { order: "asc" } } },
    });
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: user.id, email: "prereq@test.local", role: "STUDENT" },
    } as never);
    return { userId: user.id, pathId: path.id, steps: path.steps };
  }

  it("first step (lowest order) has no prerequisite — it can start immediately", async () => {
    const { steps } = await createMultiStepPath([1, 2]);
    const step1 = steps[0];
    const r = await updateStepStatusAction({ stepId: step1.id, status: "IN_PROGRESS" });
    expect(r.success).toBe(true);
  });

  it("step 2 cannot start while step 1 is PENDING", async () => {
    const { steps } = await createMultiStepPath([1, 2]);
    const step2 = steps[1];
    const r = await updateStepStatusAction({ stepId: step2.id, status: "IN_PROGRESS" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toBe("PREVIOUS_STEP_INCOMPLETE");
    // status must not change
    const final = await db.careerPathStep.findUnique({ where: { id: step2.id } });
    expect(final?.status).toBe("PENDING");
  });

  it("step 2 allowed after step 1 is COMPLETED", async () => {
    const { steps } = await createMultiStepPath([1, 2]);
    const step1 = steps[0];
    const step2 = steps[1];

    // Complete step 1
    expect((await updateStepStatusAction({ stepId: step1.id, status: "IN_PROGRESS" })).success).toBe(true);
    expect((await updateStepStatusAction({ stepId: step1.id, status: "COMPLETED" })).success).toBe(true);

    // Now step 2 can start
    const r = await updateStepStatusAction({ stepId: step2.id, status: "IN_PROGRESS" });
    expect(r.success).toBe(true);
  });

  it("step 3 blocked when step 2 is PENDING (even if step 1 is COMPLETED)", async () => {
    const { steps } = await createMultiStepPath([1, 2, 3]);
    const step1 = steps[0];
    const step3 = steps[2];

    // Complete step 1 only
    await updateStepStatusAction({ stepId: step1.id, status: "IN_PROGRESS" });
    await updateStepStatusAction({ stepId: step1.id, status: "COMPLETED" });

    // Step 3 is blocked — step 2 is still PENDING
    const r = await updateStepStatusAction({ stepId: step3.id, status: "IN_PROGRESS" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toBe("PREVIOUS_STEP_INCOMPLETE");
  });
});

// ──────────────────────────────────────────────────────────────────────────
// Course completion gate (when a step links to a course)
// ──────────────────────────────────────────────────────────────────────────

describe("career path course completion gate", () => {
  async function createPathWithLinkedCourse(opts: {
    isEnrolled: boolean;
    isPassed: boolean;
  }) {
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const user = await db.user.create({
      data: {
        email: `cp-course-${stamp}@test.local`,
        name: "CP Course User",
        role: "STUDENT",
        isActive: true,
        emailVerified: new Date(),
        password: "hashed-irrelevant",
      },
    });

    const course = await db.course.create({
      data: {
        title: "Linked Course",
        slug: `linked-course-${stamp}`,
        description: "d",
        price: 0,
        status: "PUBLISHED",
        creatorId: user.id,
      },
    });

    if (opts.isEnrolled) {
      await enroll(user.id, course.id, { isPassed: opts.isPassed });
    }

    const path = await db.careerPath.create({
      data: {
        userId: user.id,
        goal: "Course-linked path",
        level: "BEGINNER",
        estimatedWeeks: 4,
        status: "ACTIVE",
        steps: {
          create: {
            title: "Linked Step",
            description: "d",
            estimatedWeeks: 2,
            skills: ["skill"],
            order: 1,
            status: "PENDING",
            courseId: course.id,
          },
        },
      },
      include: { steps: true },
    });

    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: user.id, email: "c@test.local", role: "STUDENT" },
    } as never);

    return {
      userId: user.id,
      courseId: course.id,
      pathId: path.id,
      stepId: path.steps[0].id,
    };
  }

  it("cannot start a course-linked step without enrollment (COURSE_NOT_ENROLLED)", async () => {
    const { stepId } = await createPathWithLinkedCourse({
      isEnrolled: false,
      isPassed: false,
    });
    const r = await updateStepStatusAction({ stepId, status: "IN_PROGRESS" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toBe("COURSE_NOT_ENROLLED");

    const final = await db.careerPathStep.findUnique({ where: { id: stepId } });
    expect(final?.status).toBe("PENDING");
  });

  it("can start after enrollment, but cannot complete until the course is passed", async () => {
    const { stepId } = await createPathWithLinkedCourse({
      isEnrolled: true,
      isPassed: false,
    });

    // Start is allowed — user is enrolled
    expect((await updateStepStatusAction({ stepId, status: "IN_PROGRESS" })).success).toBe(true);

    // Complete is refused — course not passed yet
    const r = await updateStepStatusAction({ stepId, status: "COMPLETED" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error).toBe("COURSE_NOT_COMPLETED");

    const final = await db.careerPathStep.findUnique({ where: { id: stepId } });
    expect(final?.status).toBe("IN_PROGRESS");
  });

  it("can start and complete after the course is passed", async () => {
    const { stepId } = await createPathWithLinkedCourse({
      isEnrolled: true,
      isPassed: true,
    });
    expect((await updateStepStatusAction({ stepId, status: "IN_PROGRESS" })).success).toBe(true);
    expect((await updateStepStatusAction({ stepId, status: "COMPLETED" })).success).toBe(true);

    const final = await db.careerPathStep.findUnique({ where: { id: stepId } });
    expect(final?.status).toBe("COMPLETED");
  });

  it("steps without a courseId are not affected by the course gate", async () => {
    // Regression guard — existing flow (no courseId) must keep working.
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const user = await db.user.create({
      data: {
        email: `cp-free-${stamp}@test.local`,
        name: "CP Free User",
        role: "STUDENT",
        isActive: true,
        emailVerified: new Date(),
        password: "hashed-irrelevant",
      },
    });
    const path = await db.careerPath.create({
      data: {
        userId: user.id,
        goal: "Free path",
        level: "BEGINNER",
        estimatedWeeks: 4,
        status: "ACTIVE",
        steps: {
          create: {
            title: "Free Step",
            description: "d",
            estimatedWeeks: 2,
            skills: ["skill"],
            order: 1,
            status: "PENDING",
          },
        },
      },
      include: { steps: true },
    });
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: user.id, email: "f@test.local", role: "STUDENT" },
    } as never);
    const stepId = path.steps[0].id;
    expect((await updateStepStatusAction({ stepId, status: "IN_PROGRESS" })).success).toBe(true);
    expect((await updateStepStatusAction({ stepId, status: "COMPLETED" })).success).toBe(true);
  });
});
