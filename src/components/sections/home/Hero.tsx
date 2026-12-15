import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Section";
import { site } from "@/content/site";
import { services } from "@/content/services";
import { HeroVideo } from "@/components/visuals/HeroVideo";

/**
 * Staggered "lens" entrance for the hero text: each line starts oversized and
 * blurred, then shrinks into place in focus. In CSS (globals.css) so it plays
 * from the prerendered HTML at first paint, not after hydration.
 */
const rise = (delay: number, className = "", kind: "lens-in" | "lens-in-soft" | "lens-in-solid" = "lens-in-soft") => ({
  className: `${kind} ${className}`.trim(),
  style: { animationDelay: `${delay}s` },
});

/**
 * Dark navy hero over a full-bleed background video (HeroVideo), with the text
 * centred. Navy washes darken the centre behind the text and blend into the next section. As the hero scrolls
 * away, the video drifts slower than the page and the text softens
 * (scroll-linked, never scroll-jacking). The poster photo paints with the
 * prerendered HTML; the video fades in once the page has loaded.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const visualY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const reduce = useReducedMotion();
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.35]);

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="stage-dark spotlight spotlight-hero relative isolate overflow-hidden bg-navy text-white"
    >
      {/* Backdrop (decorative): background video, then navy washes that darken the
          centre behind the text and blend into the next section. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 -z-10"
        style={{ y: reduce ? 0 : visualY }}
      >
        <HeroVideo
          src="/videos/hero.mp4"
          poster="/images/hero-flow-1280.webp"
          posterSrcSet="/images/hero-flow-768.webp 768w, /images/hero-flow-1280.webp 1280w"
        />
        <div className="absolute inset-0 bg-navy/25" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,rgb(16_36_58/0.7),rgb(16_36_58/0.25)_70%,transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-navy to-transparent" />
      </motion.div>

      <Container className="flex flex-col items-center justify-center pt-[calc(88px+3.5rem)] pb-16 text-center sm:pt-[calc(88px+5rem)] lg:min-h-[50rem] lg:pt-[calc(88px+6rem)] lg:pb-28">
        <motion.div className="mx-auto flex max-w-4xl flex-col items-center [text-shadow:0_1px_2px_rgb(0_0_0/0.45),0_4px_24px_rgb(0_0_0/0.4)]" style={{ opacity: textOpacity }}>
          <div {...rise(0, "", "lens-in")}>
            <Eyebrow tone="dark" className="text-white!">Software &amp; Digital Solutions</Eyebrow>
          </div>
          <h1 id="hero-title" {...rise(0.15, "mt-6 text-display", "lens-in")}>
            Technology Built for the Way You Work.
          </h1>
          {/* The LCP element: rises but is never transparent, so it paints on the first frame. */}
          <p {...rise(0.55, "mx-auto mt-7 max-w-[38rem] text-lead text-on-navy", "lens-in-solid")}>{site.description}</p>
          <div {...rise(0.8, "mt-10 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row")}>
            <ButtonLink href="/services" size="lg">
              Explore Our Solutions
            </ButtonLink>
            <ButtonLink href="/contact?topic=project" size="lg" variant="inverse">
              Start a project
            </ButtonLink>
          </div>
          <ul
            aria-label="What we do"
            {...rise(1.0, "eyebrow mt-12 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-on-navy")}
          >
            {services.map((s) => (
              <li key={s.slug} className="flex items-center gap-2">
                <span aria-hidden className="h-1 w-1 rounded-full bg-accent" />
                {s.name}
              </li>
            ))}
          </ul>
        </motion.div>
      </Container>
    </section>
  );
}
