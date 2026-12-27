import { useEffect, useRef, useState } from "react";
import { responsiveImageSet } from "../../../../../utils/responsiveImages";

export default function Hero({ children }) {
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const ensurePlaying = () => {
      if (document.visibilityState === "visible" && video.paused) {
        void video.play().catch(() => {});
      }
    };

    ensurePlaying();
    document.addEventListener("visibilitychange", ensurePlaying);
    window.addEventListener("focus", ensurePlaying);
    return () => {
      document.removeEventListener("visibilitychange", ensurePlaying);
      window.removeEventListener("focus", ensurePlaying);
    };
  }, []);

  return (
    <section
      className="relative z-30 min-h-[520px] sm:min-h-[560px] lg:min-h-[600px] flex flex-col justify-end bg-hero-overlay text-white"
      aria-labelledby="hero-heading"
    >
      {/* Clipped media backdrop so dropdowns inside RouteEnquiryBar are never clipped */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
        {/* Instant WebP hero image for fast LCP, SSR prerender, and reduced-motion fallback */}
        <picture>
          <source media="(max-width: 767px)" srcSet="/images/services/home-shifting-mobile-v2.webp" />
          <img
            src="/images/services/home-shifting-v2.webp"
            srcSet={responsiveImageSet("/images/services/home-shifting-v2.webp")}
            sizes="100vw"
            alt="Movers carrying a protected sofa through a home"
            className="absolute inset-0 w-full h-full object-cover object-center"
            fetchPriority="high"
            width="1600"
            height="900"
          />
        </picture>

        {/* Optimized infinite-looping WebM (VP9) + MP4 (H.264) background reel */}
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/images/services/home-shifting-v2.webp"
          aria-hidden="true"
          tabIndex={-1}
          onCanPlay={(e) => {
            setVideoReady(true);
            if (e.currentTarget.paused) void e.currentTarget.play().catch(() => {});
          }}
          onEnded={(e) => {
            e.currentTarget.currentTime = 0;
            void e.currentTarget.play().catch(() => {});
          }}
          className={`absolute inset-0 w-full h-full object-cover object-center motion-reduce:hidden transition-opacity duration-700 ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <source src="/videos/hero-moving.webm" type="video/webm" />
          <source src="/videos/hero-moving.mp4" type="video/mp4" />
        </video>

        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/75" />
      </div>

      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-6 sm:pb-8 text-center">
        <h1
          id="hero-heading"
          className="font-display font-extrabold text-[clamp(2rem,4.4vw,3.65rem)] leading-[1.12] tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)] max-w-5xl mx-auto"
        >
          Packers and movers in Bihar, based in Patna
        </h1>
      </div>
      {children}
    </section>
  );
}
