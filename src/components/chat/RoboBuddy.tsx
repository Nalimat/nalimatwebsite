import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { cn } from "@/lib/cn";

/**
 * Nalimat AI's 3D robot, standing on the chat button. Smaller on phones,
 * where it also fades out while the page scrolls so it never blocks reading.
 *
 * Model: "RobotExpressive" by Tomás Laulhé (Quaternius), CC0 1.0, with
 * expression morph targets by Don McCurdy (three.js examples). Recoloured
 * here to the brand: logo-blue body, white shell.
 *
 * Behaviour:
 * - Arrives: walks in from the right, turns to the visitor, waves and says hi.
 * - Looks: its head (and a little of its body) follows the mouse pointer.
 * - Does things: every 7-12 s a wave, thumbs up, nod, jump or short dance.
 * - Reacts: hover makes it look surprised and wave; click makes it jump and
 *   opens the chat. It steps aside while the chat panel is open.
 *
 * Talks to ChatLauncher through window events: listens for
 * "nalimat-chat-state" ({ open }) and sends "nalimat-chat-open".
 */

const MODEL_URL = "/models/robot.glb";
const ACTIONS = ["Wave", "ThumbsUp", "Yes", "Jump", "Dance"] as const;
const BRAND_BLUE = new THREE.Color("#1a7bff");
const SHELL = new THREE.Color("#eef2f8");

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export default function RoboBuddy() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [say, setSay] = useState<string | null>(null);
  const [arrived, setArrived] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  // Imperative hooks into the three.js scene, set once it has loaded.
  const api = useRef<{ react: () => void; jump: () => void; wave: () => void } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    let disposed = false;
    let raf = 0;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x1b3556, 2.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff9a5a, 1.4);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    // Pointer, for the head to follow (normalised offsets from the robot's head).
    const look = { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 };
    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const hx = r.left + r.width / 2;
      const hy = r.top + r.height * 0.28;
      look.tYaw = clamp((e.clientX - hx) / 520, -0.75, 0.75);
      look.tPitch = clamp((e.clientY - hy) / 620, -0.4, 0.35);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const clock = new THREE.Clock();
    let mixer: THREE.AnimationMixer | undefined;
    let model: THREE.Object3D | undefined;
    let head: THREE.Bone | undefined;
    let face: THREE.Mesh | undefined;
    const headRest = new THREE.Quaternion();
    let surprised = 0;
    let surprisedTarget = 0;
    let turnTarget = -Math.PI / 2; // facing left while walking in
    let mode: "walk" | "idle" | "act" = "walk";
    const actions = new Map<string, THREE.AnimationAction>();
    let current: THREE.AnimationAction | undefined;

    const fadeTo = (name: string, duration = 0.35) => {
      const next = actions.get(name);
      if (!next || next === current) return next;
      next.reset().setEffectiveWeight(1).fadeIn(duration).play();
      current?.fadeOut(duration);
      current = next;
      return next;
    };

    /** One-off gesture, then back to idle. */
    const act = (name: string, holdMs?: number) => {
      if (!mixer || mode === "walk") return;
      mode = "act";
      const a = fadeTo(name, 0.25);
      if (!a) return;
      if (holdMs) {
        a.setLoop(THREE.LoopRepeat, Infinity);
        later(() => {
          fadeTo("Idle", 0.4);
          mode = "idle";
        }, holdMs);
      } else {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
    };

    const scheduleNext = () => {
      later(() => {
        if (disposed) return;
        if (mode === "idle" && !document.hidden) {
          const name = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
          if (name === "Dance") act("Dance", 2600);
          else act(name);
          if (name === "ThumbsUp") {
            setSay("NALIMAT builds it right!");
            later(() => setSay(null), 2400);
          }
        }
        scheduleNext();
      }, rand(7000, 12000));
    };

    new GLTFLoader().load(MODEL_URL, (gltf) => {
      if (disposed) return;
      model = gltf.scene;
      model.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats as THREE.MeshStandardMaterial[]) {
            if (m.name === "Main") m.color.copy(BRAND_BLUE);
            else if (m.name === "Grey") m.color.copy(SHELL);
            m.metalness = 0.15;
            m.roughness = 0.45;
          }
          if (mesh.morphTargetDictionary && "Surprised" in mesh.morphTargetDictionary) face = mesh;
        }
        if ((o as THREE.Bone).isBone && o.name === "Head") head = o as THREE.Bone;
      });
      if (head) headRest.copy(head.quaternion);
      scene.add(model);

      // Frame the robot: feet at the bottom, a little headroom for jumps.
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const h = size.y;
      camera.position.set(0, h * 0.58, h * 2.75);
      camera.lookAt(0, h * 0.5, 0);
      model.rotation.y = -Math.PI / 2;

      mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) actions.set(clip.name, mixer.clipAction(clip));
      mixer.addEventListener("finished", () => {
        if (mode === "act") {
          fadeTo("Idle", 0.4);
          mode = "idle";
        }
      });

      // Arrive: walk in from off-screen right, then turn, wave and say hi.
      fadeTo("Walking", 0);
      setArrived(true);
      later(() => {
        fadeTo("Idle", 0.4);
        turnTarget = 0;
        mode = "idle";
      }, 2300);
      later(() => {
        act("Wave");
        setSay("Hi! I'm Nalimat AI");
      }, 2800);
      later(() => setSay(null), 6200);
      scheduleNext();

      api.current = {
        react: () => {
          surprisedTarget = 1;
          later(() => (surprisedTarget = 0), 900);
          if (mode === "idle") act("Wave");
        },
        jump: () => {
          surprisedTarget = 1;
          later(() => (surprisedTarget = 0), 700);
          if (mode !== "walk") act("Jump");
        },
        wave: () => {
          if (mode === "idle") act("Wave");
        },
      };
    });

    const q = new THREE.Quaternion();
    const pq = new THREE.Quaternion();
    const hq = new THREE.Quaternion();
    const euler = new THREE.Euler(0, 0, 0, "YXZ");

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || wrap.dataset.hidden === "true") return;
      const dt = Math.min(clock.getDelta(), 0.05);
      if (mixer && model) {
        if (head) head.quaternion.copy(headRest);
        mixer.update(dt);

        // Turn toward the visitor, then lean slightly toward the pointer.
        look.yaw += (look.tYaw - look.yaw) * Math.min(1, dt * 6);
        look.pitch += (look.tPitch - look.pitch) * Math.min(1, dt * 6);
        const bodyTarget = mode === "walk" ? turnTarget : turnTarget + look.yaw * 0.35;
        model.rotation.y += (bodyTarget - model.rotation.y) * Math.min(1, dt * 5);

        // Head looks at the pointer: a world-space turn applied on top of the animation.
        if (head && mode !== "walk" && head.parent) {
          model.updateMatrixWorld(true);
          euler.set(look.pitch, look.yaw * 0.65, 0);
          q.setFromEuler(euler);
          head.parent.getWorldQuaternion(pq);
          head.getWorldQuaternion(hq);
          head.quaternion.copy(pq.invert().multiply(q.multiply(hq)));
        }

        if (face?.morphTargetInfluences && face.morphTargetDictionary) {
          surprised += (surprisedTarget - surprised) * Math.min(1, dt * 10);
          face.morphTargetInfluences[face.morphTargetDictionary.Surprised] = surprised;
        }
      }
      renderer.render(scene, camera);
    };
    tick();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      mixer?.stopAllAction();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      api.current = null;
    };
  }, []);

  // Step aside while the chat is open; wave when it closes again.
  useEffect(() => {
    const onState = (e: Event) => {
      const open = (e as CustomEvent<{ open: boolean }>).detail.open;
      setChatOpen(open);
      if (!open) window.setTimeout(() => api.current?.wave(), 500);
    };
    window.addEventListener("nalimat-chat-state", onState);
    return () => window.removeEventListener("nalimat-chat-state", onState);
  }, []);

  // Phones: step out of the way while the visitor scrolls, come back when they stop.
  const [scrolling, setScrolling] = useState(false);
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 639px)");
    let t = 0;
    const onScroll = () => {
      if (!phone.matches) return;
      setScrolling(true);
      window.clearTimeout(t);
      t = window.setTimeout(() => setScrolling(false), 900);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(t);
    };
  }, []);

  const hidden = chatOpen;

  return (
    <div
      ref={wrapRef}
      aria-hidden
      data-hidden={hidden}
      className={cn(
        "fixed right-1 bottom-[4.4rem] z-[64] h-[140px] w-[105px] transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] sm:right-5 sm:bottom-[5.1rem] sm:h-[200px] sm:w-[150px]",
        arrived ? "translate-x-0 duration-[2300ms]" : "translate-x-[190px] duration-0",
        scrolling && !hidden && "pointer-events-none opacity-0 duration-300!",
        hidden && "pointer-events-none translate-y-6 opacity-0 duration-300!",
      )}
    >
      {say ? (
        <div className="absolute top-3 right-[5.5rem] w-max max-w-[10rem] sm:top-6 sm:right-[7.5rem] sm:max-w-[12rem] animate-[robo-hello_0.4s_cubic-bezier(0.22,1,0.36,1)_both] rounded-2xl rounded-br-md bg-white px-3.5 py-2 text-[0.8125rem] font-semibold text-navy shadow-[0_12px_30px_-12px_rgb(16_36_58/0.5)] ring-1 ring-navy/10">
          {say}
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        onPointerEnter={() => api.current?.react()}
        onClick={() => {
          api.current?.jump();
          window.setTimeout(() => window.dispatchEvent(new Event("nalimat-chat-open")), 450);
        }}
        className="h-full w-full cursor-pointer"
      />
    </div>
  );
}
