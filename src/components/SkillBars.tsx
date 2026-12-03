"use client";

import { tm, useThemeColors } from "@/lib/themeColors";
import { useEffect, useRef, useState } from "react";

const BARS = [
  { name: "Python & AI/ML", pct: 85, get color() { return tm("#a35cff"); } },
  { name: "Computer Vision (OpenCV)", pct: 80, get color() { return tm("#c45cff"); } },
  { name: "Data Science & EDA", pct: 80, get color() { return tm("#7c5cff"); } },
  { name: "Web Development", pct: 78, get color() { return tm("#e879f9"); } },
  { name: "Deep Learning (TensorFlow)", pct: 75, get color() { return tm("#a35cff"); } },
  { name: "Flask / Node.js APIs", pct: 70, get color() { return tm("#c45cff"); } },
];

export default function SkillBars() {
  useThemeColors();
  const ref = useRef<HTMLUListElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setOn(true);
        io.disconnect();
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <ul ref={ref} className="mt-4 space-y-3">
      {BARS.map((b) => (
        <li key={b.name}>
          <div className="flex items-baseline justify-between text-xs sm:text-sm">
            <span className="text-slate-200">{b.name}</span>
            <span className="font-mono text-[11px]" style={{ color: b.color }}>{b.pct}%</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={b.pct} aria-valuemin={0} aria-valuemax={100} aria-label={b.name}>
            <div
              className="h-full rounded-full transition-[width] duration-1000 ease-out"
              style={{ width: on ? `${b.pct}%` : "0%", background: `linear-gradient(90deg, ${b.color}, ${b.color}88)`, boxShadow: `0 0 12px ${b.color}99` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
