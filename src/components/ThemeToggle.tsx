"use client";

import { useEffect, useRef, useState } from "react";
import { THEMES, THEME_KEY, type ThemeId } from "@/lib/themes";

/** Black-hole button (same size as the header photo) that opens a 3D theme picker. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeId>("dark");
  const [open, setOpen] = useState(false);
  const veil = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cur = document.documentElement.dataset.theme as ThemeId | undefined;
    setTheme(THEMES.some((t) => t.id === cur) ? (cur as ThemeId) : "dark");
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const apply = (next: ThemeId) => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    window.dispatchEvent(new Event("themechange"));
    setTheme(next);
  };

  const choose = (next: ThemeId) => {
    if (busy.current) return;
    if (next === theme) {
      setOpen(false);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = veil.current;
    setOpen(false);
    if (!el || reduce) {
      apply(next);
      return;
    }
    // 0.6s fade: dip to the new background, swap, fade back (3D scenes lerp their colours meanwhile)
    busy.current = true;
    el.style.background = THEMES.find((t) => t.id === next)!.bg;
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

  return (
    <>
      <div ref={wrap} className="relative">
        <button
          type="button"
          aria-label="Choose colour theme"
          aria-haspopup="true"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="bh-btn relative block h-9 w-9 shrink-0 rounded-full transition hover:scale-105"
        >
          <span className="bh-halo" />
          <span className="bh-disc" />
          <span className="bh-lens" />
          <span className="bh-hole" />
          <span className="bh-ring" />
        </button>

        {open && (
          <div
            role="group"
            aria-label="Colour themes"
            className="theme-menu absolute right-0 top-[calc(100%+14px)] z-[80] w-[min(92vw,360px)] rounded-2xl border border-cyan-400/30 bg-[color:var(--t-bg2)]/95 p-3 shadow-[0_24px_60px_rgb(0_0_0/0.45),0_0_40px_rgb(var(--t-a1-rgb)/0.25)] backdrop-blur-xl"
          >
            <p className="px-1 pb-2 font-mono text-[10px] uppercase tracking-[0.25em] text-cyan-300">Choose a theme</p>
            <ul className="grid grid-cols-2 gap-2 [perspective:900px]">
              {THEMES.map((t, i) => {
                const on = t.id === theme;
                return (
                  <li key={t.id} className="theme-item" style={{ animationDelay: `${i * 45}ms` }}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => choose(t.id)}
                      className={`theme-card flex min-h-[48px] w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
                        on ? "border-cyan-400 bg-cyan-400/15" : "border-white/10 bg-white/5 hover:border-cyan-400/60"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="theme-orb h-8 w-8 shrink-0 rounded-full"
                        style={{
                          background: `radial-gradient(circle at 32% 28%, ${t.s[0]} 0%, ${t.s[1]} 45%, ${t.s[2]} 100%)`,
                          boxShadow: `0 6px 14px ${t.s[2]}66, inset 0 0 0 1px rgb(128 128 128 / 0.25)`,
                        }}
                      />
                      <span className="min-w-0 flex-1 text-[12px] font-semibold leading-tight text-white">{t.name}</span>
                      {on && <span aria-hidden="true" className="text-xs text-cyan-300">✓</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
      <div ref={veil} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70]" style={{ opacity: 0 }} />
    </>
  );
}
