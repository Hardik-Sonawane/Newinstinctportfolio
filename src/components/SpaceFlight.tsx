"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import Hero from "./Hero";
import About from "./About";
import Skills from "./Skills";
import Contact from "./Contact";
import { PODS, type Pod } from "./Projects";
import { MILESTONES, STATS as EXP_STATS, type Milestone } from "./Experience";
import { ITEMS, LANGS, type Item } from "./Credentials";

/**
 * Whole-page space flight. The page is one continuous journey: a fixed 3D
 * stage holds every section as a panel, and scrolling flies the camera
 * forward through space. Each panel approaches out of the depth, rests in
 * front of the camera while its content pans through, then rushes past.
 * Every card rides its own rocky asteroid slab, and the WebGL background
 * (SpaceJourney) drives its camera from the same flight progress, so planets
 * and rocks pass by in step with the panels.
 *
 * `flight` is the shared live state: the stage writes it every frame and the
 * WebGL scene reads it.
 */
export const flight = { y: 0, sm: 0, p: 0, n: 28 };

type Panel = { id: string; node: ReactNode };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** Blobby asteroid outline; the same seed always gives the same rock. */
function jaggedPoly(seed: number, nPts = 12): string {
  const r = seeded(seed);
  const pts: string[] = [];
  for (let i = 0; i < nPts; i++) {
    const a = (i / nPts) * Math.PI * 2 + r() * 0.28;
    const rad = 60 + r() * 20;
    pts.push(`${(50 + Math.cos(a) * rad * 1.04).toFixed(1)}% ${(50 + Math.sin(a) * rad * 0.92).toFixed(1)}%`);
  }
  return `polygon(${pts.join(",")})`;
}

const ROCK_BG = [
  "conic-gradient(from 40deg at 30% 26%, rgb(var(--t-a1-rgb)/0.26), transparent 34%)",
  "conic-gradient(from 215deg at 72% 66%, rgb(var(--t-a3b-rgb)/0.20), transparent 44%)",
  "conic-gradient(from 130deg at 55% 90%, rgb(var(--t-a2-rgb)/0.14), transparent 42%)",
  "linear-gradient(160deg, #191c28, #04050a 78%)",
].join(", ");

/** The asteroid slab a card rides on: a big jagged rock behind it plus small drifting chips. */
function Rock({ seed, className = "" }: { seed: number; className?: string }) {
  const r = seeded(seed);
  const chips = Array.from({ length: 3 }, (_, i) => ({
    clip: jaggedPoly(seed * 31 + i * 7, 8),
    w: 34 + r() * 50,
    x: r() > 0.5 ? 86 + r() * 18 : -4 - r() * 18,
    y: 2 + r() * 88,
    dur: 6 + r() * 6,
    delay: -r() * 8,
  }));
  return (
    <div aria-hidden className={`pointer-events-none absolute -inset-10 -z-10 sm:-inset-14 ${className}`}>
      <div className="absolute inset-0" style={{ clipPath: jaggedPoly(seed), background: ROCK_BG }} />
      <div
        className="absolute inset-0"
        style={{
          clipPath: jaggedPoly(seed),
          transform: "scale(0.996) translate(0.35%, 0.5%)",
          background: "linear-gradient(200deg, rgb(var(--t-a1-rgb)/0.10), transparent 45%)",
          mixBlendMode: "screen",
        }}
      />
      {chips.map((c, i) => (
        <div
          key={i}
          className="flight-chip absolute"
          style={{
            clipPath: c.clip,
            background: ROCK_BG,
            width: c.w,
            height: c.w * 0.8,
            left: `${c.x}%`,
            top: `${c.y}%`,
            animationDuration: `${c.dur}s`,
            animationDelay: `${c.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

const panelShell =
  "relative mx-auto flex min-h-full w-full max-w-3xl items-center justify-center px-4 pb-10 pt-20 sm:px-6 sm:pt-24";

function Card({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={`relative w-full ${wide ? "max-w-2xl" : "max-w-xl"} rounded-2xl border p-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:p-7`}
      style={{
        borderColor: "rgb(var(--t-a1-rgb)/0.35)",
        background: "color-mix(in srgb, var(--t-bg) 80%, #05060c)",
        boxShadow: "0 24px 60px rgba(0,0,0,0.45), 0 0 44px rgb(var(--t-a1-rgb)/0.14)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-x-6 top-0 h-px"
        style={{ background: "linear-gradient(to right, transparent, rgb(var(--t-a1-rgb)/0.85), transparent)" }}
      />
      {children}
    </div>
  );
}

function Kick({ children }: { children: ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{children}</p>;
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">{children}</h2>;
}

function Grad({ children }: { children: ReactNode }) {
  return (
    <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">{children}</span>
  );
}

function Pill({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="rounded-full border px-2.5 py-0.5 font-mono text-[11px]"
      style={
        color
          ? { borderColor: `${color}55`, color, background: `${color}0d` }
          : { borderColor: "rgb(var(--t-a1-rgb)/0.4)", color: "#cfe9ff", background: "rgb(var(--t-a1-rgb)/0.10)" }
      }
    >
      {children}
    </span>
  );
}

/* ---------- deck pieces ---------- */

function Deck({ n, no, title, sub }: { n: number; no: string; title: ReactNode; sub: ReactNode }) {
  return (
    <div className={panelShell}>
      <div className="relative w-full max-w-xl">
        <Rock seed={900 + n} />
        <Card>
          <Kick>{"// "}{no}</Kick>
          <H2>{title}</H2>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">{sub}</p>
          <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.35em] text-slate-400">
            Keep scrolling to fly to the next asteroid
          </p>
        </Card>
      </div>
    </div>
  );
}

function ProjectCard({ p, i }: { p: Pod; i: number }) {
  return (
    <div className={panelShell}>
      <div className="relative w-full max-w-xl">
        <Rock seed={i * 7 + 3} />
        <Card>
          <Kick>{"// 03 · Project "}{i + 1}{" / "}{PODS.length}</Kick>
          <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{p.title}</h3>
          <p className="mt-1 font-mono text-xs uppercase tracking-widest" style={{ color: p.color }}>{p.tag}</p>
          <ul className="mt-4 space-y-1.5 text-sm text-slate-300">
            {p.bullets.map((b) => (
              <li key={b} className="flex gap-2">
                <span style={{ color: p.color }}>▸</span>
                {b}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <Pill key={s} color={p.color}>{s}</Pill>
            ))}
          </div>
          {(p.github || p.live) && (
            <div className="mt-5 flex flex-wrap gap-3">
              {p.github && (
                <a href={p.github} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full border border-violet-400/60 bg-white/5 px-5 text-sm font-semibold text-violet-200 transition hover:scale-105 hover:bg-violet-500/20">
                  GitHub
                </a>
              )}
              {p.live && (
                <a href={p.live} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full border border-cyan-400/60 bg-cyan-400/10 px-5 text-sm font-semibold text-cyan-200 transition hover:scale-105 hover:bg-cyan-400/20">
                  Live site
                </a>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function MilestoneCard({ m, i }: { m: Milestone; i: number }) {
  return (
    <div className={panelShell}>
      <div className="relative w-full max-w-xl">
        <Rock seed={i * 13 + 5} />
        <Card>
          <Kick>{"// 04 · Milestone "}{i + 1}{" / "}{MILESTONES.length}</Kick>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color: m.color }}>{m.when}</p>
          <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{m.title}</h3>
          <p className="mt-1 text-sm text-slate-300">{m.place}</p>
          <p className="mt-3 text-sm text-slate-400">{m.note}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {m.tags.map((t) => (
              <Pill key={t} color={m.color}>{t}</Pill>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function StatsCard() {
  return (
    <div className={panelShell}>
      <div className="relative w-full max-w-xl">
        <Rock seed={87} />
        <Card>
          <Kick>{"// 04 · By the numbers"}</Kick>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {EXP_STATS.map((s) => (
              <div key={s.l} className="rounded-2xl border border-violet-400/30 bg-violet-500/10 px-3 py-4 text-center">
                <div className="text-3xl font-bold text-cyan-200 sm:text-4xl">{s.v}</div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-widest text-slate-300">{s.l}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function CredCard({ it, i }: { it: Item; i: number }) {
  const color = it.group === "Certification" ? "#a35cff" : "#c45cff";
  return (
    <div className={panelShell}>
      <div className="relative w-full max-w-xl">
        <Rock seed={i * 17 + 11} />
        <Card>
          <Kick>{"// 05 · "}{it.group}{" "}{i + 1}{" / "}{ITEMS.length}</Kick>
          <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{it.title}</h3>
          <p className="mt-2 text-sm text-slate-300">{it.by}</p>
          <div className="mt-4">
            <Pill color={color}>{it.tag}</Pill>
          </div>
        </Card>
      </div>
    </div>
  );
}

function LangCard() {
  return (
    <div className={panelShell}>
      <div className="relative w-full max-w-xl">
        <Rock seed={42} />
        <Card>
          <Kick>{"// 05 · Languages"}</Kick>
          <div className="mt-4 flex flex-wrap gap-2">
            {LANGS.map((l) => (
              <Pill key={l}>{l}</Pill>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/** Mounts children only once they first become visible: canvases sized while
 * their panel is hidden (display:none) would never measure themselves. */
function LazyShow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || on) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return <div ref={ref}>{on ? children : null}</div>;
}

/* ---------- the flight path ---------- */

function buildPanels(): Panel[] {
  const out: Panel[] = [];
  out.push({ id: "top", node: <Hero /> });
  out.push({ id: "about", node: <div className="relative"><Rock seed={101} className="-inset-6 sm:-inset-10" /><About /></div> });
  out.push({ id: "skills", node: <div className="relative"><Rock seed={131} className="-inset-4 sm:-inset-8" /><LazyShow><Skills /></LazyShow></div> });
  out.push({
    id: "projects",
    node: <Deck n={3} no="03 · Projects" title={<>Things I have <Grad>launched</Grad> into the verse</>}
      sub={<>Six projects ride their own asteroids ahead. Fly on: each one stops beside you, then falls behind as the next one drifts in.</>} />,
  });
  PODS.forEach((p, i) => out.push({ id: `project-${i}`, node: <ProjectCard p={p} i={i} /> }));
  out.push({
    id: "experience",
    node: <Deck n={4} no="04 · Experience" title={<>The <Grad>flight log</Grad> so far</>}
      sub={<>The milestones that got me here, each carved into its own rock.</>} />,
  });
  MILESTONES.forEach((m, i) => out.push({ id: `milestone-${i}`, node: <MilestoneCard m={m} i={i} /> }));
  out.push({ id: "exp-stats", node: <StatsCard /> });
  out.push({
    id: "credentials",
    node: <Deck n={5} no="05 · Credentials" title={<>Proof of <Grad>work</Grad></>}
      sub={<>Certifications, research and copyrights, drifting in one after another.</>} />,
  });
  ITEMS.forEach((it, i) => out.push({ id: `cred-${i}`, node: <CredCard it={it} i={i} /> }));
  out.push({ id: "langs", node: <LangCard /> });
  out.push({ id: "contact", node: <div className="relative"><Rock seed={151} className="-inset-6 sm:-inset-10" /><LazyShow><Contact /></LazyShow></div> });
  return out;
}

const PANELS = buildPanels();

/* ---------- the stage ---------- */

type Flyer = { el: HTMLDivElement; inner: HTMLDivElement; id: string; h: number; start: number; pan: number; shown: boolean };

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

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
          d < 1.7 ? clamp((d - 0.32) / 1.0, 0, 1) : d <= 3.4 ? 1 : clamp((6.9 - d) / 3.5, 0, 1);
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
