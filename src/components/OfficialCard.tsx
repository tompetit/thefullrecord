import Link from "@/components/Link";
import type { Official } from "@/server/types";
import { personHrefForOfficial } from "@/server/people";
import { PartyChip } from "./PartyChip";
import { electionForSeat } from "@/server/live/elections";
import { getRaceResult, raceForElection, standingOf } from "@/server/guide/results";

/** One official in the "Your representatives" list. Links to the profile. */
export async function OfficialCard({ official, address = "" }: { official: Official; address?: string }) {
  const election = await electionForSeat(official.districtKey);
  const race = election && "candidates" in election ? raceForElection(election) : null;
  const winner = race && getRaceResult(race.id) && standingOf(race, "")?.winner;
  // A line only when a winner is called for this exact seat; the card is itself a link, so no nested link here.
  const outcome = winner && (winner.incumbent
    ? "Re-elected Nov 3, 2026"
    : `Term ends${/^us-(house|sen)-/.test(official.districtKey) ? " Jan 3, 2027" : ""} · successor: ${winner.name} (won Nov 3)`);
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
