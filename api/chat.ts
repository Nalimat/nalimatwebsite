/**
 * Vercel Function: POST /api/chat (Nali, the AI assistant). Streams the answer as
 * newline-delimited JSON. Provider keys (ANTHROPIC_API_KEY) are read here,
 * server-side only. See server/chat.ts.
 */
import { handleChatRequest } from "../server/chat";

export function POST(request: Request) {
  return handleChatRequest(request);
}
