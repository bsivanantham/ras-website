import { test } from "node:test";
import assert from "node:assert/strict";
import { storedFirst, visibleTo } from "./merge.ts";

test("storedFirst puts stored items first, newest first, then built-in unchanged", () => {
  const stored = [{ t: "2026-12-01", v: "a" }, { t: "2026-12-05", v: "b" }];
  assert.deepEqual(storedFirst(stored, ["x", "y"], (s) => s.v, (s) => s.t), ["b", "a", "x", "y"]);
});

test("storedFirst with nothing stored returns the built-in list", () => {
  assert.deepEqual(storedFirst(null, ["x"], (s: { v: string }) => s.v, () => ""), ["x"]);
});

test("visibleTo hides members-only items from logged-out visitors", () => {
  const items = [{ access: "public" as const }, { access: "member" as const }];
  assert.deepEqual(visibleTo(items, false), [{ access: "public" }]);
  assert.equal(visibleTo(items, true).length, 2);
  assert.deepEqual(visibleTo(undefined, true), []);
});
