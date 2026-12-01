import { fileURLToPath, URL } from "node:url";
import { Readable } from "node:stream";
import { existsSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

type Handler = (request: Request) => Promise<Response>;

/** Bridges a Node request to the Web-standard handler used by the Vercel function. */
async function runHandler(handler: Handler, req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const request = new Request(url, {
    method: req.method,
    headers,
    body: hasBody ? (Readable.toWeb(req) as ReadableStream) : undefined,
    // @ts-expect-error Node's fetch needs duplex for streamed bodies
    duplex: "half",
  });
  const response = await handler(request);
  res.statusCode = response.status;
  response.headers.forEach((v, k) => res.setHeader(k, v));
  if (!response.body) return res.end();
  // Stream the body (the chat endpoint sends its answer in chunks), and stop
  // the handler when the browser disconnects.
  const reader = response.body.getReader();
  res.on("close", () => void reader.cancel().catch(() => {}));
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
  } finally {
    res.end();
  }
}

/** Server-only variables copied from .env files into process.env for the API handlers. */
const SERVER_ENV = [
  "CONTACT_WEBHOOK_URL",
  "AI_PROVIDER",
  "AI_MODEL",
  "AI_EFFORT",
  "AI_MAX_TOKENS",
  "ANTHROPIC_API_KEY",
  "CHAT_RATE_PER_MINUTE",
  "CHAT_RATE_PER_HOUR",
  "CHAT_ALLOWED_ORIGINS",
  "CHAT_LOG_USAGE",
];

/**
 * Serves POST /api/contact and POST /api/chat locally so `npm run dev` and
 * `npm run preview` behave like the Vercel deployment. Server env vars
 * (SERVER_ENV) come from .env files via loadEnv and are never exposed to
 * client code, because only VITE_-prefixed variables are bundled.
 */
function apiRoutes(): Plugin {
  const mount = (path: string, load: () => Promise<Handler>) => (server: { middlewares: ViteDevServer["middlewares"] }) => {
    server.middlewares.use(path, (req, res, next) => {
      load()
        .then((handler) => runHandler(handler, req, res))
        .catch(next);
    });
  };
  let dev: ViteDevServer;
  return {
    name: "nalimat-api",
    config(_, { mode }) {
      const env = loadEnv(mode, process.cwd(), "");
      for (const name of SERVER_ENV) if (env[name] && !process.env[name]) process.env[name] = env[name];
    },
    configureServer(server) {
      dev = server;
      mount("/api/contact", async () => (await dev.ssrLoadModule("/server/contact.ts")).handleContactRequest as Handler)(server);
      mount("/api/chat", async () => (await dev.ssrLoadModule("/server/chat.ts")).handleChatRequest as Handler)(server);
    },
    configurePreviewServer(server) {
      // Like Vercel: a page URL with no prerendered file gets dist/404.html with status 404
      // (instead of Vite's default SPA fallback to the homepage).
      const dist = fileURLToPath(new URL("./dist", import.meta.url));
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://x");
        const path = decodeURIComponent(url.pathname);
        if (req.method !== "GET" || path.startsWith("/api/") || /\.[a-z0-9]+$/i.test(path)) return next();
        // trailingSlash: false (Vercel) and the Next.js default: /about/ -> 308 /about
        if (path.length > 1 && path.endsWith("/")) {
          res.statusCode = 308;
          res.setHeader("Location", path.replace(/\/+$/, "") + url.search);
          return res.end();
        }
        if (path === "/") return next();
        // cleanUrls (Vercel): /about is served from dist/about.html
        if (existsSync(`${dist}${path}.html`)) {
          req.url = `${path}.html${url.search}`;
          return next();
        }
        res.statusCode = 404;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(readFileSync(`${dist}/404.html`));
      });
      // The SSR bundle re-exports the handlers (see src/entry-server.tsx).
      const ssr = () => import(/* @vite-ignore */ new URL("./dist-ssr/entry-server.js", import.meta.url).href);
      mount("/api/contact", async () => (await ssr()).handleContactRequest as Handler)(server);
      mount("/api/chat", async () => (await ssr()).handleChatRequest as Handler)(server);
    },
  };
}

/**
 * Google Search Console HTML-tag verification. Set GOOGLE_SITE_VERIFICATION to
 * the `content` value of the tag Search Console gives you (not the whole tag).
 * It is read at build time from the environment (or a local .env file), so the
 * token is never committed to the repository. Leave it empty when the site is
 * verified with a DNS TXT record instead (recommended: a Domain property).
 */
function siteVerification(): Plugin {
  let token = "";
  return {
    name: "nalimat-site-verification",
    config(_, { mode }) {
      const env = loadEnv(mode, process.cwd(), "");
      token = (process.env.GOOGLE_SITE_VERIFICATION ?? env.GOOGLE_SITE_VERIFICATION ?? "").trim();
      if (token && !/^[A-Za-z0-9_-]{10,100}$/.test(token)) {
        throw new Error("GOOGLE_SITE_VERIFICATION must be only the content value of the Search Console meta tag.");
      }
    },
    transformIndexHtml(html) {
      const tag = token ? `<meta name="google-site-verification" content="${token}" />` : "";
      return html.replace("<!--site-verification-->", tag);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiRoutes(), siteVerification()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
