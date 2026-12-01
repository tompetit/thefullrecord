import Link from "@/components/Link";

/** One-line provenance note for researched profiles, race summaries and candidate positions. */
export function AiResearchedNote({ className = "" }: { className?: string }) {
  return (
    <p className={`font-sans text-[11px] text-ink-45 ${className}`}>
      <span className="rounded-[2px] border border-chip-border px-2 py-0.5">
        AI-researched from the linked sources ·{" "}
        <Link href="/guide/methodology" className="text-ink-60 underline">How we research <span aria-hidden="true">→</span></Link>
      </span>
    </p>
  );
}
