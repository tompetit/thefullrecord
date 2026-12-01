import Link from "@/components/Link";
import { BallotAddressForm } from "@/components/guide/BallotAddressForm";
import { GuideSearch } from "@/components/guide/GuideSearch";
import { ALL_STATES, stateName } from "@/components/guide/RaceView";
import { SectionLabel } from "@/components/guide/ui";
import { GUIDE_SCOPE } from "@/lib/site";
import { getAllRaces } from "@/server/guide/load";
import type { GuideRace } from "@/server/guide/types";

export const metadata = {
  title: "2026 Voter Guide — The Full Record",
  description:
    "Results, researched candidate profiles, recorded votes and documented positions for the 2026 elections, with sources and coverage notes.",
};

export const revalidate = 3600;

const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i;
const surname = (name: string) => name.split(" ").filter((w) => !SUFFIX.test(w)).slice(-1)[0];

function RaceRows({ list }: { list: GuideRace[] }) {
  return (
    <ul className="mt-2 flex flex-col divide-y divide-hairline-soft border-y border-hairline-soft">
      {list.map((r) => (
        <li key={r.id}>
          <Link href={`/guide/race/${r.id}`} className="flex items-baseline justify-between gap-3 py-2 hover:bg-paper-raised">
            <span className="font-sans text-[13.5px] font-semibold text-ink-80">
              {r.title.replace(/^.*?·\s*/, "")}
            </span>
            <span className="truncate text-right font-sans text-[12px] text-ink-45">
              {r.candidates.map((c) => surname(c.name)).join(" · ")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function GuidePage() {
  const races = getAllRaces();
  const nyc = races.filter((r) => r.inNYC);
  const nycGroups: Array<[string, typeof races]> = [
    ["Statewide & ballot measures", nyc.filter((r) => ["governor", "attorney-general", "comptroller", "ballot-measure"].includes(r.officeType))],
    ["U.S. House", nyc.filter((r) => r.officeType === "us-house")],
    ["NY State Senate", nyc.filter((r) => r.officeType === "state-senate")],
    ["NY State Assembly", nyc.filter((r) => r.officeType === "state-assembly")],
  ];
  const byState = new Map<string, number>();
  for (const r of races) byState.set(r.state, (byState.get(r.state) ?? 0) + 1);

  return (
    <main className="flex-1">

      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-10 lg:px-10 lg:pt-14">
        <div>
          <p className="font-sans text-[11px] font-bold tracking-[0.1em] text-accent">
            GENERAL ELECTION · NOVEMBER 3, 2026 · UNOFFICIAL RESULTS
          </p>
          <h1 className="mt-3 font-serif text-[36px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink text-pretty lg:text-[54px]">
            See who won, and what they&rsquo;ve actually done.
          </h1>
          <p className="mt-4 max-w-xl font-sans text-[15px] leading-[1.6] text-ink-60">
            {GUIDE_SCOPE} Follow sources for their votes and documented positions. Research depth varies; this is not an official or complete ballot, and results are unofficial until states certify them. No endorsements, no scores.
          </p>
          <BallotAddressForm />
          <p className="mt-4 font-sans text-[13.5px] text-ink-60">
            <a href="#states" className="font-semibold underline hover:text-ink">Find your state</a>
            {" · "}
            <Link href="/guide/results" className="font-semibold underline hover:text-ink">all 2026 results</Link>
            {" · "}
            <Link href="/guide/match" className="underline hover:text-ink">compare by issue</Link>
            {" · "}
            <Link href="/guide/key-votes" className="underline hover:text-ink">key votes in Congress</Link>
            {" · "}
            <Link href="/guide/methodology" className="underline hover:text-ink">how we research</Link>
          </p>
        </div>
      </section>

      <section className="mx-auto mt-14 w-full max-w-7xl px-4 sm:px-6 lg:px-10">
        <SectionLabel>Search researched races</SectionLabel>
        <div className="mt-3">
          <GuideSearch />
        </div>
      </section>

      {nyc.length > 0 && (
        <section className="mx-auto mt-14 w-full max-w-7xl px-4 sm:px-6 lg:px-10">
          <SectionLabel>New York City ballot</SectionLabel>
          <div className="mt-4 grid gap-8 lg:grid-cols-2">
            {nycGroups.filter(([, list]) => list.length).map(([label, list]) => (
              <div key={label}>
                {list.length > 20 ? (
                  <details>
                    <summary className="cursor-pointer font-serif text-[20px] font-bold text-ink">
                      {label} <span className="font-sans text-[13px] font-normal text-ink-45">· {list.length} districts</span>
                    </summary>
                    <RaceRows list={list} />
                  </details>
                ) : (
                  <>
                    <h3 className="font-serif text-[20px] font-bold text-ink">{label}</h3>
                    <RaceRows list={list} />
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section id="states" className="mx-auto mt-14 w-full max-w-7xl scroll-mt-4 px-4 sm:px-6 lg:px-10">
        <SectionLabel>Congress, state by state</SectionLabel>
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-5">
          {ALL_STATES.map((st) => (
            <Link
              key={st}
              href={`/guide/state/${st.toLowerCase()}`}
              className="flex items-baseline justify-between rounded-[2px] border border-hairline-soft bg-paper-raised px-3 py-2 font-sans text-[13px] text-ink-80 hover:border-card-strong"
            >
              <span className="font-semibold">{stateName(st)}</span>
              <span className="text-[11px] text-ink-45">{byState.get(st) ?? 0}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
