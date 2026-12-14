import { AppLink as Link } from "@/components/ui/AppLink";
import { contactDetails, footerNav, site } from "@/content/site";
import { services } from "@/content/services";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { openCookieSettings } from "@/lib/consent";
import { Logo } from "./Logo";

const socialLabels: Record<keyof typeof site.social, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  x: "X",
};

// The ::before extends the tap area to 44px tall on touch screens without
// changing the layout; the ::after is the hover underline.
const linkClass =
  "relative inline-block before:absolute before:-inset-x-1 before:-inset-y-2.5 sm:before:hidden transition-colors hover:text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-300 hover:after:scale-x-100 motion-reduce:after:transition-none";

export function Footer() {
  const socials = (Object.keys(site.social) as Array<keyof typeof site.social>).filter((k) => site.social[k]);

  return (
    <footer className="stage-dark relative isolate overflow-hidden bg-navy text-on-navy">
      <div
        aria-hidden
        className="grid-lines pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
      />

      {/* Brand statement */}
      <Container className="flex flex-col gap-8 border-b border-white/10 pt-16 pb-12 lg:flex-row lg:items-end lg:justify-between lg:pt-20">
        <p className="max-w-2xl text-h2 text-white">{site.tagline}</p>
        <ButtonLink href="/contact?topic=project" size="lg" className="self-start lg:self-auto">
          Start a project
        </ButtonLink>
      </Container>

      <Container className="grid gap-12 py-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo tone="light" />
          <p className="mt-5 max-w-xs text-[0.9375rem]">{site.description}</p>
          {contactDetails.email && (
            <address className="mt-6 text-[0.9375rem] not-italic">
              <a href={`mailto:${contactDetails.email}`} className={`${linkClass} text-white hover:text-accent`}>
                {contactDetails.email}
              </a>
            </address>
          )}
        </div>

        <nav aria-label="Footer" className="grid gap-10 sm:grid-cols-3 lg:col-span-7 lg:col-start-6">
          {footerNav.map((group) => (
            <div key={group.title}>
              <p className="eyebrow text-white">{group.title}</p>
              <ul className="mt-5 space-y-3 text-[0.9375rem]">
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={linkClass}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="eyebrow text-white">Services</p>
            <ul className="mt-5 space-y-3 text-[0.9375rem]">
              {services.slice(0, 5).map((s) => (
                <li key={s.slug}>
                  <Link href={`/services#${s.slug}`} className={linkClass}>
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <p>
              © <CopyrightYear /> {site.name}. All rights reserved.
            </p>
            <Link href="/privacy" className={linkClass}>
              Privacy policy
            </Link>
            <Link href="/cookies" className={linkClass}>
              Cookie policy
            </Link>
            <button type="button" onClick={openCookieSettings} className={linkClass}>
              Cookie settings
            </button>
          </div>
          {socials.length > 0 && (
            <ul className="flex gap-5">
              {socials.map((k) => (
                <li key={k}>
                  <a href={site.social[k]} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {socialLabels[k]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </div>

      {/* Oversized company name closing the page (decorative: the name is already in the footer). */}
      <Container className="pointer-events-none pt-2 pb-24 select-none sm:pb-28">
        <svg aria-hidden="true" viewBox="0 0 1000 158" className="footer-wordmark block h-auto w-full">
          <defs>
            <linearGradient id="footer-wordmark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="0.85" stopColor="#ffffff" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          <text
            x="0"
            y="150"
            textLength="944"
            lengthAdjust="spacingAndGlyphs"
            fontSize="204"
            fontWeight="700"
            letterSpacing="-6"
            fill="url(#footer-wordmark-fill)"
          >
            NALIMAT
          </text>
          <rect x="962" y="112" width="38" height="38" rx="7" fill="#F06020" />
        </svg>
      </Container>
    </footer>
  );
}

/** Year is resolved when the page is prerendered and again in the browser. */
function CopyrightYear() {
  return <>{new Date().getFullYear()}</>;
}
