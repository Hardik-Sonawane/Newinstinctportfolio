"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Tilt3D from "./Tilt3D";
import { useLowPower } from "./hooks";

type Item = { title: string; by: string; tag: string };

const CERTS: Item[] = [
  { title: "Data Science Certification (300 Hours)", by: "Sanjivani College of Engineering", tag: "300 hrs" },
  { title: "E-Business", by: "NPTEL (recognized certification)", tag: "NPTEL" },
  { title: "Agentic AI Engineering Masterclass 2026", by: "Udemy", tag: "2026" },
  { title: "Generative AI for Engineers", by: "CodeSignal", tag: "GenAI" },
];

const ACHIEVEMENTS: Item[] = [
  { title: "Published research paper", by: "IoT-Enabled Smart Humidity and Temperature Monitoring System (MAT Journal)", tag: "Paper" },
  { title: "Copyright", by: "ML-Based Patient Appointment No-Show Prediction System", tag: "©" },
  { title: "Copyright", by: "FSM-Based Chatbot with State Management", tag: "©" },
];

const LANGS = ["English · Professional", "Marathi · Native", "Hindi · Native"];

/** Fades and flips a block in from depth when it scrolls into view. */
function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div style={{ perspective: "1000px" }}>
      <div
        ref={ref}
        style={{
          opacity: on ? 1 : 0,
          transform: on ? "rotateX(0) translateZ(0)" : "rotateX(38deg) translateY(40px) translateZ(-160px)",
          transformOrigin: "50% 100%",
          transition: `opacity 700ms ease ${delay}ms, transform 900ms cubic-bezier(.2,.8,.2,1) ${delay}ms`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

function Badge({ item, color, index, tilt }: { item: Item; color: string; index: number; tilt: boolean }) {
  const body = (
    <div
      className="relative h-full overflow-hidden rounded-2xl border bg-[#070b17]/85 p-5 backdrop-blur-md"
      style={{ borderColor: `${color}66`, boxShadow: `0 20px 50px -20px ${color}88, 0 0 30px ${color}22`, transformStyle: "preserve-3d" }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(to right, transparent, ${color}, transparent)` }} />
      <div className="cred-sheen pointer-events-none absolute inset-0" />
      <div className="flex items-start justify-between gap-3" style={{ transform: "translateZ(30px)" }}>
        <span className="font-mono text-3xl font-bold leading-none" style={{ color, textShadow: `0 0 18px ${color}` }}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <span
          className="cred-float rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-widest"
          style={{ borderColor: `${color}77`, color, background: `${color}14`, animationDelay: `${index * 0.4}s` }}
        >
          {item.tag}
        </span>
      </div>
      <p className="mt-4 text-sm font-semibold text-white sm:text-base" style={{ transform: "translateZ(22px)" }}>
        {item.title}
      </p>
      <p className="mt-1 text-xs text-slate-400 sm:text-sm" style={{ transform: "translateZ(12px)" }}>
        {item.by}
      </p>
    </div>
  );
  return tilt ? (
    <Tilt3D max={10} scale={1.03} glare={0.12} className="h-full">
      {body}
    </Tilt3D>
  ) : (
    body
  );
}

function Cube() {
  const faces = ["Python", "ML", "CV", "GenAI", "RAG", "Data"];
  const t = [
    "rotateY(0deg)",
    "rotateY(90deg)",
    "rotateY(180deg)",
    "rotateY(-90deg)",
    "rotateX(90deg)",
    "rotateX(-90deg)",
  ];
  return (
    <div aria-hidden="true" className="hidden h-28 w-28 shrink-0 sm:block" style={{ perspective: "600px" }}>
      <div className="cred-cube relative h-full w-full" style={{ transformStyle: "preserve-3d" }}>
        {faces.map((f, i) => (
          <div
            key={f}
            className="absolute inset-0 flex items-center justify-center border border-cyan-300/50 bg-cyan-400/10 font-mono text-xs uppercase tracking-widest text-cyan-200"
            style={{ transform: `${t[i]} translateZ(56px)`, boxShadow: "inset 0 0 24px rgba(34,211,238,0.25)" }}
          >
            {f}
          </div>
        ))}
      </div>
    </div>
  );
}

function Group({ heading, color, items, tilt, base }: { heading: string; color: string; items: Item[]; tilt: boolean; base: number }) {
  return (
    <div>
      <h3 className="mb-4 flex items-center gap-3 font-mono text-sm uppercase tracking-[0.3em]" style={{ color }}>
        <span className="h-px w-8" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
        {heading}
      </h3>
      <div className="grid gap-5 sm:grid-cols-2">
        {items.map((c, i) => (
          <Reveal key={c.title + c.by} delay={(base + i) * 110}>
            <Badge item={c} color={color} index={i} tilt={tilt} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}

export default function Credentials() {
  const low = useLowPower();
  return (
    <section id="credentials" className="relative flex items-center justify-center px-5 py-24">
      <style>{`
        @keyframes credSpin { from { transform: rotateX(-22deg) rotateY(0deg); } to { transform: rotateX(-22deg) rotateY(360deg); } }
        @keyframes credFloat { 0%,100% { transform: translateY(0) translateZ(40px); } 50% { transform: translateY(-5px) translateZ(40px); } }
        @keyframes credSheen { 0% { transform: translateX(-120%) skewX(-18deg); } 60%,100% { transform: translateX(220%) skewX(-18deg); } }
        .cred-cube { animation: credSpin 14s linear infinite; }
        .cred-float { animation: credFloat 3.2s ease-in-out infinite; }
        .cred-sheen::after { content:""; position:absolute; top:0; bottom:0; width:40%; left:0; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.08),transparent); animation: credSheen 6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .cred-cube, .cred-float, .cred-sheen::after { animation: none; } }
      `}</style>
      <div className="w-full max-w-5xl">
        <div className="flex items-center justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 05 · Credentials"}</p>
            <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
              Proof of <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">work</span>
            </h2>
            <p className="mt-3 max-w-md text-sm text-slate-400">Certified learning, published research and registered copyrights.</p>
          </div>
          {!low && <Cube />}
        </div>
        <div className="mt-12 space-y-12">
          <Group heading="Certifications" color="#22d3ee" items={CERTS} tilt={!low} base={0} />
          <Group heading="Achievements" color="#a78bfa" items={ACHIEVEMENTS} tilt={!low} base={0} />
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-slate-400">Languages</span>
          {LANGS.map((l) => (
            <span key={l} className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-100">{l}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
