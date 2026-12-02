"use client";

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
    <header className="fixed inset-x-0 top-0 z-40 border-b border-cyan-400/15 bg-[#05070f]/70 backdrop-blur-md">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <a href="#top" className="font-mono text-sm font-bold tracking-widest text-cyan-200">
          HS<span className="text-violet-400">.</span>ai
        </a>
        <ul className="hidden items-center gap-6 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="font-mono text-xs uppercase tracking-widest text-slate-300 transition hover:text-cyan-300">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href="/2-Hardik_Sonawane_Resume.pdf"
          download="Hardik_Sonawane_Resume.pdf"
          className="flex h-11 items-center gap-2 rounded-full border border-cyan-300/60 bg-cyan-400/10 px-5 font-mono text-xs uppercase tracking-widest text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.25)] transition hover:bg-cyan-400/25"
        >
          <span aria-hidden="true">↓</span> Resume
        </a>
      </nav>
    </header>
  );
}
