"use client";

import { useEffect, useRef, useState } from "react";
import { isLightTheme, rgbOf, themeHex } from "@/lib/cssColor";

const KEY = "hs-intro-seen";
const TOTAL = 2800; // ms until the overlay starts fading
const FADE = 500;
const NAME = "HARDIK SONAWANE";

type P = { a: number; r: number; z: number; tx: number; ty: number; tz: number; s: number; c: number };

/** Short 3D neuron-galaxy intro: a spinning galaxy collapses into the name, then opens the site. Once per session. */
export default function IntroGalaxy() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {}
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduced) return;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setShow(true);
  }, []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    window.setTimeout(() => setShow(false), FADE);
  };

  useEffect(() => {
    if (!show) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const light = isLightTheme();
    const cols = [themeHex("--t-a1", "#a35cff"), themeHex("--t-a2", "#c45cff"), themeHex("--t-a4", "#e879f9"), themeHex("--t-light", "#c79bff")].map(rgbOf);
    const textRgb = rgbOf(themeHex("--t-text", "#f1e8ff"));
    const coreRgb = rgbOf(themeHex("--t-a1", "#a35cff"));

    // sample the name into target points
    const mobile = W < 640;
    const lines = mobile ? ["HARDIK", "SONAWANE"] : [NAME];
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const o = off.getContext("2d", { willReadFrequently: true })!;
    let fs = mobile ? Math.min(W / 4.4, 90) : Math.min(W / 9.5, 120);
    o.font = `800 ${fs}px Arial, Helvetica, sans-serif`;
    const widest = Math.max(...lines.map((l) => o.measureText(l).width));
    if (widest > W * 0.88) fs *= (W * 0.88) / widest;
    o.font = `800 ${fs}px Arial, Helvetica, sans-serif`;
    o.textAlign = "center";
    o.textBaseline = "middle";
    o.fillStyle = "#fff";
    const lh = fs * 1.1;
    lines.forEach((l, i) => o.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * lh));
    const img = o.getImageData(0, 0, W, H).data;
    const step = Math.max(3, Math.round(fs / 17));
    const targets: [number, number][] = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (img[(y * W + x) * 4 + 3] > 128) targets.push([x - W / 2, y - H / 2]);
    const max = mobile ? 900 : 1600;
    while (targets.length > max) targets.splice(Math.floor(Math.random() * targets.length), 1);

    const ps: P[] = targets.map(([tx, ty], i) => {
      const arm = i % 3;
      const r = 40 + Math.random() * Math.min(W, H) * 0.55;
      return { a: (arm * Math.PI * 2) / 3 + r * 0.012 + (Math.random() - 0.5) * 0.5, r, z: (Math.random() - 0.5) * 260, tx, ty, tz: 0, s: 0.8 + Math.random() * 1.6, c: i % cols.length };
    });

    let raf = 0;
    const t0 = performance.now();
    const F = 520;
    const ease = (k: number) => k * k * (3 - 2 * k);

    const frame = (now: number) => {
      const t = now - t0;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = light ? "source-over" : "lighter";
      const form = ease(Math.min(1, Math.max(0, (t - 600) / 1500))); // 0 galaxy -> 1 name
      const spin = (t / 1000) * 1.4 * (1 - form) + 0.0;
      const tilt = 1.0 - form * 1.0; // galaxy plane tilted, name faces camera
      const cosT = Math.cos(tilt * 1.1);
      const sinT = Math.sin(tilt * 1.1);
      const zoom = 0.55 + 0.45 * ease(Math.min(1, t / 900));
      for (const p of ps) {
        const ang = p.a + spin * (1 + 60 / (p.r + 40));
        let gx = Math.cos(ang) * p.r;
        let gy = Math.sin(ang) * p.r;
        let gz = p.z;
        // tilt galaxy around X axis
        const y2 = gy * cosT - gz * sinT;
        const z2 = gy * sinT + gz * cosT;
        gy = y2;
        gz = z2;
        const x = gx + (p.tx - gx) * form;
        const y = gy + (p.ty - gy) * form;
        const z = gz + (0 - gz) * form;
        const k = (F / (F + z)) * zoom;
        const px = W / 2 + x * k;
        const py = H / 2 + y * k;
        const size = p.s * k * (1 + (1 - form) * 0.6) * (mobile ? 1.1 : 1.3);
        const depth = Math.max(0.25, Math.min(1, k));
        const c = form > 0.9 ? [textRgb, coreRgb][p.c % 2] : cols[p.c];
        const a = (light ? 0.75 : 0.85) * depth;
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, 6.2832);
        ctx.fill();
      }
      // glowing core during galaxy phase
      const coreA = (1 - form) * 0.9;
      if (coreA > 0.02) {
        const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 90);
        g.addColorStop(0, `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},${coreA})`);
        g.addColorStop(1, `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(W / 2 - 90, H / 2 - 90, 180, 180);
      }
      if (t >= TOTAL) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const safety = window.setTimeout(finish, TOTAL + 600);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  if (!show) return null;
  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[color:var(--t-bg)]"
      style={{ opacity: leaving ? 0 : 1, transform: leaving ? "scale(1.06)" : "scale(1)", transition: `opacity ${FADE}ms ease, transform ${FADE}ms ease`, pointerEvents: leaving ? "none" : "auto" }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <button
        type="button"
        onClick={finish}
        className="absolute bottom-6 right-6 rounded-full border border-[color:var(--t-a1)] px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[color:var(--t-text)] backdrop-blur"
        style={{ background: "rgba(var(--t-bg-rgb) / 0.55)" }}
      >
        Skip
      </button>
    </div>
  );
}
