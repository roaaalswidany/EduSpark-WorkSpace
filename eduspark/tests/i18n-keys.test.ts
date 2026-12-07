import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import path from "path";

type Dict = { [k: string]: string | Dict };
const load = (l: string): Dict => JSON.parse(readFileSync(path.join(__dirname, "..", "messages", `${l}.json`), "utf8"));
function flat(d: Dict, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v; else Object.assign(out, flat(v, key));
  }
  return out;
}
// ICU argument names, e.g. {count} or {count, plural, ...}; plural BRANCH names are not arguments.
const args = (s: string) => [...new Set([...s.matchAll(/\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?=[,}])/g)].map((m) => m[1]))].sort();

const en = flat(load("en"));
const ar = flat(load("ar"));

describe("translations: English and Arabic stay in sync", () => {
  it("every English key has an Arabic translation", () => {
    expect(Object.keys(en).filter((k) => !(k in ar))).toEqual([]);
  });
  it("no empty strings", () => {
    expect(Object.entries(en).filter(([, v]) => v.trim() === "").map(([k]) => k)).toEqual([]);
    expect(Object.entries(ar).filter(([, v]) => v.trim() === "").map(([k]) => k)).toEqual([]);
  });
  it("both languages use the same ICU arguments in every message", () => {
    const bad = Object.keys(en).filter((k) => k in ar && JSON.stringify(args(en[k])) !== JSON.stringify(args(ar[k])));
    expect(bad).toEqual([]);
  });
});
