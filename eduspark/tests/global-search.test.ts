import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { globalSearchAction } from "@/actions/search/global-search";
import { resetDatabase, createUser, createCategory } from "./helpers/factories";
import { actAs, resetSession } from "./helpers/session";

const Q = "zzmarker";
let seq = 0;
const uniq = () => `${Date.now()}-${++seq}-${Math.random().toString(36).slice(2, 7)}`;

async function makeCourse(status: "DRAFT" | "PENDING_REVIEW" | "PUBLISHED", creatorId: string) {
  return db.course.create({ data: { title: `Course ${Q} ${status}`, slug: `sc-${uniq()}`, description: "d", price: 0, status, creatorId } });
}
async function makeService(status: "ACTIVE" | "PAUSED" | "PENDING_REVIEW" | "ARCHIVED", creatorId: string) {
  const cat = await createCategory();
  return db.service.create({ data: { title: `Service ${Q} ${status}`, slug: `ss-${uniq()}`, description: "d", price: 100, deliveryDays: 3, creatorId, categoryId: cat.id, status } });
}

beforeEach(async () => { await resetDatabase(); resetSession(); });

describe("globalSearchAction — what each caller may see", () => {
  it("anonymous visitors see only PUBLISHED courses and ACTIVE services", async () => {
    const creator = await createUser("CREATOR");
    await makeCourse("PUBLISHED", creator.id); await makeCourse("DRAFT", creator.id); await makeCourse("PENDING_REVIEW", creator.id);
    await makeService("ACTIVE", creator.id); await makeService("PAUSED", creator.id); await makeService("PENDING_REVIEW", creator.id); await makeService("ARCHIVED", creator.id);
    actAs(null);
    const res = await globalSearchAction(Q);
    expect(res.courses.map((c) => c.title)).toEqual([`Course ${Q} PUBLISHED`]);
    expect(res.services.map((s) => s.title)).toEqual([`Service ${Q} ACTIVE`]);
  });

  it("users are never returned to anonymous visitors or non-admins", async () => {
    await createUser("STUDENT", { name: `${Q} Person` });
    const student = await createUser("STUDENT");
    actAs(null);
    expect((await globalSearchAction(Q)).users).toEqual([]);
    actAs({ id: student.id, role: "STUDENT" });
    expect((await globalSearchAction(Q)).users).toEqual([]);
  });

  it("a real admin can search users", async () => {
    const person = await createUser("STUDENT", { name: `${Q} Person` });
    const admin = await createUser("ADMIN");
    actAs({ id: admin.id, role: "ADMIN" });
    const res = await globalSearchAction(Q);
    expect(res.users.map((u) => u.id)).toEqual([person.id]);
  });

  it("a stale ADMIN session (the database says STUDENT) gets no users", async () => {
    await createUser("STUDENT", { name: `${Q} Person` });
    const demoted = await createUser("STUDENT");
    actAs({ id: demoted.id, role: "ADMIN" }); // JWT still claims ADMIN
    expect((await globalSearchAction(Q)).users).toEqual([]);
  });

  it("a suspended admin gets no users", async () => {
    await createUser("STUDENT", { name: `${Q} Person` });
    const admin = await createUser("ADMIN", { isActive: false });
    actAs({ id: admin.id, role: "ADMIN" });
    expect((await globalSearchAction(Q)).users).toEqual([]);
  });

  it("too short or too long queries return nothing", async () => {
    const creator = await createUser("CREATOR");
    await makeCourse("PUBLISHED", creator.id);
    actAs(null);
    expect((await globalSearchAction("z")).courses).toEqual([]);
    expect((await globalSearchAction(Q.repeat(20))).courses).toEqual([]);
  });

  it("is rate-limited: after 60 requests a minute the 61st returns nothing", async () => {
    const creator = await createUser("CREATOR");
    await makeCourse("PUBLISHED", creator.id);
    actAs(null);
    for (let i = 0; i < 60; i++) expect((await globalSearchAction(Q)).courses).toHaveLength(1);
    expect((await globalSearchAction(Q)).courses).toEqual([]);
  });
});
