/**
 * Cookie consent: the visitor's choice per category, kept in localStorage.
 *
 * Categories match what the site actually uses:
 * - necessary: always on. Only this consent record itself.
 * - analytics: Google Analytics 4, off until the visitor allows it.
 * There are no marketing or advertising cookies, so there is no category for
 * them. Add one here (and in the banner) only if such a tag is ever added.
 *
 * A stored choice is asked again after CONSENT_MAX_AGE_DAYS, or when
 * CONSENT_VERSION changes (bump it when the cookies in use change).
 * Closing the banner stores nothing: the visitor is asked again next visit.
 */

export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE_DAYS = 365;
/** localStorage key; also listed on the Cookie Policy page. */
export const CONSENT_KEY = "nalimat-cookie-consent";
/** Earlier analytics-only choice ("granted" | "denied"), migrated on first read. */
const LEGACY_KEY = "nalimat-analytics-consent";

export type ConsentRecord = {
  version: number;
  necessary: true;
  analytics: boolean;
  /** ISO 8601 time the choice was made. */
  updatedAt: string;
};

const listeners = new Set<() => void>();
let cache: ConsentRecord | null | undefined;
const notify = () => listeners.forEach((l) => l());

function isValid(v: unknown): v is ConsentRecord {
  if (!v || typeof v !== "object") return false;
  const r = v as Partial<ConsentRecord>;
  const at = Date.parse(r.updatedAt ?? "");
  return (
    r.version === CONSENT_VERSION &&
    r.necessary === true &&
    typeof r.analytics === "boolean" &&
    Number.isFinite(at) &&
    Date.now() - at < CONSENT_MAX_AGE_DAYS * 86_400_000
  );
}

function write(record: ConsentRecord) {
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    // Private mode or storage disabled: the choice lasts for this page view.
  }
}

function read(): ConsentRecord | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValid(parsed)) return parsed;
      window.localStorage.removeItem(CONSENT_KEY); // expired or outdated: ask again
      return null;
    }
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy === "granted" || legacy === "denied") {
      window.localStorage.removeItem(LEGACY_KEY);
      const migrated: ConsentRecord = {
        version: CONSENT_VERSION,
        necessary: true,
        analytics: legacy === "granted",
        updatedAt: new Date().toISOString(),
      };
      write(migrated);
      return migrated;
    }
  } catch {
    // Unreadable value or storage disabled: treat as no choice yet.
  }
  return null;
}

/** The stored choice, or null if the visitor has not chosen (always null on the server). */
export function getConsent(): ConsentRecord | null {
  if (typeof window === "undefined") return null;
  if (cache === undefined) cache = read();
  return cache;
}

/** For useSyncExternalStore and the analytics loader. */
export function subscribeConsent(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Saves the visitor's choice with the current time. */
export function saveConsent(choice: { analytics: boolean }) {
  cache = {
    version: CONSENT_VERSION,
    necessary: true,
    analytics: choice.analytics,
    updatedAt: new Date().toISOString(),
  };
  write(cache);
  notify();
}

/* Preferences panel: opened from the banner or the footer's "Cookie settings". */

const panelListeners = new Set<() => void>();
let panelOpen = false;

function setPanel(open: boolean) {
  if (panelOpen === open) return;
  panelOpen = open;
  panelListeners.forEach((l) => l());
}

export const openCookieSettings = () => setPanel(true);
export const closeCookieSettings = () => setPanel(false);
export const isCookieSettingsOpen = () => panelOpen;
export function subscribeCookieSettings(listener: () => void) {
  panelListeners.add(listener);
  return () => {
    panelListeners.delete(listener);
  };
}
