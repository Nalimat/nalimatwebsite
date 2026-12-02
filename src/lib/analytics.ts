/**
 * Google Analytics 4 (gtag.js), loaded only in the browser and only when
 * VITE_GA_MEASUREMENT_ID is set at build time. With no ID, every function here
 * is a no-op, so local development and preview builds send nothing.
 *
 * - Page views are sent manually on each route change (see <Analytics>), since
 *   client-side navigation does not reload the page. Automatic page views and
 *   GA4's history-based "enhanced measurement" page views are turned off so a
 *   navigation is never counted twice.
 * - The contact form sends `generate_lead` on a successful submission. No
 *   personal data (name, email, phone, message) is ever sent to Google.
 *
 * Consent (Google Consent Mode v2, basic): nothing loads and nothing is sent
 * until the visitor accepts in the consent banner. The choice is kept in
 * localStorage and can be changed from the footer ("Cookie settings").
 * gtag.js starts with every consent type denied, then grants only
 * analytics_storage; advertising storage and signals stay denied.
 *
 * A measurement ID is not a secret: it is always visible in the page source of
 * any site that uses GA4. It comes from the environment so it is not hard-coded
 * in the repository and can differ between staging and production.
 */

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

let initialized = false;

/* ---------------------------------------------------------------- */
/* Consent                                                          */
/* ---------------------------------------------------------------- */

export type ConsentChoice = "granted" | "denied";
const CONSENT_KEY = "nalimat-analytics-consent";
const consentListeners = new Set<() => void>();
let consentCache: ConsentChoice | null | undefined;

function readConsent(): ConsentChoice | null {
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

/** The visitor's stored choice, or null if they have not chosen yet (always null on the server). */
export function getConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  if (consentCache === undefined) consentCache = readConsent();
  return consentCache;
}

/** For useSyncExternalStore. */
export function subscribeConsent(listener: () => void) {
  consentListeners.add(listener);
  return () => consentListeners.delete(listener);
}

/** Stores the visitor's choice; accepting starts analytics, declining stops it. */
export function setConsent(choice: ConsentChoice) {
  consentCache = choice;
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // Private mode or storage disabled: the choice lasts for this page view.
  }
  if (initialized) {
    gtag("consent", "update", { analytics_storage: choice });
  } else if (choice === "granted") {
    initAnalytics();
  }
  consentListeners.forEach((l) => l());
}

/** Clears the stored choice so the banner asks again (footer "Cookie settings"). */
export function resetConsent() {
  consentCache = null;
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Ignore: nothing stored.
  }
  consentListeners.forEach((l) => l());
}

/** True once gtag.js has been set up, i.e. analytics is enabled and consent was given. */
export function analyticsActive() {
  return initialized;
}

function gtag(...args: GtagArgs) {
  window.gtag?.(...args);
}

/**
 * Injects gtag.js once, only after the visitor has accepted. Safe to call
 * repeatedly; does nothing on the server.
 */
export function initAnalytics() {
  if (!analyticsEnabled || initialized || typeof window === "undefined") return;
  if (getConsent() !== "granted") return;
  initialized = true;

  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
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
  gtag("consent", "update", { analytics_storage: "granted" });
  gtag("js", new Date());
  gtag("config", measurementId, {
    send_page_view: false,
    ...(debug ? { debug_mode: true } : {}),
  });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

/** Records a page view for the current URL. Query strings are kept (e.g. ?topic=project). */
export function trackPageView(path: string) {
  if (!initialized) return;
  gtag("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

/** Records a custom event. Never pass personal data in `params`. */
export function trackEvent(name: string, params: Record<string, string | number | boolean> = {}) {
  if (!initialized) return;
  gtag("event", name, params);
}
