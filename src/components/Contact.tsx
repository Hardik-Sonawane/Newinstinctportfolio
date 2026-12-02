"use client";

import { useEffect, useRef, useState } from "react";
import Tilt3D from "./Tilt3D";

type TermLine = {
  kind: "cmd" | "out";
  text: string;
  href?: string;
  accent?: string;
};

const LINES: TermLine[] = [
  { kind: "cmd", text: "contact --all" },
  { kind: "out", text: "EMAIL      sonawanehardik080@gmail.com", href: "mailto:sonawanehardik080@gmail.com", accent: "#22d3ee" },
  { kind: "out", text: "GITHUB     github.com/Hardik-Sonawane", href: "https://github.com/Hardik-Sonawane", accent: "#34d399" },
  { kind: "out", text: "LINKEDIN   linkedin.com/in/hardik-so", href: "https://linkedin.com/in/hardik-so", accent: "#22d3ee" },
  { kind: "out", text: "LOCATION   Pune, Maharashtra, India", accent: "#34d399" },
  { kind: "cmd", text: "status" },
  { kind: "out", text: "Open to AI/ML, Data Science and Computer Vision internships and junior roles. Channel open, transmission welcome.", accent: "#22d3ee" },
];

const TOTAL = LINES.reduce((n, l) => n + l.text.length, 0);

export default function Contact() {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started.current) {
          started.current = true;
          io.disconnect();
          const t0 = performance.now();
          const tick = (now: number) => {
            const n = Math.min(TOTAL, Math.floor((now - t0) / 14));
            setShown(n);
            if (n < TOTAL) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  let budget = shown;
  const done = shown >= TOTAL;

  return (
    <section id="contact" ref={ref} className="relative flex min-h-screen items-center justify-center px-5 py-24">
      <div className="relative w-full max-w-4xl">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 06 · Contact"}</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          Open a <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">channel</span> to the verse
        </h2>

        <Tilt3D max={5} scale={1.01} glare={0.12} className="mt-10" innerClassName="rounded-2xl">
        <div className="relative overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#05070f]/85 shadow-[0_0_70px_rgba(34,211,238,0.16)] backdrop-blur-md" style={{ transformStyle: "preserve-3d" }}>
          <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(34,211,238,0.045)_0px,rgba(34,211,238,0.045)_1px,transparent_1px,transparent_4px)]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />

          <div className="relative flex items-center gap-2 border-b border-cyan-400/20 px-4 py-3" style={{ transform: "translateZ(24px)" }}>
            <span className="h-3 w-3 rounded-full bg-pink-400/80" />
            <span className="h-3 w-3 rounded-full bg-violet-400/80" />
            <span className="h-3 w-3 rounded-full bg-cyan-300/80" />
            <span className="ml-3 font-mono text-xs text-slate-400">hardik@neural-verse: ~/contact</span>
            <span className={`ml-auto font-mono text-[11px] uppercase tracking-widest ${done ? "text-emerald-300" : "text-cyan-300/70"}`}>
              {done ? "● connected" : "… receiving"}
            </span>
          </div>

          <div className="relative px-4 py-5 font-mono text-[13px] leading-7 sm:px-6 sm:text-sm" style={{ transform: "translateZ(18px)" }}>
            {LINES.map((l, i) => {
              if (budget <= 0) return null;
              const take = Math.min(l.text.length, budget);
              budget -= take;
              const full = take === l.text.length;
              const part = l.text.slice(0, take);
              const lastVisible = budget <= 0;
              const body =
                full && l.href ? (
                  <a
                    href={l.href}
                    {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="transition-colors hover:underline"
                    style={{ color: l.accent }}
                  >
                    {part}
                  </a>
                ) : (
                  <span style={{ color: l.accent ?? (l.kind === "cmd" ? "#e6f6ff" : "#cbd5e1") }}>{part}</span>
                );
              return (
                <p key={i} className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {l.kind === "cmd" ? (
                    <span className="text-violet-300">hardik@neural-verse:~$ </span>
                  ) : (
                    <span className="text-cyan-300/60">{"> "}</span>
                  )}
                  {body}
                  {lastVisible && !done && <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-cyan-300 align-middle" />}
                </p>
              );
            })}
            {done && (
              <p>
                <span className="text-violet-300">hardik@neural-verse:~$ </span>
                <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-cyan-300 align-middle" />
              </p>
            )}
          </div>
        </div>
        </Tilt3D>

        <div className="mt-8 flex flex-col items-center gap-4">
          <p className="max-w-xl text-center text-sm text-slate-300/90 sm:text-base">
            I am looking for internships and junior roles in AI/ML, Computer Vision and Data Science. Have a project or
            an opening? I usually reply within 24 hours.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="mailto:sonawanehardik080@gmail.com"
              className="rounded-full border border-cyan-300/60 bg-cyan-400/10 px-8 py-3 font-mono text-sm uppercase tracking-widest text-cyan-200 shadow-[0_0_30px_rgba(34,211,238,0.25)] transition-all hover:bg-cyan-400/20 hover:shadow-[0_0_45px_rgba(34,211,238,0.45)]"
            >
              Send a transmission
            </a>
            <a
              href="/2-Hardik_Sonawane_Resume.pdf"
              download="Hardik_Sonawane_Resume.pdf"
              className="rounded-full bg-cyan-400 px-8 py-3 font-mono text-sm font-semibold uppercase tracking-widest text-[#05070f] shadow-[0_0_30px_rgba(34,211,238,0.45)] transition hover:scale-105 hover:bg-cyan-300"
            >
              ↓ Resume
            </a>
          </div>
          <div className="flex items-center gap-3">
            <a href="https://github.com/Hardik-Sonawane" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-cyan-300 hover:text-cyan-200">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>
            </a>
            <a href="https://linkedin.com/in/hardik-so" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-cyan-300 hover:text-cyan-200">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>
            </a>
            <a href="mailto:sonawanehardik080@gmail.com" aria-label="Email" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-cyan-300 hover:text-cyan-200">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
            </a>
          </div>
          <p className="font-mono text-xs text-slate-500">© 2026 Hardik Sonawane · transmitted from the Neural Verse</p>
        </div>
      </div>
    </section>
  );
}
