import { useEffect, useRef } from "react";
import { em } from "./tokens";

/**
 * Shared engine for the service-card 3D illustrations. The Website card is an
 * exploded stack of three layers (base, middle, top) that drift apart and
 * settle together; the other cards are small scenes (a bag, a phone, a design
 * panel) built from the same parts: rounded slabs, upright panels, floating
 * components and flat accents (knob, balls, pillar) beside them.
 *
 * CSS 3D transforms only (no WebGL, no video). Every plate and component is
 * its own element, so each moves on its own timeline; the motion lives in
 * globals.css (`wstack-*`). Thickness is drawn with a few stacked slices per
 * plate, which keeps rounded corners solid at any angle.
 *
 * Sizing: the stage is a 320 × 210 grid in `em`, and 1em is 1/320 of the
 * container width, so it fills the same box as the SVG illustrations and
 * needs no JS to lay out. The world is z-up: x/y lie on the ground (y toward
 * the viewer) and z rises from it. Each scene sets its own camera.
 *
 * Stack layer heights are fixed (base 9em, middle 6em) so the assembled pose
 * in the stack keyframes lines up.
 *
 * Without motion (reduced motion, or before animations start) the stack holds
 * its separated pose, which reads correctly as a still image.
 */

type SlabProps = {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  /** Thickness (em) and number of slices used to draw it. */
  t: number;
  n: number;
  side: string;
  top: string;
  topClassName?: string;
  /** Optional clip-path for every slice (non-rectangular plates, e.g. a cursor). */
  clip?: string;
  children?: React.ReactNode;
};

/** A solid rounded plate: `n` slices for its sides, then the top face (which holds children). */
export function Slab({ x, y, w, h, r, t, n, side, top, topClassName, clip, children }: SlabProps) {
  return (
    <div className="wstack-slab wstack-3d" style={{ left: em(x), top: em(y), width: em(w), height: em(h) }}>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className="wstack-slice"
          style={{
            borderRadius: em(r),
            background: side,
            clipPath: clip,
            transform: `translateZ(${em((i * t) / n)})`,
          }}
        />
      ))}
      <div
        className={`wstack-slice wstack-3d ${topClassName ?? ""}`}
        style={{
          borderRadius: em(r),
          background: top,
          clipPath: clip,
          transform: `translateZ(${em(t)})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * A raised component that floats a little above its plate on its own
 * timeline. With `grow` it stays put and its height rises and falls instead
 * (for bar columns).
 */
export function Part({
  dur,
  delay,
  lift = 2.6,
  grow = false,
  children,
}: {
  dur: number;
  delay: number;
  lift?: number;
  grow?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`wstack-part wstack-3d ${grow ? "wstack-grow" : ""}`}
      style={
        {
          "--dur": `${dur}s`,
          "--delay": `${delay}s`,
          "--lift": em(lift),
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}

/**
 * Soft shadow an upper plate casts on the plate it is placed in (put it in
 * the lower plate's top face, at the upper plate's footprint).
 */
export function Cast({ x, y, w, h, r = 9 }: { x: number; y: number; w: number; h: number; r?: number }) {
  return (
    <div
      className="wstack-cast"
      style={{
        left: em(x),
        top: em(y),
        width: em(w),
        height: em(h),
        borderRadius: em(r),
      }}
    />
  );
}

/** One of the three stack levels; the middle and top levels separate and settle on the loop. */
export function Layer({ level, children }: { level: "base" | "mid" | "top"; children: React.ReactNode }) {
  return <div className={`wstack-layer wstack-3d ${level === "base" ? "" : `wstack-layer-${level}`}`}>{children}</div>;
}

/**
 * Stands its children up off the ground at (x, y): inside, draw with y
 * negative (y = -h is the top edge) and a Slab's top face looks toward the
 * viewer. `lean` tips it back (degrees).
 */
export function Upright({
  x,
  y,
  lean = 0,
  className,
  children,
}: {
  x: number;
  y: number;
  lean?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`wstack-upright wstack-3d ${className ?? ""}`}
      style={{ left: em(x), top: em(y), transform: `rotateX(${-90 + lean}deg)` }}
    >
      {children}
    </div>
  );
}

/** A full-size 3D group a scene can animate with its own class (see globals.css). */
export function Group({ className, children }: { className: string; children: React.ReactNode }) {
  return <div className={`wstack-group wstack-3d ${className}`}>{children}</div>;
}

/* Flat accents, drawn in screen space on the 320 × 210 stage. */

export function Knob({ x, y }: Point) {
  return (
    <div className="wstack-knob-wrap" style={{ left: em(x), top: em(y) }}>
      <div className="wstack-knob">
        <div className="wstack-knob-side" />
        <div className="wstack-knob-top" />
      </div>
      <div className="wstack-knob-shadow" />
    </div>
  );
}

/** A ball: glass (default), plain white or white with blue speckles. */
export function Ball({
  x,
  y,
  size = 22,
  variant = "glass",
  delay = -3,
}: Point & { size?: number; variant?: "glass" | "white" | "speckled"; delay?: number }) {
  return (
    <div
      className="wstack-sphere-wrap"
      style={{ left: em(x), top: em(y), width: em(size), "--fdelay": `${delay}s` } as React.CSSProperties}
    >
      <div className={`wstack-sphere wstack-ball-${variant}`} style={{ width: em(size), height: em(size) }} />
      <div className="wstack-sphere-shadow" style={{ top: em(size + 8), height: em(size * 0.22) }} />
    </div>
  );
}

/** A dark ribbed pillar with a white ball resting on top. */
export function Pillar({ x, y }: Point) {
  return (
    <div className="wstack-pillar-wrap" style={{ left: em(x), top: em(y) }}>
      <div className="wstack-pillar-ball" />
      <div className="wstack-pillar">
        <div className="wstack-pillar-top" />
      </div>
      <div className="wstack-pillar-shadow" />
    </div>
  );
}

type Point = { x: number; y: number };
type Box = Point & { w: number; h: number };

/**
 * The scene: camera, ground shadow, flat accents, desktop pointer tilt and
 * pausing off screen. `camera` sets the view: tilt `rx` (0 looks straight
 * down, 90 level), turn `rz`, and where the world origin sits on the stage.
 * `knob` and `sphere` are stage positions (em on the 320 × 210 grid);
 * `behind` and `front` take extra accents. `ground` is the shadow on the
 * ground. `phase` (seconds) starts the loop part-way through, so cards side
 * by side move in a wave rather than in step.
 */
export function StackStage({
  ground,
  camera,
  knob,
  sphere,
  behind,
  front,
  phase = 0,
  children,
}: {
  ground?: Box & { r?: number };
  camera?: { rx: number; rz: number; x: number; y: number };
  phase?: number;
  knob?: Point;
  sphere?: Point;
  behind?: React.ReactNode;
  front?: React.ReactNode;
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const io = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-paused", !entry.isIntersecting);
    });
    io.observe(el);

    // Desktop only: the stack turns slightly toward the pointer over the card.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const card = (el.closest("li") as HTMLElement | null) ?? el.parentElement;
    if (!fine || still || !card) return () => io.disconnect();

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const b = el.getBoundingClientRect();
        const px = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1));
        const py = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1));
        el.style.setProperty("--px", px.toFixed(3));
        el.style.setProperty("--py", py.toFixed(3));
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      el.style.setProperty("--px", "0");
      el.style.setProperty("--py", "0");
    };
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={root}
      className="wstack"
      style={
        {
          ...(phase ? { "--phase": `${-phase}s` } : {}),
          ...(camera
            ? { "--rx": `${camera.rx}deg`, "--rz": `${camera.rz}deg`, "--cx": em(camera.x), "--cy": em(camera.y) }
            : {}),
        } as React.CSSProperties
      }
      aria-hidden
    >
      <div className="wstack-stage">
        {knob && <Knob {...knob} />}
        {sphere && <Ball {...sphere} />}
        {behind}

        <div className="wstack-camera wstack-3d">
          {ground && (
            <div
              className="wstack-ground"
              style={{
                left: em(ground.x),
                top: em(ground.y),
                width: em(ground.w),
                height: em(ground.h),
                borderRadius: ground.r === undefined ? undefined : em(ground.r),
              }}
            />
          )}
          <div className="wstack-bob wstack-3d">{children}</div>
        </div>
        {front}
      </div>
    </div>
  );
}
