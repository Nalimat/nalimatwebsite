import { Ball, Group, Part, Slab, StackStage, Upright } from "./Stack3D";
import { NAVY_SIDE, NAVY_TOP, TERRAZZO, WHITE_TOP } from "./tokens";

/**
 * UI/UX & Product Design: a thick white panel tipped back, with a toggle in
 * blue selection corners, a slider and a column of swatches. A translucent
 * blue 3D cursor drags the slider, flips the toggle and visits the swatches
 * on a loop. A dark puck and a white ball sit beside it.
 * Motion: `wstack-ui-*` in globals.css.
 */

const PANEL_W = 160;
const PANEL_H = 104;

/** Pointer arrow outline, as a clip-path on the cursor slices. */
const ARROW = "polygon(0% 0%, 0% 80%, 24% 62%, 40% 98%, 57% 90%, 41% 56%, 74% 56%)";

const SWATCHES: { top: string; side: string }[] = [
  { top: TERRAZZO, side: "#1d4fd1" },
  { top: "#8fc7ff", side: "#5fa2e6" },
  { top: NAVY_TOP, side: NAVY_SIDE },
];

export function DesignStack3D() {
  return (
    <StackStage
      camera={{ rx: 70, rz: 14, x: 158, y: 170 }}
      ground={{ x: -84, y: -14, w: 168, h: 64, r: 18 }}
      knob={{ x: 62, y: 158 }}
      phase={5.4}
      front={<Ball x={262} y={126} size={22} variant="white" delay={-2} />}
    >
      <Group className="wstack-ui-panel">
        <Upright x={0} y={6} lean={32}>
          <Slab
            x={-PANEL_W / 2}
            y={-PANEL_H}
            w={PANEL_W}
            h={PANEL_H}
            r={14}
            t={12}
            n={8}
            side="linear-gradient(90deg, #eef2f7 0%, #dfe6ef 60%, #cfd8e4 100%)"
            top={WHITE_TOP}
            topClassName="wstack-rim"
          >
            {/* selection corners around the toggle */}
            <Part dur={2.4} delay={-0.6} lift={1}>
              <div className="wstack-select" style={{ left: "14em", top: "12em", width: "64em", height: "34em" }}>
                <i />
                <i />
                <i />
                <i />
              </div>
            </Part>
            {/* toggle */}
            <Part dur={3.8} delay={-1.5} lift={2}>
              <Slab x={22} y={19} w={48} h={20} r={10} t={5} n={4} side={NAVY_SIDE} top={NAVY_TOP}>
                <div className="wstack-ui-knob" style={{ background: TERRAZZO }} />
              </Slab>
            </Part>
            {/* slider */}
            <div className="wstack-ui-track" />
            <Group className="wstack-ui-thumb">
              <Slab x={24} y={63} w={10} h={10} r={5} t={3} n={3} side="#8fa3ba" top="#c3cfdc" />
            </Group>
            {/* swatches */}
            {SWATCHES.map((s, i) => (
              <Part key={i} dur={2.9 + i * 0.5} delay={-i * 0.8} lift={2 + (i % 2)}>
                <Slab x={130} y={14 + i * 19} w={15} h={15} r={3} t={4} n={3} side={s.side} top={s.top} />
              </Part>
            ))}
            {/* the cursor and its glow on the panel */}
            <Group className="wstack-ui-cursor">
              <div className="wstack-ui-glow" />
              <div className="wstack-ui-arrow wstack-3d">
                <Slab
                  x={0}
                  y={0}
                  w={30}
                  h={38}
                  r={0}
                  t={6}
                  n={5}
                  clip={ARROW}
                  side="rgba(45,107,255,0.55)"
                  top="linear-gradient(160deg, rgba(160,205,255,0.95) 0%, rgba(80,145,255,0.85) 100%)"
                />
              </div>
            </Group>
          </Slab>
        </Upright>
      </Group>
    </StackStage>
  );
}
