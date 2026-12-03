"use client";

import { useEffect, useRef } from "react";
import { isLightTheme, rgbOf, themeHex } from "@/lib/cssColor";

const N = 22;
const CLICKABLE = "a, button, [role='button'], summary, input, select, textarea, label, [data-clickable]";

/** Glowing 3D-looking orb cursor with a neuron trail. Fine pointers only. Native cursor stays visible. */
export default function NeuronCursor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!mq.matches || rm.matches) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let W = 0;
    let H = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let light = false;
    let c1 = [163, 92, 255], c2 = [196, 92, 255], hi = [255, 255, 255];
    const readTheme = () => {
      light = isLightTheme();
      c1 = rgbOf(themeHex("--t-a1", "#a35cff"));
      c2 = rgbOf(themeHex("--t-a2", "#c45cff"));
      hi = rgbOf(themeHex("--t-star", "#d9b8ff"));
    };
    readTheme();
    const mo = new MutationObserver(readTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const trail = Array.from({ length: N }, () => ({ x: -100, y: -100 }));
    let mx = -100, my = -100, hx = -100, hy = -100;
    let vis = false, raf = 0, hot = 0, hotTarget = 0, press = 0, pressT = 0;
    let lastMove = 0;

    const loop = (now: number) => {
      raf = 0;
      hx += (mx - hx) * 0.35;
      hy += (my - hy) * 0.35;
      trail[0].x = hx;
      trail[0].y = hy;
      for (let i = 1; i < N; i++) {
        trail[i].x += (trail[i - 1].x - trail[i].x) * 0.42;
        trail[i].y += (trail[i - 1].y - trail[i].y) * 0.42;
      }
      hot += (hotTarget - hot) * 0.2;
      press += (pressT - press) * 0.3;
      ctx.clearRect(0, 0, W, H);
      if (vis) {
        ctx.globalCompositeOperation = light ? "source-over" : "lighter";
        // neuron links between trail nodes
        ctx.lineWidth = 1;
        for (let i = 0; i < N - 2; i += 2) {
          const a = trail[i], b = trail[i + 2];
          const al = (1 - i / N) * (light ? 0.55 : 0.5);
          ctx.strokeStyle = `rgba(${c1[0]},${c1[1]},${c1[2]},${al})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        for (let i = N - 1; i >= 1; i--) {
          const k = 1 - i / N;
          const r = 1 + k * 3.2;
          const c = i % 3 === 0 ? c2 : c1;
          ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(light ? 0.7 : 0.55) * k})`;
          ctx.beginPath();
          ctx.arc(trail[i].x, trail[i].y, r, 0, 6.2832);
          ctx.fill();
        }
        // main glowing orb with 3D shading
        const R = (9 + hot * 7) * (1 - press * 0.25);
        const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, R * 3.2);
        halo.addColorStop(0, `rgba(${c1[0]},${c1[1]},${c1[2]},${light ? 0.35 : 0.5})`);
        halo.addColorStop(1, `rgba(${c1[0]},${c1[1]},${c1[2]},0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(hx, hy, R * 3.2, 0, 6.2832);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        const sph = ctx.createRadialGradient(hx - R * 0.35, hy - R * 0.35, R * 0.1, hx, hy, R);
        sph.addColorStop(0, `rgba(${hi[0]},${hi[1]},${hi[2]},0.95)`);
        sph.addColorStop(0.45, `rgba(${c1[0]},${c1[1]},${c1[2]},0.85)`);
        sph.addColorStop(1, `rgba(${c2[0]},${c2[1]},${c2[2]},0.35)`);
        ctx.fillStyle = sph;
        ctx.beginPath();
        ctx.arc(hx, hy, R, 0, 6.2832);
        ctx.fill();
        if (hot > 0.05) {
          ctx.strokeStyle = `rgba(${c1[0]},${c1[1]},${c1[2]},${0.6 * hot})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(hx, hy, R + 5 + Math.sin(now / 160) * 1.5, 0, 6.2832);
          ctx.stroke();
        }
      }
      const moving = Math.abs(mx - hx) + Math.abs(my - hy) > 0.3 || now - lastMove < 700 || Math.abs(hotTarget - hot) > 0.01;
      if (moving && vis) raf = requestAnimationFrame(loop);

    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!vis) {
        vis = true;
        hx = mx = e.clientX;
        hy = my = e.clientY;
        trail.forEach((p) => ((p.x = mx), (p.y = my)));
      }
      mx = e.clientX;
      my = e.clientY;
      lastMove = performance.now();
      hotTarget = (e.target as Element | null)?.closest?.(CLICKABLE) ? 1 : 0;
      kick();
    };
    const onLeave = () => {
      vis = false;
      ctx.clearRect(0, 0, W, H);
    };
    const onDown = () => { pressT = 1; kick(); };
    const onUp = () => { pressT = 0; kick(); };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] h-full w-full" />;
}
