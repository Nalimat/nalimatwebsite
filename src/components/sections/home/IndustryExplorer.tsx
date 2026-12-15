import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Industry } from "@/content/industries";
import { AppLink as Link } from "@/components/ui/AppLink";
import { cn } from "@/lib/cn";

const CYCLE_MS = 6000;

/**
 * Who We Work With (homepage): audiences as tabs beside a large navy feature
 * panel. Rotates on its own until the visitor hovers, focuses or picks one.
 */
export function IndustryExplorer({ industries }: { industries: Industry[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touched, setTouched] = useState(false);
  const reduce = useReducedMotion();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  const autoplay = !reduce && !paused && !touched && industries.length > 1;

  useEffect(() => {
    if (!autoplay) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % industries.length), CYCLE_MS);
    return () => window.clearTimeout(t);
  }, [autoplay, active, industries.length]);

  const select = (i: number) => {
    setTouched(true);
    setActive(i);
  };

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const n = industries.length;
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? (i + 1) % n
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? (i - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    select(next);
    tabRefs.current[next]?.focus();
  };

  const current = industries[active];
  const Icon = current.icon;

  return (
    <div
      className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Audience tabs */}
      <div role="tablist" aria-label="Who we work with" aria-orientation="vertical" className="flex flex-col gap-3">
        {industries.map((ind, i) => {
          const TabIcon = ind.icon;
          const selected = i === active;
          return (
            <button
              key={ind.slug}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${i}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(i)}
              onMouseEnter={() => select(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "group relative flex items-center gap-4 overflow-hidden rounded-[1.25rem] border px-5 py-4 text-left transition-[background-color,border-color,box-shadow,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
                selected
                  ? "border-navy/15 bg-surface shadow-[0_20px_40px_-30px_rgb(16_36_58/0.6)] lg:translate-x-2"
                  : "border-transparent bg-surface/50 hover:bg-surface/80",
              )}
            >
              <span
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.75rem] transition-colors duration-300",
                  selected ? "bg-navy text-white" : "bg-cream text-navy",
                )}
              >
                <TabIcon size={20} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span aria-hidden className="eyebrow block text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="mt-0.5 block text-[1.0625rem] leading-snug font-semibold">{ind.name}</span>
              </span>
              <ArrowRight
                size={18}
                aria-hidden
                className={cn(
                  "shrink-0 transition-[transform,opacity,color] duration-300",
                  selected ? "translate-x-0 text-accent opacity-100" : "-translate-x-2 opacity-0 group-hover:opacity-60",
                )}
              />
              {/* Progress bar while auto-rotating */}
              {selected && (
                <span aria-hidden className="absolute inset-x-5 bottom-0 h-0.5 overflow-hidden rounded-full bg-line">
                  <span
                    key={`${active}-${autoplay}`}
                    className="block h-full origin-left rounded-full bg-accent"
                    style={
                      autoplay
                        ? { animation: `industry-progress ${CYCLE_MS}ms linear forwards` }
                        : { transform: "scaleX(1)" }
                    }
                  />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Feature panel */}
      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${active}`}
        aria-live={autoplay ? "off" : "polite"}
        className="stage-dark relative isolate min-h-[22rem] overflow-hidden rounded-[1.75rem] bg-navy p-8 text-white sm:p-10 lg:min-h-full lg:p-12"
      >
        {/* Backdrop: faint grid and an orange glow */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="grid-lines absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_right,black_10%,transparent_70%)]" />
          <div
            className="absolute inset-0"
            style={{ background: "radial-gradient(30rem 20rem at 90% 0%, rgb(240 96 32 / 0.22), transparent 70%)" }}
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.slug}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: reduce ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-full flex-col"
          >
            {/* Oversized watermark icon */}
            <Icon
              aria-hidden
              strokeWidth={1}
              className="pointer-events-none absolute -top-6 -right-6 h-48 w-48 text-white/[0.06] sm:h-64 sm:w-64"
            />

            <span className="flex h-14 w-14 items-center justify-center rounded-[1rem] bg-accent text-white shadow-[0_12px_30px_-12px_rgb(240_96_32/0.8)]">
              <Icon size={26} strokeWidth={1.75} aria-hidden />
            </span>

            <p className="eyebrow mt-8 text-on-navy">
              {String(active + 1).padStart(2, "0")} / {String(industries.length).padStart(2, "0")}
            </p>
            <h3 className="mt-3 max-w-md text-[1.875rem] leading-tight font-semibold tracking-tight sm:text-[2.25rem]">
              {current.name}
            </h3>
            <p className="mt-4 max-w-lg text-[1.0625rem] text-on-navy">{current.summary}</p>

            {current.focus.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="What we build">
                {current.focus.map((f, i) => (
                  <motion.li
                    key={f}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: reduce ? 0 : 0.12 + i * 0.06, duration: 0.35 }}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-[0.875rem] text-white backdrop-blur-sm"
                  >
                    {f}
                  </motion.li>
                ))}
              </ul>
            )}

            <Link
              href={`/industries#${current.slug}`}
              className="group/link mt-auto inline-flex items-center gap-2 self-start pt-10 text-[0.9375rem] font-semibold text-white hover:text-accent"
            >
              Learn more about working with us
              <ArrowUpRight
                size={18}
                aria-hidden
                className="transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
              />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
