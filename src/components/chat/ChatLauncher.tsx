import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { AiMark } from "./AiMark";
import { cn } from "@/lib/cn";
import { trackEvent } from "@/lib/analytics";

// The panel (conversation, Markdown, streaming) loads on first use, so pages
// that never open the chat don't download it.
const loadPanel = () => import("./ChatPanel");
const ChatPanel = lazy(loadPanel);

/**
 * Floating Nalimat AI button (bottom-right on every page). The panel stays
 * mounted after the first open, so closing and reopening keeps the
 * conversation, including across page navigation.
 */
export function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    setLoaded(true);
    setOpen((o) => {
      if (!o) trackEvent("chat_open");
      return !o;
    });
  };
  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  return (
    <>
      {loaded ? (
        <Suspense fallback={null}>
          <ChatPanel open={open} onClose={close} />
        </Suspense>
      ) : null}

      <motion.button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        onPointerEnter={() => void loadPanel()}
        onFocus={() => void loadPanel()}
        aria-expanded={open}
        aria-controls="nalimat-ai-panel"
        aria-label={open ? "Close Nalimat AI" : "Open Nalimat AI assistant"}
        initial={{ opacity: 0, y: 16, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.6, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "group fixed right-4 bottom-4 z-[65] flex h-14 items-center gap-2.5 rounded-full bg-navy text-white shadow-[0_14px_34px_-12px_rgb(16_36_58/0.65)] ring-1 ring-white/10 transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-navy-800 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent-strong motion-reduce:transition-none sm:right-6 sm:bottom-6",
          open ? "w-14 justify-center max-sm:hidden" : "w-14 justify-center sm:w-auto sm:pr-5 sm:pl-2",
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="grid place-items-center"
            >
              <ChevronDown size={24} aria-hidden />
            </motion.span>
          ) : (
            <motion.span
              key="open"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center gap-2.5"
            >
              <span className="grid size-10 place-items-center rounded-full bg-white/[0.08]">
                <AiMark tile={false} className="h-7 w-7 text-white" />
              </span>
              <span className="hidden text-[0.9375rem] font-semibold tracking-tight sm:inline">Ask Nalimat AI</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  );
}
