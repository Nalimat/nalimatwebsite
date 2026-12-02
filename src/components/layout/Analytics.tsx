import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import {
  analyticsEnabled,
  getConsent,
  initAnalytics,
  setConsent,
  subscribeConsent,
  trackEvent,
  trackPageView,
} from "@/lib/analytics";

// "unknown" in the prerendered HTML and during hydration, so the banner never
// flashes for visitors who already chose; the stored choice is read after that.
const useConsent = () => useSyncExternalStore(subscribeConsent, getConsent, () => "unknown" as const);

/**
 * Sends a GA4 page view on first load and after every client-side navigation,
 * once the visitor has accepted analytics (and only if GA4 is configured).
 * Also shows the consent banner until the visitor chooses. Runs after React
 * commits, so document.title is already the new page's title.
 */
export function Analytics() {
  const { pathname, search } = useLocation();
  const consent = useConsent();

  useEffect(() => {
    if (consent !== "granted") return;
    initAnalytics();
    trackPageView(pathname + search);
  }, [consent, pathname, search]);

  // Key events from links anywhere on the site (one delegated listener):
  // "Start a project" buttons, phone links and WhatsApp links.
  useEffect(() => {
    if (consent !== "granted") return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      const href = a?.getAttribute("href") ?? "";
      if (!href) return;
      if (href.startsWith("/contact?topic=project")) trackEvent("start_project_click", { page_path: pathname });
      else if (href.startsWith("tel:")) trackEvent("phone_click", { page_path: pathname });
      else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) trackEvent("whatsapp_click", { page_path: pathname });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [consent, pathname]);

  if (!analyticsEnabled || consent !== null) return null;
  return <ConsentBanner />;
}

/**
 * Bottom-left card asking before any analytics loads. Bottom-left keeps clear
 * of the chat button on the right. Not a modal: the page stays usable.
 */
function ConsentBanner() {
  return (
    <section
      aria-label="Analytics consent"
      className="fixed inset-x-3 bottom-3 z-[45] rounded-[1rem] border border-line bg-surface p-5 text-navy shadow-[0_18px_50px_-20px_rgb(16_36_58/0.45)] sm:right-auto sm:left-6 sm:bottom-6 sm:max-w-sm"
    >
      <p className="text-[0.9375rem] leading-relaxed">
        May we use Google Analytics to see how visitors use this site? It sets cookies and only loads if you agree. We
        never send your name, email or messages.
      </p>
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => setConsent("granted")}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control bg-navy px-4 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-navy-800"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => setConsent("denied")}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control border border-line px-4 text-[0.9375rem] font-semibold transition-colors hover:border-navy/40"
        >
          Decline
        </button>
      </div>
    </section>
  );
}
