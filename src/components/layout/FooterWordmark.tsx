import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

/**
 * Oversized company name closing the page (decorative: the name is already in
 * the footer). As the bottom of the page scrolls into view, the name rises up
 * from below its clipped edge into place; scrolling back up lowers it again.
 * Reduced motion shows it in its final position.
 */
export function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // 0 when the wordmark's top meets the bottom of the viewport, 1 when its bottom does.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });
  const y = useTransform(progress, [0, 1], ["70%", "0%"]);
  const scale = useTransform(progress, [0, 1], [0.94, 1]);

  return (
    <div ref={ref} className="pointer-events-none overflow-hidden select-none">
      <motion.div style={reduce ? undefined : { y, scale }} className="origin-bottom">
        <svg aria-hidden="true" viewBox="0 0 1000 158" className="block h-auto w-full">
          <defs>
            <linearGradient id="footer-wordmark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="0.85" stopColor="#ffffff" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          <text
            x="0"
            y="150"
            textLength="944"
            lengthAdjust="spacingAndGlyphs"
            fontSize="204"
            fontWeight="700"
            letterSpacing="-6"
            fill="url(#footer-wordmark-fill)"
          >
            NALIMAT
          </text>
          <rect x="962" y="112" width="38" height="38" rx="7" fill="#F06020" />
        </svg>
      </motion.div>
    </div>
  );
}
