import { test } from "node:test";
import assert from "node:assert/strict";
import { dataPrefix } from "./kv.ts";

test("production uses the live storage prefix", () => {
  assert.equal(dataPrefix("production"), "ras-data/");
});

test("preview, development and unset use the test storage prefix", () => {
  for (const env of ["preview", "development", undefined]) {
    assert.equal(dataPrefix(env), "ras-data-preview/");
  }
});
