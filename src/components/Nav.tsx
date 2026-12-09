"use client";

import { useEffect, useRef } from "react";
import ThemeToggle from "./ThemeToggle";
import SoundToggle from "./SoundToggle";

const LINKS = [
  { href: "#about", label: "About" },
  { href: "#skills", label: "Skills" },
  { href: "#projects", label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#credentials", label: "Credentials" },
  { href: "#contact", label: "Contact" },
];

/**
 * The interface frame around the universe: a wordmark, the stop links as
 * numbered instrument labels, and a hairline that fills as he flies.
 */
export default function Nav() {
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = bar.current;
      if (el) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const k = Math.min(1, Math.max(0, window.scrollY / max));
        el.style.transform = `scaleX(${k.toFixed(4)})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <header className="nav-shell fixed inset-x-0 top-0 z-40">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <a href="#top" aria-label="Back to the first page" className="group flex items-center gap-3">
          <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full p-[2px] transition duration-300 group-hover:scale-105">
            <span
              className="absolute -inset-[60%] animate-spin"
              style={{ animationDuration: "16s", background: "conic-gradient(from 0deg, var(--t-a1), var(--t-a2), var(--t-a4), var(--t-a1))" }}
            />
            <span className="relative block h-full w-full overflow-hidden rounded-full bg-[color:var(--t-bg)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/1-profile.jpg"
                alt="Hardik Sonawane"
                width={800}
                height={911}
                className="h-full w-full object-cover object-top"
                style={{ transformOrigin: "55% 12.5%", transform: "translate(-5%, 19.5%) scale(2.6)" }}
              />
            </span>
          </span>
          <span className="hidden sm:block">
            <span className="nav-wordmark block font-mono text-[10px] uppercase leading-tight tracking-[0.3em]">
              Hardik Sonawane
            </span>
            <span className="nav-role block text-[11px] leading-tight">AI/ML Engineer</span>
          </span>
        </a>

        <div className="flex items-center gap-6">
          <ul className="hidden items-center gap-7 lg:flex">
            {LINKS.map((l, i) => (
              <li key={l.href}>
                <a href={l.href} className="nav-link inline-flex items-baseline gap-1.5 font-mono text-[11px] uppercase tracking-[0.22em]">
                  <span className="nav-idx text-[9px]">{String(i + 1).padStart(2, "0")}</span>
                  <span>{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2.5">
            <SoundToggle />
            <ThemeToggle />
          </div>
        </div>
      </nav>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px overflow-hidden">
        <span ref={bar} className="nav-progress block h-full w-full" style={{ transform: "scaleX(0)" }} />
      </span>
    </header>
  );
}
