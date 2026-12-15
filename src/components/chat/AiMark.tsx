import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Nalimat AI robot: a friendly robot head in the brand colours (white shell,
 * logo-blue ears and eyes, NALIMAT orange antenna light).
 *
 * When `animated`, it idles: it bobs gently, its antenna light pulses, it
 * blinks every few seconds and glances side to side (CSS in globals.css,
 * `.robo-*`; off under reduced motion). `thinking` makes the eyes scan while
 * an answer is being written. `tile` puts it on the navy rounded tile.
 */
export function AiMark({
  className,
  tile = true,
  animated = false,
  thinking = false,
}: {
  className?: string;
  tile?: boolean;
  animated?: boolean;
  thinking?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("h-8 w-8 overflow-visible", animated && "robo", thinking && "robo-thinking", className)}
    >
      <defs>
        <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9e4fb" />
        </linearGradient>
        <linearGradient id={`${id}-visor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#173253" />
          <stop offset="1" stopColor="#0b1828" />
        </linearGradient>
        <radialGradient id={`${id}-eye`}>
          <stop offset="0" stopColor="#bfe0ff" />
          <stop offset="0.55" stopColor="#1a7bff" />
          <stop offset="1" stopColor="#0041f2" />
        </radialGradient>
      </defs>

      {tile ? <rect width="64" height="64" rx="18" fill="#10243A" /> : null}

      <g className="robo-body">
        {/* Antenna with its orange light */}
        <path d="M32 15V9" stroke="#d9e4fb" strokeWidth="2.6" strokeLinecap="round" />
        <circle className="robo-light" cx="32" cy="7.5" r="3.6" fill="#F06020" />

        {/* Ears */}
        <rect x="8" y="27" width="6" height="13" rx="3" fill="#1a7bff" />
        <rect x="50" y="27" width="6" height="13" rx="3" fill="#1a7bff" />

        {/* Head */}
        <rect x="12" y="15" width="40" height="36" rx="13" fill={`url(#${id}-shell)`} />
        <rect x="12" y="15" width="40" height="36" rx="13" fill="none" stroke="#0041f2" strokeOpacity="0.18" />

        {/* Visor */}
        <rect x="17" y="22" width="30" height="21" rx="9" fill={`url(#${id}-visor)`} />
        <path d="M21 25.5c3-1.6 7-2 10-1.6" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round" fill="none" />

        {/* Eyes (blink and glance) */}
        <g className="robo-eyes">
          <ellipse className="robo-eye" cx="25.5" cy="32" rx="3.6" ry="4.2" fill={`url(#${id}-eye)`} />
          <ellipse className="robo-eye" cx="38.5" cy="32" rx="3.6" ry="4.2" fill={`url(#${id}-eye)`} />
        </g>

        {/* Smile */}
        <path d="M28.5 38.4c2.1 1.5 4.9 1.5 7 0" stroke="#7fb6ff" strokeWidth="1.8" strokeLinecap="round" fill="none" />

        {/* Cheeks */}
        <circle cx="19.5" cy="45.5" r="1.6" fill="#F06020" opacity="0.55" />
        <circle cx="44.5" cy="45.5" r="1.6" fill="#F06020" opacity="0.55" />
      </g>
    </svg>
  );
}
