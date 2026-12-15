import { AppLink as Link } from "@/components/ui/AppLink";
import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * NALIMAT logo mark: the white "Li" monogram on a blue disc.
 * Same artwork as /brand/nalimat-logo.svg (and the favicon), inlined so it
 * paints with the page. The gradient id is unique per instance.
 */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="39 34 1172 1172" aria-hidden="true" className={cn("h-8 w-8", className)}>
      <defs>
        <radialGradient id={id} cx="0.52" cy="0.52" r="0.55">
          <stop offset="0" stopColor="#002ED8" />
          <stop offset="0.72" stopColor="#0041F2" />
          <stop offset="1" stopColor="#1A7BFF" />
        </radialGradient>
      </defs>
      <circle cx="625" cy="620" r="586" fill={`url(#${id})`} />
      <path fill="#fff" d="M265 537h113l96 305h292v86H392ZM701 531l94-16c25-4 42-24 42-48h116v461H832V606H701Z" />
      <circle cx="885" cy="359" r="77" fill="#fff" />
    </svg>
  );
}

export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <Link
      href="/"
      aria-label="NALIMAT Technology home"
      className={cn(
        "inline-flex items-center gap-2.5 text-[1.3125rem] font-semibold tracking-[-0.03em]",
        tone === "dark" ? "text-navy" : "text-white",
        className,
      )}
    >
      <LogoMark />
      <span>Nalimat</span>
    </Link>
  );
}

const NAME = "Nalimat";

/**
 * Round logo badge for the site header. Hovering (or keyboard focus) widens it
 * into a pill and writes the "Nalimat" name out letter by letter, each letter
 * rising into focus just after the one before; the logo gives a small pop.
 * Moving away drops the letters together and tucks the pill back in.
 * `compact` is the smaller size used once the header slims on scroll.
 */
export function LogoBadge({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      aria-label="NALIMAT Technology home"
      className={cn(
        "group inline-flex items-center rounded-full transition-[background-color,box-shadow] duration-300 ease-out hover:bg-white/10 hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] focus-visible:bg-white/10 motion-reduce:transition-none",
        className,
      )}
    >
      <span
        className={cn(
          "shrink-0 rounded-full shadow-[0_8px_24px_-10px_rgb(0_0_0/0.5)] transition-[width,height,transform,box-shadow] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-[1.08] group-hover:shadow-[0_0_0_4px_rgb(26_123_255/0.25),0_8px_24px_-10px_rgb(0_0_0/0.5)] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
          compact ? "h-11 w-11" : "h-14 w-14",
        )}
      >
        <LogoMark className="h-full w-full" />
      </span>
      {/* The name: zero width until hover, then it opens to its natural width. */}
      <span
        aria-hidden
        className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr] motion-reduce:transition-none"
      >
        <span className="overflow-hidden">
          <span
            className={cn(
              "flex pr-5 pl-3 font-semibold tracking-[-0.03em] whitespace-nowrap text-white",
              compact ? "text-[1.125rem]" : "text-[1.3125rem]",
            )}
          >
            {NAME.split("").map((ch, i) => (
              <span
                key={i}
                style={{ "--i": i } as React.CSSProperties}
                className="inline-block translate-y-[0.55em] opacity-0 blur-[5px] transition-[opacity,transform,filter] duration-200 ease-in group-hover:translate-y-0 group-hover:opacity-100 group-hover:blur-[0px] group-hover:duration-500 group-hover:ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:[transition-delay:calc(var(--i)*45ms+90ms)] group-focus-visible:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:blur-[0px] motion-reduce:translate-y-0 motion-reduce:blur-[0px] motion-reduce:transition-none"
              >
                {ch}
              </span>
            ))}
          </span>
        </span>
      </span>
    </Link>
  );
}
