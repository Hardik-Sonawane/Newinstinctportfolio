"use client";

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

export default function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-cyan-400/15 bg-[color:var(--t-bg)]/70 backdrop-blur-md">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <a
          href="#top"
          aria-label="Back to the first page"
          className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full p-[2px] transition hover:scale-105"
        >
          <span
            className="absolute -inset-[60%] animate-spin"
            style={{ animationDuration: "6s", background: "conic-gradient(from 0deg, var(--t-a1), var(--t-a2), var(--t-a4), var(--t-a1))" }}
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
        </a>
        <div className="flex items-center gap-6">
          <ul className="hidden items-center gap-6 lg:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="font-mono text-xs uppercase tracking-widest text-slate-300 transition hover:text-cyan-300">
                  {l.label}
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
    </header>
  );
}
