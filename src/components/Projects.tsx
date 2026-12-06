"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { tm, useThemeColors } from "@/lib/themeColors";
import { useLowPower } from "./hooks";

export type Pod = {
  title: string;
  tag: string;
  color: string;
  bullets: string[];
  stack: string[];
  live?: string;
  github?: string;
};

export const PODS: Pod[] = [
  {
    title: "Plant Disease Detection",
    tag: "AI-Powered Agricultural Intelligence",
    get color() { return tm("#a35cff"); },
    bullets: [
      "CNN model detects 15+ plant leaf diseases from leaf images",
      "Preprocessing and augmentation (rotation, flip, zoom) to cut overfitting",
      "Flask web deployment",
      "Evaluated with confusion matrix and F1-score",
    ],
    stack: ["Python", "TensorFlow", "CNN", "OpenCV", "Flask", "NumPy"],
    github: "https://github.com/Hardik-Sonawane/plant-final",
  },
  {
    title: "Recruit AI",
    tag: "AI ATS Resume Optimizer",
    get color() { return tm("#c45cff"); },
    bullets: [
      "Real-time resume matching score against job descriptions",
      "NLP keyword extraction with BERT, TF-IDF and cosine similarity",
      "Automated PDF parsing (PyPDF2) and auto-generated optimized resumes",
      "Docker and AWS cloud deployment",
    ],
    stack: ["React", "Django", "NLP (spaCy)", "BERT", "MySQL", "AWS"],
  },
  {
    title: "Gesture Connect",
    tag: "Vision-Based Gesture Interaction",
    get color() { return tm("#7c5cff"); },
    bullets: [
      "Real-time sign language and hand gesture recognition for deaf and mute users",
      "MediaPipe tracks 21 hand keypoints per hand",
      "Touchless interface control, AR/VR ready",
      "Low-latency gesture mapping",
    ],
    stack: ["Python", "MediaPipe", "OpenCV", "Hand Landmark Detection"],
  },
  {
    title: "AI Drone Swarm Response",
    tag: "Autonomous Disaster Management",
    get color() { return tm("#e879f9"); },
    bullets: [
      "Swarm intelligence coordination over ROS2 and MAVLink",
      "Real-time YOLOv8 human detection for search and rescue",
      "Dynamic A* rescue paths with a fault-tolerant mesh network",
      "No single point of failure",
    ],
    stack: ["YOLOv8", "ROS2", "MAVLink", "Gazebo", "A*", "React"],
    github: "https://github.com/wakharedevashree/disasterProject",
    live: "https://disasterproject-2-vf49.onrender.com",
  },
  {
    title: "Nath Clinic Platform",
    tag: "Healthcare Web Application",
    get color() { return tm("#a35cff"); },
    bullets: [
      "Full-stack app built for Nath Dental Care",
      "Secure patient authentication",
      "Real-time online appointment booking",
      "Responsive service catalog with dynamic data management",
    ],
    stack: ["Next.js", "React", "Tailwind CSS", "Node.js", "Vercel"],
    github: "https://github.com/Hardik-Sonawane/nath_clinic_front",
    live: "https://nathclinicfront.vercel.app/",
  },
  {
    title: "Siddhi Collection Store",
    tag: "MERN E-Commerce Platform (Group Project)",
    get color() { return tm("#c45cff"); },
    bullets: [
      "Full-stack e-commerce store for a retail clothing business",
      "Secure JWT authentication, cart and orders",
      "Custom admin dashboard for live inventory and orders",
      "Cloudinary media and MongoDB Atlas backend",
    ],
    stack: ["React", "Node.js", "Express", "MongoDB", "Tailwind"],
    github: "https://github.com/Tushar-Shinde-1/Cloth_Store_Siddhi-Collection_Project",
    live: "https://siddhis-admin.vercel.app/",
  },
];

const STEP = 360 / PODS.length;

export default function Projects() {
  useThemeColors();
  const low = useLowPower();
  const [active, setActive] = useState(0);
  const [cardW, setCardW] = useState(250);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const st = useRef({ angle: 0, target: 0, drag: false, lastX: 0, pause: 0, active: 0, visible: true });
  const stageRef = useRef<HTMLDivElement>(null);

  const radius = (cardW / 2) / Math.tan(Math.PI / PODS.length) + 40;

  useEffect(() => {
    const on = () => setCardW(window.innerWidth < 640 ? 190 : window.innerWidth < 1024 ? 230 : 260);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const goTo = useCallback((i: number) => {
    const s = st.current;
    // shortest path to pod i
    const cur = Math.round(-s.target / STEP);
    let diff = (((i - cur) % PODS.length) + PODS.length) % PODS.length;
    if (diff > PODS.length / 2) diff -= PODS.length;
    s.target = -(cur + diff) * STEP;
    s.pause = performance.now() + 9000;
  }, []);

  useEffect(() => {
    const s = st.current;
    let raf = 0;
    let last = performance.now();
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting;
    });
    if (stageRef.current) io.observe(stageRef.current);
    let nextAuto = performance.now() + 4500;

    function frame(t: number) {
      raf = requestAnimationFrame(frame);
      if (!s.visible) {
        last = t;
        return;
      }
      const dt = Math.min((t - last) / 1000, 0.1);
      last = t;
      if (!s.drag) {
        if (!low && t > s.pause && t > nextAuto) {
          s.target -= STEP;
          nextAuto = t + 4500;
        }
        if (s.drag === false && Math.abs(s.target - s.angle) > 0.01) {
          s.angle += (s.target - s.angle) * (1 - Math.exp(-5 * dt));
        }
      }
      if (ringRef.current) ringRef.current.style.transform = `translateZ(-${radius}px) rotateX(-8deg) rotateY(${s.angle}deg)`;
      let best = 0;
      let bestF = -2;
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = ((i * STEP + s.angle) * Math.PI) / 180;
        const f = Math.cos(a); // 1 = facing us
        if (f > bestF) {
          bestF = f;
          best = i;
        }
        el.style.opacity = String(0.2 + 0.8 * Math.max(0, (f + 0.25) / 1.25));
        el.style.filter = f < 0.55 ? "saturate(0.7)" : "none";
      });
      if (best !== s.active && !s.drag) {
        s.active = best;
        setActive(best);
      }
    }
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [radius, low]);

  function onDown(e: React.PointerEvent) {
    const s = st.current;
    s.drag = true;
    s.lastX = e.clientX;
    s.pause = performance.now() + 9000;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onMove(e: React.PointerEvent) {
    const s = st.current;
    if (!s.drag) return;
    const dx = e.clientX - s.lastX;
    s.lastX = e.clientX;
    s.angle += dx * 0.35;
    s.target = s.angle;
  }
  function onUp() {
    const s = st.current;
    if (!s.drag) return;
    s.drag = false;
    s.target = Math.round(s.angle / STEP) * STEP;
    const idx = ((Math.round(-s.target / STEP) % PODS.length) + PODS.length) % PODS.length;
    s.active = idx;
    setActive(idx);
  }

  const pod = PODS[active];

  return (
    <section id="projects" className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-24">
      <div className="w-full max-w-6xl">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">// 03 · Projects</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          Things I have <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">launched</span> into the verse
        </h2>
        <p className="mt-3 max-w-2xl text-sm text-slate-300/80 sm:text-base">
          Six neurons orbit one core. Drag the ring or tap a node to pull a project to the front.
        </p>

        <div
          ref={stageRef}
          className="relative mx-auto mt-10 h-[380px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[420px]"
          style={{ perspective: "1300px" }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-roledescription="3D carousel"
        >
          {/* nucleus glow */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background: `radial-gradient(circle, ${pod.color}55 0%, ${pod.color}11 45%, transparent 70%)`,
              transition: "background 600ms",
            }}
          />
          {/* orbit floor rings */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2"
            style={{ transform: "translate(-50%,-50%) translateY(150px) rotateX(78deg)", transformStyle: "preserve-3d" }}
          >
            {[1, 1.35].map((k) => (
              <div
                key={k}
                className="absolute rounded-full border"
                style={{
                  width: radius * 2 * k,
                  height: radius * 2 * k,
                  left: -radius * k,
                  top: -radius * k,
                  borderColor: `${pod.color}${k === 1 ? "55" : "22"}`,
                  boxShadow: k === 1 ? `0 0 30px ${pod.color}33, inset 0 0 30px ${pod.color}22` : "none",
                }}
              />
            ))}
          </div>

          <div
            ref={ringRef}
            className="absolute left-1/2 top-1/2"
            style={{
              width: cardW,
              height: 250,
              marginLeft: -cardW / 2,
              marginTop: -125,
              transformStyle: "preserve-3d",
              transform: `translateZ(-${radius}px)`,
            }}
          >
            {PODS.map((p, i) => (
              <div
                key={p.title}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                onClick={() => goTo(i)}
                className="absolute inset-0 flex flex-col justify-between rounded-2xl border p-5 backdrop-blur-sm"
                style={{
                  transform: `rotateY(${i * STEP}deg) translateZ(${radius}px)`,
                  borderColor: `${p.color}${i === active ? "aa" : "44"}`,
                  background: `linear-gradient(160deg, ${p.color}1f, rgb(var(--t-bg-rgb)/0.82) 60%)`,
                  boxShadow: i === active ? `0 0 50px ${p.color}44` : `0 0 18px ${p.color}18`,
                }}
              >
                <div>
                  <span className="font-mono text-[11px] tracking-[0.3em]" style={{ color: p.color }}>
                    NODE {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-2 text-lg font-bold leading-tight text-white sm:text-xl">{p.title}</h3>
                  <p className="mt-2 text-xs text-slate-300/80">{p.tag}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {p.stack.slice(0, 3).map((x) => (
                    <span
                      key={x}
                      className="rounded-full border px-2 py-0.5 font-mono text-[11px]"
                      style={{ borderColor: `${p.color}55`, color: p.color }}
                    >
                      {x}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* active project detail */}
        <div
          key={pod.title}
          className="mx-auto mt-4 max-w-3xl rounded-2xl border bg-white/[0.03] p-6 backdrop-blur-md"
          style={{ borderColor: `${pod.color}55`, boxShadow: `0 0 40px ${pod.color}22`, animation: "podIn 450ms ease-out" }}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color: pod.color }}>
            {pod.tag}
          </p>
          <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">{pod.title}</h3>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
            {pod.bullets.map((b) => (
              <li key={b} className="flex gap-2">
                <span style={{ color: pod.color }}>▸</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
          {(pod.live || pod.github) && (
            <div className="mt-5 flex flex-wrap gap-3">
              {pod.live && (
                <a
                  href={pod.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-[color:var(--t-on)] transition hover:scale-105"
                  style={{ background: pod.color, boxShadow: `0 0 22px ${pod.color}66` }}
                >
                  Live demo <span aria-hidden="true">↗</span>
                </a>
              )}
              {pod.github && (
                <a
                  href={pod.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition hover:scale-105 hover:bg-white/10"
                  style={{ borderColor: `${pod.color}88`, color: pod.color }}
                >
                  GitHub <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {pod.stack.map((x) => (
              <span
                key={x}
                className="rounded-full border px-2.5 py-0.5 font-mono text-[11px]"
                style={{ borderColor: `${pod.color}55`, color: pod.color, background: `${pod.color}0d` }}
              >
                {x}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-3 flex justify-center gap-0" role="tablist" aria-label="Projects">
          {PODS.map((p, i) => (
            <button
              key={p.title}
              onClick={() => goTo(i)}
              aria-label={p.title}
              aria-selected={i === active}
              className="flex h-11 items-center justify-center px-1.5"
            >
              <span
                className="block h-2.5 rounded-full transition-all"
                style={{ width: i === active ? 28 : 10, background: i === active ? p.color : "rgba(255,255,255,0.25)" }}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
