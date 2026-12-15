import { AppLink as Link } from "@/components/ui/AppLink";
import { contactDetails, footerNav, site } from "@/content/site";
import { services } from "@/content/services";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { openCookieSettings } from "@/lib/consent";
import { FooterWordmark } from "./FooterWordmark";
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

      {/* Brand statement, over two slowly drifting colour glows */}
      <div className="relative isolate">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="aurora-a absolute -top-24 right-[-6%] h-[26rem] w-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(240_96_32/0.32),transparent)] blur-2xl" />
          <div className="aurora-b absolute -top-16 left-[-8%] h-[24rem] w-[38rem] rounded-full bg-[radial-gradient(closest-side,rgb(60_116_176/0.35),transparent)] blur-2xl" />
        </div>
        <Container className="flex flex-col gap-8 pt-16 pb-12 lg:flex-row lg:items-end lg:justify-between lg:pt-24 lg:pb-16">
          <p className="max-w-3xl text-h2 text-white">
            <Tagline text={site.tagline} />
          </p>
          <ButtonLink
            href="/contact?topic=project"
            size="lg"
            className="self-start shadow-[0_14px_40px_-12px_rgb(240_96_32/0.7)] lg:self-auto"
          >
            Start a project
          </ButtonLink>
        </Container>
        <Container>
          <div aria-hidden className="beam-line" />
        </Container>
      </div>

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

      {/* Oversized company name closing the page; rises into place as the page ends. */}
      <Container className="pt-2 pb-24 sm:pb-28">
        <FooterWordmark />
      </Container>
    </footer>
  );
}

/** The tagline with its key word ("simplifies") picked out in an orange gradient. */
function Tagline({ text }: { text: string }) {
  const match = /\bsimplifies\b/i.exec(text);
  if (!match) return <>{text}</>;
  const i = match.index;
  return (
    <>
      {text.slice(0, i)}
      <span className="bg-gradient-to-r from-accent to-[#f6a06a] bg-clip-text text-transparent">{match[0]}</span>
      {text.slice(i + match[0].length)}
    </>
  );
}

/** Year is resolved when the page is prerendered and again in the browser. */
function CopyrightYear() {
  return <>{new Date().getFullYear()}</>;
}
