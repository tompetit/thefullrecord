import { OG_BASE } from "@/lib/og";
import Link from "@/components/Link";
import type { Metadata } from "next";
import { IssueAddressForm } from "@/components/issues/IssueAddressForm";
import { IssueCards } from "@/components/issues/IssueCards";
import { IssueExplorer } from "@/components/issues/IssueExplorer";
import { ISSUE_TOPICS, SHOW_OPTIONS, chamberOptions, filterIssueRecords, parseIssueTopics, sortIssueRecords, stateOptions } from "@/lib/issues";
import { LOOKUP_SCOPE } from "@/lib/site";
import { getDataSource } from "@/server/datasource";
import { getIssueRecords } from "@/server/issues";
import { getSnapshots, latestRollDate, longDate } from "@/server/live/snapshot";

const DESCRIPTION = "Start with housing, health, education or another issue. Explore recorded legislative votes and see how your representatives voted, with links to official records.";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const { topic } = await searchParams;
  const topics = parseIssueTopics(typeof topic === "string" ? topic : "");
  const label = topics.length === 1 ? ISSUE_TOPICS.find((t) => t.id === topics[0])?.label ?? "Other" : "";
  const title = label ? `${label} votes — The Full Record` : "Explore the votes by issue — The Full Record";
  return {
    title,
    referrer: "no-referrer",
    description: DESCRIPTION,
    alternates: { canonical: topics.length ? `/votes?topic=${topics.join(",")}` : "/votes" },
    openGraph: { ...OG_BASE, title, description: DESCRIPTION },
  };
}

const ERRORS = {
  "no-match": "We could not match that address. Include a street number, city and ZIP code, then try again.",
  "lookup-failed": "The address service is unavailable right now. Try again shortly; the records below are still available.",
};

const PAGE_SIZE = 12;
const SHOW_NOUN: Record<string, [string, string]> = {
  split: ["split vote · unanimous hidden", "split votes · unanimous hidden"],
  "party-line": ["party-line vote", "party-line votes"],
  crossed: ["vote that crossed party lines", "votes that crossed party lines"],
  close: ["close vote", "close votes"],
  all: ["vote, including unanimous", "votes, including unanimous"],
  "reps-split": ["vote where your representatives split", "votes where your representatives split"],
};

export default async function IssuesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const text = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const address = text("address").trim();
  const invalidAddress = address.length > 300;
  const topics = parseIssueTopics(text("topic"));
  const query = text("q").trim().slice(0, 200);
  const kind = ["substantive", "procedural"].includes(text("kind")) ? text("kind") : "";
  const lookup = address && !invalidAddress ? await getDataSource().getOfficialsByAddress(address) : null;
  const officials = lookup?.ok ? lookup.groups.flatMap((group) => group.officials) : undefined;
  const { records } = getIssueRecords(officials);
  const local = Boolean(lookup?.ok);
  const states = stateOptions(records);
  const state = states.some((option) => option.value === text("state").toLowerCase()) ? text("state").toLowerCase() : "";
  const sort = text("sort") === "newest" ? "newest" : "";
  const chambers = chamberOptions(records.filter((record) => !state || record.state === state).map((record) => record.chamber));
  const chamber = chambers.some((option) => option.value === text("chamber")) ? text("chamber") : "";
  const showValues = [...SHOW_OPTIONS.map((option) => option.value) as string[], ...(local ? ["reps-split"] : [])];
  const show = showValues.includes(text("show")) && text("show") !== "split" ? text("show") : "";
  const limit = Math.min(Math.max(Math.floor(Number(text("limit"))) || PAGE_SIZE, PAGE_SIZE), 1000);
  const filters = { topics, query, chamber, state, kind, show };
  const filtered = sortIssueRecords(filterIssueRecords(records, filters), sort || "contested");
  const topicCounts: Record<string, number> = { other: 0 };
  for (const record of filterIssueRecords(records, { ...filters, topics: [] })) {
    for (const id of record.topics) topicCounts[id] = (topicCounts[id] ?? 0) + 1;
    if (!record.topics.length) topicCounts.other++;
  }
  const searching = Boolean(query) && !show;
  const noun = searching ? ["vote · unanimous included while searching", "votes · unanimous included while searching"][filtered.length === 1 ? 0 : 1] : SHOW_NOUN[show || "split"][filtered.length === 1 ? 0 : 1];
  const countLine = `${filtered.length.toLocaleString("en-US")} ${noun}${local && show !== "reps-split" ? " for these representatives" : ""}`;
  const through = latestRollDate(getSnapshots());
  const countLineFresh = through ? `${countLine} · Data through ${longDate(through)}` : countLine;

  return <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 sm:px-6 lg:px-10">
    <section className="grid gap-8 border-b border-card py-9 sm:py-12 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
      <div><p className="text-[11px] font-bold tracking-[0.16em] text-accent-deep">THE RECORD, BY ISSUE</p><h1 className="mt-4 max-w-xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">Start with what<br className="hidden sm:block" /> matters to you.</h1><p className="mt-5 max-w-lg text-base leading-relaxed text-ink-60">Housing. Health care. Your daily commute. Find the votes behind the issues, then read what your representatives actually did. Most contested votes first. <Link href="/coverage#party-splits" className="inline-flex min-h-11 items-center font-semibold text-accent-deep underline">How we rank</Link></p></div>
      <div className="self-start border border-card-strong bg-paper-raised p-5 sm:p-6"><p className="text-[11px] font-bold tracking-widest text-accent-deep">MAKE IT LOCAL</p><h2 className="mt-2 font-serif text-2xl font-semibold text-ink">How did your representatives vote?</h2><p className="mt-3 text-sm leading-relaxed text-ink-60">{LOOKUP_SCOPE}</p><IssueAddressForm key={address} initialAddress={address} /><p className="mt-3 text-[11px] leading-relaxed text-ink-60">No sign-up. Address lookup uses public geocoding services. The address appears in this page’s URL; remove it before sharing.</p></div>
    </section>
    {invalidAddress && <div role="alert" className="mt-6 border border-umber-tint-border bg-umber-tint p-4 text-sm leading-relaxed text-umber-deep">Please enter an address of 300 characters or fewer. Showing all tracked records until a valid address is submitted.</div>}
    {lookup && !lookup.ok && <div role="alert" className="mt-6 border border-umber-tint-border bg-umber-tint p-4 text-sm leading-relaxed text-umber-deep">{ERRORS[lookup.reason]} Showing all tracked records, not a local result.</div>}
    {lookup?.ok && <div className="mt-6 border border-hairline bg-canvas/50 p-4 text-sm leading-relaxed text-ink-60"><><p className="font-semibold text-ink">Recorded votes for {lookup.matchedAddress}</p><p className="mt-1">{officials?.map((official) => official.name).join(" · ")}</p><p className="mt-2 text-xs">Only votes with an on-file position for at least one of these representatives appear below. Missing representatives or chambers can reflect incomplete district, roster or vote coverage. “Not voting” is a recorded non-vote, not a reason for the absence.</p></></div>}
    <IssueExplorer topics={topics} query={query} chamber={chamber} kind={kind} show={show} sort={sort} state={state} states={states} limit={limit} total={filtered.length} topicCounts={topicCounts} chambers={chambers} countLine={countLineFresh} local={local}>
      <IssueCards records={filtered.slice(0, limit)} address={lookup?.ok ? address : ""} />
    </IssueExplorer>
    <p className="mt-10 text-sm"><Link href="/coverage" className="inline-flex min-h-11 items-center font-semibold text-accent-deep underline">See our data coverage →</Link></p>
  </main>;
}
