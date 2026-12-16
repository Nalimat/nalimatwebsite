import { cn } from "@/lib/cn";

/** What Nali is doing; each state has its own expression and movement. */
export type NaliState = "idle" | "listening" | "thinking" | "responding" | "error";

const DIR = "/images/nali";
/** Where the eye patches sit on the body image. */
const patch = "absolute top-[27.34%] left-[32.23%] w-[15.625%] max-w-none";
const faces = ["listening", "thinking", "responding", "error"] as const;

/**
 * Nali, the Nalimat AI assistant's hummingbird. One set of transparent images:
 * back wing, body (with the idle face) and front wing, plus a small eye patch
 * for each other expression. Movement is CSS only (`.nali-*` in globals.css)
 * and stops under reduced motion, where the expression still changes.
 *
 * Decorative: the chat says the same thing in text, so it is hidden from
 * screen readers. `greet` adds one wing lift on arrival; `still` keeps the
 * expression but not the movement.
 */
export function Nali({
  state = "idle",
  greet = false,
  still = false,
  className,
}: {
  state?: NaliState;
  greet?: boolean;
  still?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-state={state}
      className={cn("nali relative block aspect-square", greet && "nali-greet", still && "nali-still", className)}
    >
      <span className="nali-bird absolute inset-0 block">
        <Layer name="wing-back" className="nali-wing-back" />
        <Layer name="body" />
        {faces.map((f) => (
          <img
            key={f}
            src={`${DIR}/face-${f}.webp`}
            alt=""
            width={112}
            height={112}
            draggable={false}
            className={cn("nali-face", patch)}
            style={{ opacity: state === f ? 1 : 0 }}
          />
        ))}
        <img src={`${DIR}/face-blink.webp`} alt="" width={112} height={112} draggable={false} className={cn("nali-blink", patch)} />
        <Layer name="wing-front" className="nali-wing-front" />
      </span>
    </span>
  );
}

function Layer({ name, className }: { name: string; className?: string }) {
  return (
    <img
      src={`${DIR}/${name}.webp`}
      alt=""
      width={448}
      height={448}
      draggable={false}
      className={cn("absolute inset-0 h-full w-full max-w-none", className)}
    />
  );
}

const circle = "relative block shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-navy/10";

/** Small round icon: a close-up of Nali's head and wings. One light image, used for the button and past answers. */
export function NaliAvatar({ className, hover = false }: { className?: string; hover?: boolean }) {
  return (
    <span aria-hidden className={cn(circle, className)}>
      <img
        src={`${DIR}/avatar.webp`}
        alt=""
        width={144}
        height={144}
        draggable={false}
        className={cn("h-full w-full", hover && "nali-avatar-hover")}
      />
    </span>
  );
}

/** The same close-up with a live expression and wings, for the chat header and the answer being written. */
export function NaliLiveAvatar({ state, still, className }: { state: NaliState; still?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn(circle, className)}>
      <Nali state={state} still={still} className="absolute! top-[-37.2%] left-[-42.2%] w-[227.6%]" />
    </span>
  );
}
