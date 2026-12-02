import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { TechStack } from "@/components/sections/TechStack";
import { StackScene } from "./StackScene";
import { technologies } from "@/content/technologies";
import { cn } from "@/lib/cn";

/** Scroll distance per technology group while pinned (viewport heights). */
const STEP_VH = 42;
/** Room above the pinned content for the site header (64px once scrolled). */
const FRAME_PAD_TOP = 80;
const FRAME_PAD_BOTTOM = 16;

const subscribe = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/**
 * Homepage "Technology expertise": the existing list beside a layered stack
 * illustration, one layer per technology group. As the visitor scrolls, one
 * group at a time becomes active in the list and its layer lights up in the
 * stack. Where everything fits on screen the section stays pinned for the
 * sequence and releases after the last group; elsewhere the page scrolls
 * naturally and each group activates as it crosses the middle of the screen.
 *
 * Re-renders only when the active group changes. The prerendered HTML,
 * reduced motion and no-JavaScript visitors get the full list and a still
 * illustration.
 */
export function TechExpertise({ header }: { header: React.ReactNode }) {
  const hydrated = useHydrated();
  const reduce = useReducedMotion();
  if (!hydrated || reduce) return <Layout header={header} />;
  return <Sequenced header={header} />;
}

function Layout({
  header,
  active,
  steps,
  contentRef,
  listRef,
}: {
  header: React.ReactNode;
  active?: number;
  steps?: MotionValue<number>;
  contentRef?: React.Ref<HTMLDivElement>;
  listRef?: React.Ref<HTMLDListElement>;
}) {
  return (
    <div ref={contentRef} className="w-full">
      {header}
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="order-2 lg:order-1 lg:col-span-7">
          <TechStack
            active={active}
            listRef={listRef}
            rowExtra={steps ? (i) => <DividerFill index={i} steps={steps} /> : undefined}
          />
        </div>
        <div className="order-1 mx-auto w-full max-w-[17rem] sm:max-w-xs lg:order-2 lg:col-span-5 lg:max-w-none">
          <StackScene active={active} steps={steps} />
        </div>
      </div>
    </div>
  );
}

function Sequenced({ header }: { header: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDListElement>(null);
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);
  const total = technologies.length;

  // Pin only where the heading, list and illustration fit on screen.
  useLayoutEffect(() => {
    const el = content.current;
    if (!el) return;
    const decide = () =>
      setPinned(window.innerWidth >= 1024 && el.offsetHeight + FRAME_PAD_TOP + FRAME_PAD_BOTTOM <= window.innerHeight);
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(el);
    window.addEventListener("resize", decide);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", decide);
    };
  }, []);

  // Pinned: 0 when the frame pins, 1 when it releases. Natural scrolling: 0
  // when the list's top reaches 60% down the screen, 1 when its bottom does.
  const { scrollYProgress: pinnedProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const { scrollYProgress: listProgress } = useScroll({ target: list, offset: ["start 0.6", "end 0.6"] });

  const steps = useMotionValue(0);
  const pinnedRef = useRef(pinned);
  useLayoutEffect(() => {
    pinnedRef.current = pinned;
    steps.set((pinned ? pinnedProgress : listProgress).get() * total);
  }, [pinned, steps, pinnedProgress, listProgress, total]);
  useMotionValueEvent(pinnedProgress, "change", (p) => {
    if (pinnedRef.current) steps.set(p * total);
  });
  useMotionValueEvent(listProgress, "change", (p) => {
    if (!pinnedRef.current) steps.set(p * total);
  });
  useMotionValueEvent(steps, "change", (s) => {
    const next = Math.min(total - 1, Math.max(0, Math.floor(s)));
    setActive((prev) => (prev === next ? prev : next));
  });

  return (
    <div ref={track} className="relative" style={pinned ? { height: `calc(100svh + ${total * STEP_VH}vh)` } : undefined}>
      <div
        className={cn(pinned && "sticky top-0 flex h-svh items-center")}
        style={pinned ? { paddingTop: FRAME_PAD_TOP, paddingBottom: FRAME_PAD_BOTTOM } : undefined}
      >
        <Layout header={header} active={active} steps={steps} contentRef={content} listRef={list} />
      </div>
    </div>
  );
}

/**
 * Orange line along a group's top divider: fills while the group is active
 * and stays drawn once passed.
 */
function DividerFill({ index, steps }: { index: number; steps: MotionValue<number> }) {
  const clipPath = useTransform(steps, (s) => `inset(0 ${(1 - Math.min(1, Math.max(0, s - index))) * 100}% 0 0)`);
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 -top-px h-px bg-accent"
      style={{ clipPath }}
    />
  );
}
