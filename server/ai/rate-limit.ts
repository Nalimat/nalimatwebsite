/**
 * Per-visitor rate limiting for /api/chat (fixed windows, in memory).
 *
 * On Vercel each function instance keeps its own counters, so this limits
 * bursts from one visitor rather than giving an exact global count. For a
 * hard global cap, also set a monthly spend limit on the AI provider account.
 * Only a hash of the IP address is held, in memory, for at most an hour.
 *
 * Configure with CHAT_RATE_PER_MINUTE (default 8) and CHAT_RATE_PER_HOUR
 * (default 60).
 */
import { createHash } from "node:crypto";

type Window = { start: number; count: number };
type Entry = { minute: Window; hour: Window; active: number };

const entries = new Map<string, Entry>();
const MAX_CONCURRENT = 2;
let lastSweep = Date.now();

function limit(name: string, fallback: number) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/** Client IP from the platform's proxy headers (Vercel sets x-forwarded-for). */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, e] of entries) if (now - e.hour.start > 3_600_000 && e.active === 0) entries.delete(key);
}

export type RateResult = { ok: true; release: () => void } | { ok: false; retryAfter: number };

/** Counts one request. Call `release()` when the answer finishes. */
export function takeChatSlot(key: string, now = Date.now()): RateResult {
  sweep(now);
  const perMinute = limit("CHAT_RATE_PER_MINUTE", 8);
  const perHour = limit("CHAT_RATE_PER_HOUR", 60);

  let e = entries.get(key);
  if (!e) {
    e = { minute: { start: now, count: 0 }, hour: { start: now, count: 0 }, active: 0 };
    entries.set(key, e);
  }
  if (now - e.minute.start >= 60_000) e.minute = { start: now, count: 0 };
  if (now - e.hour.start >= 3_600_000) e.hour = { start: now, count: 0 };

  if (e.active >= MAX_CONCURRENT) return { ok: false, retryAfter: 5 };
  if (e.minute.count >= perMinute) return { ok: false, retryAfter: Math.ceil((e.minute.start + 60_000 - now) / 1000) };
  if (e.hour.count >= perHour) return { ok: false, retryAfter: Math.ceil((e.hour.start + 3_600_000 - now) / 1000) };

  e.minute.count++;
  e.hour.count++;
  e.active++;
  const entry = e;
  let released = false;
  return {
    ok: true,
    release: () => {
      if (released) return;
      released = true;
      entry.active = Math.max(0, entry.active - 1);
    },
  };
}
