"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import Hero from "../Hero";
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
// All portfolio data below is inlined from the components so this branch
// stays self-contained (main does not export these constants).
const PODS = [
  {
    title: "Plant Disease Detection",
    tag: "AI-Powered Agricultural Intelligence",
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
const MILESTONES = [
  {
    when: "2021 – 2022",
    title: "Higher Secondary (HSC)",
    place: "Maharashtra State Board · Science Stream",
    note: "The base layer: physics, chemistry, maths and computer science.",
    tags: ["Physics", "Chemistry", "Mathematics", "Computer Science"],
  },
  {
    when: "Aug 2023 – May 2027",
    title: "B.Tech, Computer Engineering",
    place: "Sanjivani College of Engineering · Data Science",
    note: "Currently studying. The track that turned curiosity into AI/ML.",
    tags: ["AI/ML", "Data Science", "Computer Vision", "Full Stack"],
  },
  {
    when: "First year",
    title: "3 complete AI/ML systems",
    place: "Built within the first year of college",
    note: "Plant disease detection, gesture interaction and more, shipped end to end.",
    tags: ["CNN", "MediaPipe", "Flask"],
  },
  {
    when: "Jan 2025 – Present",
    title: "AI/ML Project Developer",
    place: "Technical Contributor · College Projects / Freelance · Pune, MH",
    note: "Real-time projects, client builds and team products, still active.",
    tags: ["Computer Vision", "Full Stack", "Freelance"],
  },
  {
    when: "Feb 2026 – Jun 2026",
    title: "Data Analyst Intern",
    place: "AI Genius LLP",
    note: "Cleaned and explored e-commerce data, built dashboards and reports with sales and customer insights.",
    tags: ["Python", "SQL", "Excel", "Power BI"],
  },
  {
    when: "Jun 2026 – Aug 2026",
    title: "Data Science Intern",
    place: "Celebal Technologies",
    note: "Built and tuned machine learning models, handled preprocessing, and improved accuracy with proper metrics.",
    tags: ["Machine Learning", "Preprocessing", "Model tuning"],
  },
  {
    when: "Ongoing",
    title: "Hackathons and events",
    place: "8+ hackathons · 12+ events attended",
    note: "Active hackathon participant and project competitor.",
    tags: ["Hackathons", "Team builds", "Problem solving"],
  },
];
const ITEMS = [
  { group: "Certification", title: "Data Science Certification (300 Hours)", by: "Sanjivani College of Engineering", tag: "300 hrs" },
  { group: "Certification", title: "E-Business", by: "NPTEL (recognized certification)", tag: "NPTEL" },
  { group: "Certification", title: "Agentic AI Engineering Masterclass 2026", by: "Udemy", tag: "2026" },
  { group: "Certification", title: "Generative AI for Engineers", by: "CodeSignal", tag: "GenAI" },
  { group: "Achievement", title: "Published research paper", by: "IoT-Enabled Smart Humidity and Temperature Monitoring System (MAT Journal)", tag: "Paper" },
  { group: "Achievement", title: "Copyright", by: "ML-Based Patient Appointment No-Show Prediction System", tag: "Copyright" },
  { group: "Achievement", title: "Copyright", by: "FSM-Based Chatbot with State Management", tag: "Copyright" },
];
const LANGS = ["English · Professional", "Marathi · Native", "Hindi · Native"];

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
    <a href={href} className="pointer-events-auto inline-block max-w-full text-lg font-semibold text-[color:var(--t-text)] underline decoration-[color:var(--t-a1)] decoration-2 underline-offset-4 [overflow-wrap:anywhere]">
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
      <p className="mt-4 max-w-md text-sm leading-relaxed text-[color:var(--t-text)] sm:text-base" style={HALO}>End of the journey. The Sun answers every frequency. Internships and junior roles in AI/ML, Computer Vision and Data Science.</p>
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
        // Skip React re-renders while nothing on screen could change: hero is
        // gone and no stop is inside its fade window.
        const p = flight.p;
        const nearStop = p < 1.75 || Math.abs(p - Math.round(p)) < 0.5;
        setS((prev) => (nearStop && Math.abs(p - prev) > 0.002 ? p : prev));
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
              <div className={`w-full max-w-xl ${st.side === "right" ? "text-right pr-10 sm:pr-0" : ""} ${st.side === "right" ? "[&_.flex]:justify-end" : ""}`} style={HALO}>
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
