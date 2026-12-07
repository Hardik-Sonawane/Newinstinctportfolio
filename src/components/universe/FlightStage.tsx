"use client";

/**
 * FlightStage owns only the scroll track that drives the camera (flight.p,
 * 0..n-1), the hero overlay and the perf HUD. Every section's content lives
 * INSIDE the universe, attached to its planet, moons and stones
 * (Universe.tsx), never as text floating in empty space.
 */
import { useEffect, useRef, useState } from "react";
import PerfHud from "./PerfHud";
import { isCoarse } from "../hooks";

// p runs -1..n: 0..n-1 is the journey; the extra unit past each end is the
// deep-space overview (step 4).
export const flight = { y: 0, p: 0, n: 7 };

/** Free-look state: drag/gyro camera offsets on top of the scroll spline. */
export const lookRig = {
  yaw: 0, pitch: 0, tyaw: 0, tpitch: 0,
  dragging: false, lx: 0, ly: 0, axis: null as null | "h" | "v", lastMove: 0,
  gyro: false, a0: null as number | null, b0: null as number | null, alpha: 0, beta: 0,
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function FlightStage() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  const [gyro, setGyro] = useState(false);
  const coarse = isCoarse();

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = trackRef.current;
      if (el) {
        const total = el.offsetHeight - window.innerHeight;
        const y = clamp(window.scrollY / Math.max(1, total), 0, 1);
        flight.y = y * (flight.n + 1) - 1;
        // light smoothing here; the scene adds its own damping on top
        flight.p += (flight.y - flight.p) * 0.18;
        // React only re-renders while the hero fade can still change (and
        // again near the far end, so fast jumps past 1.2 still hide it).
        if (flight.p < 1.2 || flight.p > 5.9) setS((prev) => (Math.abs(flight.p - prev) > 0.002 ? flight.p : prev));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // Fresh load starts at the hero (one stretch up from the top of the
    // track); the stretch above it is the deep-space overview.
    const el = trackRef.current;
    if (el && window.scrollY < 2 && !window.location.hash) {
      window.scrollTo(0, (el.offsetHeight - window.innerHeight) / (flight.n + 1));
    }
    // The avatar's "#top" should mean the first page (the hero), not the
    // overview stretch above it.
    const topLink = document.querySelector('a[href="#top"]');
    const onTop = (e: Event) => {
      e.preventDefault();
      const el2 = trackRef.current;
      if (el2) window.scrollTo({ top: (el2.offsetHeight - window.innerHeight) / (flight.n + 1), behavior: "smooth" });
    };
    topLink?.addEventListener("click", onTop);
    return () => {
      cancelAnimationFrame(raf);
      topLink?.removeEventListener("click", onTop);
    };
  }, []);

  return (
    <>
      {/* +5 not +2: two extra 100vh stretches, one past each end, are the
          deep-space exits; per-pixel flight speed stays as before. */}
      <div ref={trackRef} aria-hidden="true" style={{ height: `${(flight.n + 5) * 100}vh` }} />
      {/* The hero itself (name, photo, welcome) lives inside the universe;
          only the tap targets stay as DOM, pinned to the bottom. */}
      {s < 0.8 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-end px-6 pb-10"
          style={{ opacity: clamp(1 - s / 0.7, 0, 1) }}
        >
          <h1 className="sr-only">Hardik Sonawane</h1>
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-4">
            <a
              href="#projects"
              className="rounded-full bg-cyan-400 px-7 py-3 text-sm font-semibold text-[color:var(--t-on)] shadow-[0_0_25px_rgb(var(--t-a1-rgb)/0.5)] transition hover:scale-105 hover:bg-cyan-300"
            >
              Explore projects
            </a>
            <a
              href="#contact"
              className="rounded-full border border-violet-400/60 bg-white/5 px-7 py-3 text-sm font-semibold text-violet-200 backdrop-blur transition hover:scale-105 hover:border-violet-300 hover:bg-violet-500/20"
            >
              Contact me
            </a>
            <a
              href="/2-Hardik_Sonawane_Resume.pdf"
              download="Hardik_Sonawane_Resume.pdf"
              className="rounded-full border border-cyan-300/60 bg-cyan-400/10 px-7 py-3 text-sm font-semibold text-cyan-200 backdrop-blur transition hover:scale-105 hover:bg-cyan-400/25"
            >
              ↓ Download resume
            </a>
          </div>
          <div className="mt-8 flex flex-col items-center gap-2 text-cyan-300/70 [@media(max-height:680px)]:hidden">
            <span className="font-mono text-[11px] uppercase tracking-[0.35em]">Scroll to dive in</span>
            <span className="h-10 w-px animate-pulse bg-gradient-to-b from-cyan-300 to-transparent" />
          </div>
        </div>
      )}
      <PerfHud />
      <a
        href="/CREDITS.md"
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-3 right-3 z-30 font-mono"
        style={{ fontSize: 9, letterSpacing: "0.12em", color: "var(--t-mute)", opacity: 0.6 }}
      >
        planet textures: solarsystemscope (CC BY 4.0)
      </a>
      {coarse && (
        <button
          type="button"
          onClick={async () => {
            if (gyro) {
              lookRig.gyro = false;
              setGyro(false);
              return;
            }
            try {
              const d = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
              if (d.requestPermission) {
                const r = await d.requestPermission();
                if (r !== "granted") return;
              }
            } catch {
              return;
            }
            lookRig.a0 = null;
            lookRig.gyro = true;
            setGyro(true);
          }}
          aria-pressed={gyro}
          className="fixed left-3 z-30 rounded-full border px-3 py-2 font-mono text-[10px] tracking-widest"
          style={{
            bottom: 56,
            borderColor: "color-mix(in oklab, var(--t-mute) 40%, transparent)",
            color: gyro ? "var(--t-a1)" : "var(--t-mute)",
            background: "color-mix(in oklab, var(--t-bg) 55%, transparent)",
            backdropFilter: "blur(6px)",
          }}
        >
          {gyro ? "MOTION LOOK ON" : "MOTION LOOK"}
        </button>
      )}
    </>
  );
}
