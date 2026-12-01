import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { processSteps } from "@/content/approach";
import { ClientOnly } from "@/components/ui/ClientOnly";
import { cn } from "@/lib/cn";

// useLayoutEffect warns during the server prerender; fall back to useEffect there.
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const pad = (n: number) => String(n).padStart(2, "0");

/** One photograph per step, chosen for what the step means. */
const images: { src: string; srcSet: string; position: string }[] = [
  {
    // Understand: two pieces brought together.
    src: "/images/products-puzzle-1024.webp",
    srcSet: "/images/products-puzzle-640.webp 640w, /images/products-puzzle-1024.webp 1024w, /images/products-puzzle-1536.webp 1536w",
    position: "50% 55%",
  },
  {
    // Design: a considered structure.
    src: "/images/hero-city-1280.webp",
    srcSet: "/images/hero-city-768.webp 768w, /images/hero-city-1280.webp 1280w, /images/hero-city-1824.webp 1824w",
    position: "62% 50%",
  },
  {
    // Develop: technology at the fingertips.
    src: "/images/hero-touch-1280.webp",
    srcSet: "/images/hero-touch-768.webp 768w, /images/hero-touch-1280.webp 1280w, /images/hero-touch-1672.webp 1672w",
    position: "55% 50%",
  },
  {
    // Launch: the signal goes out.
    src: "/images/products-waves-1024.webp",
    srcSet: "/images/products-waves-640.webp 640w, /images/products-waves-1024.webp 1024w, /images/products-waves-1536.webp 1536w, /images/products-waves-1827.webp 1827w",
    position: "72% 66%",
  },
  {
    // Grow: bamboo, among the fastest-growing plants.
    src: "/images/hero-bamboo-1280.webp",
    srcSet: "/images/hero-bamboo-768.webp 768w, /images/hero-bamboo-1280.webp 1280w, /images/hero-bamboo-1672.webp 1672w",
    position: "40% 50%",
  },
];

/**
 * "Our Process" as an expanding panel gallery. Five photographic panels sit
 * side by side in a pinned frame (plain CSS sticky). As the page scrolls, the
 * first panel opens out into a featured card with its number, title and
 * description, then hands over to the next, and so on through Grow; the other
 * panels stay as narrow strips with a vertical label. Panel widths follow the
 * scroll position directly (no snapping, no scroll hijacking). After Grow the
 * frame releases and the page scrolls on.
 *
 * Below md the gallery turns vertical so the open panel keeps the full width.
 * The prerendered HTML, no-JS and reduced motion get a static grid of all
 * five steps.
 */
export function ProcessTimeline({ stepHeading: Step = "h3" }: { stepHeading?: "h3" | "h4" }) {
  const reduce = useReducedMotion();
  const fallback = <StaticSteps Step={Step} />;
  if (reduce) return fallback;
  return (
    <ClientOnly fallback={fallback}>
      <Gallery Step={Step} />
    </ClientOnly>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll choreography                                                 */
/* ------------------------------------------------------------------ */

const TOTAL = processSteps.length;
/** How many times wider (or taller) the open panel is than a closed one. */
const OPEN_RATIO = 7.5;
/** Share of the pinned scroll spent opening the first panel from the even row. */
const INTRO = 0.1;
/** Share at the end where Grow simply holds before the frame releases. */
const OUTRO = 0.08;
/** Within each hand-over, the share at either end where nothing moves. */
const DWELL = 0.2;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How open panel `i` is (0 closed, 1 fully open) at pinned progress `p`. */
function openness(p: number, i: number) {
  const intro = smooth(clamp01(p / INTRO));
  const main = clamp01((p - INTRO) / (1 - INTRO - OUTRO));
  const s = main * (TOTAL - 1);
  const k = Math.min(Math.floor(s), TOTAL - 2);
  const f = smooth(clamp01((s - k - DWELL) / (1 - 2 * DWELL)));
  const c = k + f; // continuous index of the open panel
  return Math.max(0, 1 - Math.abs(c - i)) * intro;
}

/** Share of the row (or column) taken by panel `i`; the shares always add up to 1. */
function share(p: number, i: number) {
  let sum = 0;
  let mine = 0;
  for (let j = 0; j < TOTAL; j++) {
    const w = 1 + (OPEN_RATIO - 1) * openness(p, j);
    sum += w;
    if (j === i) mine = w;
  }
  return mine / sum;
}

const GAP = 8; // px between panels

const mdQuery = "(min-width: 768px)";
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(mdQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(mdQuery).matches,
    () => true,
  );
}

function Gallery({ Step }: { Step: "h3" | "h4" }) {
  const track = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const wide = useWide();
  const { scrollY } = useScroll();
  // Page scroll positions where the frame pins and where it releases.
  const [range, setRange] = useState<[number, number]>([0, 1]);

  useIsoLayoutEffect(() => {
    const t = track.current;
    const f = frame.current;
    if (!t || !f) return;
    const measure = () => {
      const top = t.getBoundingClientRect().top + window.scrollY;
      const stick = parseFloat(getComputedStyle(f).top || "0");
      const start = top - stick;
      const end = top + t.offsetHeight - f.offsetHeight - stick;
      setRange([start, Math.max(end, start + 1)]);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    // Content above (images, fonts, reveals) can move the section after load.
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const progress = useTransform(scrollY, range, [0, 1], { clamp: true });

  return (
    <div
      ref={track}
      className="relative"
      // Frame height plus about 70vh of scrolling per step.
      style={{ height: `calc(min(100svh - 8rem, 44rem) + ${TOTAL * 70}vh)` }}
    >
      <div ref={frame} className="sticky top-24 h-[min(calc(100svh-8rem),44rem)]">
        <ol
          className={cn("flex h-full w-full", wide ? "flex-row" : "flex-col")}
          style={{ gap: GAP, containerType: "size" }}
        >
          {processSteps.map((s, i) => (
            <Panel
              key={s.title}
              index={i}
              title={s.title}
              body={s.body}
              progress={progress}
              wide={wide}
              Step={Step}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}

function Panel({
  index,
  title,
  body,
  progress,
  wide,
  Step,
}: {
  index: number;
  title: string;
  body: string;
  progress: MotionValue<number>;
  wide: boolean;
  Step: "h3" | "h4";
}) {
  const img = images[index];
  const size = useTransform(progress, (p) => `calc((100% - ${(TOTAL - 1) * GAP}px) * ${share(p, index)})`);
  const open = useTransform(progress, (p) => openness(p, index));
  // Text appears only once the panel is nearly open, so it never reflows while squeezed.
  const textOpacity = useTransform(open, (a) => clamp01((a - 0.62) / 0.33));
  const textY = useTransform(open, (a) => (1 - clamp01((a - 0.62) / 0.33)) * 18);
  const labelOpacity = useTransform(open, (a) => 1 - clamp01(a / 0.45));
  const tint = useTransform(open, (a) => 0.62 * (1 - a));
  const imgScale = useTransform(open, (a) => 1.12 - 0.12 * a);

  return (
    <motion.li
      className="relative shrink-0 overflow-hidden rounded-[0.625rem] bg-navy"
      style={wide ? { width: size, height: "100%" } : { height: size, width: "100%" }}
    >
      {/* Photo sized to the open panel, so opening reveals more of it instead of zooming. */}
      <motion.img
        src={img.src}
        srcSet={img.srcSet}
        sizes="(min-width: 768px) 70vw, 100vw"
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute top-1/2 left-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"
        style={{
          width: wide ? "max(100%, 72cqw)" : "100%",
          height: wide ? "100%" : "max(100%, 70cqh)",
          objectPosition: img.position,
          scale: imgScale,
        }}
      />
      {/* Closed panels sit back in navy; the open one keeps a gradient for the text. */}
      <motion.span aria-hidden className="absolute inset-0 bg-navy" style={{ opacity: tint }} />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-navy/95 via-navy/55 to-transparent"
      />

      {/* Closed label: vertical on wide screens, a single line on phones. */}
      <motion.span
        aria-hidden
        style={{ opacity: labelOpacity }}
        className={cn(
          "pointer-events-none absolute flex items-center gap-3 font-semibold whitespace-nowrap text-white",
          wide
            ? "bottom-6 left-1/2 -translate-x-1/2 rotate-180 text-lg tracking-tight [writing-mode:vertical-rl] lg:bottom-8 lg:text-xl"
            : "inset-y-0 left-5 text-base",
        )}
      >
        <span className="font-mono text-xs tracking-[0.14em] text-accent">{pad(index + 1)}</span>
        {title}
      </motion.span>

      {/* Open content. Always in the document; only its visibility follows the scroll. */}
      <motion.div
        style={{ opacity: textOpacity, y: textY }}
        className={cn(
          "absolute bottom-0 left-0 p-6 text-white sm:p-8 lg:p-11",
          wide ? "w-[min(36rem,62cqw)]" : "w-full",
        )}
      >
        <p className="flex items-center gap-3 font-mono text-xs font-semibold tracking-[0.16em] text-white/65 uppercase">
          <span className="text-white">Step {pad(index + 1)}</span>
          <span aria-hidden className="h-[2px] w-10 bg-accent" />
          <span>{pad(TOTAL)}</span>
        </p>
        <Step className="mt-4 text-[clamp(2.25rem,1.4rem+3vw,4.25rem)] leading-[1] font-semibold tracking-[-0.035em]">
          {title}
        </Step>
        <p className="mt-4 max-w-[28rem] text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-relaxed text-white/85">
          {body}
        </p>
      </motion.div>
    </motion.li>
  );
}

/* ------------------------------------------------------------------ */
/* Static version (prerender, no JS, reduced motion)                  */
/* ------------------------------------------------------------------ */

function StaticSteps({ Step }: { Step: "h3" | "h4" }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {processSteps.map((s, i) => (
        <li key={s.title} className="relative flex min-h-[24rem] overflow-hidden rounded-[0.625rem] bg-navy text-white">
          <img
            src={images[i].src}
            srcSet={images[i].srcSet}
            sizes="(min-width: 1024px) 20vw, (min-width: 640px) 50vw, 100vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: images[i].position }}
          />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy via-navy/70 to-navy/10" />
          <div className="relative mt-auto p-6">
            <p className="flex items-center gap-3 font-mono text-xs font-semibold tracking-[0.16em] text-white uppercase">
              Step {pad(i + 1)}
              <span aria-hidden className="h-[2px] w-8 bg-accent" />
            </p>
            <Step className="mt-3 text-[1.75rem] leading-tight font-semibold tracking-tight">{s.title}</Step>
            <p className="mt-2 leading-relaxed text-white/85">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
