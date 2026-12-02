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
  { kind: "out", text: "PHONE      +91 82084 65312", href: "tel:+918208465312", accent: "#a78bfa" },
  { kind: "out", text: "GITHUB     github.com/Hardik-Sonawane", href: "https://github.com/Hardik-Sonawane", accent: "#34d399" },
  { kind: "out", text: "LINKEDIN   linkedin.com/in/hardik-so", href: "https://linkedin.com/in/hardik-so", accent: "#22d3ee" },
  { kind: "out", text: "X          x.com/hardik_son58587", href: "https://x.com/hardik_son58587", accent: "#f472b6" },
  { kind: "out", text: "INSTAGRAM  instagram.com/hardik.sonawane.200", href: "https://www.instagram.com/hardik.sonawane.200", accent: "#a78bfa" },
  { kind: "out", text: "LOCATION   Pune, Maharashtra, India", accent: "#34d399" },
  { kind: "cmd", text: "status" },
  { kind: "out", text: "Open to internships and junior AI/ML roles. Channel open, transmission welcome.", accent: "#22d3ee" },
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
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 05 · Contact"}</p>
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

        <div className="mt-8 flex flex-col items-center gap-3">
          <a
            href="mailto:sonawanehardik080@gmail.com"
            className="rounded-full border border-cyan-300/60 bg-cyan-400/10 px-8 py-3 font-mono text-sm uppercase tracking-widest text-cyan-200 shadow-[0_0_30px_rgba(34,211,238,0.25)] transition-all hover:bg-cyan-400/20 hover:shadow-[0_0_45px_rgba(34,211,238,0.45)]"
          >
            Send a transmission
          </a>
          <p className="font-mono text-xs text-slate-500">© 2026 Hardik Sonawane · transmitted from the Neural Verse</p>
        </div>
      </div>
    </section>
  );
}
