import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Cookie, X } from "lucide-react";
import { AppLink as Link } from "@/components/ui/AppLink";
import { buttonStyles } from "@/components/ui/Button";
import {
  type ConsentRecord,
  closeCookieSettings,
  getConsent,
  isCookieSettingsOpen,
  openCookieSettings,
  saveConsent,
  subscribeConsent,
  subscribeCookieSettings,
} from "@/lib/consent";
import { cn } from "@/lib/cn";

// "unknown" in the prerendered HTML and during hydration, so the banner never
// flashes for visitors who already chose; the stored choice is read after that.
const useConsent = () =>
  useSyncExternalStore<ConsentRecord | null | "unknown">(subscribeConsent, getConsent, () => "unknown");
const usePanelOpen = () => useSyncExternalStore(subscribeCookieSettings, isCookieSettingsOpen, () => false);

const linkClass = "font-medium text-navy underline decoration-navy/30 underline-offset-3 hover:decoration-accent";

/**
 * Cookie banner (first visit, until the visitor chooses) and the preferences
 * panel (from the banner or the footer's "Cookie settings").
 *
 * The banner is not a modal: the page stays usable. Closing it stores nothing,
 * so non-essential cookies stay off and the visitor is asked again on the next
 * visit. On small screens it sits above the Nalimat AI button; from 768px it
 * sits bottom-left, clear of the button on the right.
 */
export function CookieConsent() {
  const consent = useConsent();
  const panelOpen = usePanelOpen();
  const [dismissed, setDismissed] = useState(false);

  if (consent === "unknown") return null;
  return (
    <>
      {consent === null && !dismissed && <Banner onClose={() => setDismissed(true)} />}
      {panelOpen && <Preferences analytics={consent?.analytics ?? false} />}
    </>
  );
}

function Banner({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="consent-in fixed inset-x-3 bottom-[5.5rem] z-[45] rounded-[1.25rem] border border-line bg-surface p-5 text-navy shadow-[0_24px_60px_-24px_rgb(16_36_58/0.5)] sm:p-6 md:inset-x-auto md:bottom-6 md:left-6 md:w-[26.5rem]"
    >
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-accent-ink"
        >
          <Cookie size={20} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="pt-2 text-[1.0625rem] leading-tight font-semibold tracking-tight">
            We value your privacy
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close. Non-essential cookies stay off."
          title="Close (non-essential cookies stay off)"
          className="-mt-1.5 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-navy/5 hover:text-navy"
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
        We use cookies to improve your browsing experience, understand website usage and improve our services.
      </p>
      <p className="mt-2 text-sm text-muted">
        Read our{" "}
        <Link href="/privacy" className={linkClass}>
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/cookies" className={linkClass}>
          Cookie Policy
        </Link>
        .
      </p>

      <div className="mt-5 grid gap-2.5 min-[420px]:grid-cols-2">
        <button
          type="button"
          onClick={() => saveConsent({ analytics: true })}
          className={buttonStyles("primary", "md", "h-11 px-3 text-sm")}
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={() => saveConsent({ analytics: false })}
          className={buttonStyles("secondary", "md", "h-11 px-3 text-sm")}
        >
          Reject Non-Essential
        </button>
        <button
          type="button"
          onClick={openCookieSettings}
          className="inline-flex min-h-11 min-[420px]:col-span-2 items-center justify-center rounded-control text-sm font-medium text-navy underline decoration-navy/30 underline-offset-4 transition-colors hover:bg-navy/5 hover:decoration-accent"
        >
          Customize Preferences
        </button>
      </div>
    </section>
  );
}

/**
 * Modal preferences panel (native <dialog>: focus stays inside, Esc closes,
 * focus returns to the button that opened it). Closing without saving keeps
 * the previous choice.
 */
function Preferences({ analytics: initial }: { analytics: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [analytics, setAnalytics] = useState(initial);
  const titleId = useId();
  // The control that opened the panel (read before it opens), to return focus to.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // Not dialog.close(): that fires `close` and would shut the panel again.
    // Unmounting removes it from the top layer; then focus goes back.
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);

  const save = (allow: boolean) => {
    saveConsent({ analytics: allow });
    closeCookieSettings();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={closeCookieSettings}
      onClick={(e) => {
        // A click on the backdrop (the dialog element itself) closes it.
        if (e.target === e.currentTarget) closeCookieSettings();
      }}
      className="consent-in m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-[1.5rem] border border-line bg-surface p-0 text-navy shadow-[0_32px_80px_-24px_rgb(16_36_58/0.6)] backdrop:bg-navy/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-accent-ink">Cookie settings</p>
            <h2 id={titleId} className="mt-2 text-[1.5rem] leading-tight font-semibold tracking-tight">
              Your cookie preferences
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCookieSettings}
            aria-label="Close without saving"
            className="-mt-1.5 -mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-navy/5 hover:text-navy"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
          Choose which cookies we may use. You can change this at any time from &ldquo;Cookie settings&rdquo; at the
          bottom of every page. See our{" "}
          <Link href="/cookies" className={linkClass} onClick={closeCookieSettings}>
            Cookie Policy
          </Link>{" "}
          for details.
        </p>

        <ul className="mt-6 divide-y divide-line rounded-[1.1rem] border border-line">
          <Category
            title="Necessary"
            description="Required for the website to work. They remember your cookie choice and cannot be turned off."
          >
            <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold whitespace-nowrap text-accent-ink">
              Always active
            </span>
          </Category>
          <Category
            title="Analytics"
            description="Google Analytics helps us understand which pages are visited and how the website is used, so we can improve it. Off unless you turn it on."
          >
            {(ids) => <Switch checked={analytics} onChange={setAnalytics} {...ids} />}
          </Category>
        </ul>
        <p className="mt-3 text-sm text-muted">We do not use marketing or advertising cookies.</p>

        <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => save(false)} className={buttonStyles("secondary", "md", "sm:mr-auto")}>
            Reject Non-Essential
          </button>
          <button type="button" onClick={() => save(true)} className={buttonStyles("secondary")}>
            Accept All
          </button>
          <button type="button" onClick={() => save(analytics)} className={buttonStyles("primary")}>
            Save Preferences
          </button>
        </div>
      </div>
    </dialog>
  );
}

type ControlIds = { labelledBy: string; describedBy: string };

function Category({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode | ((ids: ControlIds) => React.ReactNode);
}) {
  const id = useId();
  const ids = { labelledBy: `${id}-t`, describedBy: `${id}-d` };
  return (
    <li className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <h3 id={ids.labelledBy} className="text-base font-semibold">
          {title}
        </h3>
        {typeof children === "function" ? children(ids) : children}
      </div>
      <p id={ids.describedBy} className="mt-1.5 text-sm leading-relaxed text-muted sm:pr-16">
        {description}
      </p>
    </li>
  );
}

function Switch({
  checked,
  onChange,
  labelledBy,
  describedBy,
}: { checked: boolean; onChange: (v: boolean) => void } & ControlIds) {
  return (
    <span className="relative inline-flex shrink-0 items-center">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
      />
      <span
        aria-hidden
        className={cn(
          "h-7 w-12 rounded-full transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-strong motion-reduce:transition-none",
          checked ? "bg-accent-strong" : "bg-navy/20",
        )}
      />
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgb(16_36_58/0.35)] transition-transform duration-200 motion-reduce:transition-none",
          checked && "translate-x-5",
        )}
      />
    </span>
  );
}
