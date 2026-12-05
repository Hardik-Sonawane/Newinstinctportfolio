"use client";

import { useEffect, useRef } from "react";
import { THEMES, type ThemeId } from "@/lib/themes";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: [number, number, number], b: [number, number, number], k: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
const css = (c: [number, number, number], a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/**
 * Sunset-to-night scroll: a fixed sky layer between the 3D background and the content.
 * Top of page = warm low sun, middle = dusk, bottom = deep night with stars.
 * Colours come from each theme's `sky` palette. Light themes get a softer twilight so text stays readable.
 * Writes styles directly (no React re-render per scroll). Pointer-events none.
 */
export default function SunsetScroll() {
  const sky = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);
  const stars = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    let palette: [number, number, number][] = THEMES[0].sky.map(hexRgb) as [number, number, number][];
    let light = false;

    const readTheme = () => {
      const id = (root.dataset.theme as ThemeId) || "dark";
      const t = THEMES.find((x) => x.id === id) || THEMES[0];
      palette = t.sky.map(hexRgb) as [number, number, number][];
      light = t.light;
    };

    const paint = () => {
      raf = 0;
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      const p = clamp(window.scrollY / max);
      const [warm, dusk, night] = palette;
      const c = p < 0.5 ? mix(warm, dusk, p / 0.5) : mix(dusk, night, (p - 0.5) / 0.5);
      const top = p < 0.5 ? mix(dusk, night, p * 0.6) : mix(night, night, 1);
      // top of page stays at the theme's normal look; darkening builds as you scroll
      const q = Math.pow(p, 0.9);
      const alpha = light ? 0.02 + 0.42 * q : 0.02 + 0.9 * q;
      if (sky.current) {
        sky.current.style.opacity = "1";
        sky.current.style.background = `linear-gradient(180deg, ${css(top, alpha)} 0%, ${css(c, alpha * 0.9)} 70%, ${css(warm, alpha * (1 - p))} 100%)`;
      }
      if (sun.current) {
        // sun sinks below the bottom edge as you scroll, glow fades into dusk
        const y = 82 + p * 70;
        const fade = clamp(1 - p * 1.35) * (0.22 + 0.78 * clamp(p * 4)) * (p < 0.04 ? 0.35 : 1);
        sun.current.style.background = `radial-gradient(circle at 50% ${y}%, ${css(mix(warm, [255, 255, 255], 0.35), (light ? 0.5 : 0.85) * fade)} 0%, ${css(warm, (light ? 0.35 : 0.55) * fade)} 14%, ${css(c, 0.25 * fade)} 38%, transparent 62%)`;
      }
      if (stars.current) {
        stars.current.style.opacity = light ? String(clamp((p - 0.6) * 1.2) * 0.35) : String(clamp((p - 0.45) * 1.8));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onTheme = () => {
      readTheme();
      onScroll();
    };
    readTheme();
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("themechange", onTheme);
    const mo = new MutationObserver(onTheme);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    const late = window.setTimeout(onScroll, 1500); // page height settles after 3D sections mount
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("themechange", onTheme);
      mo.disconnect();
      clearTimeout(late);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const star = (n: number) =>
    Array.from({ length: n }, (_, i) => {
      const x = (i * 137.5) % 100;
      const y = (i * 61.8 + (i % 7) * 9) % 100;
      const s = 0.8 + ((i * 7) % 5) * 0.35;
      return `radial-gradient(${s}px ${s}px at ${x}% ${y}%, rgba(255,255,255,0.9), transparent 100%)`;
    }).join(",");

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1]">
      <div ref={sky} className="absolute inset-0" style={{ transition: "background 0.3s linear" }} />
      <div ref={stars} className="absolute inset-0" style={{ opacity: 0, background: star(70) }} />
      <div ref={sun} className="absolute inset-0 mix-blend-screen" />
    </div>
  );
}
