"use client";

import { useState } from "react";
import Tilt3D from "./Tilt3D";

type Pod = {
  title: string;
  tag: string;
  color: string;
  bullets: string[];
  stack: string[];
};

const PODS: Pod[] = [
  {
    title: "Plant Disease Detection",
    tag: "AI-Powered Agricultural Intelligence",
    color: "#22d3ee",
    bullets: [
      "CNN model detects 15+ plant leaf diseases",
      "Image augmentation pipeline for generalization",
      "Flask web deployment, F1-score evaluation",
    ],
    stack: ["Python", "TensorFlow", "CNN", "OpenCV", "Flask", "NumPy"],
  },
  {
    title: "Recruit AI",
    tag: "AI ATS Resume Optimizer",
    color: "#a78bfa",
    bullets: [
      "Real-time resume matching score vs job descriptions",
      "NLP keyword extraction with BERT + TF-IDF cosine similarity",
      "Docker & AWS cloud deployment",
    ],
    stack: ["React", "Django", "NLP (spaCy)", "BERT", "MySQL", "AWS"],
  },
  {
    title: "Gesture Connect",
    tag: "Vision-Based Gesture Interaction",
    color: "#34d399",
    bullets: [
      "Real-time hand gesture recognition, no physical input",
      "MediaPipe pipeline tracks 21 hand keypoints",
      "Low-latency touchless interface control",
    ],
    stack: ["Python", "MediaPipe", "OpenCV", "Hand Landmark Detection"],
  },
  {
    title: "AI Drone Swarm Response",
    tag: "Autonomous Disaster Management",
    color: "#f472b6",
    bullets: [
      "Swarm intelligence coordination over ROS2 + MAVLink",
      "Real-time YOLOv8 human detection",
      "Dynamic A* rescue paths, fault-tolerant mesh",
    ],
    stack: ["YOLOv8", "ROS2", "MAVLink", "Gazebo", "A*", "React"],
  },
  {
    title: "Nath Clinic Platform",
    tag: "Healthcare Web Application",
    color: "#22d3ee",
    bullets: [
      "Full-stack app for Nath Dental Care",
      "Secure patient authentication",
      "Real-time online appointment booking",
    ],
    stack: ["Next.js", "React", "Tailwind CSS", "Node.js", "Vercel"],
  },
  {
    title: "Siddhi Collection Store",
    tag: "MERN E-Commerce Platform (Group Project)",
    color: "#a78bfa",
    bullets: [
      "Full-stack store for a retail clothing business",
      "Secure JWT auth, cart and orders",
      "Admin dashboard for live inventory",
    ],
    stack: ["React", "Node.js", "Express", "MongoDB", "Tailwind"],
  },
];

function ProjectPod({ pod }: { pod: Pod }) {
  const [hover, setHover] = useState(false);

  return (
    <Tilt3D max={9} scale={1.02} glare={0.16} innerClassName="rounded-2xl">
      <div
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className="group relative h-full overflow-hidden rounded-2xl border bg-white/[0.03] p-6 backdrop-blur-md"
        style={{
          borderColor: hover ? `${pod.color}66` : "rgba(255,255,255,0.08)",
          transition: "border-color 300ms, box-shadow 300ms",
          boxShadow: hover ? `0 0 45px ${pod.color}33` : "none",
          transformStyle: "preserve-3d",
        }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{ background: `linear-gradient(to right, transparent, ${pod.color}, transparent)` }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_1px,transparent_1px,transparent_4px)]" />

        <div className="relative" style={{ transform: "translateZ(34px)", transformStyle: "preserve-3d" }}>
          <p
            className="font-mono text-[10px] uppercase tracking-[0.3em]"
            style={{ color: pod.color, transform: "translateZ(26px)", textShadow: `0 0 14px ${pod.color}88` }}
          >
            {pod.tag}
          </p>
          <h3 className="mt-2 text-xl font-bold text-white sm:text-2xl" style={{ transform: "translateZ(18px)" }}>
            {pod.title}
          </h3>

          <ul className="mt-4 space-y-1.5 text-sm text-slate-300">
            {pod.bullets.map((b) => (
              <li key={b} className="flex gap-2">
                <span style={{ color: pod.color }}>▸</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap gap-2" style={{ transform: "translateZ(12px)" }}>
            {pod.stack.map((s) => (
              <span
                key={s}
                className="rounded-full border px-2.5 py-0.5 font-mono text-[10px]"
                style={{
                  borderColor: `${pod.color}55`,
                  color: pod.color,
                  background: `${pod.color}0d`,
                }}
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Tilt3D>
  );
}

export default function Projects() {
  return (
    <section id="projects" className="relative flex min-h-screen items-center justify-center px-5 py-24">
      <div className="w-full max-w-6xl">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">// 03 · Projects</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          Things I have <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">launched</span> into the verse
        </h2>
        <p className="mt-3 max-w-2xl text-sm text-slate-300/80 sm:text-base">
          Six pods in orbit, from CNN crop doctors to drone swarms. Hover one to bring it forward.
        </p>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PODS.map((p) => (
            <ProjectPod key={p.title} pod={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
