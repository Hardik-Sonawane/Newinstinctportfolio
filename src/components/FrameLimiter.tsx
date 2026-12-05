"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

/**
 * Caps a Canvas to `fps` frames per second. Use with `<Canvas frameloop="demand">`.
 * Phones render the heavy scenes at 30fps with steady frame pacing instead of
 * chasing 60 and stuttering; the GPU and battery get half the work.
 */
export default function FrameLimiter({ fps, active = true }: { fps: number; active?: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = 0;
    const gap = 1000 / fps - 2;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last >= gap) {
        last = t;
        invalidate();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fps, active, invalidate]);
  return null;
}
