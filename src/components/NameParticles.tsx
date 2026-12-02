"use client";

import { useEffect, useRef } from "react";
import { useLowPower } from "./hooks";

const BUCKETS = 6;
type P = { x: number; y: number; z: number; tx: number; ty: number; tz: number; vx: number; vy: number; hue: number };

export default function NameParticles({ text = "Hardik Sonawane" }: { text?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const low = useLowPower();

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let particles: P[] = [];
    let w = 0;
    let h = 0;
    const dpr = 1;
    const mouse = { x: -9999, y: -9999, nx: 0, ny: 0 };
    let rotX = 0;
    let rotY = 0;

    function build() {
      w = wrap.clientWidth;
      const mobile = w < 640;
      const lines = mobile ? text.split(" ") : [text];
      let fontSize = mobile ? Math.min(w / 5.2, 80) : Math.min(w / 8.5, 120);
      const meas = document.createElement("canvas").getContext("2d")!;
      meas.font = `800 ${fontSize}px Arial, Helvetica, sans-serif`;
      const widest = Math.max(...lines.map((l) => meas.measureText(l.toUpperCase()).width));
      if (widest > w * 0.9) fontSize *= (w * 0.9) / widest;
      const lineH = fontSize * 1.05;
      h = Math.ceil(lineH * lines.length + fontSize * 0.3);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d")!;
      o.fillStyle = "#fff";
      o.font = `800 ${fontSize}px Arial, Helvetica, sans-serif`;
      o.textAlign = "center";
      o.textBaseline = "middle";
      lines.forEach((l, i) => o.fillText(l.toUpperCase(), w / 2, fontSize * 0.65 + i * lineH));
      const data = o.getImageData(0, 0, w, h).data;
      const gap = low ? (mobile ? 6 : 7) : mobile ? 4 : 4;
      const next: P[] = [];
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          if (data[(y * w + x) * 4 + 3] > 128) {
            const z = (Math.random() - 0.5) * 36;
            const old = particles[next.length];
            next.push({
              x: old ? old.x : reduced ? x - w / 2 : x - w / 2 + (Math.random() - 0.5) * 700,
              y: old ? old.y : reduced ? y - h / 2 : y - h / 2 + (Math.random() - 0.5) * 500,
              z: old ? old.z : z,
              tx: x - w / 2,
              ty: y - h / 2,
              tz: z,
              vx: 0,
              vy: 0,
              hue: x / w,
            });
          }
        }
      }
      particles = next;
    }

    function onMove(e: PointerEvent) {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left - w / 2;
      mouse.y = e.clientY - r.top - h / 2;
      mouse.nx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ny = (e.clientY / window.innerHeight - 0.5) * 2;
    }

    let last = 0;
    function draw(t: number) {
      const dt = Math.min((t - last) / 1000 || 0.016, 0.6);
      last = t;
      const ease = 1 - Math.exp(-7 * dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
            const idle = reduced ? 0 : Math.sin(t / 2500) * 0.12;
      rotY += (mouse.nx * 0.28 + idle - rotY) * ease * 0.5;
      rotX += (-mouse.ny * 0.16 - rotX) * ease * 0.5;
      const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      const persp = 700;
      const cxm = w / 2, cym = h / 2;
      const buckets: number[][] = Array.from({ length: BUCKETS }, () => []);
      for (const p of particles) {
        let gx = p.tx, gy = p.ty;
        const dx = p.tx - mouse.x, dy = p.ty - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 100 * 100) {
          const d = Math.sqrt(d2) || 1;
          const f = (100 - d) / 100;
          gx += (dx / d) * f * 60;
          gy += (dy / d) * f * 60;
        }
        p.x += (gx - p.x) * ease;
        p.y += (gy - p.y) * ease;
        const z = p.tz + (reduced ? 0 : Math.sin(t / 900 + p.tx * 0.02) * 6);
        const x1 = p.x * cy + z * sy;
        const z1 = -p.x * sy + z * cy;
        const y2 = p.y * cx - z1 * sx;
        const z2 = p.y * sx + z1 * cx;
        const s = persp / (persp + z2);
        const px = cxm + x1 * s;
        const py = cym + y2 * s;
        const r = Math.max(1.6, 2.4 * s);
        const b = Math.min(BUCKETS - 1, Math.floor(p.hue * BUCKETS));
        const arr = buckets[b];
        arr.push(px - r / 2, py - r / 2, r);
      }
      for (let b = 0; b < BUCKETS; b++) {
        const arr = buckets[b];
        ctx.fillStyle = `hsl(${185 + (b / BUCKETS) * 95},100%,68%)`;
        for (let i = 0; i < arr.length; i += 3) ctx.fillRect(arr[i], arr[i + 1], arr[i + 2], arr[i + 2]);
      }
    }

    function frame(t: number) {
      draw(t);
      raf = requestAnimationFrame(frame);
    }

    let cleanup: (() => void) | undefined;
    build();
    if (reduced) {
      // one static frame, no loop
      draw(1000);
    } else {
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) {
          if (!raf) {
            last = 0;
            raf = requestAnimationFrame(frame);
          }
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      });
      io.observe(wrap);
      window.addEventListener("pointermove", onMove);
      cleanup = () => {
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
      };
    }
    const ro = new ResizeObserver(() => {
      build();
      if (reduced) draw(1000);
    });
    ro.observe(wrap);
    return () => {
      cancelAnimationFrame(raf);
      cleanup?.();
      ro.disconnect();
    };
  }, [text, low]);

  return (
    <div ref={wrapRef} className="mt-4 w-full max-w-5xl">
      <h1 className="sr-only">{text}</h1>
      <canvas ref={canvasRef} aria-hidden="true" className="mx-auto block" />
    </div>
  );
}
