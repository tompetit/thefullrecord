/**
 * One-off enrichment: add official titles and CRS summaries from the
 * congress.gov API to the federal snapshots (house.json, ussenate.json).
 * Requires CONGRESS_GOV_API_KEY in .env.local.
 *
 * Summaries added here are OFFICIAL (CRS) text, marked
 * summarySource: "official" so the UI labels them correctly.
 *
 * Roll calls that already have a summary (official or ai) are left untouched,
 * so only newly ingested bills cost API calls. Files may use the compact vote
 * form; only title/summary fields are modified.
 *
 * Run: node scripts/ingest/enrich-congress.mjs
 */

import { readFileSync, existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const CONGRESS = 119;
const FILES = ["house.json", "ussenate.json"].map((f) =>
  join(ROOT, "src/server/snapshot", f)
);

const KEY =
  process.env.CONGRESS_GOV_API_KEY ??
  (existsSync(join(ROOT, ".env.local")) ? readFileSync(join(ROOT, ".env.local"), "utf8").match(/CONGRESS_GOV_API_KEY=(\S+)/)?.[1] : undefined);
if (!KEY && process.argv[1] === fileURLToPath(import.meta.url)) throw new Error("CONGRESS_GOV_API_KEY not set (env or .env.local)");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path) {
  const url = `https://api.congress.gov/v3/${path}${path.includes("?") ? "&" : "?"}api_key=${KEY}&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

const BILL_TYPES = [
  ["H.R. ", "hr"],
  ["H.Res. ", "hres"],
  ["H.Con.Res. ", "hconres"],
  ["H.J.Res. ", "hjres"],
  ["S.Con.Res. ", "sconres"],
  ["S.J.Res. ", "sjres"],
  ["S.Res. ", "sres"],
  ["S. ", "s"],
];

function parseBillRef(display) {
  for (const [prefix, type] of BILL_TYPES) {
    if (display.startsWith(prefix)) {
      const num = display.slice(prefix.length).trim();
      if (/^\d+$/.test(num)) return { kind: "bill", type, num };
    }
  }
  const nom = display.match(/^PN(\d+)(?:-\d+)?$/);
  if (nom) return { kind: "nomination", num: nom[1] };
  return null;
}

const stripHtml = (s) =>
  s.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();

/** First sentences of the CRS summary, capped near 320 chars. */
function condense(text) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  let out = "";
  for (const s of sentences) {
    if (out && out.length + s.length > 320) break;
    out += s;
    if (out.length > 180) break;
  }
  return out.trim();
}

const normT = (t) => t.toLowerCase().replace(/\bof 20\d\d\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const STOP = new Set("the a an of and to for act or in on by".split(" "));
const wordSet = (t) => new Set(normT(t).split(" ").filter((w) => w && !STOP.has(w)));

/** Short title a roll call is about, or null when its title is procedural/amendment text we cannot compare. */
function comparableTitle(title) {
  const t = (title.split(" — ")[1] ?? title).trim();
  return !t || /^(motion|amendment|amdt|to |an act|a bill|a resolution|a joint)|amdt\.|;/i.test(t) || /^[A-Z][a-z]+ (motion|amdt)/i.test(t) ? null : t;
}

/** Safety check: a summary whose opening names a short title must share words with the roll's title. */
export function summaryMatchesTitle(summary, rollTitle) {
  const title = comparableTitle(rollTitle);
  const m = /\s(?:This|The)\s(?:bill|resolution|joint resolution|concurrent resolution|act|measure|amendment)\b/.exec(summary);
  if (!title || !m || m.index < 4 || m.index > 260) return true;
  const a = wordSet(summary.slice(0, m.index)), b = wordSet(title);
  if (!a.size || !b.size) return true;
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n / Math.min(a.size, b.size) >= 0.5;
}

/** The summary of the version in force when the roll call was held (strictly before its date), that also matches its title. */
export function pickSummary(versions, rc) {
  const before = versions.filter((v) => v.actionDate && v.actionDate < rc.date);
  const checkable = comparableTitle(rc.title);
  // A comparable title can be matched against any version; otherwise only a version from before the vote is safe.
  // A bill with one summary version has no earlier text to prefer; its title is still checked.
  const pool = checkable || (!before.length && versions.length === 1) ? [...before, ...versions.filter((v) => !before.includes(v)).reverse()] : before;
  return pool.find((v) => summaryMatchesTitle(v.opening, rc.title))?.text;
}

const cache = new Map();

async function enrichRef(ref) {
  const cacheKey = ref.kind === "bill" ? `${ref.type}/${ref.num}` : `pn/${ref.num}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  let result = null;

  if (ref.kind === "bill") {
    const detail = await api(`bill/${CONGRESS}/${ref.type}/${ref.num}`);
    await sleep(120);
    const title = detail?.bill?.title;
    const summaries = await api(`bill/${CONGRESS}/${ref.type}/${ref.num}/summaries`);
    await sleep(120);
    // Newest first; each item describes the bill as of its actionDate, which can postdate the vote.
    const versions = (summaries?.summaries ?? [])
      .map((x) => ({ actionDate: x.actionDate ?? "", opening: stripHtml(x.text), text: condense(stripHtml(x.text)) }))
      .sort((a, b) => b.actionDate.localeCompare(a.actionDate));
    result = { title, versions };
  } else {
    // Nominations: the vote-menu title ("Jane Doe, of New York, to be …")
    // is already the best display title — only add a summary, never
    // overwrite the title.
    const detail = await api(`nomination/${CONGRESS}/${ref.num}`);
    await sleep(120);
    const n = detail?.nomination;
    if (n) {
      const desc = n.nominees?.[0]?.introText ?? "";
      result = {
        title: undefined,
        summary: desc ? condense(stripHtml(desc)) : undefined,
      };
    }
  }
  cache.set(cacheKey, result);
  return result;
}

async function main() {
  for (const file of FILES) {
    const snapshot = JSON.parse(await readFile(file, "utf8"));
    let enriched = 0;
    for (const rc of snapshot.rollCalls) {
      // Never overwrite AI summaries; official ones are re-derived (version-aware, title-checked).
      if (rc.summary && rc.summarySource !== "official") continue;
      const ref = parseBillRef(rc.bill);
      if (!ref) {
        continue;
      }
      const info = await enrichRef(ref);
      if (!info) {
        continue;
      }
      // Preserve the actual roll-call description, especially amendment text.
      if (info.title && !rc.title) rc.title = info.title;
      const summary = info.versions ? pickSummary(info.versions, rc) : info.summary;
      if (summary) {
        if (summary !== rc.summary) console.log(`  ${rc.id} ${rc.bill}: summary`);
        rc.summary = summary;
        rc.summarySource = "official";
      } else if (rc.summary) {
        console.log(`  ${rc.id} ${rc.bill}: dropped official summary (no version matches this vote)`);
        delete rc.summary;
        delete rc.summarySource;
      }
      enriched++;
    }
    await writeFile(file, JSON.stringify(snapshot, null, 2) + "\n");
    console.log(`${file.split("/").pop()}: enriched ${enriched}/${snapshot.rollCalls.length}\n`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
