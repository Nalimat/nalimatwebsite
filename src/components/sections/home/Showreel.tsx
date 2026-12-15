import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Eyebrow, Section } from "@/components/ui/Section";
import { cn } from "@/lib/cn";

/** Chapters of the showreel (seconds into public/videos/showreel.mp4). */
const chapters = [
  { label: "Websites", start: 13 },
  { label: "Billing & Invoice Software", start: 19 },
  { label: "Mobile Apps", start: 25 },
  { label: "UI/UX Design", start: 31 },
  { label: "Digital Marketing", start: 37 },
  { label: "Sample Projects", start: 44 },
];
const CHAPTERS_END = 53;

/**
 * Decoration inside the navy card: warm and blue glows behind the phone, and a glowing orange curve echoing the closing banner.
 */
function CardDecor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[1.75rem]">
      <div className="absolute top-1/2 left-[78%] h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-brand-light)_32%,transparent),transparent)] blur-2xl" />
      <div className="absolute top-[85%] left-[92%] h-[22rem] w-[22rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(240_96_32/0.35),transparent)] blur-2xl" />
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-y-0 right-0 hidden h-full w-[55%] lg:block">
        <defs>
          <linearGradient id="showreel-curve" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F06020" stopOpacity="0" />
            <stop offset="0.4" stopColor="#F06020" stopOpacity="0.95" />
            <stop offset="0.8" stopColor="#F06020" stopOpacity="0.7" />
            <stop offset="1" stopColor="#F06020" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M30 0 C22 38 18 70 34 100"
          fill="none"
          stroke="url(#showreel-curve)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          style={{ filter: "drop-shadow(0 0 6px rgb(240 96 32 / 0.8)) drop-shadow(0 0 16px rgb(240 96 32 / 0.4))" }}
        />
      </svg>
    </div>
  );
}

/**
 * Showreel section: the company's vertical promo video in a phone frame, with
 * chapter buttons that jump to each part, in a navy card the phone breaks out of. Plays muted and looping while on screen; the visitor can turn the
 * sound on. Reduced motion never autoplays.
 */
export function Showreel() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  // Once the visitor pauses, stop auto-playing on scroll.
  const userPaused = useRef(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!reduce && !userPaused.current) v.play().catch(() => {});
        } else {
          v.pause();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    }
  };

  const seek = (t: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = t;
    userPaused.current = false;
    v.play().catch(() => {});
  };

  const activeIndex = chapters.findIndex(
    (c, i) =>
      time >= c.start && time < (chapters[i + 1]?.start ?? CHAPTERS_END),
  );
  const progress = duration ? (time / duration) * 100 : 0;

  return (
    <Section id="showreel" tone="canvas" labelledBy="showreel-title">
      <div className="stage-dark relative isolate grid items-center gap-12 rounded-[1.75rem] bg-navy px-6 py-12 text-white shadow-[0_30px_60px_-40px_rgb(16_36_58/0.7)] sm:px-10 sm:py-14 lg:grid-cols-12 lg:gap-10 lg:px-14 lg:py-10 xl:px-16">
        <CardDecor />
        {/* Text and chapters */}
        <div className="min-w-0 lg:col-span-6 xl:col-span-5">
          <Eyebrow tone="dark">Showreel</Eyebrow>
          <h2 id="showreel-title" className="mt-5 text-h2 text-white">
            See what we build
          </h2>
          <p className="mt-5 max-w-lg text-lead text-on-navy">
            A one-minute look at the websites, billing software, apps, designs
            and campaigns we create for businesses.
          </p>

          <p className="eyebrow mt-10 text-on-navy">Jump to</p>
          <ul
            className="-mx-6 mt-4 flex snap-x scroll-px-6 gap-2.5 overflow-x-auto px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
            aria-label="Showreel chapters"
          >
            {chapters.map((c, i) => {
              const active = i === activeIndex;
              return (
                <li key={c.label} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => seek(c.start)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "group inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border px-4 py-2 text-[0.875rem] whitespace-nowrap font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong",
                      active
                        ? "border-accent bg-accent text-white"
                        : "border-white/15 bg-white/[0.05] text-white hover:border-white/35 hover:bg-white/10",
                    )}
                  >
                    <span className="font-mono text-[0.75rem] opacity-70">
                      0:{String(c.start).padStart(2, "0")}
                    </span>
                    {c.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Phone-framed video */}
        <div className="relative flex justify-center lg:col-span-6 lg:-my-20 xl:col-span-6 xl:col-start-7">
          <div className="relative z-10 w-[min(100%,20rem)] rounded-[2.75rem] border border-white/15 bg-[#0b1726] p-2.5 shadow-[0_50px_90px_-30px_rgb(5_14_25/0.85),0_0_0_1px_rgb(255_255_255/0.04),inset_0_1px_0_rgb(255_255_255/0.1)] sm:w-[21rem]">
            <div className="relative overflow-hidden rounded-[2.25rem] bg-black">
              <video
                ref={videoRef}
                src="/videos/showreel.mp4"
                poster="/images/showreel-poster.webp"
                width={480}
                height={854}
                muted
                loop
                playsInline
                preload="metadata"
                aria-label="NALIMAT Technology showreel: websites, billing software, mobile apps, UI/UX design, digital marketing and sample projects"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onClick={togglePlay}
                className="block aspect-[480/854] h-auto w-full cursor-pointer object-cover"
              />

              {/* Big play button while paused */}
              {!playing && (
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Play showreel"
                  className="absolute inset-0 flex items-center justify-center bg-navy/20 transition-colors hover:bg-navy/10"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-white shadow-[0_12px_30px_-10px_rgb(240_96_32/0.9)]">
                    <Play
                      size={26}
                      fill="currentColor"
                      aria-hidden
                      className="translate-x-0.5"
                    />
                  </span>
                </button>
              )}

              {/* Controls */}
              <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "Pause showreel" : "Play showreel"}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
                >
                  {playing ? (
                    <Pause size={16} fill="currentColor" aria-hidden />
                  ) : (
                    <Play size={16} fill="currentColor" aria-hidden />
                  )}
                </button>
                <div
                  aria-hidden
                  className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                >
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Turn sound on" : "Turn sound off"}
                  aria-pressed={!muted}
                  className={cn(
                    "flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold text-white backdrop-blur-md transition-colors",
                    muted
                      ? "bg-accent hover:bg-accent-strong"
                      : "bg-black/45 hover:bg-black/65",
                  )}
                >
                  {muted ? (
                    <VolumeX size={16} aria-hidden />
                  ) : (
                    <Volume2 size={16} aria-hidden />
                  )}
                  {muted && <span>Sound</span>}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
