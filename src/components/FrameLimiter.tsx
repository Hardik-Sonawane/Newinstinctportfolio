"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/**
 * Keeps a Canvas sharp and smooth by measuring real frame time. It starts at
 * the sharpest resolution the device allows and only steps the pixel ratio down
 * when frames actually get slow, then back up when there is headroom again.
 * If even the lowest step is slow, it flags the page (data-perf="low") so
 * heavy CSS effects such as backdrop blur can switch off.
 */
export default function AdaptiveQuality({ max, min = 1 }: { max: number; min?: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ t: 0, n: 0, level: max, calm: 0, wait: 3, warm: 0 });

  useFrame((_, dt) => {
    const s = st.current;
    if (dt > 0.25) return; // tab was hidden or scene was paused
    s.t += dt;
    s.n++;
    if (s.t < 1) return;
    const ms = (s.t / s.n) * 1000;
    s.t = 0;
    s.n = 0;
    if (s.warm < 2) { s.warm++; return; } // ignore start-up compile hitches
    if (ms > 21) {
      // under ~48fps: drop quality one step
      s.calm = 0;
      if (s.level > min) {
        s.level = Math.max(min, +(s.level - 0.25).toFixed(2));
        s.wait = Math.min(s.wait * 2, 24); // go back up more slowly next time
        setDpr(s.level);
      } else if (ms > 28) {
        document.documentElement.dataset.perf = "low";
      }
    } else if (ms < 18.5 && s.level < max) {
      s.calm++;
      if (s.calm >= s.wait) {
        s.calm = 0;
        s.level = Math.min(max, +(s.level + 0.25).toFixed(2));
        setDpr(s.level);
      }
    } else {
      s.calm = 0;
    }
  });
  return null;
}
