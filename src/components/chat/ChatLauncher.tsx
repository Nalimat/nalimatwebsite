import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { AiMark } from "./AiMark";
import { cn } from "@/lib/cn";
import { trackEvent } from "@/lib/analytics";

// The panel (conversation, Markdown, streaming) loads on first use, so pages
// that never open the chat don't download it.
const loadPanel = () => import("./ChatPanel");
const ChatPanel = lazy(loadPanel);
// The 3D robot (three.js + model) loads only after the page has finished loading.
const RoboBuddy = lazy(() => import("./RoboBuddy"));

/** Motion allowed, WebGL available and not on a data-saver connection. */
function robotAllowed() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || conn?.saveData) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/**
 * Floating Nalimat AI button (bottom-right on every page). The panel stays
 * mounted after the first open, so closing and reopening keeps the
 * conversation, including across page navigation.
 */
export function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Greeting bubble: pops up once per visit a few seconds after load, hides on its own.
  const [hello, setHello] = useState(false);
  const [robot, setRobot] = useState(false);

  // Mount the robot once the page has loaded and the browser is idle.
  useEffect(() => {
    if (!robotAllowed()) return;
    let t = 0;
    const start = () => (t = window.setTimeout(() => setRobot(true), 1500));
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(t);
    };
  }, []);

  // Tell the robot when the chat opens or closes; let it open the chat.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("nalimat-chat-state", { detail: { open } }));
  }, [open]);
  useEffect(() => {
    const openChat = () => {
      setHello(false);
      setLoaded(true);
      setOpen(true);
      trackEvent("chat_open");
    };
    window.addEventListener("nalimat-chat-open", openChat);
    return () => window.removeEventListener("nalimat-chat-open", openChat);
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("robo-hello")) return;
    } catch {
      return;
    }
    const show = window.setTimeout(() => {
      setHello(true);
      try {
        sessionStorage.setItem("robo-hello", "1");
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

      {robot ? (
        <Suspense fallback={null}>
          <RoboBuddy />
        </Suspense>
      ) : null}

      {/* The robot greets visitors itself; this bubble is the fallback when it is off. */}
      {hello && !open && !robot ? (
        <div
          role="status"
          className="fixed right-4 bottom-[5.25rem] z-[65] max-w-[15rem] origin-bottom-right animate-[robo-hello_0.45s_cubic-bezier(0.22,1,0.36,1)_both] rounded-2xl rounded-br-md bg-white px-4 py-3 text-[0.875rem] leading-snug text-navy shadow-[0_16px_40px_-14px_rgb(16_36_58/0.45)] ring-1 ring-navy/10 sm:right-6 sm:bottom-[5.75rem]"
        >
          <button
            type="button"
            onClick={() => setHello(false)}
            aria-label="Dismiss"
            className="absolute -top-2 -left-2 grid size-6 place-items-center rounded-full bg-navy text-[0.75rem] text-white"
          >
            <X size={12} aria-hidden />
          </button>
          <strong className="font-semibold">Hi, I'm Nalimat AI!</strong> Ask me anything about our services, products or starting a project.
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
              <span className="grid size-11 place-items-center rounded-full bg-white/[0.08]">
                <AiMark tile={false} animated className="h-9 w-9" />
              </span>
              <span className="hidden text-[0.9375rem] font-semibold tracking-tight sm:inline">Ask Nalimat AI</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  );
}
