/**
 * Shared values for the service-card 3D stacks (see Stack3D.tsx): units,
 * layer thicknesses, a seeded random source and the surfaces that make the
 * four stacks read as one family.
 */

export const em = (v: number) => `${v}em`;

export const BASE_T = 9;
export const MID_T = 6;

/** Deterministic random numbers, so prerendered HTML matches the client. */
export function prng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Shared surfaces, so the four stacks read as one family. */
export const WHITE_TOP = "linear-gradient(135deg,#ffffff 0%,#f4f7fb 60%,#e9eff6 100%)";
export const WHITE_SIDE = "#dfe6ef";
export const GLASS_SIDE = "rgba(120,172,228,0.42)";
export const GLASS_TOP =
  "linear-gradient(140deg,rgba(255,255,255,0.85) 0%,rgba(222,238,255,0.7) 55%,rgba(190,220,250,0.6) 100%)";
export const NAVY_TOP = "linear-gradient(135deg,#2a4260 0%,#10243a 70%)";
export const NAVY_SIDE = "#0b1a2b";
export const BLUE_TOP = "linear-gradient(135deg,#5b8cff 0%,#2d6bff 60%,#2459e0 100%)";
export const BLUE_SIDE = "#1d4fd1";
export const CYAN_TOP = "linear-gradient(135deg,#8adcff 0%,#4cc3ff 70%)";
export const CYAN_SIDE = "#2394d6";
export const ICE_TOP = "#d6e9ff";
export const ICE_SIDE = "#a9c8ec";
export const ORANGE_TOP = "#f06020";
export const ORANGE_SIDE = "#c94a12";

/** Blue terrazzo (white, navy and ice speckles on blue), as on the reference cube, phone frame and knob. */
export const TERRAZZO = [
  "radial-gradient(circle at 20% 30%, #ffffff 0 1.5em, transparent 1.6em) 0 0 / 14em 12em",
  "radial-gradient(circle at 70% 72%, #ffffff 0 0.9em, transparent 1em) 0 0 / 10em 13em",
  "radial-gradient(circle at 46% 18%, #10243a 0 0.7em, transparent 0.8em) 0 0 / 17em 11em",
  "radial-gradient(circle at 82% 42%, #bfe0ff 0 1.1em, transparent 1.2em) 0 0 / 13em 16em",
  "radial-gradient(circle at 34% 84%, #ffffff 0 0.6em, transparent 0.7em) 0 0 / 9em 9em",
  "linear-gradient(135deg, #4a82ff 0%, #2d6bff 55%, #2459e0 100%)",
].join(", ");
