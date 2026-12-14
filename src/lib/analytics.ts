/**
 * Google Analytics 4 (gtag.js), loaded only in the browser and only when
 * VITE_GA_MEASUREMENT_ID is set at build time. With no ID, every function here
 * is a no-op, so local development and preview builds send nothing. The cookie
 * banner works either way: it only records the visitor's choice.
 *
 * - Page views are sent manually on each route change (see <Analytics>), since
 *   client-side navigation does not reload the page. Automatic page views and
 *   GA4's history-based "enhanced measurement" page views are turned off so a
 *   navigation is never counted twice.
 * - The contact form sends `generate_lead` on a successful submission. No
 *   personal data (name, email, phone, message) is ever sent to Google.
 *
 * Consent (Google Consent Mode v2, basic mode): startConsentMode() runs before
 * the app renders and sets every consent type to denied. gtag.js itself is
 * only requested once the visitor allows analytics in the cookie banner
 * (src/lib/consent.ts); then analytics_storage is granted. Advertising storage,
 * user data and personalisation stay denied: the site has no advertising tags.
 * Withdrawing consent sets analytics_storage back to denied, stops all events
 * and deletes the _ga cookies.
 *
 * A measurement ID is not a secret: it is always visible in the page source of
 * any site that uses GA4. It comes from the environment so it is not hard-coded
 * in the repository and can differ between staging and production.
 */
import { getConsent, subscribeConsent } from "./consent";

type GtagArgs = [command: string, ...params: unknown[]];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: GtagArgs) => void;
  }
}

const rawId = (import.meta.env.VITE_GA_MEASUREMENT_ID ?? "").trim();
/** GA4 measurement IDs look like G-XXXXXXXXXX. Anything else is ignored. */
export const measurementId = /^G-[A-Z0-9]{4,}$/.test(rawId) ? rawId : "";
/** Sends events to GA4 DebugView (Admin > DebugView) while verifying the setup. */
const debug = import.meta.env.VITE_GA_DEBUG === "true";

export const analyticsEnabled = Boolean(measurementId) && (import.meta.env.PROD || debug);

const GTAG_SRC = "https://www.googletagmanager.com/gtag/js";

let started = false;
let loaded = false;
let granted = false;

function gtag(...args: GtagArgs) {
  window.gtag?.(...args);
}

/**
 * Sets the Consent Mode defaults (all denied) and applies any stored choice.
 * Call once, as early as possible in the browser (entry-client.tsx). Does
 * nothing on the server or without a measurement ID.
 */
export function startConsentMode() {
  if (started || !analyticsEnabled || typeof window === "undefined") return;
  started = true;

  window.dataLayer = window.dataLayer ?? [];
  window.gtag =
    window.gtag ??
    function gtag() {
      // gtag.js expects the `arguments` object itself, not an array copy.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };

  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });

  const apply = () => setAnalyticsConsent(getConsent()?.analytics === true);
  apply();
  subscribeConsent(apply);
}

function setAnalyticsConsent(allow: boolean) {
  if (allow === granted) {
    if (!allow) clearAnalyticsCookies(); // e.g. withdrawn in another tab
    return;
  }
  granted = allow;
  gtag("consent", "update", { analytics_storage: allow ? "granted" : "denied" });
  if (allow) loadGtag();
  else clearAnalyticsCookies();
}

/** Injects gtag.js once, after consent. Never adds a second copy of the script. */
function loadGtag() {
  if (loaded) return;
  loaded = true;
  gtag("js", new Date());
  gtag("config", measurementId, {
    send_page_view: false,
    ...(debug ? { debug_mode: true } : {}),
  });
  if (document.querySelector(`script[src^="${GTAG_SRC}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = `${GTAG_SRC}?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

/** Deletes GA4's first-party cookies (_ga and _ga_<stream>) on this host and its parent domains. */
function clearAnalyticsCookies() {
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((n) => n === "_ga" || n.startsWith("_ga_"));
  if (!names.length) return;
  const parts = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join(".")}`);
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

/** True while GA4 is loaded and the visitor allows analytics. */
export function analyticsActive() {
  return loaded && granted;
}

/** Records a page view for the current URL. Query strings are kept (e.g. ?topic=project). */
export function trackPageView(path: string) {
  if (!analyticsActive()) return;
  gtag("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

/** Records a custom event. Never pass personal data in `params`. */
export function trackEvent(name: string, params: Record<string, string | number | boolean> = {}) {
  if (!analyticsActive()) return;
  gtag("event", name, params);
}
