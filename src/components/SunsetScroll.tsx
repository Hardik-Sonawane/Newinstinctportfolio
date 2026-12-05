"use client";

import { useEffect, useRef } from "react";
import { THEMES, type ThemeId } from "@/lib/themes";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

type RGB = [number, number, number];
function hexRgb(h: string): RGB {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: RGB, b: RGB, k: number): RGB {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/**
 * Sunset-to-night scroll: a fixed sky between the 3D background and the content.
 * Top of page = the theme's normal look, then dusk, then deep night with stars.
 *
 * Performance: the gradients are painted once per theme change. Scrolling only
 * changes opacity and transform on a few layers, which the GPU compositor does
 * without repainting anything (no per-scroll gradient rebuilds, no blend modes).
 */
export default function SunsetScroll() {
  const wrap = useRef<HTMLDivElement>(null);
  const warm = useRef<HTMLDivElement>(null);
  const dusk = useRef<HTMLDivElement>(null);
  const night = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);
  const stars = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    let light = false;
    let lastP = -1;
    let docH = 1;

    const paintTheme = () => {
      const id = (root.dataset.theme as ThemeId) || "dark";
      const t = THEMES.find((x) => x.id === id) || THEMES[0];
      light = t.light;
      const [w, d, n] = t.sky.map(hexRgb) as RGB[];
      const g = (c: RGB) => `linear-gradient(180deg, ${css(mix(c, n, 0.45))} 0%, ${css(c)} 75%)`;
      if (warm.current) warm.current.style.background = g(w);
      if (dusk.current) dusk.current.style.background = g(d);
      if (night.current) night.current.style.background = css(n);
      if (sun.current) {
        const hot = mix(w, [255, 255, 255], 0.35);
        sun.current.style.background = `radial-gradient(circle at 50% 82%, ${css(hot, light ? 0.5 : 0.85)} 0%, ${css(w, light ? 0.35 : 0.55)} 14%, ${css(d, 0.25)} 38%, transparent 62%)`;
      }
      lastP = -1;
    };

    const measure = () => {
      docH = Math.max(1, root.scrollHeight - window.innerHeight);
    };

    const paint = () => {
      raf = 0;
      const p = clamp(window.scrollY / docH);
      if (Math.abs(p - lastP) < 0.0015) return;
      lastP = p;
      const q = Math.pow(p, 0.9);
      // overall strength: tiny at the top so each theme keeps its normal look
      const a = light ? 0.02 + 0.42 * q : 0.02 + 0.9 * q;
      if (wrap.current) wrap.current.style.opacity = String(a);
      if (warm.current) warm.current.style.opacity = String(clamp(1 - p * 2));
      if (dusk.current) dusk.current.style.opacity = String(clamp(1 - Math.abs(p - 0.5) * 2));
      if (night.current) night.current.style.opacity = String(clamp(p * 2 - 1));
      if (sun.current) {
        const fade = clamp(1 - p * 1.35) * (0.22 + 0.78 * clamp(p * 4)) * (p < 0.04 ? 0.35 : 1);
        sun.current.style.opacity = String(fade);
        sun.current.style.transform = `translate3d(0, ${(p * 70).toFixed(2)}vh, 0)`;
      }
      if (stars.current) {
        stars.current.style.opacity = light ? String(clamp((p - 0.6) * 1.2) * 0.35) : String(clamp((p - 0.45) * 1.8));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onTheme = () => {
      paintTheme();
      onScroll();
    };
    const onResize = () => {
      measure();
      lastP = -1;
      onScroll();
    };
    measure();
    paintTheme();
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("themechange", onTheme);
    const mo = new MutationObserver(onTheme);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    const late = window.setTimeout(onResize, 1500); // page height settles after 3D sections mount
    const late2 = window.setTimeout(onResize, 5000);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("themechange", onTheme);
      mo.disconnect();
      clearTimeout(late);
      clearTimeout(late2);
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

  const layer = "absolute inset-0 will-change-[opacity]";
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] overflow-hidden">
      <div ref={wrap} className="absolute inset-0 will-change-[opacity]" style={{ opacity: 0.02 }}>
        <div ref={warm} className={layer} />
        <div ref={dusk} className={layer} style={{ opacity: 0 }} />
        <div ref={night} className={layer} style={{ opacity: 0 }} />
      </div>
      <div ref={stars} className={layer} style={{ opacity: 0, background: star(40) }} />
      <div ref={sun} className="absolute inset-0 will-change-[opacity,transform]" />
    </div>
  );
}
