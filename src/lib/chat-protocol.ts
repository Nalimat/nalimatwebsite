/**
 * Wire format between the Nalimat AI chat widget and POST /api/chat.
 * Shared by the browser (src/components/chat) and the server (server/chat.ts)
 * so both enforce the same limits. Contains no secrets.
 *
 * Request:  { messages: ChatMessage[] }  (oldest first, last one from the user)
 * Response: 200 with newline-delimited JSON (application/x-ndjson), one
 *           ChatStreamEvent per line, or a non-200 JSON ChatErrorBody.
 */

export type ChatRole = "user" | "assistant";

export type ChatMessage = { role: ChatRole; content: string };

export type ChatStreamEvent =
  | { type: "delta"; text: string }
  /** `length`: the answer hit the length limit. `refused`: the model declined; discard the partial answer. */
  | { type: "done"; reason: "complete" | "length" | "refused" }
  | { type: "error"; code: ChatErrorCode; message: string };

export type ChatErrorCode =
  | "bad_request"
  | "too_large"
  | "rate_limited"
  | "forbidden"
  | "unavailable"
  | "not_configured";

export type ChatErrorBody = { error: { code: ChatErrorCode; message: string } };

export const chatLimits = {
  /** Characters in one visitor message. */
  userMessage: 2000,
  /** Characters kept from one earlier assistant answer when it is sent back as context. */
  assistantMessage: 6000,
  /** Messages sent per request: the most recent ones, which keeps follow-up questions working. */
  history: 20,
  /** Characters across the whole history; the oldest messages are dropped beyond this. */
  totalChars: 24000,
  /** Request body size in bytes. */
  bodyBytes: 64 * 1024,
} as const;
