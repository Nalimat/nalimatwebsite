import { useEffect, useRef, useState } from "react";

/**
 * Full-bleed background video for the hero (decorative, muted, looping).
 *
 * The poster photo paints with the prerendered HTML; the video is attached only
 * after the page has loaded, so it never competes with the text for first
 * paint. Reduced motion and data-saver keep the still poster. The video pauses
 * while the hero is off-screen. If the file is missing or fails, the poster stays.
 */
export function HeroVideo({
  src,
  poster,
  posterSrcSet,
}: {
  src: string;
  poster: string;
  posterSrcSet?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Decide on the client whether to load the video at all.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduce || saveData) return;
    const go = () => setEnabled(true);
    if (document.readyState === "complete") go();
    else {
      window.addEventListener("load", go, { once: true });
      return () => window.removeEventListener("load", go);
    }
  }, []);

  // Play only while visible.
  useEffect(() => {
    const v = videoRef.current;
    if (!enabled || !v) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [enabled]);

  return (
    <div aria-hidden className="absolute inset-0">
      <img
        src={poster}
        srcSet={posterSrcSet}
        sizes="100vw"
        alt=""
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {enabled && (
        <video
          ref={videoRef}
          src={src}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          disablePictureInPicture
          onPlaying={() => setPlaying(true)}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[1500ms] ease-out"
          style={{ opacity: playing ? 1 : 0 }}
        />
      )}
    </div>
  );
}
