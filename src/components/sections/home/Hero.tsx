import { lazy, Suspense, useRef, useSyncExternalStore } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Section";
import { SplitReveal } from "@/components/ui/SplitReveal";
import { site } from "@/content/site";
import { services } from "@/content/services";

/**
 * Staggered entrance for the hero's supporting elements, in CSS (globals.css)
 * so it plays from the prerendered HTML at first paint, not after hydration.
 */
const rise = (delay: number, className = "", kind: "enter-rise" | "enter-slide" = "enter-rise") => ({
  className: `${kind} ${className}`.trim(),
  style: { animationDelay: `${delay}s` },
});

/** The 3D glass rings (Three.js), fetched only once the page has loaded. */
const HeroRings = lazy(() => import("@/components/visuals/HeroRings"));

/** True once the page's load event has fired (false while prerendering and hydrating). */
function usePageLoaded() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("load", onChange);
      return () => window.removeEventListener("load", onChange);
    },
    () => document.readyState === "complete",
    () => false,
  );
}

/** Narrow screens get the lighter version of the 3D scene. */
function useCompact() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(max-width: 767px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false,
  );
}

/**
 * Dark navy hero with a 3D sequence of glass rings on the right (HeroRings), a
 * soft blue glow behind them, a cursor spotlight and a word-by-word headline.
 * As the hero scrolls away, the rings drift up slower than the page and the
 * text softens (scroll-linked, never scroll-jacking). The text never waits for
 * the 3D scene: the prerendered HTML shows the navy and glow, and the rings
 * fade in once the page has loaded. Reduced motion renders the rings still.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const visualY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const reduce = useReducedMotion();
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.35]);
  // The 3D scene loads after the page, so it never competes with the text.
  const loaded = usePageLoaded();
  const compact = useCompact();

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="stage-dark spotlight spotlight-hero relative isolate overflow-hidden bg-navy text-white"
    >
      {/* Backdrop (decorative): navy, a soft blue glow where the rings sit, the rings
          themselves, and washes that keep the text side dark and blend into the next section. */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 -z-10" style={{ y: visualY }}>
        <div className="absolute inset-0 bg-[radial-gradient(60rem_40rem_at_78%_42%,rgb(30_110_255/0.22),transparent_65%),radial-gradient(28rem_22rem_at_74%_40%,rgb(60_150_255/0.16),transparent_70%)]" />
        {loaded ? (
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.6, ease: "easeOut" }}
          >
            <div className="absolute inset-0 opacity-45 md:opacity-70 lg:opacity-100">
              <Suspense fallback={null}>
                <HeroRings reduce={!!reduce} compact={compact} />
              </Suspense>
            </div>
          </motion.div>
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/60 via-35% to-transparent lg:via-navy/20 lg:via-45%" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy to-transparent" />
      </motion.div>

      <Container className="grid items-center gap-12 pt-[calc(88px+3.5rem)] pb-16 sm:pt-[calc(88px+5rem)] lg:min-h-[50rem] lg:grid-cols-12 lg:gap-8 lg:pt-[calc(88px+6rem)] lg:pb-28">
        <motion.div className="lg:col-span-6 [text-shadow:0_1px_2px_rgb(0_0_0/0.45),0_4px_24px_rgb(0_0_0/0.4)]" style={{ opacity: textOpacity }}>
          <div {...rise(0)}>
            <Eyebrow tone="dark" className="text-white!">Software &amp; Digital Solutions</Eyebrow>
          </div>
          <h1 id="hero-title" className="mt-6 text-display">
            <SplitReveal text="Technology Built for the Way You Work." mode="mount" delay={0.1} stagger={0.07} />
          </h1>
          {/* The LCP element: rises but is never transparent, so it paints on the first frame. */}
          <p {...rise(0.3, "mt-7 max-w-[34rem] text-lead text-on-navy", "enter-slide")}>{site.description}</p>
          <div {...rise(0.68, "mt-10 flex flex-col gap-3 sm:flex-row")}>
            <ButtonLink href="/services" size="lg">
              Explore Our Solutions
            </ButtonLink>
            <ButtonLink href="/contact?topic=project" size="lg" variant="inverse">
              Start a project
            </ButtonLink>
          </div>
          <ul
            aria-label="What we do"
            {...rise(0.8, "eyebrow mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-on-navy")}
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
