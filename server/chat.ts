/**
 * POST /api/chat: Nalimat AI. Runs only on the server (the Vercel function
 * api/chat.ts and the Vite dev/preview middleware), so provider keys never
 * reach the browser.
 *
 * Protections: same-origin check, JSON body size limit, message and history
 * limits, per-visitor rate limits, generic error messages, and no message
 * content in logs.
 *
 * Imports are relative (no "@/" alias) so the Vercel function bundler can
 * resolve them without the Vite config.
 */
import { site } from "../src/content/site";
import {
  chatLimits,
  type ChatErrorBody,
  type ChatErrorCode,
  type ChatMessage,
  type ChatStreamEvent,
} from "../src/lib/chat-protocol";
import { assistantInstructions } from "./ai/instructions";
import { nalimatKnowledge } from "./ai/knowledge";
import { getChatProvider, ProviderError, ProviderNotConfiguredError } from "./ai/provider";
import { clientKey, takeChatSlot } from "./ai/rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

function errorResponse(status: number, code: ChatErrorCode, message: string, headers: Record<string, string> = {}) {
  const body: ChatErrorBody = { error: { code, message } };
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

/**
 * Same-origin only: browsers send Origin on every POST, and the widget is
 * served from the same site. No CORS headers are sent, so other sites cannot
 * read responses either. CHAT_ALLOWED_ORIGINS (comma-separated) adds origins,
 * for example a preview domain.
 */
function originAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const hosts = new Set<string>([new URL(request.url).host, new URL(site.url).host, `www.${new URL(site.url).host}`]);
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) hosts.add(forwardedHost);
  const host = request.headers.get("host");
  if (host) hosts.add(host);
  for (const extra of (process.env.CHAT_ALLOWED_ORIGINS ?? "").split(",")) {
    const value = extra.trim();
    if (!value) continue;
    try {
      hosts.add(new URL(value).host);
    } catch {
      /* ignore malformed entries */
    }
  }
  return hosts.has(originHost);
}

// Control characters except tab and newline.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Validates the history and trims it to the context limits. Returns an error string when invalid. */
export function parseMessages(body: unknown): ChatMessage[] | string {
  if (!body || typeof body !== "object" || !Array.isArray((body as { messages?: unknown }).messages))
    return "Expected { messages: [...] }.";
  const raw = (body as { messages: unknown[] }).messages;
  if (raw.length === 0) return "Send at least one message.";
  if (raw.length > chatLimits.history * 3) return "Too many messages.";

  const messages: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return "Each message must be an object.";
    const { role, content } = item as { role?: unknown; content?: unknown };
    if (role !== "user" && role !== "assistant") return "Message role must be user or assistant.";
    if (typeof content !== "string") return "Message content must be text.";
    let text = content.replace(CONTROL, "").trim();
    if (!text) return "Messages cannot be empty.";
    if (role === "user" && text.length > chatLimits.userMessage)
      return `Keep each message under ${chatLimits.userMessage} characters.`;
    if (role === "assistant" && text.length > chatLimits.assistantMessage)
      text = `${text.slice(0, chatLimits.assistantMessage)}…`;
    const prev = messages[messages.length - 1];
    if (prev && prev.role === role) return "Messages must alternate between user and assistant.";
    messages.push({ role, content: text });
  }
  if (messages[messages.length - 1].role !== "user") return "The last message must be from the user.";

  // Keep the most recent messages within the history and size limits,
  // always starting with a user message.
  let kept = messages.slice(-chatLimits.history);
  let total = kept.reduce((n, m) => n + m.content.length, 0);
  while (kept.length > 1 && (total > chatLimits.totalChars || kept[0].role !== "user")) {
    total -= kept[0].content.length;
    kept = kept.slice(1);
  }
  return kept;
}

const MESSAGES: Record<string, string> = {
  busy: "Nalimat AI is busy right now. Please try again in a moment.",
  unavailable: "Nalimat AI is temporarily unavailable. Please try again in a moment.",
  not_configured: "Nalimat AI is not available right now. Please use the contact form instead.",
};

export async function handleChatRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return errorResponse(405, "bad_request", "Method not allowed.", { Allow: "POST" });
  }
  if (!originAllowed(request)) return errorResponse(403, "forbidden", "This endpoint only accepts requests from the NALIMAT website.");
  if (!(request.headers.get("content-type") ?? "").includes("application/json"))
    return errorResponse(415, "bad_request", "Send JSON.");

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > chatLimits.bodyBytes) return errorResponse(413, "too_large", "The conversation is too long. Clear it and start again.");

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > chatLimits.bodyBytes) return errorResponse(413, "too_large", "The conversation is too long. Clear it and start again.");
    body = JSON.parse(text);
  } catch {
    return errorResponse(400, "bad_request", "Invalid request.");
  }

  const messages = parseMessages(body);
  if (typeof messages === "string") return errorResponse(400, "bad_request", messages);

  const slot = takeChatSlot(clientKey(request));
  if (!slot.ok) {
    return errorResponse(429, "rate_limited", "You're sending messages quickly. Please wait a moment and try again.", {
      "Retry-After": String(slot.retryAfter),
    });
  }

  let provider;
  try {
    provider = await getChatProvider();
  } catch (err) {
    slot.release();
    if (err instanceof ProviderNotConfiguredError) {
      console.error(`[chat] Not configured: ${err.message}`);
      return errorResponse(503, "not_configured", MESSAGES.not_configured);
    }
    console.error("[chat] Provider setup failed:", err instanceof Error ? err.name : "unknown");
    return errorResponse(503, "unavailable", MESSAGES.unavailable);
  }

  const abort = new AbortController();
  const onClientAbort = () => abort.abort();
  request.signal?.addEventListener("abort", onClientAbort);
  const encoder = new TextEncoder();
  const started = Date.now();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatStreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      let chars = 0;
      let outcome = "complete";
      try {
        for await (const event of provider.stream({
          instructions: assistantInstructions,
          knowledge: nalimatKnowledge,
          messages,
          signal: abort.signal,
        })) {
          if (event.type === "text") {
            chars += event.text.length;
            send({ type: "delta", text: event.text });
          } else {
            outcome = event.reason;
            send({ type: "done", reason: event.reason });
          }
        }
      } catch (err) {
        if (abort.signal.aborted) {
          outcome = "stopped";
        } else {
          outcome = err instanceof ProviderError ? err.kind : "error";
          const busy = err instanceof ProviderError && (err.kind === "rate_limited" || err.kind === "overloaded");
          // Log the failure type only, never the conversation.
          console.error(`[chat] ${provider.name} failed: ${err instanceof Error ? err.message : "unknown error"}`);
          try {
            send({ type: "error", code: busy ? "rate_limited" : "unavailable", message: busy ? MESSAGES.busy : MESSAGES.unavailable });
          } catch {
            /* stream already closed */
          }
        }
      } finally {
        slot.release();
        request.signal?.removeEventListener("abort", onClientAbort);
        if (process.env.CHAT_LOG_USAGE === "true") {
          console.info(`[chat] ${provider.name} ${outcome} turns=${messages.length} chars=${chars} ms=${Date.now() - started}`);
        }
        try {
          controller.close();
        } catch {
          /* already closed by a cancelled reader */
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      ...NO_STORE,
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      // Stop proxies from buffering the stream.
      "X-Accel-Buffering": "no",
    },
  });
}
