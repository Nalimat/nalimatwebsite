import { Ball, Group, Part, Pillar, Slab, StackStage, Upright } from "./Stack3D";
import { BLUE_SIDE, BLUE_TOP, ICE_SIDE, ICE_TOP, NAVY_SIDE, NAVY_TOP, TERRAZZO } from "./tokens";

/**
 * Mobile Applications: an upright phone with a blue terrazzo frame. Its screen
 * holds a grid of app tiles (one slides out sideways and back), a slider and
 * a button; a dark ribbed pillar with a white ball stands beside it and a
 * speckled ball rests in front. Motion: `wstack-mob-*` in globals.css.
 */

const PHONE_W = 80;
const PHONE_H = 150;

/** App tiles on the screen (screen coordinates). The last one slides out. */
const TILES: { x: number; y: number; top: string; side: string }[] = [
  { x: 13, y: 26, top: ICE_TOP, side: ICE_SIDE },
  { x: 32, y: 26, top: NAVY_TOP, side: NAVY_SIDE },
  { x: 13, y: 45, top: TERRAZZO, side: BLUE_SIDE },
  { x: 32, y: 45, top: "#8fc7ff", side: "#5fa2e6" },
  { x: 51, y: 45, top: "#e3e9f1", side: "#bfcad8" },
];

export function MobileStack3D() {
  return (
    <StackStage
      camera={{ rx: 78, rz: 12, x: 152, y: 186 }}
      ground={{ x: -46, y: -8, w: 92, h: 26, r: 12 }}
      phase={1.8}
      front={
        <>
          <Pillar x={222} y={104} />
          <Ball x={96} y={150} size={30} variant="speckled" delay={-1.4} />
        </>
      }
    >
      <Group className="wstack-mob-phone">
        <Upright x={0} y={0} lean={4}>
          <Slab
            x={-PHONE_W / 2}
            y={-PHONE_H}
            w={PHONE_W}
            h={PHONE_H}
            r={16}
            t={8}
            n={6}
            side={BLUE_SIDE}
            top={TERRAZZO}
          >
            <div className="wstack-phone-screen" />
            <div className="wstack-phone-speaker" />
            {TILES.map((tile, i) => (
              <Part key={i} dur={3 + (i % 3) * 0.5} delay={-i * 0.7} lift={1.6}>
                <Slab x={tile.x} y={tile.y} w={16} h={16} r={4} t={3} n={3} side={tile.side} top={tile.top} />
              </Part>
            ))}
            {/* the tile that slides out of the grid and back */}
            <Group className="wstack-mob-tile">
              <Slab
                x={51}
                y={26}
                w={16}
                h={16}
                r={4}
                t={4}
                n={3}
                side="#6fb2f0"
                top="rgba(150,205,255,0.9)"
                topClassName="wstack-glass-top"
              />
            </Group>
            <Part dur={3.6} delay={-1.2} lift={1.4}>
              <Slab x={15} y={78} w={46} h={7} r={3.5} t={3} n={3} side={NAVY_SIDE} top={NAVY_TOP} />
            </Part>
            <div className="wstack-phone-track" />
            <Part dur={3.2} delay={-2} lift={2}>
              <Slab x={26} y={124} w={28} h={8} r={4} t={3} n={3} side={BLUE_SIDE} top={BLUE_TOP} />
            </Part>
          </Slab>
        </Upright>
      </Group>
    </StackStage>
  );
}
