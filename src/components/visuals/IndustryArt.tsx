import { useRef, useSyncExternalStore } from "react";
import { motion, useInView, useReducedMotion, type Variants } from "framer-motion";

const NAVY = "var(--color-navy)";
const ORANGE = "var(--color-accent)";
const BLUE = "var(--color-brand)";
const SOFT = "#dbe4f7";
const EASE = [0.22, 1, 0.36, 1] as const;

const rise = (delay: number, y = 12): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { delay, duration: 0.55, ease: EASE } },
});
const growX = (delay: number): Variants => ({
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { delay, duration: 0.5, ease: EASE } },
});
const growY = (delay: number): Variants => ({
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { delay, duration: 0.7, ease: EASE } },
});
const draw = (delay: number, duration = 0.35): Variants => ({
  hidden: { pathLength: 0, opacity: 0 },
  show: {
    pathLength: 1,
    opacity: 1,
    transition: { delay, duration, ease: "easeInOut", opacity: { delay, duration: 0.01 } },
  },
});

/** Text stand-in that writes itself in from the left. */
function Bar({ x, y, w, h = 8, fill = SOFT, delay }: { x: number; y: number; w: number; h?: number; fill?: string; delay: number }) {
  return <motion.rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} style={{ originX: 0 }} variants={growX(delay)} />;
}

/** Retail: a bill whose lines are entered one by one, then totalled. */
function Bill() {
  return (
    <>
      <motion.g variants={rise(0, 30)}>
        <path d="M105 12h150v208l-12.5-9-12.5 9-12.5-9-12.5 9-12.5-9-12.5 9-12.5-9-12.5 9-12.5-9-12.5 9-12.5-9-12.5 9z" fill="#fff" />
        <rect x="121" y="28" width="22" height="22" rx="6" fill={NAVY} />
        <rect x="151" y="35" width="52" height="8" rx="4" fill={NAVY} />
      </motion.g>
      {[70, 94, 118].map((y, i) => (
        <g key={y}>
          <Bar x={121} y={y} w={[66, 52, 74][i]} delay={0.45 + i * 0.28} />
          <Bar x={211} y={y} w={28} fill={NAVY} delay={0.6 + i * 0.28} />
        </g>
      ))}
      <motion.path d="M121 144h118" stroke={NAVY} strokeWidth="1.5" strokeDasharray="4 4" variants={rise(1.4, 0)} />
      <motion.g variants={rise(1.55)}>
        <rect x="117" y="156" width="126" height="34" rx="10" fill={ORANGE} />
        <text x="129" y="178" fontSize="14" fontWeight="700" fill={NAVY}>Total</text>
        <text x="220" y="178.5" fontSize="16" fontWeight="700" fill={NAVY}>₹</text>
      </motion.g>
    </>
  );
}

/** Small businesses: a website putting itself together block by block. */
function Website() {
  return (
    <>
      <motion.g variants={rise(0, 24)}>
        <rect x="40" y="18" width="280" height="204" rx="14" fill="#fff" />
        <path d="M40 46V32a14 14 0 0 1 14-14h252a14 14 0 0 1 14 14v14z" fill={NAVY} />
        <circle cx="56" cy="32" r="4" fill={ORANGE} />
        <circle cx="69" cy="32" r="4" fill="#fff" opacity="0.5" />
        <circle cx="82" cy="32" r="4" fill="#fff" opacity="0.5" />
      </motion.g>
      <Bar x={58} y={66} w={104} h={12} fill={NAVY} delay={0.4} />
      <Bar x={58} y={88} w={88} delay={0.52} />
      <Bar x={58} y={102} w={68} delay={0.6} />
      <motion.rect x="58" y="120" width="58" height="20" rx="10" fill={ORANGE} variants={rise(0.8)} />
      <motion.g variants={rise(0.7, -26)}>
        <rect x="188" y="62" width="114" height="80" rx="10" fill={BLUE} />
        <circle cx="274" cy="84" r="9" fill="#fff" opacity="0.9" />
        <path d="M196 134l30-36 22 24 14-14 30 26z" fill="#fff" opacity="0.55" />
      </motion.g>
      {[58, 143, 228].map((x, i) => (
        <motion.g key={x} variants={rise(1.05 + i * 0.16, 26)}>
          <rect x={x} y="156" width="74" height="50" rx="9" fill={SOFT} />
          <rect x={x + 10} y="166" width="14" height="14" rx="4" fill={NAVY} />
          <rect x={x + 10} y="188" width="46" height="7" rx="3.5" fill="#fff" />
        </motion.g>
      ))}
    </>
  );
}

/** Growing companies: a dashboard whose bars climb under a rising line. */
function Dashboard() {
  const bars = [42, 58, 72, 94, 120];
  return (
    <>
      <motion.g variants={rise(0, 24)}>
        <rect x="40" y="18" width="280" height="204" rx="14" fill="#fff" />
        <path d="M40 32a14 14 0 0 1 14-14h30v204H54a14 14 0 0 1-14-14z" fill={NAVY} />
        {[38, 66, 94, 122].map((y, i) => (
          <rect key={y} x="54" y={y} width="16" height="16" rx="5" fill={i === 0 ? ORANGE : "#fff"} opacity={i === 0 ? 1 : 0.35} />
        ))}
        <path d="M102 200h200" stroke={SOFT} strokeWidth="2" />
      </motion.g>
      {bars.map((h, i) => (
        <motion.rect
          key={h}
          x={108 + i * 39}
          y={200 - h}
          width="24"
          height={h}
          rx="5"
          fill={i === bars.length - 1 ? BLUE : SOFT}
          style={{ originY: 1 }}
          variants={growY(0.4 + i * 0.12)}
        />
      ))}
      <motion.path
        d="M120 140L159 124L198 110L237 88L276 58"
        fill="none"
        stroke={ORANGE}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        variants={draw(1, 0.9)}
      />
      <motion.circle cx="276" cy="58" r="7" fill={ORANGE} stroke="#fff" strokeWidth="3" variants={rise(1.85, 0)} />
    </>
  );
}

/** Schools: an attendance list ticking itself off. */
function Attendance() {
  return (
    <>
      <motion.g variants={rise(0, 24)}>
        <rect x="70" y="26" width="220" height="196" rx="14" fill="#fff" />
        <path d="M70 62V40a14 14 0 0 1 14-14h192a14 14 0 0 1 14 14v22z" fill={NAVY} />
        <text x="88" y="49" fontSize="14" fontWeight="600" fill="#fff">Attendance</text>
        <rect x="112" y="16" width="8" height="20" rx="4" fill={ORANGE} />
        <rect x="240" y="16" width="8" height="20" rx="4" fill={ORANGE} />
      </motion.g>
      {[76, 112, 148, 184].map((y, i) => (
        <g key={y}>
          <motion.g variants={rise(0.35 + i * 0.1)}>
            <circle cx="100" cy={y + 12} r="11" fill={SOFT} />
            <circle cx="100" cy={y + 9} r="3.5" fill={NAVY} />
            <path d={`M93.5 ${y + 18}a6.5 5 0 0 1 13 0z`} fill={NAVY} />
            <rect x="122" y={y + 8} width={[88, 70, 96, 78][i]} height="8" rx="4" fill={SOFT} />
            <rect x="248" y={y} width="24" height="24" rx="7" fill="#fff" stroke={SOFT} strokeWidth="2" />
          </motion.g>
          <motion.rect x="247" y={y - 1} width="26" height="26" rx="8" fill={BLUE} variants={rise(0.95 + i * 0.28, 0)} />
          <motion.path
            d={`M254 ${y + 12.5}l4.5 4.5 8-9`}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            variants={draw(1.05 + i * 0.28)}
          />
        </g>
      ))}
    </>
  );
}

const art: Record<string, () => React.ReactNode> = {
  "retail-shops-stores": Bill,
  "small-businesses": Website,
  "growing-companies": Dashboard,
  "schools-educational-institutions": Attendance,
};

const subscribe = () => () => {};

/**
 * Decorative drawing for an audience card; plays once when it comes into view.
 * Complete from the start in the prerendered HTML and with reduced motion.
 */
export function IndustryArt({ slug, className }: { slug: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const Drawing = art[slug];
  if (!Drawing) return null;
  return (
    <motion.svg
      ref={ref}
      aria-hidden
      viewBox="0 0 360 240"
      className={className}
      initial={false}
      animate={!hydrated || reduce || inView ? "show" : "hidden"}
    >
      <Drawing />
    </motion.svg>
  );
}
