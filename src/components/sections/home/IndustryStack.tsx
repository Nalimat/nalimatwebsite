import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Industry } from "@/content/industries";
import { AppLink as Link } from "@/components/ui/AppLink";
import { IndustryArt } from "@/components/visuals/IndustryArt";
import { cn } from "@/lib/cn";

/** Where the first card sticks: just below the site header (64px once scrolled). */
const STICK_TOP = 80;
/** How much of each covered card stays visible above the next one. */
const PEEK = 14;
/** How much a card shrinks for every card stacked on top of it. */
const SHRINK = 0.03;

type Look = { card: string; icon: string; eyebrow: string; body: string; tag: string; link: string; stage: string };

const light: Look = {
  card: "bg-surface text-navy border-navy/10",
  icon: "bg-navy text-white",
  eyebrow: "text-muted",
  body: "text-muted",
  tag: "border-navy/15 bg-[#eaf0fd]",
  link: "focus-visible:outline-accent-strong",
  stage: "bg-[#eaf0fd]",
};
const navy: Look = {
  card: "bg-navy text-white border-white/10",
  icon: "bg-accent text-white",
  eyebrow: "text-on-navy",
  body: "text-on-navy",
  tag: "border-white/20 bg-white/[0.07]",
  link: "focus-visible:outline-white",
  stage: "bg-white/[0.07]",
};
const brand: Look = {
  card: "bg-brand text-white border-white/10",
  icon: "bg-white text-brand",
  eyebrow: "text-white/90",
  body: "text-white/90",
  tag: "border-white/30 bg-white/10",
  link: "focus-visible:outline-white",
  stage: "bg-white/10",
};
const looks = [navy, light, brand, light];

const subscribe = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/**
 * Who We Work With (homepage): one wide card per audience. While scrolling,
 * each card slides up over the one before it, which shrinks back and leaves its
 * top edge showing. The page scrolls normally throughout.
 *
 * Cards only stack where a whole card fits on screen. Small screens, reduced
 * motion and the prerendered HTML get the same cards as a plain list.
 */
export function IndustryStack({ industries }: { industries: Industry[] }) {
  const list = useRef<HTMLUListElement>(null);
  const hydrated = useHydrated();
  const reduce = useReducedMotion();
  const [cardHeight, setCardHeight] = useState(0);
  const [fits, setFits] = useState(false);
  const total = industries.length;
  const stacked = hydrated && !reduce && fits;

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const tallest = Math.max(0, ...Array.from(el.children, (c) => (c as HTMLElement).offsetHeight));
      setCardHeight(tallest);
      // clientHeight stays put when a phone's address bar hides, unlike innerHeight.
      setFits(STICK_TOP + (total - 1) * PEEK + tallest <= document.documentElement.clientHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const c of el.children) ro.observe(c);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [total]);

  // 0 when the first card sticks, 1 when the last card has landed on the pile.
  const { scrollYProgress } = useScroll({
    target: list,
    offset: [`start ${STICK_TOP}px`, `end ${STICK_TOP + (total - 1) * PEEK + cardHeight}px`],
  });

  // A covered card counts as "on screen" to the browser, so tabbing back to its
  // link would leave the focus hidden. Scroll to where that card is on top.
  const onFocus = (e: React.FocusEvent<HTMLLIElement>, i: number) => {
    const el = list.current;
    const next = el?.children[i + 1];
    if (!stacked || !el || !next) return;
    if (next.getBoundingClientRect().top >= e.target.getBoundingClientRect().bottom) return;
    const gap = parseFloat(getComputedStyle(el).rowGap) || 0;
    let offset = 0;
    for (let k = 0; k < i; k++) offset += (el.children[k] as HTMLElement).offsetHeight + gap + (total - 1 - k) * PEEK;
    const top = window.scrollY + el.getBoundingClientRect().top + offset - STICK_TOP - i * PEEK;
    window.scrollTo({ top, behavior: "instant" });
  };

  return (
    <ul ref={list} className="relative flex flex-col gap-6">
      {industries.map((ind, i) => (
        <li
          key={ind.slug}
          onFocus={(e) => onFocus(e, i)}
          className={cn(stacked && "sticky")}
          // The margins make every card leave the pile at the same moment.
          style={stacked ? { top: STICK_TOP + i * PEEK, marginBottom: (total - 1 - i) * PEEK } : undefined}
        >
          <StackCard industry={ind} index={i} total={total} progress={scrollYProgress} stacked={stacked} />
        </li>
      ))}
    </ul>
  );
}

function StackCard({
  industry,
  index,
  total,
  progress,
  stacked,
}: {
  industry: Industry;
  index: number;
  total: number;
  progress: MotionValue<number>;
  stacked: boolean;
}) {
  const Icon = industry.icon;
  const look = looks[index % looks.length];
  const scale = useTransform(progress, (p) => 1 - Math.max(0, p * (total - 1) - index) * SHRINK);

  return (
    <motion.article
      style={stacked ? { scale, transformOrigin: "50% 0%" } : undefined}
      className={cn(
        "grid min-h-[30rem] grid-rows-[auto_1fr] gap-4 overflow-hidden rounded-[1.75rem] border p-5 shadow-[0_-18px_40px_-28px_rgb(16_36_58/0.55)] sm:gap-6 sm:p-8 lg:min-h-[28.5rem] lg:grid-cols-2 lg:grid-rows-1 lg:gap-10 lg:p-10",
        look.card,
      )}
    >
      <div className="flex flex-col items-start">
        <div className="flex items-center gap-4">
          <span className={cn("flex h-12 w-12 items-center justify-center rounded-[0.875rem]", look.icon)}>
            <Icon size={22} strokeWidth={1.75} aria-hidden />
          </span>
          <span aria-hidden className={cn("eyebrow", look.eyebrow)}>
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>
        <h3 className="mt-4 text-[1.5rem] leading-tight font-semibold tracking-tight sm:text-[2rem] lg:mt-8 lg:text-[2.5rem]">
          {industry.name}
        </h3>
        <p className={cn("mt-2 max-w-lg text-[0.9375rem] leading-normal sm:mt-3 sm:text-base sm:leading-relaxed lg:mt-4 lg:text-[1.0625rem]", look.body)}>{industry.summary}</p>
        {industry.focus.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2 lg:mt-7" aria-label="What we build">
            {industry.focus.map((f) => (
              <li key={f} className={cn("rounded-full border px-3 py-1 text-[0.8125rem] lg:px-4 lg:py-1.5 lg:text-[0.875rem]", look.tag)}>
                {f}
              </li>
            ))}
          </ul>
        )}
        <Link
          href={`/industries#${industry.slug}`}
          className={cn(
            "group/link mt-auto inline-flex items-center gap-2 pt-4 text-[0.9375rem] font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4",
            look.link,
          )}
        >
          <span>
            Learn more about working with us<span className="sr-only">: {industry.name}</span>
          </span>
          <ArrowUpRight
            size={18}
            aria-hidden
            className="shrink-0 transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
          />
        </Link>
      </div>
      <div className={cn("relative min-h-32 rounded-[1.25rem]", look.stage)}>
        <IndustryArt slug={industry.slug} className="absolute inset-0 h-full w-full p-3 lg:p-6" />
      </div>
    </motion.article>
  );
}
