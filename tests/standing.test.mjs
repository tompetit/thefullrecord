import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// results.ts is TS behind path aliases, so check the shipped data invariant standingOf relies on:
// every projected winner id is a candidate id in its race file.
test('projected winners are race candidate ids', () => {
  const { results } = JSON.parse(readFileSync('content/guide/results.json', 'utf8'));
  for (const [id, r] of Object.entries(results)) {
    if (r.status !== 'projected' || !r.winner) continue;
    const race = JSON.parse(readFileSync(`content/guide/races/${id}.json`, 'utf8'));
    assert.ok(race.candidates.some((c) => c.id === r.winner), `${id}: ${r.winner}`);
  }
});
