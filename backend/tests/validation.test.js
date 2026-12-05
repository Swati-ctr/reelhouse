import test from "node:test";
import assert from "node:assert/strict";
import { isPositiveInteger, isValidVote } from "../src/utils/validation.js";

test("accepts valid positive integer IDs", () => {
  assert.equal(isPositiveInteger("1"), true);
  assert.equal(isPositiveInteger("25"), true);
});

test("rejects invalid IDs", () => {
  assert.equal(isPositiveInteger("0"), false);
  assert.equal(isPositiveInteger("-1"), false);
  assert.equal(isPositiveInteger("1.5"), false);
  assert.equal(isPositiveInteger("abc"), false);
});

test("accepts only 1 and -1 as vote values", () => {
  assert.equal(isValidVote(1), true);
  assert.equal(isValidVote(-1), true);
  assert.equal(isValidVote(0), false);
  assert.equal(isValidVote(2), false);
  assert.equal(isValidVote("1"), false);
});
