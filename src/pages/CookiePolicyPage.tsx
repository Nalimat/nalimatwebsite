import { PageHeader } from "@/components/sections/PageHeader";
import { LegalArticle } from "@/components/sections/LegalArticle";
import { AppLink as Link } from "@/components/ui/AppLink";
import { buttonStyles } from "@/components/ui/Button";
import { CONSENT_KEY, CONSENT_MAX_AGE_DAYS, openCookieSettings } from "@/lib/consent";
import { pageMetadata } from "@/lib/seo";
import { Seo } from "@/components/layout/Seo";

const metadata = pageMetadata({
  title: "Cookie Policy",
  description:
    "The cookies and browser storage the NALIMAT Technology website uses, what each one is for, how long it lasts and how to change your choice.",
  path: "/cookies",
  crumb: "Cookie Policy",
});

type Row = { name: string; category: string; purpose: string; duration: string };

// Keep in step with src/lib/consent.ts and src/lib/analytics.ts.
const rows: Row[] = [
  {
    name: CONSENT_KEY,
    category: "Necessary",
    purpose:
      "Remembers your cookie choices and when you made them. Kept in your browser's local storage and never sent to us.",
    duration: `${Math.round(CONSENT_MAX_AGE_DAYS / 30.4)} months`,
  },
  {
    name: "_ga",
    category: "Analytics (only if you allow it)",
    purpose: "Google Analytics: tells visits from different browsers apart, so visitors are not counted twice.",
    duration: "2 years",
  },
  {
    name: "_ga_<ID>",
    category: "Analytics (only if you allow it)",
    purpose: "Google Analytics: keeps track of the current visit (session).",
    duration: "2 years",
  },
];

export default function CookiePolicyPage() {
  return (
    <>
      <Seo {...metadata} />
      <PageHeader
        eyebrow="Legal"
        title="Cookie Policy"
        intro="Which cookies this website uses, what they do, and how to change your choice."
      />
      <LegalArticle updated="3 December 2026">
        <p>
          Cookies are small files a website stores in your browser. Similar browser storage, such as local storage,
          works the same way, and this policy covers both. We keep them to a minimum: only what the site needs, plus
          analytics if you allow it.
        </p>

        <h2>Cookies we use</h2>
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-[0.9375rem] leading-relaxed">
            <thead>
              <tr className="border-b-2 border-navy">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Name
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Category
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Purpose
                </th>
                <th scope="col" className="py-3 font-semibold">
                  Duration
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-b border-line align-top">
                  <td className="py-3 pr-4 font-mono text-sm whitespace-nowrap">{r.name}</td>
                  <td className="py-3 pr-4">{r.category}</td>
                  <td className="py-3 pr-4 text-muted">{r.purpose}</td>
                  <td className="py-3 whitespace-nowrap">{r.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>Necessary</h2>
        <p>
          These are needed for the website to work and are always active. The only one is the record of your cookie
          choice, so we don&rsquo;t ask you again on every page.
        </p>

        <h2>Analytics</h2>
        <p>
          Google Analytics shows us which pages are visited and how the site is used, so we can improve it. It is off
          until you allow it: before that, the Google Analytics script is not loaded and no analytics cookies are set.
          If you later withdraw your consent, we stop analytics and delete these cookies. Google explains how it uses
          this information in{" "}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
            How Google uses information from sites that use its services
          </a>
          .
        </p>

        <h2>Marketing</h2>
        <p>We do not use marketing or advertising cookies.</p>

        <h2>Changing your choice</h2>
        <p>
          You can change your choice at any time, here or with &ldquo;Cookie settings&rdquo; at the bottom of every
          page. You can also delete cookies in your browser&rsquo;s settings. We ask again after{" "}
          {Math.round(CONSENT_MAX_AGE_DAYS / 30.4)} months, or sooner if the cookies we use change.
        </p>
        <p>
          <button type="button" onClick={openCookieSettings} className={buttonStyles("secondary")}>
            Open cookie settings
          </button>
        </p>
        <p>
          For more on how we handle information, see our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </LegalArticle>
    </>
  );
}
