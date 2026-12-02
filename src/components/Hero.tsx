"use client";

import { useEffect, useState } from "react";

const ROLES = ["AI/ML Engineer", "Deep Learning Engineer", "Computer Vision Engineer"];

function useTyping(words: string[]) {
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[index % words.length];
    let delay = deleting ? 40 : 85;
    if (!deleting && text === word) delay = 1400;
    if (deleting && text === "") delay = 350;

    const id = setTimeout(() => {
      if (!deleting && text === word) {
        setDeleting(true);
      } else if (deleting && text === "") {
        setDeleting(false);
        setIndex((i) => (i + 1) % words.length);
      } else {
        setText(
          deleting ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1)
        );
      }
    }, delay);
    return () => clearTimeout(id);
  }, [text, deleting, index, words]);

  return text;
}

export default function Hero() {
  const role = useTyping(ROLES);

  return (
    <section className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80 sm:text-sm">
        Welcome to the Neural Verse
      </p>

      <h1 className="mt-5 bg-gradient-to-r from-cyan-200 via-white to-violet-300 bg-clip-text text-5xl font-bold tracking-tight text-transparent drop-shadow-[0_0_30px_rgba(34,211,238,0.35)] sm:text-7xl md:text-8xl">
        Hardik Sonawane
      </h1>

      <p className="mt-6 h-8 font-mono text-lg text-cyan-200 sm:text-2xl" aria-live="polite">
        <span className="text-violet-400">{"> "}</span>
        {role}
        <span className="ml-0.5 inline-block w-[0.6ch] animate-pulse text-cyan-300">_</span>
      </p>

      <p className="mt-4 max-w-xl text-sm text-slate-300/80 sm:text-base">
        I build AI that sees, learns and moves.
      </p>

      <div className="pointer-events-auto mt-10 flex flex-wrap items-center justify-center gap-4">
        <a
          href="#projects"
          className="rounded-full bg-cyan-400 px-7 py-3 text-sm font-semibold text-[#05070f] shadow-[0_0_25px_rgba(34,211,238,0.5)] transition hover:scale-105 hover:bg-cyan-300"
        >
          Explore projects
        </a>
        <a
          href="#contact"
          className="rounded-full border border-violet-400/60 bg-white/5 px-7 py-3 text-sm font-semibold text-violet-200 backdrop-blur transition hover:scale-105 hover:border-violet-300 hover:bg-violet-500/20"
        >
          Contact me
        </a>
      </div>

      <div className="absolute bottom-8 flex flex-col items-center gap-2 text-cyan-300/70">
        <span className="font-mono text-[10px] uppercase tracking-[0.35em]">Scroll to dive in</span>
        <span className="h-10 w-px animate-pulse bg-gradient-to-b from-cyan-300 to-transparent" />
      </div>
    </section>
  );
}
