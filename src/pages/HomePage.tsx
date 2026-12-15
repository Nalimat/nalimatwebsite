import { Seo } from "@/components/layout/Seo";
import { homeMetadata } from "@/lib/seo";
import { Hero } from "@/components/sections/home/Hero";
import { Marquee } from "@/components/sections/home/Marquee";
import { Overview } from "@/components/sections/home/Overview";
import { ProductCard, ProductsPending } from "@/components/sections/ProductCard";
import { ServiceList } from "@/components/sections/ServiceList";
import { IndustryExplorer } from "@/components/sections/home/IndustryExplorer";
import { ProcessTimeline } from "@/components/sections/ProcessTimeline";
import { TechExpertise } from "@/components/sections/home/TechExpertise";
import { Showreel } from "@/components/sections/home/Showreel";
import { ScrollHeading, WhyBackdrop, WhyReasons } from "@/components/sections/home/WhyReasons";
import { CtaBand } from "@/components/sections/CtaBand";
import { Eyebrow, Section, SectionHeading, StageBackdrop } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { ParallaxLayer } from "@/components/ui/ParallaxLayer";
import { cn } from "@/lib/cn";
import { featuredProducts } from "@/content/products";
import { services } from "@/content/services";
import { industries } from "@/content/industries";
import { reasons } from "@/content/approach";

export default function HomePage() {
  return (
    <>
      <Seo {...homeMetadata()} />
      <Hero />
      <Marquee />

      {/* Overview */}
      <Overview />

      {/* Products: navy showcase stage */}
      <Section
        id="products"
        tone="navy"
        labelledBy="products-title"
        backdrop={
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <ParallaxLayer>
              <img
                src="/images/products-waves-1536.webp"
                srcSet="/images/products-waves-640.webp 640w, /images/products-waves-1024.webp 1024w, /images/products-waves-1536.webp 1536w, /images/products-waves-1827.webp 1827w"
                sizes="100vw"
                alt=""
                width={1827}
                height={861}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-[0%_60%]"
              />
            </ParallaxLayer>
            {/* The waves are already dark; a light wash keeps the heading crisp and lets the
                card area settle into navy. */}
            <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-navy/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-navy/70 to-transparent" />
          </div>
        }
      >
        <SectionHeading
          id="products-title"
          tone="dark"
          className="[text-shadow:0_1px_3px_rgb(0_0_0/0.6),0_4px_28px_rgb(0_0_0/0.55)] [&_.eyebrow]:text-white"
          eyebrow="Our products"
          title="Solutions Designed to Solve Real Problems."
          intro="We develop digital products that make everyday tasks simpler, more organized and more efficient."
          action={
            featuredProducts.length > 0 ? (
              <ButtonLink href="/products" variant="inverse" className="self-start">
                All products
              </ButtonLink>
            ) : undefined
          }
        />
        {featuredProducts.length > 0 ? (
          <div className={cn("reveal-stagger grid gap-6 md:grid-cols-2", featuredProducts.length > 2 && "lg:grid-cols-3")}>
            {featuredProducts.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        ) : (
          <ProductsPending />
        )}
      </Section>

      {/* Services */}
      <Section id="services" tone="studio" labelledBy="services-title">
        <ServiceList
          services={services}
          header={
            <SectionHeading
              id="services-title"
              eyebrow="Services"
              title="What We Do"
              intro="Websites, mobile applications, custom software and UI/UX, from idea and design to development and deployment."
              action={
                <ButtonLink href="/services" variant="secondary" className="self-start">
                  Explore services
                </ButtonLink>
              }
            />
          }
        />
      </Section>

      {/* Showreel */}
      <Showreel />

      {/* Why NALIMAT: navy section over a drifting photo; reasons are revealed by a light scan. */}
      <Section
        id="why-nalimat"
        tone="navy"
        labelledBy="why-title"
        className="overflow-clip!"
        backdrop={<WhyBackdrop />}
      >
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <Eyebrow tone="dark">Why NALIMAT</Eyebrow>
              <h2 id="why-title" className="mt-5 text-h2 text-white">
                <ScrollHeading text="Why Choose NALIMAT?" accent={["NALIMAT"]} />
              </h2>
            </div>
          </div>
          <div className="lg:col-span-8">
            <WhyReasons reasons={reasons} />
          </div>
        </div>
      </Section>

      {/* Our Process */}
      <Section id="process" labelledBy="process-title">
        <Eyebrow>Our process</Eyebrow>
        <h2 id="process-title" className="mt-4 mb-10 text-[1.75rem] leading-tight font-semibold tracking-tight lg:mb-14">
          Our Process
        </h2>
        <ProcessTimeline stepHeading="h3" />
      </Section>

      {/* Who we work with: solid soft blue (a light tint of the logo blue). */}
      <Section id="industries" labelledBy="industries-title" className="bg-[#eaf0fd]!">
        <SectionHeading
          id="industries-title"
          eyebrow="Who we work with"
          title="Who We Work With"
          intro="Small businesses, shops, startups, companies and educational institutions."
          action={
            <ButtonLink href="/industries" variant="secondary" className="self-start">
              More about who we work with
            </ButtonLink>
          }
        />
        <IndustryExplorer industries={industries} />
      </Section>

      {/* Technology */}
      {/* overflow-clip instead of the navy stage's overflow-hidden, so the sequence can stay pinned. */}
      <Section
        id="technology"
        tone="navy"
        labelledBy="tech-title"
        className="overflow-clip!"
        backdrop={<StageBackdrop grid={false} />}
      >
        <TechExpertise
          header={
            <SectionHeading
              id="tech-title"
              tone="dark"
              eyebrow="Technology"
              title="Technology expertise"
              intro="We choose established, well-supported technology, so what we build is secure, maintainable and easy to hire for."
            />
          }
        />
      </Section>

      <CtaBand />
    </>
  );
}
