import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SplitReveal } from "@/components/ui/SplitReveal";

/** Splits "Have an Idea? Let's Build It." into its question and its answer. */
function splitTitle(title: string): [string, string | null] {
  const i = title.indexOf("?");
  if (i === -1 || i === title.length - 1) return [title, null];
  return [title.slice(0, i + 1), title.slice(i + 1).trim()];
}

/**
 * Closing call to action shared by most pages (brand document, section 08):
 * navy panel with the message on the left and a desk photo on the right,
 * divided by a curve with a soft orange glow. On narrow screens the photo
 * sits above the text.
 */
export function CtaBand({
  title = "Have an Idea? Let's Build It.",
  body = "Whether you're a small business looking for a website, a company planning an application or an entrepreneur with an idea, we're ready to help you turn it into a digital solution.",
  primary = { label: "Start a project", href: "/contact?topic=project" },
  secondary = { label: "Explore Our Solutions", href: "/services" },
}: {
  title?: string;
  body?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
}) {
  const [question, answer] = splitTitle(title);

  return (
    <section aria-labelledby="cta-title" className="bg-canvas py-12 sm:py-14">
      <Container>
        <div
          data-reveal=""
          className="stage-dark relative isolate overflow-hidden rounded-[1.75rem] bg-navy text-white shadow-[0_30px_60px_-40px_rgb(16_36_58/0.7)] lg:grid lg:min-h-[19rem] lg:grid-cols-12 lg:items-center"
        >
          {/* Photo: on top on narrow screens, right half on wide ones. */}
          <div className="relative h-40 sm:h-52 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[52%]">
            <img
              src="/images/cta-desk-880.webp"
              srcSet="/images/cta-desk-560.webp 560w, /images/cta-desk-880.webp 880w"
              sizes="(min-width: 1024px) 50vw, 100vw"
              alt=""
              width={880}
              height={640}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-[60%_50%]"
            />
            {/* Narrow screens: fade the photo into the navy below it. */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy to-transparent lg:hidden" />

            {/* Wide screens: the navy panel's curved edge, with an orange glow along it. */}
            <svg
              aria-hidden
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-y-0 -left-px hidden h-full w-[42%] overflow-visible lg:block"
            >
              <defs>
                <linearGradient id="cta-edge" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#F06020" stopOpacity="0" />
                  <stop offset="0.35" stopColor="#F06020" stopOpacity="1" />
                  <stop offset="0.75" stopColor="#F06020" stopOpacity="0.85" />
                  <stop offset="1" stopColor="#F06020" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 0 H62 C52 38 30 74 0 100 Z" fill="#10243A" />
              <path
                d="M62 0 C52 38 30 74 0 100"
                fill="none"
                stroke="url(#cta-edge)"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
                style={{ filter: "drop-shadow(0 0 6px rgb(240 96 32 / 0.85)) drop-shadow(0 0 18px rgb(240 96 32 / 0.45))" }}
              />
            </svg>
          </div>

          {/* Message */}
          <div className="relative z-10 px-6 pt-2 pb-9 sm:px-10 sm:pb-10 lg:col-span-7 lg:px-14 lg:py-11 xl:col-span-6">
            <p className="eyebrow flex items-center gap-3 text-white/90">
              <span aria-hidden className="h-1 w-8 shrink-0 rounded-full bg-accent" />
              Let&apos;s create something meaningful together.
            </p>
            <h2 id="cta-title" className="mt-4 text-h2">
              <SplitReveal text={question} />
              {answer && (
                <span className="block text-accent">
                  <SplitReveal text={answer} />
                </span>
              )}
            </h2>
            <p className="mt-4 max-w-xl text-on-navy">{body}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={primary.href} size="lg">
                {primary.label}
              </ButtonLink>
              <ButtonLink href={secondary.href} size="lg" variant="inverse">
                {secondary.label}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
