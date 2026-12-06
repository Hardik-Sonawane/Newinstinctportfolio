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

export const flight = { y: 0, p: 0, n: 7 };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function FlightStage() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);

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
    </>
  );
}
