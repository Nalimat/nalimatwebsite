/**
 * Anthropic (Claude) provider. The API key is read from ANTHROPIC_API_KEY on
 * the server and never leaves it.
 */
import Anthropic from "@anthropic-ai/sdk";
import { ProviderError, ProviderNotConfiguredError, type ChatProvider, type ProviderEvent } from "../provider";

const DEFAULT_MODEL = "claude-opus-5-5";

/**
 * Models that support server-side refusal fallbacks. On these, a request the
 * model's safety classifiers decline is retried on a fallback model inside the
 * same call, so a benign question that trips a classifier still gets answered.
 */
const FALLBACK_MODELS = new Set([
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-1",
  "claude-fable-5-2",
]);

const EFFORTS = ["low", "medium", "high"] as const;
type Effort = (typeof EFFORTS)[number];

export function createAnthropicProvider(): ChatProvider {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) throw new ProviderNotConfiguredError("ANTHROPIC_API_KEY is not set");

  const model = process.env.AI_MODEL?.trim() || DEFAULT_MODEL;
  const effortEnv = process.env.AI_EFFORT?.trim().toLowerCase() as Effort | undefined;
  const effort: Effort = effortEnv && EFFORTS.includes(effortEnv) ? effortEnv : "low";
  const maxTokens = Math.min(Math.max(Number(process.env.AI_MAX_TOKENS) || 8000, 1024), 16000);
  const useFallbacks = FALLBACK_MODELS.has(model);

  // One retry for transient failures; the visitor can retry from the widget.
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 90_000 });

  return {
    name: `anthropic:${model}`,
    async *stream({ instructions, knowledge, messages, signal }): AsyncGenerator<ProviderEvent> {
      try {
        const stream = client.beta.messages.stream(
          {
            model,
            max_tokens: maxTokens,
            output_config: { effort },
            ...(useFallbacks
              ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
              : {}),
            // Stable prefix first, cached: instructions, then the knowledge.
            system: [
              { type: "text", text: instructions },
              { type: "text", text: `# NALIMAT knowledge\n\n${knowledge}`, cache_control: { type: "ephemeral" } },
            ],
            messages: messages.map((m) => ({ role: m.role, content: m.content })),
          },
          { signal },
        );

        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta" && event.delta.text) {
            yield { type: "text", text: event.delta.text };
          }
        }

        const final = await stream.finalMessage();
        const reason =
          final.stop_reason === "refusal" ? "refused" : final.stop_reason === "max_tokens" ? "length" : "complete";
        yield { type: "end", reason };
      } catch (err) {
        throw toProviderError(err);
      }
    },
  };
}

function toProviderError(err: unknown): unknown {
  if (err instanceof Anthropic.APIUserAbortError) return err;
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError)
    return new ProviderError("auth", "Provider rejected the API key");
  if (err instanceof Anthropic.RateLimitError) return new ProviderError("rate_limited", "Provider rate limit reached");
  if (err instanceof Anthropic.BadRequestError || err instanceof Anthropic.NotFoundError)
    return new ProviderError("bad_request", `Provider rejected the request (${err.status})`);
  if (err instanceof Anthropic.APIError) {
    return new ProviderError(
      err.status === 529 || err.status === 503 ? "overloaded" : "unavailable",
      `Provider error ${err.status ?? "connection"}`,
    );
  }
  return err;
}
