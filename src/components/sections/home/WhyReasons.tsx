import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionTemplate,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/cn";

type Reason = { title: string; body: string };

const EASE = [0.65, 0, 0.35, 1] as const;
const SCAN_S = 0.9;
const STAGGER_S = 0.18;

/** Background photo that drifts and settles from a slight zoom as the section scrolls by. */
export function WhyBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.18, 1.08, 1.12]);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <motion.img
        src="/images/hero-touch-1280.webp"
        srcSet="/images/hero-touch-768.webp 768w, /images/hero-touch-1280.webp 1280w, /images/hero-touch-1672.webp 1672w"
        sizes="100vw"
        alt=""
        loading="lazy"
        decoding="async"
        style={reduce ? undefined : { y, scale }}
        className="absolute inset-0 h-full w-full object-cover object-[30%_center] will-change-transform"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(16_36_58/0.55)_0%,rgb(16_36_58/0.88)_45%,rgb(16_36_58/0.96)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-navy to-transparent" />
    </div>
  );
}

/** Two-digit number that flickers through random digits, then locks onto its value. */
function ScrambleNumber({ value, start, delayMs }: { value: string; start: boolean; delayMs: number }) {
  const [text, setText] = useState(value);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!start || reduce) return;
    let frame = 0;
    let interval = 0;
    const timeout = window.setTimeout(() => {
      interval = window.setInterval(() => {
        frame += 1;
        if (frame >= 12) {
          setText(value);
          window.clearInterval(interval);
          return;
        }
        // Lock digits left to right as it settles.
        setText(
          value
            .split("")
            .map((d, i) => (frame > 6 + i * 3 ? d : String(Math.floor(Math.random() * 10))))
            .join(""),
        );
      }, 55);
    }, delayMs);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [start, reduce, value, delayMs]);

  return <>{text}</>;
}

function ReasonRow({ reason, index, start }: { reason: Reason; index: number; start: boolean }) {
  const reduce = useReducedMotion();
  const delay = index * STAGGER_S;
  const shown = reduce || start;

  // Cursor-following glow, written to CSS variables (no re-render).
  const onMove = (e: React.PointerEvent<HTMLLIElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <li
      onPointerMove={onMove}
      className="group relative isolate grid gap-2 py-7 sm:grid-cols-[4.5rem_1fr] sm:gap-6"
    >
      {/* Hover glow that follows the cursor. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100 bg-[radial-gradient(420px_circle_at_var(--mx,50%)_var(--my,50%),rgb(240_96_32/0.16),transparent_65%)]"
      />

      {/* Divider: a faint line that an orange beam draws across. */}
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-white/15" />
      <motion.span
        aria-hidden
        className="absolute bottom-0 left-0 h-px w-full origin-left bg-gradient-to-r from-accent via-[#ffb27a] to-transparent"
        initial={false}
        animate={shown ? { scaleX: [0, 1, 1], opacity: [1, 1, 0] } : { scaleX: 0, opacity: 0 }}
        transition={{ duration: SCAN_S + 0.8, delay, ease: EASE, times: [0, 0.55, 1] }}
      />

      {/* Scanning beam: a bright vertical light that sweeps across the row, revealing it. */}
      {!reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-2 left-0 z-10 w-[3px] rounded-full bg-[#ffd2b0] shadow-[0_0_12px_3px_rgb(240_96_32/0.9),0_0_40px_10px_rgb(240_96_32/0.45)]"
          initial={{ left: "0%", opacity: 0 }}
          animate={start ? { left: ["0%", "100%"], opacity: [0, 1, 1, 0] } : { left: "0%", opacity: 0 }}
          transition={{ duration: SCAN_S, delay, ease: EASE, opacity: { duration: SCAN_S, delay, times: [0, 0.08, 0.85, 1] } }}
        />
      )}

      <motion.span
        className="font-mono text-sm font-semibold text-accent tabular-nums sm:pt-1"
        initial={false}
        animate={shown ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.2, delay }}
      >
        <ScrambleNumber value={String(index + 1).padStart(2, "0")} start={start} delayMs={delay * 1000} />
      </motion.span>

      <motion.div
        initial={false}
        animate={
          shown
            ? { clipPath: "inset(-10% 0% -10% 0%)", filter: "blur(0px)" }
            : { clipPath: "inset(-10% 100% -10% 0%)", filter: "blur(4px)" }
        }
        transition={{ duration: SCAN_S, delay, ease: EASE, filter: { duration: 0.6, delay: delay + SCAN_S * 0.4 } }}
        className="transition-transform duration-500 ease-out group-hover:translate-x-1.5"
      >
        <h3 className="text-[1.375rem] leading-snug font-semibold tracking-tight text-white">{reason.title}</h3>
        <p className="mt-2 max-w-xl text-on-navy">{reason.body}</p>
      </motion.div>
    </li>
  );
}

/**
 * "Why Choose NALIMAT?" list: when it comes into view, an orange beam of light
 * sweeps across each reason in turn, revealing it as it passes and drawing the
 * divider beneath, while the number scrambles and locks in. A soft glow
 * follows the cursor on hover. Reduced motion shows everything at once.
 */
export function WhyReasons({ reasons }: { reasons: Reason[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const start = useInView(ref, { once: true, margin: "0px 0px -20% 0px" });

  return (
    <ol ref={ref} className="relative border-t border-white/15">
      {reasons.map((r, i) => (
        <ReasonRow key={r.title} reason={r} index={i} start={start} />
      ))}
    </ol>
  );
}

/** One letter of the scroll-driven heading: fades up and sharpens over its own slice of the scroll. */
function ScrollLetter({
  ch,
  progress,
  from,
  to,
  accent,
}: {
  ch: string;
  progress: MotionValue<number>;
  from: number;
  to: number;
  accent: boolean;
}) {
  const opacity = useTransform(progress, [from, to], [0.12, 1]);
  const y = useTransform(progress, [from, to], ["0.35em", "0em"]);
  const blur = useTransform(progress, [from, to], [8, 0]);
  const filter = useMotionTemplate`blur(${blur}px)`;
  return (
    <motion.span
      style={{ opacity, y, filter }}
      className={cn("inline-block will-change-transform", accent && "text-accent")}
    >
      {ch}
    </motion.span>
  );
}

/**
 * Section heading written in letter by letter as the section scrolls up the
 * screen, and unwritten when scrolling back. Words in `accent` turn orange.
 * Reduced motion shows it plainly.
 */
export function ScrollHeading({ text, accent = [] }: { text: string; accent?: string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 90%", "start 35%"] });

  if (reduce) return <span>{text}</span>;

  const words = text.split(" ");
  const total = text.replace(/ /g, "").length;
  const span = 0.35; // each letter animates over this share of the progress
  let n = 0;

  return (
    <span ref={ref} aria-label={text}>
      {words.map((w, wi) => {
        const isAccent = accent.includes(w.replace(/[^\p{L}]/gu, ""));
        return (
          <span key={wi} aria-hidden className="inline-block whitespace-nowrap">
            {w.split("").map((ch, ci) => {
              const from = (n++ / total) * (1 - span);
              return (
                <ScrollLetter key={ci} ch={ch} progress={scrollYProgress} from={from} to={from + span} accent={isAccent && ch !== "?"} />
              );
            })}
            {wi < words.length - 1 ? " " : null}
          </span>
        );
      })}
    </span>
  );
}
