"use client";

import { useEffect, useRef, useState } from "react";

type Theme = "dark" | "cherry";
const KEY = "hs-theme";
const OVERLAY: Record<Theme, string> = { dark: "#030006", cherry: "#2b010b" };

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");
  const veil = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "cherry" ? "cherry" : "dark");
  }, []);

  const apply = (next: Theme) => {
    document.documentElement.dataset.theme = next === "cherry" ? "cherry" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    window.dispatchEvent(new Event("themechange"));
    setTheme(next);
  };

  const choose = (next: Theme) => {
    if (next === theme || busy.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = veil.current;
    if (!el || reduce) {
      apply(next);
      return;
    }
    // 0.6s fade: dip to the new background, swap, fade back (3D scenes lerp their colours meanwhile)
    busy.current = true;
    el.style.background = OVERLAY[next];
    el.style.transition = "opacity 280ms ease-in";
    el.style.opacity = "0.92";
    window.setTimeout(() => {
      apply(next);
      el.style.transition = "opacity 320ms ease-out";
      el.style.opacity = "0";
      window.setTimeout(() => {
        busy.current = false;
      }, 330);
    }, 290);
  };

  const btn = (t: Theme, label: string) => (
    <button
      type="button"
      aria-pressed={theme === t}
      onClick={() => choose(t)}
      className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-widest transition ${
        theme === t ? "bg-cyan-400 text-[color:var(--t-on)] shadow-[0_0_14px_rgb(var(--t-a1-rgb)/0.55)]" : "text-slate-300 hover:text-cyan-300"
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      <div role="group" aria-label="Theme" className="flex items-center gap-0.5 rounded-full border border-cyan-400/30 bg-white/5 p-0.5">
        {btn("dark", "Dark")}
        {btn("cherry", "Colour")}
      </div>
      <div ref={veil} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70]" style={{ opacity: 0 }} />
    </>
  );
}
