import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { cn } from "@/lib/cn";

/**
 * Background layer that moves slower than the page while its section scrolls
 * past (parallax). The layer is taller than its frame by `shift` at top and
 * bottom so no edge ever shows. Decorative only; static with reduced motion
 * and in the prerendered HTML.
 */
export function ParallaxLayer({
  children,
  shift = 12,
  className,
}: {
  children: React.ReactNode;
  /** How far the layer travels, as a percentage of the frame height, each way. */
  shift?: number;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: frame, offset: ["start end", "end start"] });
  // `y` percentages are of the layer's own height (frame + 2 × shift), so scale the travel to stay
  // within the overhang.
  const travel = (shift * 100) / (100 + 2 * shift);
  const y = useTransform(scrollYProgress, [0, 1], [`-${travel}%`, `${travel}%`]);

  return (
    <div ref={frame} aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <motion.div
        className="absolute inset-x-0 will-change-transform"
        style={{ top: `-${shift}%`, bottom: `-${shift}%`, y: reduce ? 0 : y }}
      >
        {children}
      </motion.div>
    </div>
  );
}
