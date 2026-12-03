import Image from "next/image";

export function Avatar() {
  return (
    <div className="relative mb-5 h-20 w-20 overflow-hidden rounded-full p-[2px] sm:h-24 sm:w-24">
      <div
        className="absolute -inset-[60%] animate-spin"
        style={{ animationDuration: "6s", background: "conic-gradient(from 0deg, var(--t-a1), var(--t-a2), var(--t-a4), var(--t-a1))" }}
      />
      <div className="relative h-full w-full overflow-hidden rounded-full bg-[color:var(--t-bg)]">
        <Image
          src="/1-profile.jpg"
          alt="Hardik Sonawane"
          width={800}
          height={911}
          priority
          className="h-full w-full object-cover object-top"
          style={{ transformOrigin: "55% 12.5%", transform: "translate(-5%, 19.5%) scale(2.6)" }}
        />
      </div>
    </div>
  );
}

export default function PhotoFrame() {
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-[radial-gradient(circle,rgb(var(--t-a1-rgb)/0.28),rgb(var(--t-a2-rgb)/0.14)_55%,transparent_75%)] blur-xl" />
      <div className="relative overflow-hidden rounded-[1.75rem] p-[3px] shadow-[0_0_50px_rgb(var(--t-a1-rgb)/0.3)]">
        <div
          className="absolute -inset-[60%] animate-spin"
          style={{ animationDuration: "9s", background: "conic-gradient(from 0deg, var(--t-a1), var(--t-bg) 25%, var(--t-a2) 50%, var(--t-bg) 75%, var(--t-a1))" }}
        />
        <div className="relative overflow-hidden rounded-[1.6rem] bg-[color:var(--t-bg)]">
          <Image
            src="/1-profile.jpg"
            alt="Hardik Sonawane standing on a mountain top under a dramatic sky"
            width={800}
            height={911}
            sizes="(max-width: 768px) 80vw, 300px"
            className="block h-auto w-full"
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(var(--t-bg-rgb)/0.75),transparent_40%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(var(--t-a1-rgb)/0.06)_0px,rgb(var(--t-a1-rgb)/0.06)_1px,transparent_1px,transparent_4px)]" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-cyan-300">Profile.scan() → complete</p>
            <p className="mt-1 text-lg font-bold text-white">Hardik Sonawane</p>
            <p className="font-mono text-[11px] text-slate-300">AI/ML Engineer · Pune, India</p>
          </div>
        </div>
      </div>
      {/* corner brackets */}
      <span className="pointer-events-none absolute -left-2 -top-2 h-6 w-6 border-l-2 border-t-2 border-cyan-300" />
      <span className="pointer-events-none absolute -right-2 -top-2 h-6 w-6 border-r-2 border-t-2 border-violet-300" />
      <span className="pointer-events-none absolute -bottom-2 -left-2 h-6 w-6 border-b-2 border-l-2 border-violet-300" />
      <span className="pointer-events-none absolute -bottom-2 -right-2 h-6 w-6 border-b-2 border-r-2 border-cyan-300" />
      {/* floating chips */}
      <span className="absolute -right-3 top-8 rounded-full border border-cyan-300/50 bg-[color:var(--t-bg)]/90 px-3 py-1 font-mono text-[11px] text-cyan-200 shadow-[0_0_16px_rgb(var(--t-a1-rgb)/0.4)] sm:-right-6">
        Computer Vision
      </span>
      <span className="absolute -left-3 top-1/2 rounded-full border border-violet-300/50 bg-[color:var(--t-bg)]/90 px-3 py-1 font-mono text-[11px] text-violet-200 shadow-[0_0_16px_rgb(var(--t-a2-rgb)/0.4)] sm:-left-6">
        Deep Learning
      </span>
    </div>
  );
}
