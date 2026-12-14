import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { AppLink as Link } from "@/components/ui/AppLink";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/content/services";
import { ServiceArt } from "@/components/visuals/ServiceArt";
import { cn } from "@/lib/cn";

const number = (i: number) => String(i + 1).padStart(2, "0");

/** Space between cards when dealt out (px; the grid's gap-5). */
const GAP = 20;
/** Card width while stacked, as a share of the dealt-out width. */
const STACKED = 0.9;
/** Card padding (p-3) and the text column's own side padding (px-3), in px. */
const CARD_PAD = 12;
const TEXT_PAD = 12;
/** Space either side of the illustration inside its panel while stacked (px). */
const ART_INSET = 24;
/** Narrowest text column the row may leave (px); below it the grid is used. */
const MIN_TEXT = 165;
/**
 * Scroll window of the deal, as positions of the row's top edge in the
 * viewport: stacked while it is below 85% of the screen height, fully dealt
 * out once it reaches 25%.
 */
const DEAL_FROM = "start 0.85";
const DEAL_TO = "start 0.25";

const subscribe = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Card geometry for `n` cards in a row `row` px wide, at deal `e`
 * (0 = stacked on the first card, 1 = side by side). The group stays centred.
 */
function geometry(row: number, n: number, e: number) {
  const full = (row - GAP * (n - 1)) / n;
  const stacked = full * STACKED;
  const width = stacked + (full - stacked) * e;
  const step = (full + GAP) * e;
  const start = (row - ((n - 1) * step + width)) / 2;
  return { full, stacked, width, step, start };
}

/** Text column width (padding included), sized to the stacked card so it never re-wraps. */
const textColumn = (row: number, n: number) => geometry(row, n, 0).stacked - CARD_PAD * 2;

/**
 * Services with an editorial illustration each.
 * - Compact (homepage): cards below the section heading. On wide screens the
 *   four cards start stacked behind the first one and deal out into a row as
 *   the visitor scrolls them up the screen (and stack again on the way back).
 *   Elsewhere, and for reduced motion, a 2×2 grid of cards that lift on hover.
 * - Detailed (Services page): large alternating rows with anchor ids.
 */
export function ServiceList({
  services,
  detailed = false,
  header,
}: {
  services: Service[];
  detailed?: boolean;
  /** Section heading shown above the compact cards. */
  header?: React.ReactNode;
}) {
  if (!detailed) return <CompactServices services={services} header={header} />;

  return (
    <ul className="reveal-stagger flex flex-col gap-6 lg:gap-8">
      {services.map((s, i) => (
        <li
          key={s.slug}
          id={s.slug}
          className="spotlight group relative grid items-center gap-8 rounded-[1.75rem] border border-line bg-surface p-3 sm:p-4 lg:grid-cols-12 lg:gap-12"
        >
          <div
            className={cn(
              "wstack-panel overflow-hidden rounded-[1.25rem] px-6 pt-8 pb-5 sm:px-12 lg:col-span-6",
              i % 2 === 1 && "lg:order-2",
            )}
          >
            <ServiceArt slug={s.slug} animated />
          </div>
          <div className={cn("px-4 pb-6 sm:px-6 lg:col-span-6 lg:py-6", i % 2 === 1 ? "lg:order-1 lg:pl-8" : "lg:pr-10")}>
            <p className="eyebrow text-accent-ink">Service {number(i)}</p>
            <h3 className="mt-4 text-h2">{s.name}</h3>
            <p className="mt-5 text-lead text-muted">{s.summary}</p>
            {s.includes.length > 0 && (
              <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {s.includes.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-[0.9375rem]">
                    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-sage" />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function CompactServices({ services, header }: { services: Service[]; header?: React.ReactNode }) {
  const hydrated = useHydrated();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [row, setRow] = useState(false);

  // One row only where the screen is wide enough for readable compact cards.
  useLayoutEffect(() => {
    const el = box.current;
    if (!hydrated || reduce || !el) return;
    const decide = () =>
      setRow(window.innerWidth >= 1024 && textColumn(el.offsetWidth, services.length) - TEXT_PAD * 2 >= MIN_TEXT);
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hydrated, reduce, services.length]);

  return (
    <div ref={box}>
      {row ? (
        <ServiceRow services={services} header={header} />
      ) : (
        <>
          {header}
          <ServiceGrid services={services} />
        </>
      )}
    </div>
  );
}

function ServiceGrid({ services }: { services: Service[] }) {
  return (
    <ul className="services-breakout reveal-stagger grid gap-5 sm:grid-cols-2">
      {services.map((s, i) => (
        <li
          key={s.slug}
          className="spotlight group relative flex flex-col overflow-hidden rounded-[1.5rem] border border-line bg-surface p-3 transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-navy/20 hover:shadow-[0_28px_50px_-34px_rgb(16_36_58/0.55)] motion-reduce:transform-none"
        >
          <div className="wstack-panel overflow-hidden rounded-[1.1rem] px-6 pt-6 pb-3 sm:px-10">
            <ServiceArt slug={s.slug} animated />
          </div>
          <div className="flex flex-1 flex-col px-4 pt-6 pb-4 sm:px-5">
            <p className="eyebrow text-accent-ink">{number(i)}</p>
            <h3 className="mt-3 text-[1.375rem] leading-snug font-semibold tracking-tight">
              <Link href={`/services#${s.slug}`} className="after:absolute after:inset-0 after:rounded-[1.5rem]">
                {s.name}
              </Link>
            </h3>
            <p className="mt-2.5 text-muted">{s.summary}</p>
            <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[0.9375rem] font-medium">
              Learn more
              <ArrowRight
                size={16}
                aria-hidden
                className="text-accent-ink transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
              />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * The four cards in one row, driven by scroll position: stacked on the first
 * card while the row enters the screen, then each slides out from behind the
 * one before it until they sit side by side. Only transforms and the card
 * widths change while scrolling; the text never re-wraps and nothing
 * re-renders.
 */
function ServiceRow({ services, header }: { services: Service[]; header?: React.ReactNode }) {
  const stage = useRef<HTMLUListElement>(null);
  const rowW = useMotionValue(0);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => rowW.set(el.offsetWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rowW]);

  const { scrollYProgress } = useScroll({ target: stage, offset: [DEAL_FROM, DEAL_TO] });
  // The spring only smooths mouse-wheel steps; it settles on the scroll position.
  const smooth = useSpring(scrollYProgress, { stiffness: 220, damping: 38, mass: 0.5, restDelta: 0.0005 });
  const e = useTransform(smooth, (p) => easeInOut(Math.min(1, Math.max(0, p))));

  return (
    <>
      {header}
      <ul ref={stage} className="services-breakout grid">
        {services.map((s, i) => (
          <RowCard key={s.slug} service={s} index={i} count={services.length} e={e} rowW={rowW} />
        ))}
      </ul>
    </>
  );
}

function RowCard({
  service: s,
  index: i,
  count,
  e,
  rowW,
}: {
  service: Service;
  index: number;
  count: number;
  e: MotionValue<number>;
  rowW: MotionValue<number>;
}) {
  const width = useTransform([e, rowW], ([v, w]: number[]) => geometry(w, count, v).width);
  const x = useTransform([e, rowW], ([v, w]: number[]) => {
    const g = geometry(w, count, v);
    return g.start + i * g.step;
  });
  // Fixed sizes, taken from the stacked card, so nothing re-wraps or rescales.
  const artW = useTransform(rowW, (w) => geometry(w, count, 0).stacked - CARD_PAD * 2 - ART_INSET * 2);
  const textW = useTransform(rowW, (w) => textColumn(w, count));
  // A soft shadow lifts each card off the one behind it and fades once they part.
  const boxShadow = useTransform(e, (v) => `0 24px 44px -30px rgb(16 36 58 / ${(0.5 * (1 - v)).toFixed(3)})`);

  return (
    <motion.li
      style={{ width, x, boxShadow, zIndex: count - i }}
      className="spotlight group relative flex flex-col justify-self-start overflow-hidden rounded-[1.5rem] border border-line bg-surface p-3 transition-[border-color] duration-500 [grid-area:1/1] hover:border-navy/20"
    >
      <div className="wstack-panel overflow-hidden rounded-[1.1rem] pt-6 pb-3">
        <motion.div className="mx-auto" style={{ width: artW }}>
          <ServiceArt slug={s.slug} animated />
        </motion.div>
      </div>
      <motion.div className="flex flex-1 flex-col px-3 pt-6 pb-4" style={{ width: textW }}>
        <p className="eyebrow text-accent-ink">{number(i)}</p>
        <h3 className="mt-3 text-[1.375rem] leading-snug font-semibold tracking-tight">
          <Link href={`/services#${s.slug}`} className="after:absolute after:inset-0 after:rounded-[1.5rem]">
            {s.name}
          </Link>
        </h3>
        <p className="mt-2.5 text-muted">{s.summary}</p>
        <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[0.9375rem] font-medium">
          Learn more
          <ArrowRight
            size={16}
            aria-hidden
            className="text-accent-ink transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
          />
        </span>
      </motion.div>
    </motion.li>
  );
}
