import { useCallback, useEffect, useRef, useState } from "react";
import {
  chatLimits,
  type ChatErrorBody,
  type ChatErrorCode,
  type ChatMessage,
  type ChatStreamEvent,
} from "@/lib/chat-protocol";
import { trackEvent } from "@/lib/analytics";

export type UIMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Assistant messages only. */
  status?: "streaming" | "done" | "stopped" | "length";
  /** User messages only: the question got no answer (shown as "Not sent", left out of the history). */
  failed?: boolean;
};

export type ChatError = { message: string; retryable: boolean; code?: ChatErrorCode | "network" | "timeout" };

const NETWORK_ERROR = "Couldn't reach Nalimat AI. Check your connection and try again.";
const OFFLINE_ERROR = "You seem to be offline. Check your connection and try again.";
const TIMEOUT_ERROR = "Nalimat AI is taking too long to respond. Please try again.";
const REFUSED_REPLY = "Sorry, I can't help with that request. Is there something else I can help you with?";
/** Abort when no data arrives for this long (the first token can take a few seconds). */
const STALL_MS = 45_000;

let nextId = 0;
const newId = () => `m${Date.now().toString(36)}${(nextId++).toString(36)}`;

/**
 * Conversation history sent to the server: each question once, each answer
 * once, alternating user/assistant, newest last, within the context limits.
 * Failed questions and empty answers are left out; if a question was left
 * unanswered (stopped before any text), only the later question is sent.
 */
export function toHistory(messages: UIMessage[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const m of messages) {
    const content = m.content.trim();
    if (!content || m.failed || m.status === "streaming") continue;
    const prev = out[out.length - 1];
    if (prev && prev.role === m.role) out[out.length - 1] = { role: m.role, content };
    else out.push({ role: m.role, content });
  }
  let kept = out.slice(-chatLimits.history);
  const size = (m: ChatMessage) => Math.min(m.content.length, chatLimits.assistantMessage);
  let total = kept.reduce((n, m) => n + size(m), 0);
  while (kept.length > 1 && (total > chatLimits.totalChars || kept[0].role !== "user")) {
    total -= size(kept[0]);
    kept = kept.slice(1);
  }
  return kept.map((m) =>
    m.role === "assistant" && m.content.length > chatLimits.assistantMessage
      ? { ...m, content: m.content.slice(0, chatLimits.assistantMessage) }
      : m,
  );
}

/** Nalimat AI conversation state, streaming and error handling. */
export function useChat() {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Mirrors `messages` for callbacks; `pendingRef` blocks a second send while one is running.
  const messagesRef = useRef(messages);
  const pendingRef = useRef(false);

  const update = useCallback((fn: (prev: UIMessage[]) => UIMessage[]) => {
    const next = fn(messagesRef.current);
    messagesRef.current = next;
    setMessages(next);
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  /** Requests an answer to the last message in `base`, which must be the visitor's question. */
  const run = useCallback(
    async (base: UIMessage[]) => {
      const question = base[base.length - 1];
      const controller = new AbortController();
      abortRef.current = controller;
      pendingRef.current = true;
      setPending(true);
      setError(null);

      const assistantId = newId();
      update(() => [...base, { id: assistantId, role: "assistant", content: "", status: "streaming" }]);
      const patch = (fn: (m: UIMessage) => UIMessage) =>
        update((prev) => prev.map((m) => (m.id === assistantId ? fn(m) : m)));

      let received = false;
      let timedOut = false;
      let watchdog: ReturnType<typeof setTimeout> | undefined;
      const resetWatchdog = () => {
        clearTimeout(watchdog);
        watchdog = setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, STALL_MS);
      };

      /** Ends the turn without a complete answer: keep a partial answer, otherwise mark the question. */
      const fail = (err: ChatError | null) => {
        if (received) patch((m) => ({ ...m, status: "stopped" }));
        else
          update((prev) =>
            prev
              .filter((m) => m.id !== assistantId)
              .map((m) => (m.id === question.id && err ? { ...m, failed: true } : m)),
          );
        if (err) setError(err);
      };

      try {
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          fail({ message: OFFLINE_ERROR, retryable: true, code: "network" });
          return;
        }
        resetWatchdog();
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: toHistory(base) }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          let err: ChatError = { message: NETWORK_ERROR, retryable: true, code: "network" };
          try {
            const body = (await res.json()) as ChatErrorBody;
            if (body?.error?.message) {
              const code = body.error.code;
              err = {
                message: body.error.message,
                code,
                retryable: code !== "bad_request" && code !== "too_large" && code !== "not_configured" && code !== "forbidden",
              };
            }
          } catch {
            /* not JSON */
          }
          fail(err);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finished = false;
        const handle = (line: string) => {
          let event: ChatStreamEvent;
          try {
            event = JSON.parse(line) as ChatStreamEvent;
          } catch {
            return;
          }
          if (event.type === "delta") {
            received = true;
            patch((m) => ({ ...m, content: m.content + event.text }));
          } else if (event.type === "done") {
            finished = true;
            if (event.reason === "refused") patch((m) => ({ ...m, content: REFUSED_REPLY, status: "done" }));
            else if (!received) fail({ message: NETWORK_ERROR, retryable: true, code: "network" });
            else patch((m) => ({ ...m, status: event.reason === "length" ? "length" : "done" }));
          } else if (event.type === "error") {
            finished = true;
            fail({ message: event.message, retryable: true, code: event.code });
          }
        };
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          resetWatchdog();
          buffer += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, nl).trim();
            buffer = buffer.slice(nl + 1);
            if (line && !finished) handle(line);
          }
        }
        if (buffer.trim() && !finished) handle(buffer.trim());
        // The connection closed without an ending.
        if (!finished) fail({ message: NETWORK_ERROR, retryable: true, code: "network" });
      } catch {
        if (timedOut) fail({ message: TIMEOUT_ERROR, retryable: true, code: "timeout" });
        else if (controller.signal.aborted) fail(null); // stopped by the visitor: keep what arrived
        else fail({ message: NETWORK_ERROR, retryable: true, code: "network" });
      } finally {
        clearTimeout(watchdog);
        if (abortRef.current === controller) abortRef.current = null;
        pendingRef.current = false;
        setPending(false);
      }
    },
    [update],
  );

  const send = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || pendingRef.current || content.length > chatLimits.userMessage) return false;
      // Asking the same question again replaces its failed copy instead of repeating it.
      const prev = messagesRef.current.filter((m) => !(m.failed && m.content.trim() === content));
      const base: UIMessage[] = [...prev, { id: newId(), role: "user", content }];
      trackEvent("chat_message", { turn: base.filter((m) => m.role === "user" && !m.failed).length });
      void run(base);
      return true;
    },
    [run],
  );

  /** Asks the last question again, discarding a partial answer to it. */
  const retry = useCallback(() => {
    if (pendingRef.current) return;
    const list = [...messagesRef.current];
    while (list.length && list[list.length - 1].role === "assistant" && list[list.length - 1].status === "stopped")
      list.pop();
    const last = list[list.length - 1];
    if (!last || last.role !== "user") return;
    list[list.length - 1] = { ...last, failed: false };
    void run(list);
  }, [run]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    update(() => []);
    setError(null);
  }, [update]);

  return { messages, pending, error, send, retry, stop, clear };
}
