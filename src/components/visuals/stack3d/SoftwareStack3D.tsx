import { Ball, Group, Part, Slab, StackStage, Upright } from "./Stack3D";
import { BLUE_SIDE, NAVY_SIDE, NAVY_TOP, TERRAZZO } from "./tokens";

/**
 * Business Software: a white shopping bag with dark handles. A blue terrazzo
 * cube drops into the bag and lifts back out on a loop; a dark card stands
 * behind it, a blue tile bobs in front and a glass sphere floats beside it.
 * Motion: `wstack-biz-*` in globals.css.
 */

const BAG_W = 78;
const BAG_D = 52;
const BAG_H = 86;
const CUBE = 32;

const BAG_SIDE = "linear-gradient(90deg, #ffffff 0%, #f6f8fb 55%, #dbe3ed 100%)";

/** One bag handle: a flat arc standing on the bag's rim. */
function Handle({ y, x = 0 }: { y: number; x?: number }) {
  return (
    <Upright x={x} y={y}>
      <svg
        className="wstack-handle"
        viewBox="0 0 48 34"
        style={{ left: "-24em", top: `${-(BAG_H + 30)}em`, width: "48em", height: "34em" }}
        aria-hidden
      >
        <path d="M5 34 C 5 4, 43 4, 43 34" fill="none" stroke="#10243a" strokeWidth="5" strokeLinecap="round" />
        <path d="M8 30 C 9 9, 39 9, 40 30" fill="none" stroke="#3b5677" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </Upright>
  );
}

/** One side of the cube, a little proud of its slices so it never flickers. */
function CubeFace({ shade = false }: { shade?: boolean }) {
  return (
    <Upright x={0} y={CUBE / 2 + 0.2}>
      <div
        className={`wstack-cube-face ${shade ? "wstack-cube-face-shade" : ""}`}
        style={{
          left: `${-CUBE / 2}em`,
          top: `${-CUBE}em`,
          width: `${CUBE}em`,
          height: `${CUBE}em`,
          background: TERRAZZO,
        }}
      />
    </Upright>
  );
}

export function SoftwareStack3D() {
  return (
    <StackStage
      camera={{ rx: 74, rz: 14, x: 156, y: 176 }}
      ground={{ x: -48, y: -34, w: 100, h: 72, r: 16 }}
      phase={3.6}
      front={<Ball x={92} y={146} size={26} />}
    >
      {/* Card standing behind the bag, to the right. */}
      <Group className="wstack-biz-card">
        <Upright x={42} y={-12}>
          <Slab
            x={0}
            y={-40}
            w={52}
            h={34}
            r={4}
            t={4}
            n={3}
            side={NAVY_SIDE}
            top={NAVY_TOP}
            topClassName="wstack-chip"
          >
            <div className="wstack-card-stripe" />
            <div className="wstack-card-chip" />
          </Slab>
        </Upright>
      </Group>

      {/* Bag body, with its blue lining showing at the opening. */}
      <Slab
        x={-BAG_W / 2}
        y={-BAG_D / 2}
        w={BAG_W}
        h={BAG_D}
        r={8}
        t={BAG_H}
        n={44}
        side={BAG_SIDE}
        top={TERRAZZO}
        topClassName="wstack-bag-top"
      />
      {/* Small blue tags on the bag front. */}
      <Upright x={0} y={BAG_D / 2 + 0.2}>
        <div className="wstack-tag" style={{ left: "-33em", top: "-74em" }} />
        <div className="wstack-tag" style={{ left: "31em", top: "-60em" }} />
      </Upright>
      <Handle y={-10} x={-2} />
      <Handle y={10} x={2} />

      {/* The cube: drops in, lifts out. */}
      <Group className="wstack-biz-cube">
        <Slab
          x={-CUBE / 2}
          y={-CUBE / 2}
          w={CUBE}
          h={CUBE}
          r={3}
          t={CUBE}
          n={12}
          side={BLUE_SIDE}
          top={TERRAZZO}
          topClassName="wstack-cube-top"
        />
        {/* Speckled skins on the two faces the camera sees (front, right). */}
        <CubeFace />
        <div className="wstack-group wstack-3d" style={{ transform: "rotateZ(-90deg)" }}>
          <CubeFace shade />
        </div>
      </Group>

      {/* Blue tile on the ground in front. */}
      <Part dur={2.8} delay={-1} lift={3}>
        <Slab x={-8} y={44} w={16} h={16} r={3} t={4} n={3} side={BLUE_SIDE} top={TERRAZZO} />
      </Part>
    </StackStage>
  );
}
