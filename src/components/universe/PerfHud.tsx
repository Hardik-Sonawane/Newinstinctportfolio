"use client";

import { useEffect, useState } from "react";

/**
 * ?perf=1 on-screen performance HUD. The Universe scene writes raw numbers
 * to window.__perfU from inside the render loop; this DOM panel just prints
 * them twice a second. Built so real fps / frame time can be read on a
 * physical phone, where we cannot profile remotely.
 */
export default function PerfHud() {
  const [on, setOn] = useState(false);
  const [txt, setTxt] = useState("warming up");
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("perf")) return;
    const id0 = setTimeout(() => setOn(true), 0);
    const id = setInterval(() => {
      const p = (window as unknown as { __perfU?: { fps: number; avg: number; p95: number; dpr: number; calls: number; tris: number; tier: number } }).__perfU;
      if (!p) return;
      setTxt(
        `${p.fps.toFixed(0)} fps · ${p.avg.toFixed(1)}ms avg · ${p.p95.toFixed(1)}ms p95 · dpr ${p.dpr.toFixed(2)} · ${p.calls} calls · ${(p.tris / 1000).toFixed(0)}k tris · tier ${p.tier}`
      );
    }, 500);
    return () => { clearTimeout(id0); clearInterval(id); };
  }, []);
  if (!on) return null;
  return (
    <div className="pointer-events-none fixed bottom-2 left-2 z-[95] rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-lime-300">
      {txt}
    </div>
  );
}
