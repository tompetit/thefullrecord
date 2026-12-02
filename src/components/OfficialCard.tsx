import Link from "@/components/Link";
import type { Official } from "@/server/types";
import { personHrefForOfficial } from "@/server/people";
import { PartyChip } from "./PartyChip";
import { electionForSeat } from "@/server/live/elections";
import { getRaceResult, raceForElection, winnerOf } from "@/server/guide/results";
import { lastName } from "@/server/live/elections";

/** One official in the "Your representatives" list. Links to the profile. */
export async function OfficialCard({ official, address = "" }: { official: Official; address?: string }) {
  const election = await electionForSeat(official.districtKey);
  const race = election && "candidates" in election ? raceForElection(election) : null;
  const winner = race && getRaceResult(race.id) && winnerOf(race);
  // This official's own candidate in the race (a race can have two incumbents, or an appointed one).
  const own = race?.candidates.find((c) => c.name === official.name) ?? race?.candidates.find((c) => c.incumbent && lastName(c.name) === lastName(official.name));
  const special = !!race && /-special$/.test(race.id);
  // A line only when a winner is called for this exact seat; the card is itself a link, so no nested link here.
  const outcome = winner && (own && own.id === winner.id
    ? "Won Nov 3, 2026"
    : `Term ends${!special && /^us-(house|sen)-/.test(official.districtKey) ? " Jan 3, 2027" : ""} · successor: ${winner.name} (won Nov 3)`);
  return (
    <Link
      href={`${personHrefForOfficial(official.id)}${address ? `?address=${encodeURIComponent(address)}` : ""}`}
      className="flex items-start gap-3 border border-card bg-paper-raised p-4 transition-colors hover:border-card-strong"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-serif text-[16.5px] font-bold text-ink">
          {official.name}
        </span>
        <span className="flex flex-wrap items-center gap-1 font-sans text-xs text-ink-60">
          {official.role}
          {(official.party || official.partyLabel) && (
            <>
              {" "}
              · <PartyChip party={official.party ?? undefined} label={official.partyLabel} />
            </>
          )}
        </span>
        <span className="font-sans text-xs leading-[1.45] text-ink-80">
          {official.teaser.text}
        </span>
        {outcome && <span className="font-sans text-xs font-semibold text-ink">{outcome}</span>}
      </span>
      <span aria-hidden className="self-center text-[#c9c0ac] lg:hidden">
        ›
      </span>
    </Link>
  );
}
