import { useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "framer-motion";
import { processSteps } from "@/content/approach";
import { ClientOnly } from "@/components/ui/ClientOnly";
import { cn } from "@/lib/cn";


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
    // Design: a considered structure (a Tamil temple gopuram).
    src: "/images/process-temple-1024.webp",
    srcSet: "/images/process-temple-640.webp 640w, /images/process-temple-1024.webp 1024w, /images/process-temple-1315.webp 1315w",
    position: "70% 50%",
  },
  {
    // Develop: code on a laptop, with the web, mobile, data and cloud pieces it builds.
    src: "/images/process-develop-1024.webp",
    srcSet: "/images/process-develop-640.webp 640w, /images/process-develop-1024.webp 1024w, /images/process-develop-1215.webp 1215w",
    position: "45% 40%",
  },
  {
    // Launch: a rocket lifting off its pad.
    src: "/images/process-launch-1024.webp",
    srcSet: "/images/process-launch-640.webp 640w, /images/process-launch-1024.webp 1024w, /images/process-launch-1214.webp 1214w",
    position: "76% 45%",
  },
  {
    // Grow: a seedling rising with a growth chart.
    src: "/images/process-grow-1024.webp",
    srcSet: "/images/process-grow-640.webp 640w, /images/process-grow-1024.webp 1024w, /images/process-grow-1536.webp 1536w",
    position: "80% 50%",
  },
];

/**
 * "Our Process" as an expanding panel gallery. Five photographic panels sit
 * side by side at equal widths, each with a vertical label. Pointing at a panel
 * (or focusing it from the keyboard, or tapping it on a touch screen) opens it
 * out to show its photograph, number, title and description; moving the pointer
 * off the row returns all five to equal widths. Nothing is tied to scrolling.
 *
 * Phones (below md) get a compact numbered list instead. The prerendered HTML,
 * no-JS and reduced motion get the list on phones and a static grid of all five
 * steps on larger screens.
 */
export function ProcessTimeline({ stepHeading: Step = "h3" }: { stepHeading?: "h3" | "h4" }) {
  const reduce = useReducedMotion();
  const fallback = (
    <>
      <CompactSteps Step={Step} className="md:hidden" />
      <StaticSteps Step={Step} className="hidden md:grid" />
    </>
  );
  if (reduce) return fallback;
  return (
    <ClientOnly fallback={fallback}>
      <ResponsiveSteps Step={Step} />
    </ClientOnly>
  );
}

function ResponsiveSteps({ Step }: { Step: "h3" | "h4" }) {
  return useWide() ? <Gallery Step={Step} /> : <CompactSteps Step={Step} />;
}

/** Phones: the steps as a short numbered list. */
function CompactSteps({ Step, className }: { Step: "h3" | "h4"; className?: string }) {
  return (
    <ol className={cn("divide-y divide-line border-y border-line", className)}>
      {processSteps.map((s, i) => (
        <li key={s.title} className="grid grid-cols-[2.75rem_1fr] gap-x-3 py-5">
          <span className="font-mono text-sm font-semibold text-accent-ink">{pad(i + 1)}</span>
          <div>
            <Step className="text-[1.25rem] leading-snug font-semibold tracking-tight">{s.title}</Step>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Hover gallery                                                       */
/* ------------------------------------------------------------------ */

const TOTAL = processSteps.length;
/** How many times wider the open panel is than a closed one. */
const OPEN_RATIO = 6;
const EASE = "cubic-bezier(0.22,1,0.36,1)";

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
  // The open panel, or null for the even row.
  const [active, setActive] = useState<number | null>(null);

  return (
    <ol
      className="flex h-[min(calc(100svh-10rem),40rem)] min-h-[26rem] w-full gap-2"
      style={{ containerType: "inline-size" }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setActive(null);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setActive(null);
      }}
    >
      {processSteps.map((s, i) => (
        <Panel
          key={s.title}
          index={i}
          title={s.title}
          body={s.body}
          open={active === i}
          onOpen={() => setActive(i)}
          onToggle={() => setActive((a) => (a === i ? null : i))}
          Step={Step}
        />
      ))}
    </ol>
  );
}

function Panel({
  index,
  title,
  body,
  open,
  onOpen,
  onToggle,
  Step,
}: {
  index: number;
  title: string;
  body: string;
  open: boolean;
  onOpen: () => void;
  onToggle: () => void;
  Step: "h3" | "h4";
}) {
  const img = images[index];

  return (
    <li
      tabIndex={0}
      aria-expanded={open}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onOpen();
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== "mouse") onToggle();
      }}
      onFocus={onOpen}
      className="relative min-w-0 cursor-pointer overflow-hidden rounded-[0.625rem] bg-navy outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
      style={{ flex: `${open ? OPEN_RATIO : 1} 1 0%`, transition: `flex-grow 700ms ${EASE}` }}
    >
      {/* Photo sized to an open panel, so opening reveals more of it instead of zooming. */}
      <img
        src={img.src}
        srcSet={img.srcSet}
        sizes="(min-width: 768px) 70vw, 100vw"
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute top-1/2 left-1/2 h-full max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"
        style={{
          width: "max(100%, 66cqw)",
          objectPosition: img.position,
          scale: open ? "1" : "1.08",
          transition: `scale 900ms ${EASE}`,
        }}
      />
      {/* Closed panels sit back in navy; the open one keeps a gradient for the text. */}
      <span
        aria-hidden
        className="absolute inset-0 bg-navy transition-opacity duration-700"
        style={{ opacity: open ? 0 : 0.55 }}
      />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-navy/95 via-navy/55 to-transparent"
      />

      {/* Closed label, vertical. */}
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 rotate-180 items-center gap-3 text-lg font-semibold tracking-tight whitespace-nowrap text-white transition-opacity [writing-mode:vertical-rl] lg:bottom-8 lg:text-xl"
        style={{ opacity: open ? 0 : 1, transitionDuration: open ? "200ms" : "500ms", transitionDelay: open ? "0ms" : "250ms" }}
      >
        <span className="font-mono text-xs tracking-[0.14em] text-accent">{pad(index + 1)}</span>
        {title}
      </span>

      {/* Open content: fades in once the panel has mostly opened, so it never reflows while squeezed. */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 w-[min(34rem,56cqw)] p-6 text-white sm:p-8 lg:p-11"
        style={{
          opacity: open ? 1 : 0,
          translate: open ? "0 0" : "0 18px",
          transition: open
            ? `opacity 450ms ease 300ms, translate 600ms ${EASE} 300ms`
            : "opacity 150ms ease, translate 150ms ease",
        }}
      >
        <p className="flex items-center gap-3 font-mono text-xs font-semibold tracking-[0.16em] text-white/65 uppercase">
          <span className="text-white">Step {pad(index + 1)}</span>
          <span aria-hidden className="h-[2px] w-10 bg-accent" />
          <span>{pad(TOTAL)}</span>
        </p>
        <Step className="mt-4 text-[clamp(2.25rem,1.4rem+2.6vw,3.75rem)] leading-[1] font-semibold tracking-[-0.035em]">
          {title}
        </Step>
        <p className="mt-4 max-w-[28rem] text-[clamp(1rem,0.92rem+0.35vw,1.25rem)] leading-relaxed text-white/85">
          {body}
        </p>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Static version (prerender, no JS, reduced motion)                  */
/* ------------------------------------------------------------------ */

function StaticSteps({ Step, className }: { Step: "h3" | "h4"; className?: string }) {
  return (
    <ol className={cn("grid gap-2 sm:grid-cols-2 lg:grid-cols-5", className)}>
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
