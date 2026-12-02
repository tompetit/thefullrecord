import assert from "node:assert/strict";
import { test } from "node:test";
import { lookupMessage } from "../src/lib/site.ts";

test("lookupMessage distinguishes a bare ZIP from a street with no number", () => {
  assert.match(lookupMessage("no-match", "11238"), /ZIP code alone/);
  assert.match(lookupMessage("no-match", "eastern parkway brooklyn"), /Add a street number/);
  assert.match(lookupMessage("no-match", "175 Nowhere St, Brooklyn"), /couldn't match/);
});
