import { Cast, Layer, Part, Slab, StackStage } from "./Stack3D";
import { BASE_T, BLUE_TOP, GLASS_SIDE, GLASS_TOP, MID_T, NAVY_TOP, prng, WHITE_TOP } from "./tokens";

/**
 * Website Development: white base, frosted glass plate with a pill, and a
 * speckled circuit board with a chip, a blue bar, keys and an orange light.
 */

const SPECKLE_COLORS = ["#2d6bff", "#10243a", "#5cc8ff", "#9db8d9", "#2d6bff"];
const speckles = (() => {
  const rnd = prng(7);
  return Array.from({ length: 78 }, () => ({
    cx: +(3 + rnd() * 144).toFixed(1),
    cy: +(3 + rnd() * 86).toFixed(1),
    r: +(0.55 + rnd() * 1.1).toFixed(2),
    c: SPECKLE_COLORS[Math.floor(rnd() * SPECKLE_COLORS.length)],
  }));
})();

function BoardSurface() {
  return (
    <svg viewBox="0 0 150 92" className="wstack-fill" aria-hidden>
      {speckles.map((s, i) => (
        <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.c} fillOpacity={0.75} />
      ))}
      <g fill="none" stroke="#3a9bff" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.85">
        <path d="M34 42 V60 H58 V76 H92" />
        <path d="M22 42 V70 H44 V84" />
        <path d="M60 22 H64" />
        <path d="M120 36 H136 V60 H120" />
        <path d="M120 54 H130 V80 H104" />
        <path d="M8 60 H16 V82 H30" />
      </g>
      <g fill="#fff" stroke="#3a9bff" strokeWidth="0.8">
        <circle cx="92" cy="76" r="1.6" />
        <circle cx="44" cy="84" r="1.6" />
        <circle cx="104" cy="80" r="1.6" />
        <circle cx="30" cy="82" r="1.6" />
        <circle cx="136" cy="60" r="1.6" />
      </g>
    </svg>
  );
}

const KEYS: { x: number; y: number; c: string; s: string }[] = [
  { x: 66, y: 32, c: "#d6e9ff", s: "#a9c8ec" },
  { x: 83, y: 32, c: "#4cc3ff", s: "#2394d6" },
  { x: 100, y: 32, c: "#d6e9ff", s: "#a9c8ec" },
  { x: 66, y: 50, c: "#d6e9ff", s: "#a9c8ec" },
  { x: 83, y: 50, c: "#bfe0ff", s: "#93b8e2" },
  { x: 100, y: 50, c: "#d6e9ff", s: "#a9c8ec" },
];

export function WebStack3D() {
  return (
    <StackStage ground={{ x: -96, y: -62, w: 196, h: 128 }} knob={{ x: 50, y: 154 }} sphere={{ x: 266, y: 108 }}>
      <Layer level="base">
        <Slab
          x={-86}
          y={-55}
          w={172}
          h={110}
          r={10}
          t={BASE_T}
          n={7}
          side="#dfe6ef"
          top={WHITE_TOP}
          topClassName="wstack-rim"
        >
          <Cast x={8} y={7} w={156} h={96} />
        </Slab>
      </Layer>

      <Layer level="mid">
        <Slab
          x={-80}
          y={-50}
          w={160}
          h={100}
          r={9}
          t={MID_T}
          n={5}
          side={GLASS_SIDE}
          top={GLASS_TOP}
          topClassName="wstack-rim wstack-glass-top"
        >
          <Cast x={6} y={5} w={148} h={90} />
          <Part dur={3.4} delay={-1.2} lift={2}>
            <Slab
              x={104}
              y={64}
              w={34}
              h={11}
              r={5.5}
              t={3}
              n={3}
              side="#d7e1ec"
              top="linear-gradient(90deg,#ffffff,#eef3f8)"
            >
              <div className="wstack-dot" />
            </Slab>
          </Part>
        </Slab>
      </Layer>

      <Layer level="top">
        <Slab x={-75} y={-46} w={150} h={92} r={7} t={5} n={4} side="#c9d6e6" top="#fbfcfe" topClassName="wstack-rim">
          <BoardSurface />
          <Part dur={3.8} delay={-0.4} lift={2.4}>
            <Slab
              x={10}
              y={14}
              w={46}
              h={26}
              r={3}
              t={4}
              n={3}
              side="#0b1a2b"
              top={NAVY_TOP}
              topClassName="wstack-chip"
            />
          </Part>
          <Part dur={4.4} delay={-2.1} lift={3.2}>
            <Slab x={64} y={9} w={52} h={16} r={3} t={5} n={4} side="#1d4fd1" top={BLUE_TOP} />
          </Part>
          {KEYS.map((k, i) => (
            <Part key={i} dur={3 + (i % 3) * 0.55} delay={-i * 0.7} lift={1.8 + (i % 2) * 0.8}>
              <Slab x={k.x} y={k.y} w={14} h={12} r={2.5} t={3} n={3} side={k.s} top={k.c} />
            </Part>
          ))}
          <Part dur={2.6} delay={-1.6} lift={1.2}>
            <Slab
              x={126}
              y={13}
              w={7}
              h={7}
              r={3.5}
              t={2}
              n={2}
              side="#c94a12"
              top="#f06020"
              topClassName="wstack-led"
            />
          </Part>
        </Slab>
      </Layer>
    </StackStage>
  );
}
