"use client";

import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function LandingMotion() {
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = document.querySelector<HTMLElement>(".landing-page");
    if (!root) return;

    const context = gsap.context(() => {
      const progress = root.querySelector<HTMLElement>(".landing-progress");
      const updateProgress = () => {
        if (!progress) return;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      };

      updateProgress();
      window.addEventListener("scroll", updateProgress, { passive: true });

      const motion = gsap.matchMedia();
      motion.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-hero-title]", {
          y: 34,
          opacity: 0,
          duration: 0.9,
          delay: 0.08,
          ease: "power4.out",
        });
        gsap.from("[data-hero-copy]", {
          y: 18,
          opacity: 0,
          duration: 0.7,
          delay: 0.32,
          ease: "power3.out",
        });
        gsap.from("[data-hero-action]", {
          y: 14,
          opacity: 0,
          duration: 0.6,
          delay: 0.48,
          ease: "power3.out",
        });
        gsap.from("[data-hero-visual]", {
          y: 28,
          rotateX: 7,
          opacity: 0,
          transformOrigin: "50% 100%",
          duration: 1.1,
          delay: 0.24,
          ease: "power4.out",
        });

        gsap.to("[data-hero-visual]", {
          rotateX: 0,
          y: -18,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-hero-visual]",
            start: "top 88%",
            end: "bottom 25%",
            scrub: 0.7,
          },
        });

        gsap.utils.toArray<HTMLElement>("[data-scroll-reveal]").forEach((element) => {
          gsap.from(element, {
            y: 28,
            opacity: 0,
            duration: 0.75,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 84%",
              once: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-proof-row]").forEach((element, index) => {
          gsap.from(element, {
            x: 18,
            opacity: 0,
            duration: 0.5,
            delay: index * 0.07,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true,
            },
          });
        });

        gsap.to("[data-float-card='one']", {
          y: -9,
          duration: 2.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        gsap.to("[data-float-card='two']", {
          y: 8,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 0.35,
        });
      });

      return () => {
        window.removeEventListener("scroll", updateProgress);
        motion.revert();
      };
    }, root);

    return () => context.revert();
  }, []);

  return <span className="landing-progress" aria-hidden="true" />;
}
