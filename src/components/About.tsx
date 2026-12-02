import Tilt3D from "./Tilt3D";
import PhotoFrame from "./PhotoFrame";
import SkillBars from "./SkillBars";

const STATS = [
  { value: "7+", label: "Projects" },
  { value: "8+", label: "Hackathons" },
  { value: "15+", label: "Technologies" },
];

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

export default function About() {
  return (
    <section id="about" className="relative flex min-h-screen items-center justify-center px-5 py-24">
      <div className="relative w-full max-w-5xl">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">// 01 · About</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          Inside the <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">mind</span> behind the machine
        </h2>

        <Tilt3D max={4} scale={1.01} glare={0.1} className="mt-10" innerClassName="rounded-3xl">
        <div className="relative overflow-hidden rounded-3xl border border-cyan-400/30 bg-cyan-400/[0.04] p-6 shadow-[0_0_60px_rgba(34,211,238,0.15)] backdrop-blur-md sm:p-10" style={{ transformStyle: "preserve-3d" }}>
          <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(34,211,238,0.05)_0px,rgba(34,211,238,0.05)_1px,transparent_1px,transparent_4px)]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />

          <div className="relative grid gap-10 md:grid-cols-[1.4fr_1fr]" style={{ transform: "translateZ(30px)", transformStyle: "preserve-3d" }}>
            <div>
              <div className="mb-10 md:hidden"><PhotoFrame /></div>
              <p className="font-mono text-xs uppercase tracking-widest text-violet-300">Profile.scan() → complete</p>
              <p className="mt-4 text-base leading-relaxed text-slate-200 sm:text-lg">
                I am Hardik Sonawane, an AI/ML engineer and Computer Engineering student at Sanjivani College
                (B.Tech), specializing in Data Science. I build real-world intelligent systems, from CNN-based
                computer vision models to full-stack apps with AI built in.
              </p>
              <h3 className="mt-6 font-mono text-sm uppercase tracking-widest text-cyan-300">What drives me</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                I like the space where AI research meets real problems. I compete in hackathons, and I built 3
                complete AI/ML systems in my first year of college.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Right now I am deepening my work in Generative AI: LLM-powered apps, AI agents and retrieval-augmented
                generation (RAG), on top of a base in machine learning, deep learning and computer vision.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="/2-Hardik_Sonawane_Resume.pdf"
                  download="Hardik_Sonawane_Resume.pdf"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-cyan-400 px-6 text-sm font-semibold text-[#05070f] shadow-[0_0_25px_rgba(34,211,238,0.5)] transition hover:scale-105 hover:bg-cyan-300"
                >
                  <span aria-hidden="true">↓</span> Download resume
                </a>
                <a
                  href="https://github.com/Hardik-Sonawane"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center rounded-full border border-violet-400/60 bg-white/5 px-6 text-sm font-semibold text-violet-200 transition hover:scale-105 hover:bg-violet-500/20"
                >
                  GitHub profile
                </a>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-3" style={{ transform: "translateZ(16px)", transformStyle: "preserve-3d" }}>
                {STATS.map((s) => (
                  <div key={s.label} className="rounded-2xl border border-violet-400/30 bg-violet-500/10 px-3 py-4 text-center shadow-[0_18px_30px_rgba(0,0,0,0.35)]">
                    <div className="text-2xl font-bold text-cyan-200 sm:text-4xl">{s.value}</div>
                    <div className="mt-1 font-mono text-[11px] uppercase tracking-widest text-slate-300 sm:text-xs">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-10 hidden md:block"><PhotoFrame /></div>
              <h3 className="font-mono text-sm uppercase tracking-widest text-cyan-300">Core proficiencies</h3>
              <SkillBars />
              <h3 className="mt-8 font-mono text-sm uppercase tracking-widest text-cyan-300">Toolbox</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {SKILLS.map((s) => (
                  <li key={s} className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-100 sm:text-sm">
                    {s}
                  </li>
                ))}
              </ul>
              <div className="mt-8 rounded-2xl border border-white/10 bg-black/30 p-4 font-mono text-xs leading-6 text-slate-300 shadow-[0_18px_30px_rgba(0,0,0,0.4)]" style={{ transform: "translateZ(22px)" }}>
                <div><span className="text-violet-400">name</span>: &quot;Hardik Sonawane&quot;</div>
                <div><span className="text-violet-400">focus</span>: [&quot;AI/ML&quot;, &quot;Computer Vision&quot;, &quot;Full-Stack&quot;]</div>
                <div><span className="text-violet-400">status</span>: <span className="text-emerald-300">building</span></div>
              </div>
            </div>
          </div>
        </div>
        </Tilt3D>
      </div>
    </section>
  );
}
