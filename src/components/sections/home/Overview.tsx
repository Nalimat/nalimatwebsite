import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Layers, Laptop, type LucideIcon } from "lucide-react";
import { AppLink as Link } from "@/components/ui/AppLink";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, useGSAP);

const LINES = [["Rooted", "in", "Tamil."], ["Built", "for", "Business."]];
const ACCENT_WORD = "Business.";

const overviewLinks: { title: string; body: string; href: string; icon: LucideIcon }[] = [
  {
    title: "Products",
    body: "Our own digital products: Invoicy, a quotation and invoice management application, and Studata, a student monitoring platform.",
    href: "/products",
    icon: Layers,
  },
  {
    title: "Services",
    body: "Websites, mobile applications, business software and UI/UX & product design for businesses, shops, startups and institutions.",
    href: "/services",
    icon: Laptop,
  },
];

// The temple photograph is cut on a slant, like a doorway opening onto the page.
const PHOTO_CLIP = "polygon(49.4% 0%, 98.3% 0%, 51.5% 100%, 0% 100%)";
// Tighter cut for the stand-alone phone layout, where no line or card covers the edges.
const PHOTO_CLIP_MOBILE = "polygon(51% 0%, 93% 0%, 46.5% 100%, 4.5% 100%)";
const PHOTO_CLIP_CLOSED = "polygon(98.3% 0%, 98.3% 0%, 51.5% 100%, 51.5% 100%)";

/**
 * Homepage overview, a short About block: "Rooted in Tamil. Built for
 * Business." Text with one link to the About page on the left, a slanted
 * temple photograph in the middle (wide screens), Products and Services cards
 * on the right (wide screens only; phones reach both sections right below),
 * with kolam and gopuram line art in the corners.
 *
 * GSAP: the headline rises word by word and an orange stroke draws under
 * "Business."; the photo opens from its right edge while the orange line traces
 * its left edge; the cards slide in; then the photo drifts slightly with scroll.
 * Reduced motion and the prerendered HTML show everything in place.
 */
export function Overview() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        const ease = "power4.out";

        const intro = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: "top 75%", once: true },
        });
        intro
          .from(q("[data-eyebrow]"), { autoAlpha: 0, x: -20, duration: 0.6, ease })
          .from(q("[data-word]"), { yPercent: 115, rotate: 4, duration: 1, stagger: 0.07, ease }, 0.1)
          .fromTo(
            q("[data-underline]"),
            { strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" },
            "-=0.4",
          )
          .from(q("[data-lead]"), { autoAlpha: 0, y: 24, duration: 0.8, ease }, "-=0.7")
          .from(q("[data-cta]"), { autoAlpha: 0, y: 20, duration: 0.7, stagger: 0.1, ease }, "-=0.6")
          .fromTo(
            q("[data-photo]"),
            { clipPath: PHOTO_CLIP_CLOSED },
            { clipPath: PHOTO_CLIP, duration: 1.4, ease: "expo.inOut" },
            0.2,
          )
          .from(q("[data-photo-img]"), { scale: 1.25, duration: 1.8, ease: "power3.out" }, 0.2)
          .fromTo(
            q("[data-edge]"),
            { clipPath: "inset(-5% -10% 105% -60%)" },
            { clipPath: "inset(-5% -10% -5% -60%)", duration: 1.3, ease: "power2.inOut" },
            0.6,
          )
          .from(q("[data-photo-mobile]"), { autoAlpha: 0, y: 40, duration: 1, ease }, 0.5)
          .from(q("[data-card]"), { autoAlpha: 0, x: 70, duration: 1, stagger: 0.14, ease }, 0.7)
          .from(q("[data-decor]"), { autoAlpha: 0, y: 20, duration: 1.2, stagger: 0.2, ease: "power2.out" }, 0.9);

        // Gentle drift of the photo inside its frame while the section scrolls by.
        gsap.fromTo(
          q("[data-photo-inner]"),
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: "none",
            scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="overview"
      aria-labelledby="intro-title"
      className="relative isolate overflow-hidden bg-[#fdf8f2] text-navy"
    >
      {/* Warm wash behind everything. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(48rem 32rem at 12% 20%, rgb(255 255 255 / 0.9), transparent 70%), radial-gradient(40rem 30rem at 90% 80%, rgb(240 96 32 / 0.07), transparent 70%), linear-gradient(180deg, #fdf8f2, #fbf0e6)",
        }}
      />

      {/* Corner line art. */}
      <img
        data-decor
        src="/images/overview-kolam.webp"
        alt=""
        aria-hidden
        width={200}
        height={174}
        loading="lazy"
        className="pointer-events-none absolute bottom-0 left-0 -z-10 w-40 opacity-45 sm:w-48"
      />
      <img
        data-decor
        src="/images/overview-gopuram.webp"
        alt=""
        aria-hidden
        width={500}
        height={170}
        loading="lazy"
        className="pointer-events-none absolute right-0 bottom-4 -z-10 hidden w-[28rem] opacity-55 lg:block"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Slanted photograph (wide screens). */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[36%] hidden w-[36%] lg:block">
          <div data-photo className="absolute inset-0 overflow-hidden" style={{ clipPath: PHOTO_CLIP }}>
            <div data-photo-inner className="absolute -inset-y-[5%] inset-x-0">
              <img
                data-photo-img
                src="/images/overview-temple.webp"
                alt=""
                width={745}
                height={819}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>
          <svg
            data-edge
            aria-hidden
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
            fill="none"
          >
            <path
              d="M 47.6 -2 L 4.6 85 Q 1.8 91 -4 91 L -20 91"
              stroke="var(--color-accent)"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>

        <div className="relative grid gap-10 py-16 sm:py-20 lg:min-h-[38rem] lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-24">
          <div className="lg:col-span-6">
            <p
              data-eyebrow
              className="inline-flex items-center gap-3 text-sm font-semibold tracking-[0.18em] text-accent-strong uppercase"
            >
              <span aria-hidden className="h-[2px] w-6 rounded-full bg-accent" />
              NALIMAT Technology
            </p>
            <h2
              id="intro-title"
              className="mt-6 text-[clamp(2.125rem,1.2rem+2.2vw,3.25rem)] leading-[1.06] font-bold tracking-[-0.035em]"
            >
              {LINES.map((line, li) => (
                <span key={li} className="block lg:whitespace-nowrap">
                  {line.map((w, i) => {
                    const accent = w === ACCENT_WORD;
                    return (
                      <span key={i}>
                        <span className="relative inline-block overflow-hidden pb-[0.16em] -mb-[0.16em] align-bottom">
                          <span data-word className={accent ? "inline-block text-accent-strong" : "inline-block"}>
                            {w}
                          </span>
                          {accent ? (
                            <svg
                              aria-hidden
                              viewBox="0 0 200 12"
                              preserveAspectRatio="none"
                              className="pointer-events-none absolute bottom-0 left-0 h-[0.16em] w-[94%] overflow-visible"
                            >
                              <path
                                data-underline
                                d="M2 8 C 50 3, 120 2, 198 5"
                                pathLength={1}
                                strokeDasharray={1}
                                fill="none"
                                stroke="var(--color-accent)"
                                strokeWidth={3.5}
                                strokeLinecap="round"
                              />
                            </svg>
                          ) : null}
                        </span>
                        {i < line.length - 1 ? " " : null}
                      </span>
                    );
                  })}
                </span>
              ))}
            </h2>
            <p data-lead className="mt-7 max-w-[34rem] text-lead text-muted">
              From custom digital experiences to practical business software, we turn everyday challenges into simple,
              effective technology.
            </p>
            <p data-cta className="mt-8">
              <Link
                href="/about"
                className="group inline-flex min-h-11 items-center gap-2 font-semibold text-navy underline decoration-accent decoration-2 underline-offset-[6px] transition-colors hover:text-accent-strong"
              >
                About NALIMAT
                <ArrowRight
                  size={18}
                  aria-hidden
                  className="text-accent-strong transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                />
              </Link>
            </p>
          </div>

          {/* Photo for small screens. */}
          <div
            data-photo-mobile
            aria-hidden
            className="relative mx-auto aspect-[745/819] w-full max-w-xs sm:max-w-sm lg:hidden"
            style={{ clipPath: PHOTO_CLIP_MOBILE }}
          >
            <img
              src="/images/overview-temple.webp"
              alt=""
              width={745}
              height={819}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>

          <ul className="hidden flex-col gap-6 lg:col-span-4 lg:col-start-9 lg:flex">
            {overviewLinks.map(({ title, body, href, icon: Icon }) => (
              <li
                key={title}
                data-card
                className="group relative flex items-start gap-5 rounded-[1.25rem] bg-white/95 p-6 pl-7 shadow-[0_24px_60px_-28px_rgb(16_36_58/0.3)] ring-1 ring-line/50 transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_30px_60px_-26px_rgb(16_36_58/0.4)] motion-reduce:transition-none"
              >
                <span aria-hidden className="absolute top-6 bottom-6 left-0 w-[3px] rounded-full bg-accent" />
                <span
                  aria-hidden
                  className="grid size-14 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent-strong"
                >
                  <Icon size={26} strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[1.375rem] leading-tight font-bold tracking-tight">
                    <Link href={href} className="after:absolute after:inset-0 after:rounded-[1.25rem]">
                      {title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{body}</p>
                </div>
                <ArrowRight
                  size={22}
                  aria-hidden
                  className="shrink-0 self-center text-accent-strong transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
