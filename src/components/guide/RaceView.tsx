import { AiResearchedNote } from "@/components/AiResearchedNote";
import { SourceLink } from "@/components/SourceLink";
import Link from "@/components/Link";
import { alignmentRace } from "@/lib/alignment";
import { getKeyVoteDefs, getVerification } from "@/server/guide/load";
import { ISSUES, type GuideCandidate, type GuideRace, type IssueKey } from "@/server/guide/types";
import { isWinner, RaceResultPanel, WonTag } from "./Results";
import { RaceStand, StandLink } from "./StandClient";
import {
  CitedText,
  Cites,
  IncumbentTag,
  Monogram,
  OFFICE_LABEL,
  PartyChips,
  SectionLabel,
  SourceList,
  StanceChip,
} from "./ui";

const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho",
  IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
  ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas",
  UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia",
  WI: "Wisconsin", WY: "Wyoming",
};
export const stateName = (st: string) => STATE_NAMES[st.toUpperCase()] ?? st;
export const ALL_STATES = Object.keys(STATE_NAMES);

function Position({ p, race }: { p: GuideCandidate["positions"][number]; race: GuideRace }) {
  return (
    <div>
      <span className="inline-flex flex-wrap items-center">
        <StanceChip stance={p.basis === "votes" ? "not_inferred" : p.stance} />
        <Cites ids={p.sources} race={race} />
      </span>
      <p className="mt-2 max-w-sm text-xs leading-relaxed text-ink-60">{p.summary}</p>
    </div>
  );
}

/** The candidate's own words, with no stance inferred. */
function Statement({ s, race }: { s: NonNullable<GuideCandidate["statements"]>[number]; race: GuideRace }) {
  return (
    <div>
      <span className="inline-flex flex-wrap items-center">
        <span className="inline-flex items-center gap-1 rounded-[2px] border-[1.5px] border-dashed border-chip-border px-1.5 py-0.5 font-sans text-[11.5px] font-bold text-ink-80">
          <span aria-hidden>“</span>In their own words
        </span>
        <Cites ids={s.sources} race={race} />
      </span>
      <blockquote className="mt-2 max-w-sm font-serif text-[13px] italic leading-relaxed text-ink-60">“{s.quote}”</blockquote>
      {s.context && <p className="mt-1 max-w-sm text-xs text-ink-45">{s.context}</p>}
    </div>
  );
}

function Cell({ c, k, race }: { c: GuideCandidate; k: IssueKey; race: GuideRace }) {
  const p = c.positions.find((x) => x.issue === k);
  if (p) return <Position p={p} race={race} />;
  const s = c.statements?.find((x) => x.issue === k);
  return s ? <Statement s={s} race={race} /> : <span className="text-ink-35">—</span>;
}

function Comparison({ race }: { race: GuideRace }) {
  const issues = (Object.keys(ISSUES) as IssueKey[]).filter((k) =>
    race.candidates.some((c) => c.positions.some((p) => p.issue === k) || c.statements?.some((s) => s.issue === k))
  );
  if (!issues.length || race.candidates.length < 1) return null;
  // With 3+ candidates, those with no evidence at all collapse into one line instead of a column of dashes.
  const noEvidence = race.candidates.length >= 3 ? race.candidates.filter((c) => !issues.some((k) => c.positions.some((p) => p.issue === k) || c.statements?.some((s) => s.issue === k))) : [];
  const candidates = race.candidates.filter((c) => !noEvidence.includes(c));
  return (
    <section className="mt-10">
      <SectionLabel>Issue evidence — side by side</SectionLabel>
      <p className="mt-1 font-sans text-[12.5px] text-ink-60">
        Recorded votes, documented positions and candidates&rsquo; own words are shown with sources.
        &ldquo;In their own words&rdquo; quotes a candidate on the topic without inferring a stance.
        Votes describe specific bills or motions; they do not establish overall
        support or opposition to a broad issue. A dash means our research has no
        evidence on that topic, not that the candidate has no position.
      </p>
      <div className="mt-3 flex flex-col gap-3 sm:hidden">
        {issues.map((k) => (
          <div key={k} className="border border-card bg-paper-raised p-3 font-sans">
            <h3 className="text-[13px] font-semibold text-ink-80">{ISSUES[k]}</h3>
            <ul className="mt-2 flex flex-col divide-y divide-hairline-soft">
              {candidates.map((c) => {
                return (
                  <li key={c.id} className="py-2 first:pt-0 last:pb-0">
                    <span className="font-serif text-[14px] font-bold text-ink">{c.name}</span>
                    <div className="mt-1"><Cell c={c} k={k} race={race} /></div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-3 hidden overflow-x-auto border border-card bg-paper-raised sm:block">
        <table className="w-full min-w-[560px] border-collapse font-sans text-[12.5px]">
          <caption className="sr-only">Candidate positions by issue</caption>
          <thead>
            <tr className="border-b border-card">
              <th scope="col" className="sticky left-0 z-10 w-[200px] bg-paper-raised p-2.5 text-left text-[11px] font-bold tracking-[0.05em] text-ink-45">
                ISSUE
              </th>
              {candidates.map((c) => (
                <th scope="col" key={c.id} className="p-2.5 text-left align-bottom">
                  <StandLink href={`/guide/race/${race.id}/${c.id}`} className="font-serif text-[14px] font-bold text-ink hover:underline">
                    {c.name}
                  </StandLink>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    <PartyChips parties={c.parties} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {issues.map((k) => (
              <tr key={k} className="border-b border-hairline-soft last:border-0">
                <th scope="row" className="sticky left-0 z-10 bg-paper-raised p-2.5 text-left align-top text-[12.5px] font-semibold text-ink-80">
                  {ISSUES[k]}
                </th>
                {candidates.map((c) => {
                  return (
                    <td key={c.id} className="p-2.5 align-top" title={c.positions.find((x) => x.issue === k)?.summary}>
                      <Cell c={c} k={k} race={race} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {noEvidence.length > 0 && (
        <p className="mt-2 font-sans text-[12.5px] text-ink-60">
          No documented positions found for: {noEvidence.map((c) => c.name).join(", ")}. This does not establish what they believe.
        </p>
      )}
    </section>
  );
}

function KeyVoteComparison({ race }: { race: GuideRace }) {
  const voters = race.candidates.filter((c) => c.keyVotes?.length);
  if (voters.length < 2) return null;
  const defs = getKeyVoteDefs().filter((d) => voters.some((c) => c.keyVotes!.some((k) => k.voteId === d.id)));
  const word = (v?: string) => (v === "yes" ? "Yes" : v === "no" ? "No" : v === "present" ? "Present" : v ? "Not voting" : "No record");
  return (
    <section className="mt-10">
      <SectionLabel>Key votes in Congress — side by side</SectionLabel>
      <div className="mt-3 overflow-x-auto border border-card bg-paper-raised">
        <table className="w-full min-w-[520px] border-collapse font-sans text-[12.5px]">
          <caption className="sr-only">Key congressional votes by candidate</caption>
          <thead>
            <tr className="border-b border-card">
              <th scope="col" className="p-2.5 text-left text-[11px] font-bold tracking-[0.05em] text-ink-45">VOTE</th>
              {voters.map((c) => (
                <th scope="col" key={c.id} className="p-2.5 text-left font-serif text-[14px] font-bold text-ink">{c.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {defs.map((d) => (
              <tr key={d.id} className="border-b border-hairline-soft last:border-0">
                <td className="p-2.5 align-top">
                  <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink-80 hover:underline">
                    {d.shortTitle}<span aria-hidden="true"> ↗</span>
                  </a>
                  <div className="text-[11.5px] text-ink-45">{d.chamber === "house" ? "House" : "Senate"} · {d.date}</div>
                </td>
                {voters.map((c) => (
                  <td key={c.id} className="p-2.5 align-top font-serif font-bold text-ink-80">
                    {word(c.keyVotes!.find((k) => k.voteId === d.id)?.vote)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MeasureView({ race }: { race: GuideRace }) {
  const m = race.measure!;
  return (
    <section className="mt-8 flex flex-col gap-6">
      <div className="border border-card bg-paper-raised p-5">
        <SectionLabel>The question on the ballot</SectionLabel>
        <p className="mt-2 font-serif text-[17px] leading-[1.55] text-ink">
          <CitedText c={m.question} race={race} />
        </p>
        <p className="mt-4 font-sans text-[14px] leading-[1.6] text-ink-80">
          <CitedText c={m.summary} race={race} />
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="border-[1.5px] border-accent-tint-border bg-accent-tint p-4">
          <h3 className="font-serif text-[18px] font-bold text-accent-deep">A YES vote means</h3>
          <p className="mt-1.5 font-sans text-[13.5px] leading-[1.55] text-ink-80">{m.yesMeans}</p>
        </div>
        <div className="border-[1.5px] border-umber-tint-border bg-umber-tint p-4">
          <h3 className="font-serif text-[18px] font-bold text-umber-deep">A NO vote means</h3>
          <p className="mt-1.5 font-sans text-[13.5px] leading-[1.55] text-ink-80">{m.noMeans}</p>
        </div>
      </div>
      {(m.currentLaw || m.fiscalImpact || m.fullTextUrl) && (
        <div className="grid gap-4 md:grid-cols-2">
          {m.currentLaw && (
            <div>
              <SectionLabel>The law today</SectionLabel>
              <p className="mt-2 font-sans text-[13.5px] leading-[1.55] text-ink-80"><CitedText c={m.currentLaw} race={race} /></p>
            </div>
          )}
          {m.fiscalImpact && (
            <div>
              <SectionLabel>Official fiscal estimate</SectionLabel>
              <p className="mt-2 font-sans text-[13.5px] leading-[1.55] text-ink-80"><CitedText c={m.fiscalImpact} race={race} /></p>
            </div>
          )}
          {m.fullTextUrl && (
            <p className="font-sans text-[13px] md:col-span-2">
              <SourceLink href={m.fullTextUrl}>Read the full text of the measure</SourceLink>
            </p>
          )}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {([["Arguments made for", m.argumentsFor], ["Arguments made against", m.argumentsAgainst]] as const).map(
          ([label, list]) => (
            <div key={label}>
              <SectionLabel>{label}</SectionLabel>
              <ul className="mt-2 flex flex-col gap-2">
                {list.map((a, i) => (
                  <li key={i} className="border-l-2 border-card-strong pl-3 font-sans text-[13.5px] leading-[1.55] text-ink-80">
                    <CitedText c={a} race={race} />
                  </li>
                ))}
                {!list.length && <li className="font-sans text-[13px] text-ink-45">None found in public sources.</li>}
              </ul>
            </div>
          )
        )}
      </div>
      {((m.supporters?.length ?? 0) > 0 || (m.opponents?.length ?? 0) > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {([["On record in support", m.supporters ?? []], ["On record in opposition", m.opponents ?? []]] as const).map(([label, list]) => (
            <div key={label}>
              <SectionLabel>{label}</SectionLabel>
              <ul className="mt-2 flex flex-col gap-1.5">
                {list.map((a, i) => (
                  <li key={i} className="font-sans text-[13.5px] leading-[1.5] text-ink-80"><CitedText c={a} race={race} /></li>
                ))}
                {!list.length && <li className="font-sans text-[13px] text-ink-45">None found in public sources.</li>}
              </ul>
            </div>
          ))}
        </div>
      )}
      {m.campaignFinance && (
        <div>
          <SectionLabel>Campaign money</SectionLabel>
          <p className="mt-2 font-sans text-[13.5px] leading-[1.55] text-ink-80"><CitedText c={m.campaignFinance} race={race} /></p>
        </div>
      )}
    </section>
  );
}

function VerificationNote({ raceId }: { raceId: string }) {
  const v = getVerification(raceId);
  if (!v) return null;
  return (
    <p className="mt-3 font-sans text-[12.5px] text-ink-60">
      Sources re-checked{" "}
      {new Date(`${v.checkedAt}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}
      {" · "}
      <Link href="/guide/methodology" className="underline hover:text-ink">How we research</Link>
    </p>
  );
}

export function RaceView({ race }: { race: GuideRace }) {
  const isMeasure = race.officeType === "ballot-measure";
  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-6 lg:px-10">
      <nav aria-label="Breadcrumb" className="font-sans text-[12.5px] text-ink-60">
        <Link href="/guide" className="hover:text-ink">Guide</Link> ›{" "}
        <Link href={`/guide/state/${race.state.toLowerCase()}`} className="hover:text-ink">
          {stateName(race.state)}
        </Link>{" "}
        › {OFFICE_LABEL[race.officeType]}
      </nav>
      <h1 className="mt-2 font-serif text-[28px] font-semibold leading-[1.15] tracking-[-0.015em] text-ink text-pretty lg:text-[40px]">
        {race.title}
      </h1>
      <p className="mt-2 max-w-3xl font-sans text-[14px] leading-[1.6] text-ink-60">{race.area}</p>
      <p className="mt-1 font-sans text-[12.5px] font-semibold text-ink-80">
        General election · Tuesday, November 3, 2026
      </p>
      <RaceResultPanel race={race} />
      <VerificationNote raceId={race.id} />

      {race.context.length > 0 && (
        <ul className="mt-5 flex max-w-3xl flex-col gap-1.5 border border-hairline-soft bg-paper-raised p-4 font-sans text-[13.5px] leading-[1.55] text-ink-80">
          {race.context.map((c, i) => (
            <li key={i}>
              <CitedText c={c} race={race} />
            </li>
          ))}
        </ul>
      )}

      <AiResearchedNote className="mt-4" />

      {isMeasure ? (
        <MeasureView race={race} />
      ) : (
        <>
          <section className="mt-8">
            <SectionLabel>On the November 3 ballot · {race.candidates.length} {race.candidates.length === 1 ? "candidate" : "candidates"}</SectionLabel>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {race.candidates.map((c) => (
                <StandLink
                  key={c.id}
                  href={`/guide/race/${race.id}/${c.id}`}
                  className="flex items-start gap-3 border border-card bg-paper-raised p-3.5 hover:border-card-strong"
                >
                  <Monogram name={c.name} />
                  <span className="min-w-0">
                    <span className="block font-serif text-[17px] font-bold leading-tight text-ink">{c.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1">
                      <PartyChips parties={c.parties} />
                      {c.incumbent && <IncumbentTag />}
                      {isWinner(race, c.id) && <WonTag />}
                    </span>
                    {c.currentRole && (
                      <span className="mt-1 block font-sans text-[12px] leading-snug text-ink-60">{c.currentRole}</span>
                    )}
                    <span className="mt-1.5 block font-sans text-[12.5px] font-semibold text-accent">Full profile<span aria-hidden="true"> →</span></span>
                  </span>
                </StandLink>
              ))}
              {!race.candidates.length && (
                <p className="font-sans text-[13px] text-ink-60">No candidates verified for this seat yet.</p>
              )}
            </div>
          </section>

          <RaceStand race={alignmentRace(race)} />
          <Comparison race={race} />
          <KeyVoteComparison race={race} />
        </>
      )}

      {race.researchNotes && (
        <section className="mt-10 max-w-3xl">
          <SectionLabel>Research notes & limits</SectionLabel>
          <p className="mt-2 font-sans text-[13px] leading-[1.6] text-ink-60">{race.researchNotes}</p>
        </section>
      )}

      <section className="mt-10" id="sources">
        <SectionLabel>Sources · {race.sources.length}</SectionLabel>
        <p className="mt-1 font-sans text-[12px] text-ink-45">
          Researched {race.researchedAt}. Green citations are official government records.
        </p>
        <div className="mt-3">
          <SourceList race={race} />
        </div>
      </section>
    </div>
  );
}
