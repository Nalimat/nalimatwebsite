import { technologies } from "@/content/technologies";

/**
 * Technology expertise list. `active` (homepage scroll sequence, see
 * TechExpertise.tsx) marks one group as active and dims the others; without
 * it every group shows at full strength.
 */
export function TechStack({
  tone = "navy",
  active,
  listRef,
  rowExtra,
}: {
  tone?: "navy" | "light";
  active?: number;
  listRef?: React.Ref<HTMLDListElement>;
  /** Extra decorative element inside each row (the sequence's divider line). */
  rowExtra?: (index: number) => React.ReactNode;
}) {
  const dark = tone === "navy";
  const sequenced = active !== undefined;
  return (
    <dl
      ref={listRef}
      className={
        (dark ? "divide-y divide-white/10 border-y border-white/10" : "divide-y divide-line border-y border-line") +
        (sequenced ? "" : " reveal-stagger")
      }
    >
      {technologies.map((g, i) => (
        <div
          key={g.area}
          data-state={sequenced ? (i === active ? "active" : "idle") : undefined}
          className="tech-row relative isolate grid gap-3 py-6 sm:grid-cols-12 sm:items-baseline"
        >
          {rowExtra?.(i)}
          <dt className={`tech-area font-medium sm:col-span-3 ${dark ? "text-white" : "text-navy"}`}>{g.area}</dt>
          <dd className="sm:col-span-9">
            <ul className="flex flex-wrap gap-2">
              {g.items.map((t, j) => (
                <li
                  key={t}
                  style={sequenced ? ({ "--i": j } as React.CSSProperties) : undefined}
                  className={
                    dark
                      ? "tech-chip rounded-full border border-white/15 px-3.5 py-1 text-[0.9375rem] text-on-navy transition-colors duration-300 hover:border-accent/70 hover:bg-white/5 hover:text-white"
                      : "rounded-full border border-line bg-surface px-3.5 py-1 text-[0.9375rem] text-muted transition-colors duration-300 hover:border-navy/30 hover:text-navy"
                  }
                >
                  {t}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}
