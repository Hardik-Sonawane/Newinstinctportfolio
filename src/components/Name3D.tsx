"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useLowPower } from "./hooks";

/** Number of stacked copies behind the front face that form the 3D depth. */
const LAYERS = 16;
/** Depth step per layer in px. */
const STEP = 1.2;

/** Layer colour: deep cyan at the front edge fading to deep violet at the back. */
function layerColor(i: number) {
  const t = i / LAYERS;
  const r = Math.round(14 + (46 - 14) * t);
  const g = Math.round(116 + (16 - 116) * t);
  const b = Math.round(144 + (128 - 144) * t);
  return `rgb(${r},${g},${b})`;
}

function NameText({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      className={`block text-center font-sans text-[clamp(2.9rem,11.5vw,7.5rem)] font-extrabold uppercase leading-[1.02] tracking-tight ${className}`}
      style={style}
    >
      Hardik
      <br className="sm:hidden" />
      {" "}Sonawane
    </span>
  );
}

/**
 * The name as solid 3D display type: a gradient front face with real
 * extruded depth behind it (stacked text layers in preserve-3d space),
 * a soft neon glow, a slow float, and a gentle tilt toward the cursor.
 * Pure DOM/CSS - no canvas - so it stays smooth on phones.
 */
export default function Name3D() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const low = useLowPower();

  useEffect(() => {
    if (low) return;
    const scene = sceneRef.current;
    if (!scene) return;

    let raf = 0;
    let running = false;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      scene.style.transform = `rotateX(${cy.toFixed(2)}deg) rotateY(${cx.toFixed(2)}deg)`;
      if (Math.abs(tx - cx) > 0.02 || Math.abs(ty - cy) > 0.02) {
        raf = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };
    const start = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };
    const onMove = (e: PointerEvent) => {
      const r = scene.getBoundingClientRect();
      // Tilt from the cursor position relative to the name's centre.
      tx = Math.max(-8, Math.min(8, ((e.clientX - (r.left + r.width / 2)) / r.width) * 10));
      ty = Math.max(-6, Math.min(6, -((e.clientY - (r.top + r.height / 2)) / r.height) * 8));
      start();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      start();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [low]);

  return (
    <div
      className="relative mt-2 flex select-none justify-center"
      style={{ perspective: "900px" }}
    >
      {/* Soft neon glow: a blurred copy behind the scene. A CSS filter flattens
          preserve-3d, so the glow must be a sibling of the 3D scene, not a parent. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <NameText
          className="text-cyan-400/60"
          style={{ filter: "blur(20px)" }}
        />
      </div>

      {/* Floating wrapper keeps the preserve-3d chain alive. */}
      <div
        className={low ? "" : "animate-[nameFloat_7s_ease-in-out_infinite]"}
        style={{ transformStyle: "preserve-3d" }}
      >
        <div
          ref={sceneRef}
          className="relative"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Front face: gradient display type (the accessible name). */}
          <h1 className="relative m-0" style={{ transform: "translateZ(0px)" }}>
            <NameText className="bg-gradient-to-r from-cyan-300 via-sky-100 to-violet-400 bg-clip-text text-transparent" />
          </h1>

          {/* Extrusion: stacked dark copies receding in Z. */}
          {Array.from({ length: LAYERS }, (_, k) => k + 1).map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-0"
              style={{
                transform: `translateZ(${(-i * STEP).toFixed(1)}px)`,
                color: layerColor(i),
              }}
            >
              <NameText />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
