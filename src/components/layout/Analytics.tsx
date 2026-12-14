import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import { trackEvent, trackPageView } from "@/lib/analytics";
import { getConsent, subscribeConsent } from "@/lib/consent";
import { CookieConsent } from "./CookieConsent";

/**
 * Sends a GA4 page view on first load and after every client-side navigation,
 * while the visitor allows analytics (and only if GA4 is configured: without
 * an ID the track functions do nothing). Also renders the cookie banner and
 * preferences panel. Runs after React commits, so document.title is already
 * the new page's title.
 */
export function Analytics() {
  const { pathname, search } = useLocation();
  const allowed = useSyncExternalStore(
    subscribeConsent,
    () => getConsent()?.analytics === true,
    () => false,
  );

  useEffect(() => {
    if (allowed) trackPageView(pathname + search);
  }, [allowed, pathname, search]);

  // Key events from links anywhere on the site (one delegated listener):
  // "Start a project" buttons, phone links and WhatsApp links.
  useEffect(() => {
    if (!allowed) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      const href = a?.getAttribute("href") ?? "";
      if (!href) return;
      if (href.startsWith("/contact?topic=project")) trackEvent("start_project_click", { page_path: pathname });
      else if (href.startsWith("tel:")) trackEvent("phone_click", { page_path: pathname });
      else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href))
        trackEvent("whatsapp_click", { page_path: pathname });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [allowed, pathname]);

  return <CookieConsent />;
}
