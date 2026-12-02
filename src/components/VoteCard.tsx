import type { VoteRecord } from "@/server/types";
import { AiMarker } from "./AiMarker";
import { SourceLink } from "./SourceLink";
import { VoteBadge } from "./VoteBadge";

const sameText = (a: string, b: string) => a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();
const Dot = () => <span className="text-not-voting">·</span>;

/**
 * The vote card — the atomic unit of the product.
 * Eyebrow · serif title · vote badge · AI summary + marker · metadata footer.
 * Procedural/absent records may omit the AI summary block.
 */
export function VoteCard({
  vote,
  desktop = false,
}: {
  vote: VoteRecord;
  desktop?: boolean;
}) {
  return (
    <article className="flex flex-col border border-card bg-paper-raised px-4 pt-4 transition-colors hover:border-card-strong">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-[3px]">
          <div className="font-sans text-[11px] font-bold tracking-[0.06em] text-ink-45">
            {vote.billNumber} · {vote.chamber}
          </div>
          <h3
            className={`font-serif font-bold leading-[1.3] text-ink text-pretty ${
              desktop ? "text-lg" : "text-[16.5px]"
            }`}
          >
            {vote.title}
          </h3>
        </div>
        <VoteBadge vote={vote.vote} />
      </div>

      {vote.question && <p className="mt-3 font-sans text-xs leading-relaxed text-ink-60"><span className="font-semibold">Motion:</span> {vote.question}</p>}

      {vote.meaning && <p className="mt-1 font-sans text-xs leading-relaxed text-ink-60">{vote.meaning} (AI-written)</p>}

      {vote.amendment?.purpose && <p className="mt-2.5 font-sans text-[13.5px] leading-[1.55] text-ink-80 text-pretty"><span className="font-semibold">Amendment purpose (official):</span> {vote.amendment.purpose}</p>}

      {vote.aiSummary && !sameText(vote.aiSummary, vote.title) && (
        <>
          <p className="mt-2.5 font-sans text-[13.5px] leading-[1.55] text-ink-80 text-pretty">
            {vote.amendment && <span className="font-semibold">Bill summary: </span>}{vote.aiSummary}
          </p>
          <AiMarker
            billTextUrl={vote.sourceUrl}
            source={vote.summarySource ?? "ai"}
            amended={/concur|amendment/i.test(vote.question ?? "")}
          />
        </>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-hairline-soft py-[11px] font-sans text-xs text-ink-60">
        <span className="font-semibold text-ink-80">{vote.outcome}</span>
        <Dot />
        <span>{vote.kind === "substantive" ? "Substantive" : "Procedural"}</span>
        <Dot />
        <span>{vote.dateLabel}</span>
        <span className="ml-auto -my-3 inline-flex min-h-11 items-center">
          <SourceLink href={vote.sourceUrl}>
            {desktop ? vote.sourceLabel : "Roll call"}<span className="sr-only"> for {vote.title}</span>
          </SourceLink>
        </span>
      </div>
    </article>
  );
}
