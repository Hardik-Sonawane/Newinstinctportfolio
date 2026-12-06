"use client";

import { useEffect, useRef, useState } from "react";
import { tm, useThemeColors } from "@/lib/themeColors";
import { useLowPower } from "./hooks";

export type Milestone = {
  when: string;
  title: string;
  place: string;
  note: string;
  tags: string[];
  color: string;
};

export const MILESTONES: Milestone[] = [
  {
    when: "2021 – 2022",
    title: "Higher Secondary (HSC)",
    place: "Maharashtra State Board · Science Stream",
    note: "The base layer: physics, chemistry, maths and computer science.",
    tags: ["Physics", "Chemistry", "Mathematics", "Computer Science"],
    get color() { return tm("#7c5cff"); },
  },
  {
    when: "Aug 2023 – May 2027",
    title: "B.Tech, Computer Engineering",
    place: "Sanjivani College of Engineering · Data Science",
    note: "Currently studying. The track that turned curiosity into AI/ML.",
    tags: ["AI/ML", "Data Science", "Computer Vision", "Full Stack"],
    get color() { return tm("#a35cff"); },
  },
  {
    when: "First year",
    title: "3 complete AI/ML systems",
    place: "Built within the first year of college",
    note: "Plant disease detection, gesture interaction and more, shipped end to end.",
    tags: ["CNN", "MediaPipe", "Flask"],
    get color() { return tm("#c45cff"); },
  },
  {
    when: "Jan 2025 – Present",
    title: "AI/ML Project Developer",
    place: "Technical Contributor · College Projects / Freelance · Pune, MH",
    note: "Real-time projects, client builds and team products, still active.",
    tags: ["Computer Vision", "Full Stack", "Freelance"],
    get color() { return tm("#e879f9"); },
  },
  {
    when: "Feb 2026 – Jun 2026",
    title: "Data Analyst Intern",
    place: "AI Genius LLP",
    note: "Cleaned and explored e-commerce data, built dashboards and reports with sales and customer insights.",
    tags: ["Python", "SQL", "Excel", "Power BI"],
    get color() { return tm("#7c5cff"); },
  },
  {
    when: "Jun 2026 – Aug 2026",
    title: "Data Science Intern",
    place: "Celebal Technologies",
    note: "Built and tuned machine learning models, handled preprocessing, and improved accuracy with proper metrics.",
    tags: ["Machine Learning", "Preprocessing", "Model tuning"],
    get color() { return tm("#a35cff"); },
  },
  {
    when: "Ongoing",
    title: "Hackathons and events",
    place: "8+ hackathons · 12+ events attended",
    note: "Active hackathon participant and project competitor.",
    tags: ["Hackathons", "Team builds", "Problem solving"],
    get color() { return tm("#a35cff"); },
  },
];

export const STATS = [
  { v: "3", l: "AI systems built" },
  { v: "4+", l: "Real-time projects" },
  { v: "15+", l: "Tech stack depth" },
  { v: "12+", l: "Events attended" },
];

const RINGS = 14;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export default function Experience() {
  useThemeColors();
  const wrap = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const [wide, setWide] = useState(true);
  const low = useLowPower();

  useEffect(() => {
    if (low) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      setP(clamp(-r.top / Math.max(span, 1), 0, 1));
      setWide(window.innerWidth >= 640);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [low]);

  const n = MILESTONES.length;
  const active = Math.round(p * (n - 1));
  const accent = MILESTONES[active].color;

  const statsStrip = (
    <div className="relative px-5 pb-24 pt-4">
      <div className="mx-auto grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
        {STATS.map((s) => (
          <div
            key={s.l}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center backdrop-blur-md"
          >
            <p className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-3xl font-bold text-transparent">
              {s.v}
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">{s.l}</p>
          </div>
        ))}
      </div>
    </div>
  );

  // light fallback: a simple timeline instead of the pinned 3D tunnel
  if (low) {
    return (
      <section id="experience" className="relative px-5 pt-24">
        <div className="mx-auto max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">// 04 · Experience</p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-4xl">
            The <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">tunnel</span> I travelled through
          </h2>
          <div className="mt-10 space-y-6">
            {MILESTONES.map((m) => (
              <div
                key={m.title}
                className="relative overflow-hidden rounded-2xl border bg-[color:var(--t-bg2)]/80 p-5 backdrop-blur-md sm:p-6"
                style={{ borderColor: `${m.color}66`, boxShadow: `0 0 40px ${m.color}22` }}
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px"
                  style={{ background: `linear-gradient(to right, transparent, ${m.color}, transparent)` }}
                />
                <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color: m.color }}>
                  {m.when}
                </p>
                <h3 className="mt-2 text-lg font-bold text-white sm:text-xl">{m.title}</h3>
                <p className="mt-1 text-xs text-slate-300 sm:text-sm">{m.place}</p>
                <p className="mt-3 text-xs text-slate-400 sm:text-sm">{m.note}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {m.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border px-2.5 py-0.5 font-mono text-[11px]"
                      style={{ borderColor: `${m.color}55`, color: m.color, background: `${m.color}0d` }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        {statsStrip}
      </section>
    );
  }

  return (
    <section id="experience" className="relative">
      <div ref={wrap} style={{ height: `${n * 84}vh` }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          {/* dark scrim hides the fixed neural sphere so it does not bleed through the cards */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(var(--t-bg-rgb)/0.82)_0%,rgb(var(--t-bg-rgb)/0.94)_100%)]" />
          {/* tunnel rings */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{ perspective: "700px", perspectiveOrigin: "50% 50%" }}
          >
            {Array.from({ length: RINGS }).map((_, k) => {
              const t = (((k / RINGS - p * 2.2) % 1) + 1) % 1;
              const z = 600 - t * 3600;
              const o = clamp(1 - t, 0, 1) * clamp(t * 8, 0, 1) * 0.55;
              return (
                <div
                  key={k}
                  className="absolute left-1/2 top-1/2 rounded-[28%]"
                  style={{
                    width: "60vmin",
                    height: "60vmin",
                    marginLeft: "-30vmin",
                    marginTop: "-30vmin",
                    border: `1.5px solid ${accent}`,
                    boxShadow: `0 0 24px ${accent}66, inset 0 0 24px ${accent}33`,
                    opacity: o,
                    transform: `translateZ(${z}px) rotate(${k * 9 + p * 120}deg)`,
                    transition: "border-color 400ms, box-shadow 400ms",
                  }}
                />
              );
            })}
          </div>

          {/* heading */}
          <div className="absolute inset-x-0 top-0 z-10 px-5 pt-20 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">// 04 · Experience</p>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-4xl">
              The <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">tunnel</span> I travelled through
            </h2>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.3em] text-slate-400">
              Keep scrolling to fly forward
            </p>
          </div>

          {/* milestones */}
          <div
            className="absolute inset-0"
            style={{ perspective: "900px", perspectiveOrigin: "50% 50%" }}
          >
            {MILESTONES.map((m, i) => {
              const d = i / (n - 1) - p;
              const z = -d * 1700;
              const o = d < 0 ? 1 - -d / 0.08 : 1 - d / 0.09;
              const opacity = clamp(o, 0, 1);
              const side = wide ? (i % 2 === 0 ? -1 : 1) : 0;
              const x = `calc(${side} * min(14vw, 180px))`;
              return (
                <div
                  key={m.title}
                  className="absolute left-1/2 top-1/2 w-[86vw] max-w-md sm:w-[420px]"
                  style={{
                    marginLeft: "calc(-1 * min(43vw, 210px))",
                    marginTop: "-110px",
                    transform: `translate3d(${x}, 0, ${z}px)`,
                    opacity,
                    pointerEvents: opacity > 0.6 ? "auto" : "none",
                    willChange: "transform, opacity",
                  }}
                >
                  <div
                    className="relative overflow-hidden rounded-2xl border bg-[color:var(--t-bg2)]/95 p-5 backdrop-blur-md sm:p-6"
                    style={{ borderColor: `${m.color}66`, boxShadow: `0 0 50px ${m.color}33` }}
                  >
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-px"
                      style={{ background: `linear-gradient(to right, transparent, ${m.color}, transparent)` }}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_1px,transparent_1px,transparent_4px)]" />
                    <div className="relative">
                      <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color: m.color }}>
                        {m.when}
                      </p>
                      <h3 className="mt-2 text-lg font-bold text-white sm:text-xl">{m.title}</h3>
                      <p className="mt-1 text-xs text-slate-300 sm:text-sm">{m.place}</p>
                      <p className="mt-3 text-xs text-slate-400 sm:text-sm">{m.note}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {m.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border px-2.5 py-0.5 font-mono text-[11px]"
                            style={{ borderColor: `${m.color}55`, color: m.color, background: `${m.color}0d` }}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* progress rail */}
          <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
            {MILESTONES.map((m, i) => (
              <span
                key={m.title}
                className="h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: i === active ? 28 : 8,
                  background: i === active ? m.color : "rgba(255,255,255,0.2)",
                  boxShadow: i === active ? `0 0 12px ${m.color}` : "none",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {statsStrip}
    </section>
  );
}
