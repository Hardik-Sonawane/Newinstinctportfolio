"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import Hero from "../Hero";
import { PODS } from "../Projects";
import { MILESTONES } from "../Experience";
import { ITEMS, LANGS } from "../Credentials";
import PerfHud from "./PerfHud";

/**
 * Layer 3 (information presentation) + the scroll track that drives the
 * Layer 1/2 universe. The page itself is only a tall invisible track:
 * scrolling writes a 0..n-1 flight position, the Universe canvas moves the
 * camera along its spline, and these full-screen typography overlays fade in
 * as the camera approaches each celestial object. No cards anywhere.
 */

export const flight = { y: 0, p: 0, n: 7 };

// Inlined from About.tsx so this branch stays self-contained (main's About has no SKILLS export).
const SKILLS = [
  "Python",
  "SQL",
  "C++",
  "JavaScript",
  "TensorFlow",
  "OpenCV",
  "MediaPipe",
  "YOLOv8",
  "Generative AI",
  "RAG",
  "AI Agents",
  "Power BI",
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const HALO = { textShadow: "0 1px 14px var(--t-bg), 0 0 26px var(--t-bg), 0 0 60px var(--t-bg), 0 0 110px var(--t-bg)" } as const;

function Kick({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--t-mute)]">{children}</p>;
}
function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight text-[color:var(--t-text)] sm:text-6xl">{children}</h2>;
}
function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 max-w-md text-sm leading-relaxed text-[color:var(--t-mute)] sm:text-base">{children}</p>;
}
function TLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="pointer-events-auto inline-block text-lg font-semibold text-[color:var(--t-text)] underline decoration-[color:var(--t-a1)] decoration-2 underline-offset-4">
      {children}
    </a>
  );
}

type Stop = { id: string; side: "left" | "right"; node: ReactNode };

function AboutStop() {
  return (
    <>
      <Kick>{"// 01 · Neptune · About"}</Kick>
      <H2>Hardik Sonawane</H2>
      <Note>
        AI/ML engineer and data scientist. I build AI that sees, learns and moves: computer vision, deep learning
        and full-stack products around them.
      </Note>
      <div className="mt-8 flex gap-8">
        {[["7+", "Projects"], ["8+", "Hackathons"], ["15+", "Technologies"]].map(([v, l]) => (
          <div key={l}>
            <div className="text-3xl font-extrabold text-[color:var(--t-text)]">{v}</div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-[color:var(--t-mute)]">{l}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function SkillsStop() {
  return (
    <>
      <Kick>{"// 02 · Uranus · Skills"}</Kick>
      <H2>Skills in orbit</H2>
      <Note>Uranus carries the toolkit on its tilted ring.</Note>
      <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3">
        {SKILLS.map((s) => (
          <span key={s} className="text-base font-semibold text-[color:var(--t-text)] sm:text-lg">
            {s}
          </span>
        ))}
      </div>
    </>
  );
}

function ProjectsStop({ sub }: { sub: number }) {
  const i = clamp(Math.floor(sub * PODS.length), 0, PODS.length - 1);
  const p = PODS[i];
  return (
    <>
      <Kick>{`// 03 · Saturn · Projects ${i + 1}/${PODS.length}`}</Kick>
      <H2>{p.title}</H2>
      <Note>{p.tag}</Note>
      <ul className="mt-5 space-y-2 text-sm leading-relaxed text-[color:var(--t-text)] sm:text-base">
        {p.bullets.slice(0, 3).map((pt) => (
          <li key={pt}>· {pt}</li>
        ))}
      </ul>
      <div className="mt-6 flex gap-6">
        {p.github && <TLink href={p.github}>github ↗</TLink>}
        {p.live && <TLink href={p.live}>live ↗</TLink>}
      </div>
    </>
  );
}

function ExperienceStop() {
  return (
    <>
      <Kick>{"// 04 · Jupiter · Experience"}</Kick>
      <H2>Moons of work</H2>
      <Note>Every milestone rides its own moon around Jupiter.</Note>
      <ul className="mt-8 space-y-5">
        {MILESTONES.map((m) => (
          <li key={m.title}>
            <div className="text-lg font-bold text-[color:var(--t-text)]">{m.title}</div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[color:var(--t-mute)]">{m.place}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

function CredentialsStop() {
  return (
    <>
      <Kick>{"// 05 · Mars · Credentials"}</Kick>
      <H2>Carved in rock</H2>
      <Note>Mars keeps its records in stone.</Note>
      <ul className="mt-8 space-y-3">
        {ITEMS.map((it) => (
          <li key={it.title + it.by} className="text-sm text-[color:var(--t-text)] sm:text-base">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[color:var(--t-mute)]">{it.group} · </span>
            {it.title}
          </li>
        ))}
      </ul>
      <p className="mt-8 font-mono text-[11px] uppercase tracking-widest text-[color:var(--t-mute)]">
        Languages&nbsp;&nbsp;{LANGS.join("  ·  ")}
      </p>
    </>
  );
}

function ContactStop() {
  return (
    <>
      <Kick>{"// 06 · The Sun · Contact"}</Kick>
      <H2>Open a channel</H2>
      <Note>End of the journey. The Sun answers every frequency. Internships and junior roles in AI/ML, Computer Vision and Data Science.</Note>
      <div className="mt-8 flex flex-col gap-4 text-lg">
        <TLink href="mailto:sonawanehardik080@gmail.com">sonawanehardik080@gmail.com</TLink>
        <TLink href="https://github.com/Hardik-Sonawane">github.com/Hardik-Sonawane ↗</TLink>
        <TLink href="https://linkedin.com/in/hardik-so">linkedin.com/in/hardik-so ↗</TLink>
      </div>
      <p className="mt-12 font-mono text-[11px] uppercase tracking-widest text-[color:var(--t-mute)]">
        © 2026 Hardik Sonawane · transmitted from the Neural Verse
      </p>
    </>
  );
}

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
        setS((prev) => (Math.abs(flight.p - prev) > 0.002 ? flight.p : prev));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const win = 0.42;
  const heroOn = s < 0.8;
  const stops: Stop[] = [
    { id: "about", side: "left", node: <AboutStop /> },
    { id: "skills", side: "right", node: <SkillsStop /> },
    { id: "projects", side: "left", node: <ProjectsStop sub={clamp((s - 3 + win) / (2 * win), 0, 0.999)} /> },
    { id: "experience", side: "right", node: <ExperienceStop /> },
    { id: "credentials", side: "left", node: <CredentialsStop /> },
    { id: "contact", side: "right", node: <ContactStop /> },
  ];

  return (
    <>
      <div ref={trackRef} aria-hidden="true" style={{ height: `${(flight.n + 2) * 100}vh` }} />
      <div className="pointer-events-none fixed inset-0 z-10">
        {heroOn && (
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{ opacity: clamp(1 - s / 0.7, 0, 1) }}
          >
            <Hero />
          </div>
        )}
        {stops.map((st, k) => {
          const i = k + 1;
          const d = Math.abs(s - i);
          const op = clamp(1 - d / win, 0, 1);
          if (op <= 0.001) return null;
          return (
            <div
              key={st.id}
              className={`absolute inset-0 flex items-center px-6 pb-14 pt-24 sm:px-14 ${st.side === "left" ? "justify-start" : "justify-end"}`}
              style={{ opacity: op, transform: `translateY(${(1 - op) * 26}px)` }}
            >
              <div className={`w-full max-w-xl ${st.side === "right" ? "text-right" : ""} ${st.side === "right" ? "[&_.flex]:justify-end" : ""}`} style={HALO}>
                {st.node}
              </div>
            </div>
          );
        })}
      </div>
      <PerfHud />
    </>
  );
}
