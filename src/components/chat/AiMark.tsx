import { cn } from "@/lib/cn";

/**
 * Nalimat AI mark: a four-point spark (the assistant) on the navy tile, with
 * the orange square from the NALIMAT logo.
 */
export function AiMark({ className, tile = true }: { className?: string; tile?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("h-8 w-8", className)}>
      {tile ? <rect width="32" height="32" rx="9" fill="#10243A" /> : null}
      <path
        d="M14.5 6.5c.7 4.6 3.4 7.3 8 8-4.6.7-7.3 3.4-8 8-.7-4.6-3.4-7.3-8-8 4.6-.7 7.3-3.4 8-8Z"
        fill={tile ? "#fff" : "currentColor"}
      />
      <path d="M22.6 5.6c.3 1.6 1.2 2.5 2.8 2.8-1.6.3-2.5 1.2-2.8 2.8-.3-1.6-1.2-2.5-2.8-2.8 1.6-.3 2.5-1.2 2.8-2.8Z" fill={tile ? "#fff" : "currentColor"} opacity="0.75" />
      <rect x="21.5" y="21.5" width="4" height="4" rx="0.8" fill="#F06020" />
    </svg>
  );
}
