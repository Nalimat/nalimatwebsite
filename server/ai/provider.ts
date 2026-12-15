/**
 * AI provider abstraction. The chat handler only talks to this interface, so
 * the model or vendor can change without touching the endpoint or the widget.
 *
 * Configuration (server environment only, never VITE_-prefixed):
 *   AI_PROVIDER   "anthropic" or "website". Default: anthropic when
 *                 ANTHROPIC_API_KEY is set, otherwise "website" (built-in
 *                 answers from the site content; no AI service or key).
 *   AI_MODEL      Model ID. Default: claude-opus-5-5.
 *   AI_EFFORT     low | medium | high. Default: low (chat answers).
 *   AI_MAX_TOKENS Output cap per answer. Default: 8000.
 *   ANTHROPIC_API_KEY  Secret key for the anthropic provider.
 */
import type { ChatMessage } from "../../src/lib/chat-protocol";

export type ProviderRequest = {
  /** Behaviour instructions (stable). */
  instructions: string;
  /** Public company knowledge (stable; cached by providers that support it). */
  knowledge: string;
  messages: ChatMessage[];
  signal: AbortSignal;
};

export type ProviderEvent =
  | { type: "text"; text: string }
  | { type: "end"; reason: "complete" | "length" | "refused" };

export interface ChatProvider {
  readonly name: string;
  stream(request: ProviderRequest): AsyncIterable<ProviderEvent>;
}

/** A failure the handler can turn into a safe, generic message. */
export class ProviderError extends Error {
  constructor(
    readonly kind: "auth" | "rate_limited" | "overloaded" | "bad_request" | "unavailable",
    message: string,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export class ProviderNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderNotConfiguredError";
  }
}

let cached: { key: string; provider: ChatProvider } | undefined;

/** Returns the configured provider, created once per server instance. */
export async function getChatProvider(): Promise<ChatProvider> {
  const name = (process.env.AI_PROVIDER || (process.env.ANTHROPIC_API_KEY?.trim() ? "anthropic" : "website"))
    .trim()
    .toLowerCase();
  const key = `${name}|${process.env.AI_MODEL ?? ""}|${process.env.AI_EFFORT ?? ""}|${process.env.AI_MAX_TOKENS ?? ""}`;
  if (cached?.key === key) return cached.provider;

  let provider: ChatProvider;
  switch (name) {
    case "anthropic": {
      const { createAnthropicProvider } = await import("./providers/anthropic");
      provider = createAnthropicProvider();
      break;
    }
    case "website": {
      const { createWebsiteProvider } = await import("./providers/website");
      provider = createWebsiteProvider();
      break;
    }
    default:
      throw new ProviderNotConfiguredError(`Unknown AI_PROVIDER "${name}"`);
  }
  cached = { key, provider };
  return provider;
}
