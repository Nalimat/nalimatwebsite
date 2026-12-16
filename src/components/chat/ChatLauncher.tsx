import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { NaliAvatar } from "./Nali";
import { cn } from "@/lib/cn";
import { trackEvent } from "@/lib/analytics";

// The panel (conversation, Markdown, streaming) loads on first use, so pages
// that never open the chat don't download it.
const loadPanel = () => import("./ChatPanel");
const ChatPanel = lazy(loadPanel);

/**
 * Floating button for Nali, the Nalimat AI assistant (bottom-right on every page). The panel stays
 * mounted after the first open, so closing and reopening keeps the
 * conversation, including across page navigation.
 */
export function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Greeting bubble: pops up once per visit a few seconds after load, hides on its own.
  const [hello, setHello] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("nali-hello")) return;
    } catch {
      return;
    }
    const show = window.setTimeout(() => {
      setHello(true);
      try {
        sessionStorage.setItem("nali-hello", "1");
      } catch {
        /* storage blocked */
      }
    }, 4000);
    const hide = window.setTimeout(() => setHello(false), 13000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, []);

  const toggle = () => {
    setHello(false);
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

      {hello && !open ? (
        <div
          role="status"
          className="fixed right-20 bottom-[1.375rem] z-[65] max-w-[15rem] origin-bottom-right animate-[nali-hello_0.45s_cubic-bezier(0.22,1,0.36,1)_both] rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-[0.875rem] leading-snug text-navy sm:py-3 shadow-[0_16px_40px_-14px_rgb(16_36_58/0.45)] ring-1 ring-navy/10 sm:right-6 sm:bottom-[5.75rem]"
        >
          <button
            type="button"
            onClick={() => setHello(false)}
            aria-label="Dismiss"
            className="absolute -top-2 -left-2 grid size-6 place-items-center rounded-full bg-navy text-[0.75rem] text-white"
          >
            <X size={12} aria-hidden />
          </button>
          <strong className="font-semibold">Hi, I'm Nali!</strong>
          {/* Phones: one short line beside the button, so it never covers the page's own buttons. */}
          <span className="max-sm:sr-only"> Ask me anything about our services, products or starting a project.</span>
        </div>
      ) : null}

      <motion.button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        onPointerEnter={() => void loadPanel()}
        onFocus={() => void loadPanel()}
        aria-expanded={open}
        aria-controls="nalimat-ai-panel"
        aria-label={open ? "Close Nali" : "Ask Nali, the Nalimat AI assistant"}
        initial={{ opacity: 0, y: 16, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.6, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "group fixed right-4 bottom-4 z-[65] flex h-14 items-center gap-2.5 rounded-full bg-navy text-white shadow-[0_14px_34px_-12px_rgb(16_36_58/0.65)] ring-1 ring-white/10 transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-navy-800 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent-strong motion-reduce:transition-none sm:right-6 sm:bottom-6",
          open ? "w-14 justify-center chat-full:hidden" : "w-14 justify-center sm:w-auto sm:pr-5 sm:pl-2",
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
              <NaliAvatar hover className="size-11" />
              <span className="hidden text-[0.9375rem] font-semibold tracking-tight sm:inline">Ask Nali</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  );
}
