"use client";

import { ReactNode, useEffect, useRef } from "react";
import Hero from "./Hero";
import SkillBars from "./SkillBars";
import { Avatar } from "./PhotoFrame";
import { SKILLS } from "./About";
import { PODS, type Pod } from "./Projects";
import { MILESTONES, STATS as EXP_STATS, type Milestone } from "./Experience";
import { ITEMS, LANGS, type Item } from "./Credentials";

/**
 * Whole-page planet journey. No cards, no boxes: the page is a flight from
 * Neptune inward to the Sun. Scrolling flies the camera forward through
 * space; each planet carries one section as bare floating text beside it,
 * and its parts do the talking: Saturn's ring stones are the projects,
 * Jupiter's moons are the milestones, Mars' stones the credentials, and the
 * Sun is where you make contact. The WebGL background (SpaceJourney) drives
 * its camera from the same flight progress, so the planet of the current
 * stop is always right beside the text.
 *
 * `flight` is the shared live state: the stage writes it every frame and the
 * WebGL scene reads it.
 */
export const flight = { y: 0, sm: 0, p: 0, n: 7 };

type Panel = { id: string; node: ReactNode };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function jaggedPoly(seed: number, nPts = 8): string {
  const r = seeded(seed);
  const pts: string[] = [];
  for (let i = 0; i < nPts; i++) {
    const a = (i / nPts) * Math.PI * 2 + r() * 0.3;
    const rad = 58 + r() * 24;
    pts.push(`${(50 + Math.cos(a) * rad).toFixed(1)}% ${(50 + Math.sin(a) * rad).toFixed(1)}%`);
  }
  return `polygon(${pts.join(",")})`;
}

const ROCK_BG = [
  "conic-gradient(from 40deg at 30% 26%, rgb(var(--t-a1-rgb)/0.30), transparent 36%)",
  "conic-gradient(from 215deg at 72% 66%, rgb(var(--t-a3b-rgb)/0.24), transparent 46%)",
  "linear-gradient(160deg, #232836, #05060a 78%)",
].join(", ");

/** A small floating stone, the marker that carries a topic. Not a card. */
function Pebble({ seed, size = 13 }: { seed: number; size?: number }) {
  return (
    <span
      aria-hidden
      className="mt-1 inline-block shrink-0"
      style={{ width: size, height: size * 0.86, clipPath: jaggedPoly(seed), background: ROCK_BG }}
    />
  );
}

const HALO = { textShadow: "0 1px 16px var(--t-bg), 0 0 44px var(--t-bg), 0 0 8px var(--t-bg)" } as const;

/** A stop on the journey: bare text floating beside the planet. side = where the TEXT sits. */
function Shell({ side, children }: { side: "left" | "right"; children: ReactNode }) {
  return (
    <div className={`flex min-h-full w-full items-center px-5 pb-12 pt-20 sm:px-12 ${side === "left" ? "justify-start" : "justify-end"}`}>
      <div className={`w-full max-w-xl ${side === "right" ? "text-right" : ""}`} style={HALO}>
        {children}
      </div>
    </div>
  );
}

function Kick({ children }: { children: ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/90">{children}</p>;
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">{children}</h2>;
}

function Grad({ children }: { children: ReactNode }) {
  return (
    <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">{children}</span>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.3em] text-slate-400">{children}</p>;
}

function TLink({ href, children }: { href: string; children: ReactNode }) {
  const ext = href.startsWith("http");
  return (
    <a
      href={href}
      {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="font-mono text-sm font-semibold text-cyan-200 underline decoration-cyan-400/50 underline-offset-4 transition hover:text-cyan-100"
    >
      {children}
    </a>
  );
}

/* ---------- the stops ---------- */

function AboutStop() {
  return (
    <Shell side="left">
      <Kick>{"// 01 · Neptune · About"}</Kick>
      <H2>Inside the <Grad>mind</Grad> behind the machine</H2>
      <Note>The last planet before the long dark. This is where I come from.</Note>
      <div className="mt-8 flex items-center gap-5">
        <Avatar />
        <p className="font-mono text-xs uppercase tracking-widest text-violet-300">Profile.scan() → complete</p>
      </div>
      <p className="mt-6 text-base leading-relaxed text-slate-200 sm:text-lg">
        I am Hardik Sonawane, an AI/ML engineer and Computer Engineering student at Sanjivani College
        (B.Tech), specializing in Data Science. I build real-world intelligent systems, from CNN-based
        computer vision models to full-stack apps with AI built in.
      </p>
      <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
        I like the space where AI research meets real problems. I compete in hackathons, and I built 3
        complete AI/ML systems in my first year of college. Right now I am deepening my work in
        Generative AI: LLM-powered apps, AI agents and RAG, on top of machine learning, deep learning
        and computer vision.
      </p>
      <div className="mt-7 flex gap-8">
        {[["7+", "Projects"], ["8+", "Hackathons"], ["15+", "Technologies"]].map(([v, l]) => (
          <div key={l}>
            <div className="text-3xl font-bold text-cyan-200 sm:text-4xl">{v}</div>
            <div className="mt-1 font-mono text-[11px] uppercase tracking-widest text-slate-300">{l}</div>
          </div>
        ))}
      </div>
      <p className="mt-7 text-sm leading-relaxed text-slate-300">{SKILLS.join("  ·  ")}</p>
      <div className="mt-6">
        <TLink href="https://github.com/Hardik-Sonawane">github.com/Hardik-Sonawane ↗</TLink>
      </div>
    </Shell>
  );
}

function SkillsStop() {
  return (
    <Shell side="right">
      <Kick>{"// 02 · Uranus · Skills"}</Kick>
      <H2>The <Grad>instruments</Grad> on board</H2>
      <Note>Uranus spins on its side. So does my stack: deep in AI, upright in web.</Note>
      <div className="mt-8">
        <SkillBars />
      </div>
      <p className="mt-8 text-sm leading-relaxed text-slate-300">{SKILLS.join("  ·  ")}</p>
    </Shell>
  );
}

function ProjectEntry({ p, i }: { p: Pod; i: number }) {
  return (
    <div className="mt-10">
      <div className="flex items-start gap-3">
        <Pebble seed={i * 7 + 3} size={17} />
        <div>
          <h3 className="text-2xl font-bold text-white sm:text-3xl">{p.title}</h3>
          <p className="mt-1 font-mono text-xs uppercase tracking-widest" style={{ color: p.color }}>{p.tag}</p>
        </div>
      </div>
      <ul className="mt-3 space-y-1.5 pl-8 text-sm leading-relaxed text-slate-300">
        {p.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <p className="mt-2 pl-8 font-mono text-[11px] uppercase tracking-widest text-slate-400">{p.stack.join(" · ")}</p>
      {(p.github || p.live) && (
        <div className="mt-2 flex gap-5 pl-8">
          {p.github && <TLink href={p.github}>github ↗</TLink>}
          {p.live && <TLink href={p.live}>live ↗</TLink>}
        </div>
      )}
    </div>
  );
}

function ProjectsStop() {
  return (
    <Shell side="left">
      <Kick>{"// 03 · Saturn · Projects"}</Kick>
      <H2>Things I have <Grad>launched</Grad> into the verse</H2>
      <Note>Six stones ride Saturn&apos;s ring. One per project.</Note>
      {PODS.map((p, i) => (
        <ProjectEntry key={p.title} p={p} i={i} />
      ))}
    </Shell>
  );
}

function MilestoneEntry({ m, i }: { m: Milestone; i: number }) {
  return (
    <div className="mt-9">
      <div className="flex items-start gap-3">
        <Pebble seed={i * 13 + 5} size={15} />
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color: m.color }}>{m.when}</p>
          <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">{m.title}</h3>
          <p className="mt-0.5 text-sm text-slate-300">{m.place}</p>
        </div>
      </div>
      <p className="mt-2 pl-8 text-sm leading-relaxed text-slate-400">{m.note}</p>
      <p className="mt-1 pl-8 font-mono text-[11px] uppercase tracking-widest text-slate-500">{m.tags.join(" · ")}</p>
    </div>
  );
}

function ExperienceStop() {
  return (
    <Shell side="right">
      <Kick>{"// 04 · Jupiter · Experience"}</Kick>
      <H2>The <Grad>moons</Grad> I gathered on the way</H2>
      <Note>Seven moons orbit Jupiter. Seven milestones orbit me.</Note>
      {MILESTONES.map((m, i) => (
        <MilestoneEntry key={m.title} m={m} i={i} />
      ))}
      <p className="mt-10 text-sm font-semibold tracking-wide text-cyan-200">
        {EXP_STATS.map((s) => `${s.v} ${s.l}`).join("  ·  ")}
      </p>
    </Shell>
  );
}

function CredEntry({ it, i }: { it: Item; i: number }) {
  const color = it.group === "Certification" ? "#a35cff" : "#c45cff";
  return (
    <div className="mt-8">
      <div className="flex items-start gap-3">
        <Pebble seed={i * 17 + 11} size={15} />
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color }}>{it.group}</p>
          <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">{it.title}</h3>
          <p className="mt-0.5 text-sm text-slate-300">{it.by} · {it.tag}</p>
        </div>
      </div>
    </div>
  );
}

function CredentialsStop() {
  return (
    <Shell side="left">
      <Kick>{"// 05 · Mars · Credentials"}</Kick>
      <H2>Proof of <Grad>work</Grad>, carved in rock</H2>
      <Note>Mars keeps its records in stone.</Note>
      {ITEMS.map((it, i) => (
        <CredEntry key={it.title} it={it} i={i} />
      ))}
      <p className="mt-10 font-mono text-[11px] uppercase tracking-widest text-slate-400">
        Languages&nbsp;&nbsp;{LANGS.join("  ·  ")}
      </p>
    </Shell>
  );
}

function ContactStop() {
  return (
    <Shell side="right">
      <Kick>{"// 06 · The Sun · Contact"}</Kick>
      <H2>Open a <Grad>channel</Grad> to the verse</H2>
      <Note>End of the journey. The Sun answers every frequency.</Note>
      <p className="mt-6 text-base leading-relaxed text-slate-200 sm:text-lg">
        I am looking for internships and junior roles in AI/ML, Computer Vision and Data Science.
        Have a project or an opening? I usually reply within 24 hours.
      </p>
      <div className="mt-8 flex flex-col gap-4 text-lg">
        <TLink href="mailto:sonawanehardik080@gmail.com">sonawanehardik080@gmail.com</TLink>
        <TLink href="https://github.com/Hardik-Sonawane">github.com/Hardik-Sonawane ↗</TLink>
        <TLink href="https://linkedin.com/in/hardik-so">linkedin.com/in/hardik-so ↗</TLink>
      </div>
      <p className="mt-14 font-mono text-[11px] uppercase tracking-widest text-slate-500">
        © 2026 Hardik Sonawane · transmitted from the Neural Verse
      </p>
    </Shell>
  );
}

/* ---------- the flight path ---------- */

function buildPanels(): Panel[] {
  return [
    { id: "top", node: <Hero /> },
    { id: "about", node: <AboutStop /> },
    { id: "skills", node: <SkillsStop /> },
    { id: "projects", node: <ProjectsStop /> },
    { id: "experience", node: <ExperienceStop /> },
    { id: "credentials", node: <CredentialsStop /> },
    { id: "contact", node: <ContactStop /> },
  ];
}

const PANELS = buildPanels();

/* ---------- the stage ---------- */

type Flyer = { el: HTMLDivElement; inner: HTMLDivElement; id: string; h: number; start: number; pan: number; shown: boolean };


function Stage() {
  const wrapRefs = useRef<(HTMLDivElement | null)[]>([]);
  const innerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spacerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const flyers: Flyer[] = PANELS.map((p, i) => ({
      el: wrapRefs.current[i]!,
      inner: innerRefs.current[i]!,
      id: p.id,
      h: 800,
      start: 0,
      pan: 0,
      shown: i === 0,
    }));
    const n = flyers.length;
    flight.n = n;

    let H = window.innerHeight;
    const measure = () => {
      H = window.innerHeight;
      for (const f of flyers) {
        const hh = f.inner.offsetHeight;
        if (hh > 10) f.h = hh;
      }
    };
    const layout = () => {
      measure();
      const vis = Math.max(360, H - 100);
      let pos = 0;
      for (let i = 0; i < n; i++) {
        const f = flyers[i];
        f.start = pos;
        const base = i === 0 ? H * 0.4 : H * 0.8;
        f.pan = Math.max(0, f.h - vis) + base;
        pos += f.pan + H * 0.85;
      }
      if (spacerRef.current) spacerRef.current.style.height = `${Math.round(pos + H)}px`;
    };
    layout();

    const ro = new ResizeObserver(() => layout());
    flyers.forEach((f) => ro.observe(f.inner));
    window.addEventListener("resize", layout);

    // in-page anchors (nav, skip link) fly to that panel instead of native anchor scroll
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const id = a.getAttribute("href")!.slice(1);
      const idx = flyers.findIndex((f) => f.id === id);
      if (idx < 0) return;
      ev.preventDefault();
      window.scrollTo({ top: flyers[idx].start + 1, behavior: "smooth" });
    };
    document.addEventListener("click", onClick, true);

    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      flight.y = window.scrollY;
      flight.sm += (flight.y - flight.sm) * 0.16;
      if (Math.abs(flight.y - flight.sm) < 0.05) flight.sm = flight.y;
      const y = flight.sm;
      const P = (H / 2) / Math.tan((55 * Math.PI) / 360);

      let i = 0;
      while (i < n - 1 && y >= flyers[i].start + flyers[i].pan) i++;
      const f0 = flyers[i];
      const local = clamp((y - f0.start) / Math.max(1, f0.pan), 0, 1);
      const nxt = flyers[Math.min(n - 1, i + 1)];
      const gap = Math.max(1, nxt.start + nxt.pan - (f0.start + f0.pan));
      const te = easeIO(clamp((y - (f0.start + f0.pan)) / gap, 0, 1));
      flight.p = y < f0.start + f0.pan ? i : Math.min(n - 1, i + te);

      for (let j = 0; j < n; j++) {
        const f = flyers[j];
        const inWin = j >= i - 1 && j <= i + 2;
        const d = 2.2 + (j - flight.p) * 4.0;
        const off = P * (d / 2.2 - 1);
        const el = f.el;
        if (!inWin || d <= 0.32 || d > 6.9) {
          if (f.shown) { f.shown = false; el.style.display = "none"; }
          continue;
        }
        if (!f.shown) {
          f.shown = true;
          el.style.display = "";
          window.dispatchEvent(new Event("resize"));
        }
        const op =
          d < 1.7 ? clamp((d - 0.32) / 1.0, 0, 1) : d <= 3.4 ? 1 : clamp((5.15 - d) / 1.75, 0, 1);
        const drift = d > 2.2 ? (d - 2.2) * 34 * (j % 2 ? 1 : -1) : -(2.2 - d) * 26 * (j % 2 ? 1 : -1);
        el.style.transform = `translate3d(${drift.toFixed(2)}px, 0, ${(-off).toFixed(1)}px)`;
        el.style.opacity = op.toFixed(3);
        const pe = j === i ? "" : "none";
        if (el.style.pointerEvents !== pe) el.style.pointerEvents = pe;
        const lj = clamp((y - f.start) / Math.max(1, f.pan), 0, 1);
        const pan = easeOut(lj) * Math.max(0, f.h - Math.max(360, H - 100));
        f.inner.style.transform = pan > 0.5 ? `translate3d(0, ${(-pan).toFixed(1)}px, 0)` : "";
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", layout);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return (
    <>
      <style>{`@keyframes flightChip { 0%,100% { transform: translate3d(0,0,0) rotate(-2deg); } 50% { transform: translate3d(5px,-13px,0) rotate(3deg); } } .flight-chip { animation: flightChip 7s ease-in-out infinite; }`}</style>
      <div className="fixed inset-0 z-10 overflow-hidden" style={{ perspective: "calc((100vh / 2) / 0.520567)" }}>
        <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {PANELS.map((p, i) => (
            <div
              key={p.id}
              ref={(el) => { wrapRefs.current[i] = el; }}
              className="absolute inset-0 overflow-hidden"
              style={{ display: i === 0 ? undefined : "none", willChange: "transform, opacity" }}
            >
              <div ref={(el) => { innerRefs.current[i] = el; }} className="min-h-full">
                {p.node}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div ref={spacerRef} aria-hidden="true" />
    </>
  );
}

export default Stage;
