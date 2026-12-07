"use client";

/**
 * FlightStage owns only the scroll track that drives the camera (flight.p,
 * 0..n-1), the hero overlay and the perf HUD. Every section's content lives
 * INSIDE the universe, attached to its planet, moons and stones
 * (Universe.tsx), never as text floating in empty space.
 */
import { useEffect, useRef, useState } from "react";
import Hero from "../Hero";
import PerfHud from "./PerfHud";
import { isCoarse } from "../hooks";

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
        flight.y = y * (flight.n - 1);
        // light smoothing here; the scene adds its own damping on top
        flight.p += (flight.y - flight.p) * 0.18;
        // React only re-renders while the hero fade can still change.
        if (flight.p < 1.2) setS((prev) => (Math.abs(flight.p - prev) > 0.002 ? flight.p : prev));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      <div ref={trackRef} aria-hidden="true" style={{ height: `${(flight.n + 2) * 100}vh` }} />
      {s < 0.8 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{ opacity: clamp(1 - s / 0.7, 0, 1) }}
        >
          <Hero />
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
