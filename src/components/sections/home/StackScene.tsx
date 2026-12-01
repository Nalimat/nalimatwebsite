import { useLayoutEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { technologies } from "@/content/technologies";
import { cn } from "@/lib/cn";

/**
 * 3D exploded technology stack (CSS 3D transforms + SVG surfaces, no WebGL).
 *
 * Five square planes, tilted and rotated in a perspective scene and separated
 * in depth, one per technology group from top to bottom in list order. The
 * `active` group's plane lifts toward the viewer and grows, its orange
 * outline draws around the edge, its tiles light up one by one and a label
 * with the group name appears beside it; the previous plane eases back into
 * the stack. With `steps` (scroll position, 0 to the number of groups) the
 * camera turns and tilts slightly as the visitor scrolls.
 *
 * Decorative (aria-hidden): the list beside it carries the content.
 */

const S = 210; // plane size (px)
const T = 6; // plane thickness
const GAP = 60; // depth between planes
const LIFT = 16; // how far the active plane rises
const OPEN_UP = 46; // planes above the active one move up out of its way
const OPEN_DOWN = 12; // planes below settle slightly
const GROW = 1.26; // active plane scale
const STAGE_W = 470;
const STAGE_H = 520;

/** Camera: tilt (rotateX) and turn (rotateZ), from the start to the end of the sequence. */
const RX: [number, number] = [61, 57];
const RZ: [number, number] = [47, 41];

export function StackScene({
  active,
  steps,
  className,
}: {
  active?: number;
  steps?: MotionValue<number>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const total = technologies.length;
  const animated = active !== undefined && !reduce;

  const still = useMotionValue(total / 2);
  const src = steps ?? still;
  const rx = useTransform(src, (s) => `${RX[0] + (RX[1] - RX[0]) * Math.min(1, Math.max(0, s / total))}deg`);
  const rz = useTransform(src, (s) => `${RZ[0] + (RZ[1] - RZ[0]) * Math.min(1, Math.max(0, s / total))}deg`);

  // Fit the fixed-size stage to its column (phones get a smaller stack).
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--stage-scale", String(Math.min(1, el.clientWidth / STAGE_W)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={frame}
      aria-hidden="true"
      className={cn("tstack-frame relative w-full", className)}
      style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
      data-animated={animated ? "" : undefined}
    >
      <div className="tstack-stage" style={{ width: STAGE_W, height: STAGE_H }}>
        <motion.div
          className="tstack-scene"
          style={
            {
              width: S,
              height: S,
              marginLeft: -S / 2,
              marginTop: -S / 2,
              "--rx": rx,
              "--rz": rz,
            } as unknown as React.CSSProperties
          }
        >
          {/* Ground plate under the stack. */}
          <div className="tstack-ground" style={{ transform: `translateZ(${-(total / 2) * GAP - 44}px)` }} />
          {/* Exploded-view guide lines down the corners. */}
          {[
            [0, 0],
            [S, 0],
            [0, S],
            [S, S],
          ].map(([x, y], k) => (
            <div
              key={k}
              className="tstack-guide"
              style={
                {
                  left: x,
                  top: y,
                  height: (total - 1) * GAP + 44,
                  transform: `translateZ(${((total - 1) / 2) * GAP}px) rotateX(-90deg)`,
                  "--d": `${k * -0.9}s`,
                } as React.CSSProperties
              }
            />
          ))}

          {technologies.map((g, i) => {
            const isActive = i === active;
            const open = active === undefined ? 0 : i < active ? OPEN_UP : isActive ? LIFT : -OPEN_DOWN;
            const z = ((total - 1) / 2 - i) * GAP + open;
            return (
              <div
                key={g.area}
                className="tstack-layer"
                data-active={isActive ? "" : undefined}
                data-idle={active !== undefined && !isActive ? "" : undefined}
                style={{ transform: `translateZ(${z}px)` }}
              >
                <div className="tstack-float" style={{ animationDelay: `${i * -1.6}s` }}>
                  <div className="tstack-plane" style={{ transform: `scale(${isActive ? GROW : 1})` }}>
                    <Face index={i} />
                    <div className="tstack-side tstack-side-b" style={{ height: T }} />
                    <div className="tstack-side tstack-side-r" style={{ width: T }} />
                  </div>
                  {/* Label at the plane's right corner, turned back to face the viewer. */}
                  <div className="tstack-anchor" style={{ left: isActive ? S / 2 + (S / 2) * GROW : S }}>
                    <div className="tstack-label">
                      <span className="tstack-label-line" />
                      <span className="tstack-label-text">{g.area}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Plane surfaces (SVG, 200×200 units). Elements with class "lit" light */
/* up one after another (--k) when the plane becomes active.           */
/* ------------------------------------------------------------------ */

const lit = (k: number) => ({ className: "lit", style: { "--k": k } as React.CSSProperties });

function Face({ index }: { index: number }) {
  return (
    <svg className="tstack-face" viewBox="0 0 200 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`tsf-${index}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a8cf5" />
          <stop offset="0.55" stopColor="#1565d0" />
          <stop offset="1" stopColor="#0b44a0" />
        </linearGradient>
        <linearGradient id={`tss-${index}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bdf0ff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#bdf0ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#bdf0ff" stopOpacity="0" />
        </linearGradient>
        {index === 4 ? (
          <radialGradient id="tsf-warm" cx="0" cy="1" r="0.9">
            <stop offset="0" stopColor="#f06020" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f06020" stopOpacity="0" />
          </radialGradient>
        ) : null}
      </defs>
      {/* Dark base and the illuminated blue surface above it. */}
      <rect width="200" height="200" fill="#0b2244" />
      <rect className="tstack-glow" width="200" height="200" fill={`url(#tsf-${index})`} />
      {index === 4 ? <rect width="200" height="200" fill="url(#tsf-warm)" /> : null}
      <g className="tstack-grid">
        {Array.from({ length: 9 }, (_, k) => (
          <g key={k}>
            <line x1={(k + 1) * 20} y1="0" x2={(k + 1) * 20} y2="200" />
            <line x1="0" y1={(k + 1) * 20} x2="200" y2={(k + 1) * 20} />
          </g>
        ))}
      </g>
      <g className="tstack-art">
        <Motif index={index} />
      </g>
      {/* Light sweep while active. */}
      <rect className="tstack-sweep" x="-60" y="0" width="60" height="200" fill={`url(#tss-${index})`} />
      <rect className="tstack-edge" x="0.5" y="0.5" width="199" height="199" />
      {/* Orange outline, drawn around the edge on activation. */}
      <rect className="tstack-outline" x="1.5" y="1.5" width="197" height="197" pathLength={1} />
    </svg>
  );
}

function Motif({ index }: { index: number }) {
  switch (index) {
    case 0:
      // Frontend: an interface wireframe.
      return (
        <>
          <rect x="28" y="34" width="144" height="120" rx="4" />
          <line x1="28" y1="50" x2="172" y2="50" />
          <circle cx="38" cy="42" r="2.5" />
          <circle cx="47" cy="42" r="2.5" />
          <rect x="40" y="62" width="58" height="34" rx="2" {...lit(0)} />
          <rect x="106" y="62" width="54" height="14" rx="2" {...lit(1)} />
          <rect x="106" y="82" width="54" height="14" rx="2" {...lit(2)} />
          <rect x="40" y="106" width="36" height="34" rx="2" {...lit(3)} />
          <rect x="82" y="106" width="36" height="34" rx="2" {...lit(4)} />
          <rect x="124" y="106" width="36" height="34" rx="2" {...lit(5)} />
          <rect x="128" y="164" width="44" height="12" rx="6" {...lit(6)} />
        </>
      );
    case 1:
      // Backend: services and data flow.
      return (
        <>
          <path d="M60 52 H100 V100 H140 M100 100 V148 H60 M140 100 V148" fill="none" />
          <rect x="30" y="38" width="44" height="28" rx="3" {...lit(0)} />
          <rect x="78" y="86" width="44" height="28" rx="3" {...lit(1)} />
          <rect x="126" y="38" width="44" height="28" rx="3" {...lit(2)} />
          <rect x="30" y="134" width="44" height="28" rx="3" {...lit(3)} />
          <rect x="126" y="134" width="44" height="28" rx="3" {...lit(4)} />
          <line x1="148" y1="66" x2="148" y2="86" />
          <line x1="140" y1="86" x2="140" y2="100" />
        </>
      );
    case 2:
      // Mobile: two devices.
      return (
        <>
          <rect x="40" y="30" width="54" height="104" rx="9" />
          <rect x="106" y="58" width="54" height="104" rx="9" />
          <rect x="47" y="42" width="40" height="22" rx="2" {...lit(0)} />
          <rect x="47" y="70" width="40" height="10" rx="2" {...lit(1)} />
          <rect x="47" y="86" width="40" height="10" rx="2" {...lit(2)} />
          <rect x="113" y="70" width="40" height="40" rx="2" {...lit(3)} />
          <rect x="113" y="116" width="40" height="10" rx="2" {...lit(4)} />
          <line x1="60" y1="124" x2="74" y2="124" />
          <line x1="126" y1="152" x2="140" y2="152" />
        </>
      );
    case 3:
      // Cloud and DevOps: a pipeline feeding a cluster.
      return (
        <>
          <path d="M34 60 H166" fill="none" />
          <circle cx="40" cy="60" r="9" {...lit(0)} />
          <circle cx="80" cy="60" r="9" {...lit(1)} />
          <circle cx="120" cy="60" r="9" {...lit(2)} />
          <circle cx="160" cy="60" r="9" {...lit(3)} />
          <path d="M160 69 V100 H100 V116" fill="none" />
          <rect x="52" y="116" width="96" height="54" rx="6" />
          <rect x="62" y="126" width="22" height="34" rx="2" {...lit(4)} />
          <rect x="89" y="126" width="22" height="34" rx="2" {...lit(5)} />
          <rect x="116" y="126" width="22" height="34" rx="2" {...lit(6)} />
        </>
      );
    default:
      // AI and data: a small network over a chart.
      return (
        <>
          {[
            [44, 50, 100, 40],
            [44, 50, 100, 80],
            [44, 90, 100, 40],
            [44, 90, 100, 80],
            [100, 40, 156, 64],
            [100, 80, 156, 64],
          ].map(([a, b, c, d], k) => (
            <line key={k} x1={a} y1={b} x2={c} y2={d} />
          ))}
          <circle cx="44" cy="50" r="6" {...lit(0)} />
          <circle cx="44" cy="90" r="6" {...lit(1)} />
          <circle cx="100" cy="40" r="6" {...lit(2)} />
          <circle cx="100" cy="80" r="6" {...lit(3)} />
          <circle cx="156" cy="64" r="7" {...lit(4)} />
          <line x1="34" y1="168" x2="166" y2="168" />
          <rect x="44" y="140" width="16" height="28" {...lit(5)} />
          <rect x="70" y="126" width="16" height="42" {...lit(6)} />
          <rect x="96" y="134" width="16" height="34" {...lit(7)} />
          <rect x="122" y="116" width="16" height="52" {...lit(8)} />
          <rect x="148" y="124" width="16" height="44" {...lit(9)} />
        </>
      );
  }
}
