import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getRace } from "@/server/guide/load";
import type { GuideCandidate, GuideRace } from "@/server/guide/types";

/** Written by scripts/guide/results.mjs. Unofficial until states certify. */
export interface RaceResult {
  /** projected: a winner or outcome is called. Otherwise counting, ranked-choice tabulation or a runoff remains. */
  status: "projected" | "uncalled" | "runoff";
  /** Candidate id, for candidate races. */
  winner?: string;
  /** For ballot measures. */
  outcome?: "approved" | "rejected";
  /** Estimated share of the vote counted. */
  percentIn: number | null;
  candidates: Array<{ id?: string; name: string; votes: number | null; pct: number | null }>;
  /** We have no second source, as opposed to the count being unsettled. */
  unconfirmed?: boolean;
  note?: string;
  sources: Array<{ label: string; url: string }>;
}

interface ResultsFile {
  updatedAt: string;
  results: Record<string, RaceResult>;
}

let file: ResultsFile | null = null;
const load = () => (file ??= JSON.parse(readFileSync(join(process.cwd(), "content/guide/results.json"), "utf8")) as ResultsFile);

export const getRaceResult = (raceId: string): RaceResult | null => load().results[raceId] ?? null;
export const resultsUpdatedAt = () => load().updatedAt;

/** "2026-11-03" -> "Nov 3, 2026"; anything that isn't a plain ISO date passes through. */
export const fmtIso = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : s;

export const resultsAgeDays = () => (Date.now() - new Date(`${resultsUpdatedAt()}T12:00:00Z`).getTime()) / 864e5;

/**
 * The researched race for a seat's election. Senate seat keys ("us-sen-ak-1") are not race ids,
 * so fall back to the regular/special race whose candidate names match the slate.
 */
export function raceForElection(e: { districtKey: string; candidates: Array<{ name: string }> }): GuideRace | null {
  const direct = getRace(e.districtKey);
  if (direct) return direct;
  const sen = e.districtKey.match(/^us-sen-([a-z]{2})-[12]$/);
  if (!sen) return null;
  const names = e.candidates.map((c) => c.name).sort().join("|");
  return [`us-sen-${sen[1]}`, `us-sen-${sen[1]}-special`].map(getRace).find((r) => r && r.candidates.map((c) => c.name).sort().join("|") === names) ?? null;
}

export type Standing = { kind: "won" | "lost" | "uncalled" | "runoff"; winner?: GuideCandidate };
/**
 * How one candidate (by race candidate id) fared in a race, or null when there is no result or no candidate call to make.
 * Runoffs: the data only names who advanced in free text, so every candidate is "runoff" (pending).
 */
export function standingOf(race: GuideRace, candidateId: string): Standing | null {
  const r = getRaceResult(race.id);
  if (!r || race.officeType === "ballot-measure") return null;
  if (r.status === "runoff") return { kind: "runoff" };
  if (r.status !== "projected") return { kind: "uncalled" };
  const winner = race.candidates.find((c) => c.id === r.winner);
  if (!winner) return { kind: "uncalled" };
  return { kind: winner.id === candidateId ? "won" : "lost", winner };
}

/** The race's winner (candidate), when one is called. */
export const winnerOf = (race: GuideRace) => standingOf(race, "")?.winner;

/** Display label for a standing, e.g. "Won" / "Lost" / "Runoff pending". */
export const standingLabel = (k: Standing["kind"]) => ({ won: "Won", lost: "Lost", uncalled: "Not yet called", runoff: "Runoff pending" })[k];

const ELECT_TITLE: Record<string, string> = {
  "us-house": "Representative-elect",
  "us-senate": "Senator-elect",
  "state-senate": "State Senator-elect",
  "state-assembly": "Assembly Member-elect",
};
/** "Representative-elect", "Governor-elect", "Attorney General-elect"... */
export const electTitle = (race: GuideRace) => ELECT_TITLE[race.officeType] ?? `${race.office}-elect`;

/** Specials have no fixed Jan 3 swearing-in. */
export const takesOfficeLine = (race: GuideRace) =>
  /-special$/.test(race.id) ? "Winner takes office once the result is certified." : race.officeType === "us-house" || race.officeType === "us-senate" ? "Winners take office Jan 3, 2027." : "Winners take office in 2027.";
