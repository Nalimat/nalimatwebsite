import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowUp, RotateCcw, Square, X, Hand } from "lucide-react";
import { AiMark } from "./AiMark";
import { CopyButton, Markdown } from "./Markdown";
import { useChat, type UIMessage } from "./useChat";
import { chatLimits } from "@/lib/chat-protocol";
import { AppLink } from "@/components/ui/AppLink";
import { cn } from "@/lib/cn";

const quickPrompts: { label: string; text?: string }[] = [
  { label: "What is Nalimat?", text: "What is NALIMAT Technology?" },
  { label: "What services do you offer?", text: "What services does NALIMAT offer?" },
  { label: "Tell me about Invoicy", text: "Tell me about Invoicy." },
  { label: "Tell me about Studata", text: "Tell me about Studata." },
  { label: "Help me start a project", text: "I'd like to start a project with NALIMAT. Can you help me plan it?" },
  { label: "How do I contact you?", text: "How can I contact NALIMAT?" },
];

const MAX_INPUT_HEIGHT = 140;

const isPhone = () => window.matchMedia("(max-width: 639px)").matches;

/**
 * The visible area on phones while the chat is open. When the on-screen
 * keyboard opens, iOS and some Android browsers shrink only the *visual*
 * viewport, so a 100dvh panel would slide its message box under the keyboard.
 * Sizing the panel to window.visualViewport keeps the box above it.
 */
function useVisibleViewport(active: boolean) {
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setBox(isPhone() ? { top: Math.round(vv.offsetTop), height: Math.round(vv.height) } : null),
      );
    };
    measure();
    vv.addEventListener("resize", measure);
    vv.addEventListener("scroll", measure);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener("resize", measure);
      vv.removeEventListener("scroll", measure);
    };
  }, [active]);
  return active ? box : null;
}

/** Nalimat AI chat window. Loaded on first open (see ChatLauncher). */
export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { messages, pending, error, send, retry, stop, clear } = useChat();
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const titleId = useId();
  const started = messages.length > 0;
  const viewport = useVisibleViewport(open);

  // Focus the message box when the window opens (not on touch screens, where
  // it would pop the keyboard over the welcome message).
  useEffect(() => {
    if (!open) return;
    stickToBottom.current = true;
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Full-screen on phones: stop the page behind from scrolling.
  useEffect(() => {
    if (!open || !isPhone()) return;
    const { documentElement: root, body } = document;
    const previous = [root.style.overflow, body.style.overflow];
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous[0];
      body.style.overflow = previous[1];
    };
  }, [open]);

  // Follow a streaming answer unless the visitor has scrolled up to read.
  useLayoutEffect(() => {
    const el = logRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, error, open, viewport?.height]);

  const resize = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  };

  const submit = (text = input) => {
    if (send(text)) {
      stickToBottom.current = true;
      if (text === input) {
        setInput("");
        requestAnimationFrame(resize);
      }
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pending) stop();
    else submit();
  };

  // Enter sends on devices with a pointer and keyboard. On touch screens the
  // keyboard's Enter adds a new line and the send button sends, which avoids
  // accidental and repeated sends from predictive-text keyboards.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing &&
      e.keyCode !== 229 &&
      window.matchMedia("(pointer: fine)").matches
    ) {
      e.preventDefault();
      if (!pending) submit();
    }
  };

  const onPrompt = (p: (typeof quickPrompts)[number]) => {
    if (p.text) submit(p.text);
    else inputRef.current?.focus();
  };

  const tooLong = input.length > chatLimits.userMessage;
  const nearLimit = input.length > chatLimits.userMessage * 0.8;
  const canSend = input.trim().length > 0 && !tooLong;

  return (
    <AnimatePresence>
      {open ? (
        <motion.section
          id="nalimat-ai-panel"
          role="dialog"
          aria-labelledby={titleId}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              onClose();
            }
          }}
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transformOrigin: "bottom right",
            ...(viewport ? { top: viewport.top, height: viewport.height } : {}),
          }}
          className="fixed z-[66] flex flex-col overflow-hidden bg-canvas text-navy max-sm:inset-x-0 max-sm:top-0 max-sm:h-[100dvh] sm:right-6 sm:bottom-24 sm:h-[min(42rem,calc(100svh-8.5rem))] sm:w-[26rem] sm:rounded-panel sm:border sm:border-navy/10 sm:shadow-[0_32px_80px_-24px_rgb(16_36_58/0.45)]"
        >
          {/* Header */}
          <header className="flex shrink-0 items-center gap-3 bg-navy px-4 py-3 text-white max-sm:pt-[max(0.75rem,env(safe-area-inset-top))]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.08] ring-1 ring-white/10">
              <AiMark tile={false} animated thinking={pending} className="h-9 w-9" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-base leading-tight font-semibold tracking-tight">
                Nalimat AI
              </h2>
              <p className="flex items-center gap-1.5 truncate text-xs text-white/65">
                <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                Company, products &amp; more
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                clear();
                setInput("");
                inputRef.current?.focus();
              }}
              disabled={!started && !error}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-35"
            >
              <RotateCcw size={14} aria-hidden />
              <span className="max-sm:sr-only">New chat</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Nalimat AI"
              className="grid size-9 place-items-center rounded-lg text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={18} aria-hidden />
            </button>
          </header>

          {/* Conversation */}
          <div
            ref={logRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
            }}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5"
          >
            {!started ? (
              <Welcome onPrompt={onPrompt} disabled={pending} />
            ) : (
              <div role="log" aria-live="polite" aria-busy={pending} aria-label="Conversation" className="space-y-5">
                {messages.map((m) => (
                  <Message key={m.id} message={m} />
                ))}
              </div>
            )}

            {error ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/[0.06] px-3.5 py-3 text-sm"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-accent-strong" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p>{error.message}</p>
                  {error.code === "not_configured" ? (
                    <AppLink
                      href="/contact"
                      onClick={onClose}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      Go to the contact form
                    </AppLink>
                  ) : null}
                  {error.retryable && started ? (
                    <button
                      type="button"
                      onClick={retry}
                      disabled={pending}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
                    >
                      <RotateCcw size={13} aria-hidden />
                      Try again
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          {/* Composer */}
          <form
            onSubmit={onSubmit}
            className="shrink-0 border-t border-line bg-surface px-3 pt-3 pb-2 max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-line bg-canvas px-3 py-2 transition-[border-color,box-shadow] focus-within:border-navy focus-within:shadow-[0_0_0_3px_rgb(200_75_18/0.35)]">
              <label htmlFor={`${titleId}-input`} className="sr-only">
                Message Nalimat AI
              </label>
              <textarea
                id={`${titleId}-input`}
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  resize();
                }}
                onKeyDown={onKeyDown}
                placeholder={started ? "Ask another question…" : "Ask about NALIMAT…"}
                aria-describedby={`${titleId}-hint`}
                aria-invalid={tooLong || undefined}
                enterKeyHint="send"
                className="block max-h-[140px] min-h-[1.5rem] flex-1 resize-none bg-transparent py-1.5 text-base leading-6 sm:text-[0.9375rem] text-navy placeholder:text-muted/80 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!pending && !canSend}
                aria-label={pending ? "Stop answering" : "Send message"}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
                  pending
                    ? "bg-navy text-white hover:bg-navy-800"
                    : "bg-accent-strong text-white hover:bg-[#b0410f] disabled:bg-navy/10 disabled:text-navy/35",
                )}
              >
                {pending ? <Square size={13} fill="currentColor" aria-hidden /> : <ArrowUp size={18} strokeWidth={2.25} aria-hidden />}
              </button>
            </div>
            <p id={`${titleId}-hint`} className="mt-1.5 flex justify-between gap-3 px-1 text-[0.75rem] text-muted">
              <span>AI answers can be wrong. Please don't share personal or payment details.</span>
              {nearLimit ? (
                <span className={cn("shrink-0 tabular-nums", tooLong && "font-semibold text-accent-ink")}>
                  {input.length}/{chatLimits.userMessage}
                </span>
              ) : null}
            </p>
          </form>
        </motion.section>
      ) : null}
    </AnimatePresence>
  );
}

function Welcome({ onPrompt, disabled }: { onPrompt: (p: (typeof quickPrompts)[number]) => void; disabled: boolean }) {
  return (
    <div className="flex min-h-full flex-col justify-end">
      <div className="relative w-fit">
        <AiMark animated className="h-20 w-20 drop-shadow-[0_14px_24px_rgb(16_36_58/0.3)]" />
        <Hand
          aria-hidden
          size={22}
          strokeWidth={2.2}
          className="absolute -top-1 -right-4 origin-bottom-left animate-[robo-wave_2.4s_ease-in-out_0.4s_2] text-accent motion-reduce:animate-none"
        />
      </div>
      <p className="mt-4 text-xl leading-snug font-semibold tracking-tight">Hi! I'm Nalimat AI, your robot guide.</p>
      <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">
        Ask me anything about NALIMAT Technology: our company, services, products, process, or how to start a project.
      </p>
      <ul className="mt-6 flex flex-wrap gap-2" aria-label="Suggested questions">
        {quickPrompts.map((p) => (
          <li key={p.label}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPrompt(p)}
              className={cn(
                "rounded-full border px-3.5 py-2 text-left text-[0.8125rem] font-medium transition-colors disabled:opacity-50",
                p.text
                  ? "border-line bg-surface text-navy hover:border-navy/30 hover:bg-white"
                  : "border-dashed border-navy/25 text-muted hover:border-navy/40 hover:text-navy",
              )}
            >
              {p.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Message({ message }: { message: UIMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end gap-1">
        <p
          className={cn(
            "max-w-[85%] rounded-2xl rounded-br-md bg-navy px-4 py-2.5 text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-white [overflow-wrap:anywhere]",
            message.failed && "opacity-70",
          )}
        >
          <span className="sr-only">You: </span>
          {message.content}
        </p>
        {message.failed ? <span className="text-xs text-muted">Not sent</span> : null}
      </div>
    );
  }

  const streaming = message.status === "streaming";
  return (
    <div className="flex gap-3">
      <AiMark animated={streaming} thinking={streaming} className="mt-0.5 h-8 w-8 shrink-0" />
      <div className="min-w-0 flex-1">
        <span className="sr-only">Nalimat AI: </span>
        {streaming && !message.content ? (
          <Thinking />
        ) : (
          <div className={cn("chat-answer space-y-3 text-[0.9375rem] leading-relaxed [overflow-wrap:anywhere]", streaming && "chat-streaming")}>
            <Markdown text={message.content} />
          </div>
        )}
        {!streaming ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <CopyButton text={message.content} />
            {message.status === "stopped" ? <span className="text-xs text-muted">Answer stopped</span> : null}
            {message.status === "length" ? (
              <span className="text-xs text-muted">Answer cut short. Ask me to continue.</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Thinking() {
  return (
    <div className="flex h-7 items-center gap-2 text-sm text-muted">
      <span className="flex gap-1" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="chat-dot size-1.5 rounded-full bg-accent" style={{ animationDelay: `${i * 160}ms` }} />
        ))}
      </span>
      Thinking…
    </div>
  );
}
