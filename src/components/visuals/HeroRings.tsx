import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Hero visual: a sculpture of clear, blue-tinted glass rings threaded on one
 * invisible curve that sweeps from deep in the lower left up towards the
 * viewer on the right of the hero.
 *
 * Composition
 * - Every ring sits on a shared CatmullRom path, faces along it (the path's
 *   tangent) and rolls a little more the further along it is, so the rings
 *   read as one connected form rather than separate objects. Spacing opens up
 *   towards the viewer, sizes grow from 0.72 to 1.25, and the ring in front
 *   of the strongest light is the focus.
 * - Distance: far rings get rougher, darker, less reflective glass and fade
 *   into the navy fog (a soft depth of field); the focus ring gets the
 *   brightest reflections.
 *
 * Glass and light
 * - MeshPhysicalMaterial with full transmission, a pale body and a blue
 *   attenuation (thicker glass reads deeper blue), dispersion and clearcoat.
 *   Reflections come from a small studio built in code (thin white, cyan and
 *   blue strips in a dark room) baked into an environment map.
 * - A strong blue light behind the focus ring, a cyan rim from behind, a soft
 *   white key for edge highlights, and slowly turning reflections that carry
 *   highlights along the rings. The navy backdrop (with a soft pool of blue) is drawn inside the
 *   scene so the glass refracts it and blends into the page.
 *
 * Motion (all in useFrame: no React state per frame)
 * - Entrance: the blue light rises first; then the rings emerge from deep in
 *   the fog, gliding forward along the path into place, the focus ring first
 *   and its neighbours after it, while the camera eases in.
 * - Then a seamless, non-repeating loop: each ring drifts along the path,
 *   floats and tilts with its own blend of slow sine waves; the whole
 *   sculpture turns gently; reflections and the drifting light keep moving.
 * - Pointer: the sculpture leans a little, nearer rings shift more than far
 *   ones, and the key light and reflections follow slightly. All eased.
 *
 * Rendering stops while the hero is off screen or the tab is hidden; reduced
 * motion renders one still frame of the settled sculpture; phones get five
 * rings, simpler glass (no transmission pass) and a lower pixel ratio.
 */
export default function HeroRings({ reduce, compact }: { reduce: boolean; compact: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <div ref={host} className="absolute inset-0">
      <Canvas
        frameloop={reduce ? "demand" : visible ? "always" : "never"}
        dpr={compact ? [1, 1.25] : [1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0, reduce ? CAM_Z : CAM_Z_START], fov: 35 }}
        // Paint the page navy from the canvas's first frame, never an empty one.
        style={{ background: "#10243a" }}
        onCreated={({ gl }) => {
          // Neutral tone mapping keeps the blues blue (ACES pushes them towards purple).
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.25;
          gl.setClearColor(NAVY, 1);
        }}
      >
        <Scene reduce={reduce} compact={compact} />
      </Canvas>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const NAVY = new THREE.Color("#10243a");
const UP = new THREE.Vector3(0, 1, 0);
const CAM_Z = 9;
const CAM_Z_START = 10.4;
/** Entrance timings (s): the light rises first, then the rings arrive. */
const LIGHT_IN = 1.4;
const RINGS_AT = 0.55;
const RING_IN = 2.6;
const RING_STAGGER = 0.2;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** How far the hero has scrolled away (0 at the top .. 1 one screen down); read per frame, no listeners. */
const scrollAmount = () => (typeof window === "undefined" ? 0 : clamp01(window.scrollY / window.innerHeight));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
/** Two incommensurate sines: smooth, never visibly repeating. */
const wave = (t: number, a: number, b: number, p: number) => Math.sin(t * a + p) * 0.62 + Math.sin(t * b + p * 1.7) * 0.38;

type Ring = {
  /** Resting place along the path (0 far .. 1 near). */
  u: number;
  size: number;
  /** Roll around the path and a small yaw, so no two rings face the same way. */
  roll: number;
  yaw: number;
  /** 0 sharp .. 1 out of focus. */
  blur: number;
  /** Reflection strength: brightest at the focus. */
  shine: number;
  lens: boolean;
  /** Own motion rates and phase. */
  r1: number;
  r2: number;
  phase: number;
  /** Order of arrival (focus first). */
  delay: number;
};

function Scene({ reduce, compact }: { reduce: boolean; compact: boolean }) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);

  // Reflections: a small dark studio with thin white, cyan and blue strips.
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const studio = studioScene();
    const tex = pmrem.fromScene(studio, 0.02).texture;
    studio.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    pmrem.dispose();
    return tex;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);

  // The shared path, from deep lower left to near upper right; moved up and back on narrow screens.
  const wide = size.width / Math.max(size.height, 1) > 1.2;
  const path = useMemo(() => {
    const shift = wide ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(-0.6, 0.9, -2.4);
    const pts = [
      [0.7, -1.45, -7.2],
      [1.8, -0.7, -4.2],
      [2.6, 0.0, -1.7],
      [3.55, 0.6, 0.2],
      [4.45, 1.2, 2.1],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z).add(shift));
    return new THREE.CatmullRomCurve3(pts, false, "centripetal");
  }, [wide]);

  const rings = useMemo<Ring[]>(() => {
    // Denser in the distance, opening up towards the viewer.
    const us = compact ? [0.2, 0.37, 0.53, 0.7, 0.88] : [0.05, 0.17, 0.29, 0.41, 0.54, 0.69, 0.87];
    const focus = compact ? 2 : 4;
    const uf = us[focus];
    return us.map((u, i) => {
      const d = Math.abs(u - uf);
      return {
        u,
        size: (0.72 + 0.53 * u) * (i === focus ? 1.06 : 1),
        roll: u * 1.35 + Math.sin(i * 2.1) * 0.22,
        yaw: Math.sin(i * 1.7 + 0.4) * 0.16,
        blur: clamp01(u < uf ? (uf - u) * 1.15 : (u - uf) * 0.55),
        shine: Math.max(0.75, 1.7 - d * 1.9),
        lens: i === focus || i === focus - 2 || i === focus + 2,
        r1: 0.13 + ((i * 37) % 11) / 90,
        r2: 0.29 + ((i * 53) % 13) / 70,
        phase: i * 1.37 + 0.6,
        delay: Math.abs(i - focus) * RING_STAGGER,
      };
    });
  }, [compact]);
  const focus = compact ? 2 : 4;

  // Geometry: a thick, smooth glass band and a slim convex lens.
  const bandGeo = useMemo(() => bandGeometry(compact ? 96 : 180), [compact]);
  // The nearest ring is the most detailed: finer and with a polished groove around its outer face.
  const nearGeo = useMemo(() => bandGeometry(compact ? 128 : 256, true), [compact]);
  const lensGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.8, compact ? 40 : 72, compact ? 16 : 28);
    g.scale(1, 0.07, 1); // a flattened sphere: a lens lying in the band's plane
    return g;
  }, [compact]);

  // One glass material per ring: rougher, darker and less reflective with distance.
  const bandMats = useMemo(
    () =>
      rings.map((r, i) => {
        const m = glassMaterial({
          compact,
          roughness: 0.02 + r.blur * 0.3,
          attenuationDistance: i === focus ? 7 : 3.6 + r.u * 2.4,
          tint: i === focus ? "#f2f8ff" : "#e2edff",
        });
        m.envMapIntensity = r.shine;
        return m;
      }),
    [rings, compact, focus],
  );
  const lensMat = useMemo(
    () =>
      glassMaterial({ compact, roughness: 0.04, attenuationDistance: 3, tint: "#eef6ff", thickness: 0.3, lens: true }),
    [compact],
  );
  const glowTex = useMemo(() => radialTexture(), []);
  const shaftTex = useMemo(() => shaftTexture(), []);
  // The page navy with a soft pool of blue, inside the scene, so the glass has something to refract.
  const backdropTex = useMemo(() => backdropTexture(), []);

  useEffect(
    () => () => {
      [bandGeo, nearGeo, lensGeo, lensMat, glowTex, shaftTex, backdropTex, ...bandMats].forEach((d) => d.dispose());
    },
    [bandGeo, nearGeo, lensGeo, lensMat, glowTex, shaftTex, backdropTex, bandMats],
  );

  const rig = useRef<THREE.Group>(null);
  const ringRefs = useRef<(THREE.Group | null)[]>([]);
  const back = useRef<THREE.PointLight>(null);
  const sweep = useRef<THREE.PointLight>(null);
  const sweep2 = useRef<THREE.PointLight>(null);
  const key = useRef<THREE.PointLight>(null);
  const glow = useRef<THREE.Sprite>(null);
  const shafts = useRef<THREE.Group>(null);
  const backdrop = useRef<THREE.Mesh>(null);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const start = useRef<number | null>(null);

  // Pointer parallax from anywhere on the page (the canvas sits under the hero text).
  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce]);

  // Scratch objects reused every frame.
  const tmp = useMemo(
    () => ({
      p: new THREE.Vector3(),
      tan: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      q2: new THREE.Quaternion(),
      e: new THREE.Euler(),
      focus: new THREE.Vector3(),
      focusTan: new THREE.Vector3(),
      a1: new THREE.Vector3(),
      a2: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (start.current === null) start.current = t;
    const since = reduce ? 1e3 : t - start.current;
    const m = reduce ? 0 : 1; // motion amount

    // Entrance: the light first, then the rings; the camera eases in throughout.
    const lightIn = easeInOutCubic(clamp01(since / LIGHT_IN));
    const camIn = easeInOutCubic(clamp01(since / (RINGS_AT + RING_IN + 0.8)));
    state.camera.position.z = CAM_Z + (CAM_Z_START - CAM_Z) * (1 - camIn);

    // Pointer, eased (frame-rate independent) so it never follows the cursor abruptly.
    const ptr = pointer.current;
    const k = 1 - Math.exp(-delta * 1.8);
    ptr.sx += (ptr.x * m - ptr.sx) * k;
    ptr.sy += (ptr.y * m - ptr.sy) * k;

    // Reflections turn slowly and lean with the pointer, so highlights glide across the glass.
    state.scene.environmentRotation.set(
      (Math.sin(t * 0.09) * 0.18 + ptr.sy * 0.08) * m,
      (t * 0.085 + ptr.sx * 0.14) * m,
      0,
    );

    const g = rig.current;
    if (g) {
      // The whole sculpture turns gently about its centre and leans towards the pointer.
      // Scroll: as the hero leaves, the sculpture turns a little and sinks back.
      const sc = scrollAmount();
      g.rotation.x = wave(t, 0.09, 0.143, 0.3) * 0.1 * m + ptr.sy * 0.07 - sc * 0.12 * m;
      g.rotation.y = wave(t, 0.07, 0.113, 1.1) * 0.2 * m - ptr.sx * 0.11;
      g.rotation.z = wave(t, 0.053, 0.087, 2.2) * 0.06 * m + sc * 0.18 * m;
      g.position.set(ptr.sx * 0.1, wave(t, 0.19, 0.31, 0.8) * 0.12 * m - ptr.sy * 0.05, -sc * 1.4 * m);
      // A slight, slow change of perspective.
      state.camera.position.x = wave(t, 0.06, 0.097, 0.5) * 0.35 * m;
      state.camera.position.y = wave(t, 0.05, 0.081, 1.9) * 0.2 * m;
      state.camera.lookAt(0, 0, 0);
    }

    path.getPointAt(rings[focus].u, tmp.focus);
    path.getTangentAt(rings[focus].u, tmp.focusTan);

    ringRefs.current.forEach((obj, i) => {
      if (!obj) return;
      const r = rings[i];
      // Arrival: glide forward along the path out of the fog into place.
      const a = easeOutQuart(clamp01((since - RINGS_AT - r.delay) / RING_IN));
      // Continuous drift along the path (depth), each ring on its own rhythm.
      const u = clamp01(r.u - (1 - a) * 0.22 + wave(t, r.r1 * 0.8, r.r2 * 0.6, r.phase) * 0.035 * m);
      path.getPointAt(u, tmp.p);
      path.getTangentAt(u, tmp.tan);

      // Parallax by depth: nearer rings (larger u) shift more.
      const depth = 0.35 + r.u;
      tmp.p.x += ptr.sx * 0.12 * depth;
      tmp.p.y -= ptr.sy * 0.08 * depth;
      // Floating, and pushed back on arrival so it emerges from the background.
      tmp.p.addScaledVector(UP, wave(t, r.r2, r.r1 * 1.9, r.phase) * 0.13 * m);
      tmp.p.z -= (1 - a) * 3.2;
      obj.position.copy(tmp.p);

      // Face along the path, then roll and yaw by the ring's own amounts plus slow tilts.
      tmp.q.setFromUnitVectors(UP, tmp.tan);
      tmp.e.set(
        r.yaw + wave(t, r.r1 * 1.4, r.r2, r.phase) * 0.34 * m + (1 - a) * 0.5,
        r.roll + t * (0.12 + i * 0.025) * m * (i % 2 ? 1 : -0.85),
        wave(t, r.r2 * 1.1, r.r1 * 1.7, r.phase + 2) * 0.26 * m - (1 - a) * 0.3,
      );
      tmp.q2.setFromEuler(tmp.e);
      obj.quaternion.copy(tmp.q).multiply(tmp.q2);
      obj.scale.setScalar(r.size * (0.9 + 0.1 * a));
      obj.visible = a > 0.001;
    });

    // Strong blue light behind the focus ring; it rises first.
    if (back.current) {
      back.current.position.copy(tmp.focus).addScaledVector(tmp.focusTan, -1.1);
      back.current.position.z -= 0.8;
      back.current.intensity = (95 + wave(t, 0.4, 0.23, 0) * 14 * m) * lightIn;
    }
    // Light sweep: a thin cyan light circles the focus ring just outside its rim, and a
    // second, softer one circles a near ring the other way, so highlights travel round the edges.
    tmp.a1.crossVectors(tmp.focusTan, UP).normalize();
    tmp.a2.crossVectors(tmp.focusTan, tmp.a1).normalize();
    const R = rings[focus].size * 1.12;
    if (sweep.current) {
      const ang = t * 0.9 * m + 0.6;
      sweep.current.position
        .copy(tmp.focus)
        .addScaledVector(tmp.a1, Math.cos(ang) * R)
        .addScaledVector(tmp.a2, Math.sin(ang) * R)
        .addScaledVector(tmp.focusTan, 0.25);
      sweep.current.intensity = 9 * easeInOutCubic(clamp01((since - 1.2) / 2));
    }
    if (sweep2.current) {
      const n = rings.length - 2;
      path.getPointAt(rings[n].u, tmp.p);
      const ang = -t * 0.6 * m + 2.4;
      const R2 = rings[n].size * 1.1;
      sweep2.current.position
        .copy(tmp.p)
        .addScaledVector(tmp.a1, Math.cos(ang) * R2)
        .addScaledVector(tmp.a2, Math.sin(ang) * R2)
        .addScaledVector(tmp.focusTan, 0.25);
      sweep2.current.intensity = 5 * easeInOutCubic(clamp01((since - 1.6) / 2));
    }
    // Soft white key for edge highlights, following the pointer a little.
    if (key.current) {
      key.current.position.set(tmp.focus.x - 1.2 + ptr.sx * 0.8, tmp.focus.y + 1.6 - ptr.sy * 0.5, tmp.focus.z + 2.4);
      key.current.intensity = 36 * easeInOutCubic(clamp01((since - 0.4) / 2));
    }
    // Volumetric glow and faint shafts behind the focus.
    if (glow.current) {
      glow.current.position.copy(tmp.focus).addScaledVector(tmp.focusTan, -1.4);
      const sc = (6.8 + wave(t, 0.3, 0.19, 1) * 0.35 * m) * (0.75 + 0.25 * lightIn);
      glow.current.scale.set(sc, sc, 1);
      (glow.current.material as THREE.SpriteMaterial).opacity = 0.3 * lightIn;
    }
    if (shafts.current) {
      shafts.current.position.copy(tmp.focus).addScaledVector(tmp.focusTan, -1.8);
      shafts.current.rotation.z = 0.5 + t * 0.025 * m;
      shafts.current.children.forEach((c, i) => {
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
          (0.04 + 0.02 * Math.sin(t * 0.37 + i * 2.1) * m) * lightIn;
      });
    }
    // The backdrop stays put behind the focus (it is far away, so it barely moves).
    if (backdrop.current) backdrop.current.position.set(tmp.focus.x * 1.9, tmp.focus.y * 1.9, -10);
  });

  return (
    <>
      <primitive attach="environment" object={env} />
      {/* Fog starts behind the focus ring, so only the distant rings fade into the navy. */}
      <fog attach="fog" args={[NAVY, 10.5, 19]} />
      <ambientLight intensity={0.12} color="#4f7fe6" />
      <pointLight ref={back} color="#1f6dff" intensity={0} distance={9} decay={1.5} />
      <pointLight ref={key} color="#eaf4ff" intensity={0} distance={10} decay={1.6} />
      <pointLight ref={sweep} color="#7fe3ff" intensity={0} distance={1.6} decay={2} />
      <pointLight ref={sweep2} color="#5fc8ff" intensity={0} distance={1.5} decay={2} />
      {/* Cyan rim from behind and to the left; a cooler blue from behind right. */}
      <directionalLight position={[-5, 4, -7]} color="#68d6ff" intensity={1.9} />
      <directionalLight position={[7, -1, -5]} color="#2a5fff" intensity={1.1} />

      <mesh ref={backdrop} renderOrder={-10}>
        <planeGeometry args={[70, 44]} />
        <meshBasicMaterial map={backdropTex} toneMapped={false} fog={false} depthWrite={false} />
      </mesh>

      <group ref={rig}>
        <sprite ref={glow} renderOrder={-2}>
          <spriteMaterial
            map={glowTex}
            color="#1c6dff"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
        {!compact ? (
          <group ref={shafts}>
            {[0, 1, 2].map((i) => (
              <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} renderOrder={-1}>
                <planeGeometry args={[14, 1.1 + i * 0.5]} />
                <meshBasicMaterial
                  map={shaftTex}
                  color="#3b8cff"
                  transparent
                  opacity={0}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  fog={false}
                />
              </mesh>
            ))}
          </group>
        ) : null}
        {rings.map((r, i) => (
          <group
            key={i}
            visible={false}
            ref={(el) => {
              ringRefs.current[i] = el;
            }}
          >
            <mesh geometry={i === rings.length - 1 ? nearGeo : bandGeo} material={bandMats[i]} />
            {r.lens ? <mesh geometry={lensGeo} material={lensMat} /> : null}
          </group>
        ))}
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Materials, geometry and textures                                    */
/* ------------------------------------------------------------------ */

function glassMaterial({
  compact,
  roughness,
  attenuationDistance,
  tint,
  thickness = 0.55,
  lens = false,
}: {
  compact: boolean;
  roughness: number;
  attenuationDistance: number;
  tint: string;
  thickness?: number;
  lens?: boolean;
}) {
  if (compact) {
    // Phones: no transmission pass; reflective, see-through glass.
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(lens ? "#2a63d8" : "#1d58d6"),
      metalness: 0.35,
      roughness: roughness + 0.02,
      transparent: true,
      opacity: lens ? 0.28 : 0.62,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.4,
      depthWrite: !lens,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint),
    metalness: 0,
    roughness,
    transmission: 1,
    thickness,
    ior: 1.5,
    dispersion: 0.25,
    attenuationColor: new THREE.Color("#6a9eff"),
    // A thin-film sheen: faint cyan-violet colour on the edges as they turn.
    iridescence: 0.22,
    iridescenceIOR: 1.3,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 420,
    attenuationDistance,
    specularIntensity: 1,
    specularColor: new THREE.Color("#ffffff"),
    clearcoat: 1,
    clearcoatRoughness: 0.03 + roughness * 0.5,
    envMapIntensity: 1,
  });
}

/**
 * Glass band: a rounded-rectangle cross-section (inner radius 0.78, outer 1,
 * depth 0.36, generous corner radius) turned around the Y axis.
 */
function bandGeometry(segments: number, groove = false) {
  const inner = 0.78;
  const outer = 1;
  const h = 0.18;
  const c = 0.075;
  const steps = 10;
  const pts: THREE.Vector2[] = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let k = 0; k <= steps; k++) {
      const a = from + (k / steps) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * c, cy + Math.sin(a) * c));
    }
  };
  // Counter-clockwise around the profile: outer bottom, outer top, inner top, inner bottom.
  corner(outer - c, -h + c, -Math.PI / 2);
  if (groove) {
    // A shallow rounded channel across the middle of the outer face.
    for (let k = 0; k <= 16; k++) {
      const y = -h * 0.4 + (k / 16) * h * 0.8;
      const depth = Math.sin((k / 16) * Math.PI) * 0.028;
      pts.push(new THREE.Vector2(outer - depth, y));
    }
  }
  corner(outer - c, h - c, 0);
  corner(inner + c, h - c, Math.PI / 2);
  corner(inner + c, -h + c, Math.PI);
  pts.push(pts[0].clone());
  const g = new THREE.LatheGeometry(pts, segments);
  g.computeVertexNormals();
  return g;
}

/** A dark studio lit by softboxes, baked into the environment map. */
function studioScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#02060f");
  const box = (w: number, h: number, color: string, power: number, pos: [number, number, number]) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  box(7, 0.35, "#ffffff", 6, [-3, 5, 4]); // long white strip, upper left front
  box(0.5, 9, "#5cc4ff", 4.5, [7, 1, 0]); // tall cyan strip, right
  box(9, 3, "#0c2f9e", 0.9, [-2, -1, -7]); // dim blue wall behind
  box(0.3, 7, "#d6eeff", 5, [-7, 2, -1]); // thin pale strip, left
  box(3, 0.4, "#3fb4ff", 2.2, [2, -5, 3]); // low cyan bounce
  box(0.25, 5, "#ffffff", 3, [3, 4, -5]); // back rim strip
  return scene;
}

/**
 * Backdrop: the site navy (#10243a) with a soft blue light in the middle,
 * drawn exactly like the hero's own background so the canvas blends in.
 */
function backdropTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#10243a";
  ctx.fillRect(0, 0, 512, 320);
  // Wide, faint haze first, then the brighter core where the light sits.
  const haze = ctx.createRadialGradient(256, 160, 0, 256, 160, 120);
  haze.addColorStop(0, "rgba(40,110,240,0.22)");
  haze.addColorStop(1, "rgba(16,36,58,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, 512, 320);
  const g = ctx.createRadialGradient(256, 160, 0, 256, 160, 50);
  g.addColorStop(0, "rgba(70,145,255,0.62)");
  g.addColorStop(0.4, "rgba(36,104,236,0.26)");
  g.addColorStop(1, "rgba(16,36,58,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);
  // A few soft diagonal light bands near the core: mostly seen bent through the glass,
  // they give the rings bright, moving streaks instead of flat dark blue.
  ctx.save();
  ctx.translate(256, 160);
  ctx.rotate(-0.55);
  ctx.filter = "blur(6px)";
  for (const [y, w, a] of [[-26, 5, 0.22], [-8, 3, 0.16], [14, 7, 0.18], [34, 3, 0.12]] as const) {
    const band = ctx.createLinearGradient(-110, 0, 110, 0);
    band.addColorStop(0, "rgba(120,190,255,0)");
    band.addColorStop(0.5, `rgba(140,205,255,${a})`);
    band.addColorStop(1, "rgba(120,190,255,0)");
    ctx.fillStyle = band;
    ctx.fillRect(-110, y, 220, w);
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft radial gradient for the volumetric glow. */
function radialTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.2, "rgba(255,255,255,0.4)");
  g.addColorStop(0.55, "rgba(255,255,255,0.08)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A light shaft: bright in the middle, fading towards both ends and both edges. */
function shaftTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 32;
  const ctx = c.getContext("2d")!;
  const along = ctx.createLinearGradient(0, 0, 256, 0);
  along.addColorStop(0, "rgba(255,255,255,0)");
  along.addColorStop(0.5, "rgba(255,255,255,1)");
  along.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = along;
  ctx.fillRect(0, 0, 256, 32);
  ctx.globalCompositeOperation = "destination-in";
  const across = ctx.createLinearGradient(0, 0, 0, 32);
  across.addColorStop(0, "rgba(0,0,0,0)");
  across.addColorStop(0.5, "rgba(0,0,0,1)");
  across.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, 256, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
