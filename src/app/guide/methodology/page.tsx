import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "@/components/Link";
import { SectionLabel } from "@/components/guide/ui";
import { ISSUES } from "@/server/guide/types";
import { CORRECTIONS_EMAIL, REPO_URL } from "@/lib/site";
import { getGuideStats } from "@/server/guide/load";
import { stateSlateStats } from "@/server/live/elections";

export const metadata = {
  title: "How we research — The Full Record",
  description: "Where the voter guide's facts come from: official records first, every claim cited, and what we leave out.",
};

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 font-sans text-[14.5px] leading-[1.7] text-ink-80">{children}</p>;
}

/** Bios without the independent second pass are marked `"factChecked": false` (see src/server/bios.ts). */
function bioFactCheckStats() {
  const dir = join(process.cwd(), "content/bios");
  let total = 0;
  let unchecked = 0;
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    total++;
    if (/"factChecked"\s*:\s*false/.test(readFileSync(join(dir, f), "utf8"))) unchecked++;
  }
  return { total, unchecked };
}

export default function MethodologyPage() {
  const s = getGuideStats();
  const bios = bioFactCheckStats();
  const topics = Object.keys(ISSUES).length;
  const slates = stateSlateStats();
  return (
    <main className="flex-1">
      <article className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10 pt-8 [&>*]:max-w-3xl">
        <h1 className="font-serif text-[30px] font-semibold tracking-[-0.015em] text-ink lg:text-[42px]">How we research</h1>
        <P>
          The goal of this guide is to inform, not to persuade. It covered{" "}
          {s.races.toLocaleString()} races and {s.candidates.toLocaleString()} candidates on the
          November 3, 2026 ballot, with {s.sources.toLocaleString()} cited sources — {" "}
          {s.officialSources.toLocaleString()} of them official government records.
        </P>

        <section className="mt-8">
          <SectionLabel>Coverage</SectionLabel>
          <P>
            <b>New York City, in depth:</b> Governor, Attorney General, Comptroller,
            every U.S. House district that touches the city, every NYC State Senate
            and Assembly district, and the city&rsquo;s ballot proposals.{" "}
            <b>Everywhere else:</b> every U.S. House and U.S. Senate race in the
            country.
          </P>
        </section>

        <section className="mt-8">
          <SectionLabel>Sources, in order of preference</SectionLabel>
          <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 font-sans text-[14.5px] leading-[1.65] text-ink-80">
            <li><b>Official records</b> — roll-call votes from the House Clerk, the U.S. Senate, the NY Senate and Assembly; bill texts and histories; FEC filings; court and government records. Shown with a green citation.</li>
            <li><b>The candidate&rsquo;s own words</b> — campaign sites, press releases, questionnaires, and verbatim interviews or debates.</li>
            <li><b>Independent news reporting</b> from established outlets.</li>
            <li><b>Reference works</b> like Ballotpedia — used for basic facts such as ballot status and party lines, not for positions.</li>
          </ol>
          <P>We don&rsquo;t use anonymous claims, opinion columns, or partisan attack material.</P>
        </section>

        <section className="mt-8">
          <SectionLabel>Every claim is cited</SectionLabel>
          <P>
            Each sentence about a candidate carries numbered citations that open the
            source. If a claim can&rsquo;t be sourced, it isn&rsquo;t published. Each race
            page lists every source it uses and notes what we couldn&rsquo;t find. Profiles
            without a &ldquo;not yet independently fact-checked&rdquo; note have had an independent second pass that re-opens the
            cited sources and corrects or removes anything they don&rsquo;t support.{" "}
            {bios.unchecked.toLocaleString()} of {bios.total.toLocaleString()} profiles have not yet had that
            pass and say so on the page.
          </P>
        </section>

        <section className="mt-8">
          <SectionLabel>Issue positions</SectionLabel>
          <P>
            The guide groups evidence under {topics} issue subjects. Candidate statements
            are shown with citations. Recorded votes are shown as votes on specific
            bills, with their dates and official sources. We do not treat a vote on
            a bill as proof of a broad policy belief, or assume a no vote means the
            opposite of every provision in a bill. This is especially important for
            legislation that combines many policies. Statements and actions can be
            read alongside one another without assigning a consistency verdict.
            Missing evidence means we have not documented it; it does not establish
            a candidate&rsquo;s position.
          </P>
          <P>
            &ldquo;Compare by issue&rdquo; filters documented evidence by subject.
            Candidates appear alphabetically within each race, with the same topics
            displayed for everyone. Vote-based evidence is labeled separately from
            other documented positions. We do not weight issues or calculate
            candidate scores. Missing research is shown as a gap.
          </P>
        </section>

        <section className="mt-8 scroll-mt-4" id="where-i-stand">
          <SectionLabel>&ldquo;Where I stand&rdquo; — how the comparison works</SectionLabel>
          <P>
            On &ldquo;Compare by issue&rdquo; you can optionally answer Agree or Disagree to
            any of the issue statements (for example, &ldquo;Stronger rent regulation and
            tenant protections&rdquo;). Anything you leave as &ldquo;Not sure / skip&rdquo; is
            left out. For each statement you answered, every candidate&rsquo;s documented
            position on that same statement is put next to your answer. What a candidate
            <i>says</i> and how they <i>voted</i> are compared separately:
          </P>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 font-sans text-[14.5px] leading-[1.65] text-ink-80">
            <li><b>= Same as you</b> — you agree and their documented position supports the statement, or you disagree and it opposes it.</li>
            <li><b>≠ Different from you</b> — the documented position points the other way from your answer.</li>
            <li><b>~ Mixed record</b> — the documented position is mixed (for example, support for part of a policy). It is not counted as same or different.</li>
            <li><b>Recorded votes, one at a time</b> — for officeholders, each key floor vote on the topic is listed with its official roll call. For every vote we note which way a Yes points relative to the statement — only when the bill&rsquo;s central effect squarely matches it (for example, a Yes on the Bipartisan Background Checks Act is in line with &ldquo;Stricter gun laws&rdquo;; a Yes on concealed-carry reciprocity is not). Each vote is then marked <b>= In line with your answer</b> or <b>≠ Not in line with your answer</b>. A No vote is read only as a vote against that measure — never as support for some opposite policy — and we never turn a set of votes into an overall stance. Votes where we haven&rsquo;t recorded a direction are shown but not compared. The direction notes are in the site&rsquo;s open-source code, with the provision each one rests on.</li>
            <li><b>– No documented position</b> — our research found nothing on the topic. That is a gap in our research, not a position.</li>
          </ul>
          <P>
            Each comparison shows the summary, the votes and their citations. Under each
            candidate we give plain tallies that keep statements and votes apart — for
            example, &ldquo;Statements: same as you on 3, different on 1 · Recorded votes:
            4 votes in line with your answers, 1 not · No record on 2 of the 7 topics you
            answered&rdquo;. There is no
            percentage, score, meter, weighting, or &ldquo;best match&rdquo;. Every answered
            topic counts the same, candidates stay in alphabetical order, and the
            comparison is not a recommendation.
          </P>
          <P>
            <b>Limits.</b> Research coverage varies a lot between candidates — incumbents
            and well-funded campaigns leave more public record, so a candidate with
            fewer documented positions will show more &ldquo;No record&rdquo; results.
            Missing evidence is not a position. Statements are not actions, and recorded
            votes are not broad policy positions. A single statement can&rsquo;t capture
            every nuance, and candidates may have changed their positions since the
            sources were published, so check the dates on the citations. The issue
            statements are fixed wording and may not match exactly how you would put it.
          </P>
          <P>
            <b>Privacy.</b> Your answers aren&rsquo;t stored by us or tied to you. They live
            in the page&rsquo;s link (as <code className="font-mono text-[13px]">?stand=…</code>,
            so you can bookmark or share it) and, for convenience, in your browser tab
            until you close it. Like any web address, the link may appear in routine
            web-server request logs, and anyone you share it with will see your answers
            and any address it contains.
          </P>
        </section>

        <section className="mt-8">
          <SectionLabel>Votes and vote summaries</SectionLabel>
          <P>
            Recorded votes come from official roll calls. Each vote has its own page with the
            official record link. Summaries are labeled as official or AI-written, topics help
            you find evidence without labeling a vote as support or opposition, and parties
            are compared only on divided votes. The details are on the{" "}
            <Link className="underline" href="/coverage#vote-summaries">vote summaries</Link>,{" "}
            <Link className="underline" href="/coverage#topics">topics</Link> and{" "}
            <Link className="underline" href="/coverage#party-splits">party splits</Link> sections of our data page.
          </P>
        </section>

        <section className="mt-8">
          <SectionLabel>Congressional votes & money</SectionLabel>
          <P>
            Key votes are read by script straight from the official House Clerk and
            U.S. Senate roll-call XML, and matched to members through the public{" "}
            <a className="underline" href="https://github.com/unitedstates/congress-legislators">congress-legislators</a>{" "}
            crosswalk. Campaign-finance totals come from the Federal Election
            Commission&rsquo;s bulk candidate summary for the 2026 cycle.
          </P>
        </section>

        <section className="mt-8">
          <SectionLabel>State legislative candidate lists</SectionLabel>
          <P>
            For states other than New York, the candidate lists for state legislative races come from{" "}
            <a className="underline" href="https://ballotpedia.org">Ballotpedia</a>&rsquo;s statewide general-election
            tables ({slates.contests.toLocaleString("en-US")} contests in {slates.states} states, generated{" "}
            {slates.generatedAt.slice(0, 10) || "on an unknown date"}). They are names and parties only, not researched in depth.
            Ballotpedia notes its lists may be incomplete, write-in candidates are not marked, and seats decided in the
            primary (Hawaii, Oklahoma) are omitted. We match each contest to your address by district name and to the sitting
            member by name and district.
          </P>
        </section>

        <section className="mt-8" id="results">
          <SectionLabel>Election results</SectionLabel>
          <P>
            For Congress and statewide offices, a &ldquo;projected winner&rdquo; means NBC News has projected
            that candidate to win, and vote counts are NBC&rsquo;s. We checked those calls against Ballotpedia and
            Wikipedia. Ballot measure outcomes and New York legislative results come from other sources, named
            on each race. Results are unofficial until each state certifies them, and counts can change. We
            don&rsquo;t yet have results for state legislative seats outside New York.
          </P>
        </section>

        <section className="mt-8">
          <SectionLabel>Who does the research</SectionLabel>
          <P>
            Profiles are researched and written by AI research agents working to a
            written standard (neutral language, primary sources first, verbatim
            quotes only, never fabricate) and checked by automated validation of
            every citation. AI makes mistakes. Always follow the citation, and
            check with your state or county board of elections for the final word on what&rsquo;s on your ballot.
          </P>
        </section>

        <section className="mt-8">
          <SectionLabel>What AI does and doesn&rsquo;t do</SectionLabel>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 font-sans text-[14.5px] leading-[1.65] text-ink-80">
            <li>AI drafts vote summaries, biographies, race summaries and candidate positions from cited sources, and those are labeled as AI-written or AI-researched.</li>
            <li>Statement-versus-vote pairings are reviewed, and each records who reviewed it.</li>
            <li>AI never decides vote tallies or election outcomes. Tallies come from official roll calls, and results come from the sources named on each race.</li>
          </ul>
        </section>

        <section className="mt-8" id="corrections">
          <SectionLabel>Corrections</SectionLabel>
          <P>
            Found an error? Email{" "}
            <a className="underline" href={`mailto:${CORRECTIONS_EMAIL}`}>{CORRECTIONS_EMAIL}</a> or{" "}
            <a className="underline" href={`${REPO_URL}/issues`}>open a GitHub issue</a>, with the page
            address and a primary source if you have one. Corrections are made in the public repository, so
            the history of every change is open to read.
          </P>
        </section>
      </article>
    </main>
  );
}
