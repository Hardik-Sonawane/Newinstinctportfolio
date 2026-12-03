"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k: number) => k * k * (3 - 2 * k);

/**
 * 3D fly-through entry/exit for a normal section: it rises out of the depth as it enters and recedes as it leaves.
 * Only use around plain sections (not the sticky / WebGL ones that have their own scroll behaviour).
 * Settles to transform:none, so layout, blur and 3D children are untouched at rest. Off with reduced motion.
 */
export function Fly({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      const e = ease(clamp((vh * 0.98 - r.top) / (vh * 0.6)));
      const x = ease(clamp((vh * 0.45 - r.bottom) / (vh * 0.45)));
      if (e >= 0.999 && x <= 0.001) {
        if (el.style.transform) {
          el.style.transform = "";
          el.style.opacity = "";
          el.style.willChange = "";
        }
        return;
      }
      const ent = 1 - e;
      el.style.willChange = "transform, opacity";
      el.style.transformOrigin = x > 0 ? "50% 100%" : "50% 0%";
      el.style.transform = `perspective(1400px) translate3d(0, ${ent * 70}px, ${-ent * 240 - x * 180}px) rotateX(${ent * 9 - x * 5}deg)`;
      el.style.opacity = String(clamp(0.2 + 0.8 * e - x * 0.5, 0, 1));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Theme-coloured scroll progress rail and, on desktop, warp streaks that flare while you scroll fast. */
export default function ScrollFly() {
  const bar = useRef<HTMLDivElement>(null);
  const warp = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let last = window.scrollY;
    let lastT = performance.now();
    let v = 0;
    let raf = 0;
    const tick = (now: number) => {
      raf = 0;
      const y = window.scrollY;
      const dt = Math.max(1, now - lastT);
      const inst = Math.abs(y - last) / dt; // px per ms
      v += (inst - v) * 0.25;
      last = y;
      lastT = now;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
      if (warp.current && !reduced && fine) {
        const a = clamp((v - 1.2) / 3.5) * 0.7;
        warp.current.style.opacity = String(a);
        warp.current.style.transform = `scale(${1 + a * 0.25})`;
      }
      if (v > 0.02 || Math.abs(inst) > 0.02) raf = requestAnimationFrame(tick);
      else if (warp.current) warp.current.style.opacity = "0";
    };
    const onScroll = () => {
      if (!raf) {
        lastT = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
        <div
          ref={bar}
          className="h-full origin-left"
          style={{ transform: "scaleX(0)", background: "linear-gradient(90deg, var(--t-a3), var(--t-a1), var(--t-a4))", boxShadow: "0 0 10px rgb(var(--t-a1-rgb) / 0.8)" }}
        />
      </div>
      <div
        ref={warp}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5]"
        style={{
          opacity: 0,
          background: "repeating-conic-gradient(from 0deg at 50% 50%, rgb(var(--t-a1-rgb) / 0.22) 0deg 0.7deg, transparent 0.7deg 6deg)",
          WebkitMaskImage: "radial-gradient(circle at 50% 50%, transparent 25%, #000 90%)",
          maskImage: "radial-gradient(circle at 50% 50%, transparent 25%, #000 90%)",
          willChange: "opacity, transform",
        }}
      />
    </>
  );
}
