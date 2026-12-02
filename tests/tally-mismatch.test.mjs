import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTs } from "./helpers/loadTs.mjs";
import { pickSummary, summaryMatchesTitle } from "../scripts/ingest/enrich-congress.mjs";

const { parseOutcomeTally, tallyMismatch } = loadTs("../src/server/live/snapshot.ts", {
  "node:fs": { readFileSync: () => "", readdirSync: () => [] },
  "node:path": { join: (...p) => p.join("/") },
  "../../lib/divisive": {},
  "../../lib/issues": {},
}, { process: { cwd: () => "/" } });

const votes = (y, n) => Object.fromEntries([...Array(y)].map((_, i) => [`y${i}`, "yes"]).concat([...Array(n)].map((_, i) => [`n${i}`, "no"]), [["a", "absent"]]));

test("parses the official yes/no counts", () => {
  assert.deepEqual({ ...parseOutcomeTally("Agreed to 46–45") }, { yes: 46, no: 45 });
  assert.deepEqual({ ...parseOutcomeTally("Passed 18-21") }, { yes: 18, no: 21 });
  assert.equal(parseOutcomeTally("Passed by voice"), null);
});

test("reports the gap only when recorded votes disagree with the official count", () => {
  assert.equal(tallyMismatch({ outcome: "Agreed to 46–45", votes: votes(46, 45) }), null);
  assert.deepEqual({ ...tallyMismatch({ outcome: "Agreed to 46–45", votes: votes(45, 45) }) }, { yes: 46, no: 45, unmatched: 1 });
  assert.equal(tallyMismatch({ outcome: "Adopted", votes: votes(1, 1) }), null);
});

const versions = [
  { actionDate: "2026-02-11", opening: "Safeguard American Voter Eligibility Act or the SAVE America Act This bill requires proof", text: "SAVE" },
  { actionDate: "2025-04-09", opening: "Veterans Accessibility Advisory Committee Act of 2025 This bill requires VA", text: "VAAC" },
];

test("summary comes from a version before the vote and must match the bill title", () => {
  const title = "Veterans Accessibility Advisory Committee Act";
  assert.equal(pickSummary(versions, { date: "2026-02-11", title }), "VAAC");
  assert.equal(pickSummary(versions, { date: "2026-02-11", title: "Motion to Commit; a bill" }), "VAAC");
  assert.equal(pickSummary([versions[0], { ...versions[0], actionDate: "2026-03-01" }], { date: "2026-02-11", title: "Motion to Commit; a bill" }), undefined);
  assert.equal(pickSummary([versions[0]], { date: "2026-02-11", title: "Motion to Commit; a bill" }), "SAVE"); // sole version
  assert.equal(summaryMatchesTitle(versions[0].opening, title), false);
});
