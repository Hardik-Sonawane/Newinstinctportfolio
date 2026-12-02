const CERTS = [
  { title: "Data Science Certification (300 Hours)", by: "Sanjivani College of Engineering" },
  { title: "E-Business", by: "NPTEL (recognized certification)" },
  { title: "Agentic AI Engineering Masterclass 2026", by: "Udemy" },
  { title: "Generative AI for Engineers", by: "CodeSignal" },
];

const ACHIEVEMENTS = [
  { title: "Published research paper", by: "IoT-Enabled Smart Humidity and Temperature Monitoring System (MAT Journal)" },
  { title: "Copyright", by: "ML-Based Patient Appointment No-Show Prediction System" },
  { title: "Copyright", by: "FSM-Based Chatbot with State Management" },
];

const LANGS = ["English · Professional", "Marathi · Native", "Hindi · Native"];

function Card({ heading, color, items }: { heading: string; color: string; items: { title: string; by: string }[] }) {
  return (
    <div className="rounded-2xl border bg-white/[0.03] p-6 backdrop-blur-md" style={{ borderColor: `${color}55`, boxShadow: `0 0 40px ${color}1f` }}>
      <h3 className="font-mono text-sm uppercase tracking-widest" style={{ color }}>{heading}</h3>
      <ul className="mt-4 space-y-4">
        {items.map((c) => (
          <li key={c.title + c.by} className="flex gap-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
            <div>
              <p className="text-sm font-semibold text-white sm:text-base">{c.title}</p>
              <p className="text-xs text-slate-400 sm:text-sm">{c.by}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Credentials() {
  return (
    <section id="credentials" className="relative flex items-center justify-center px-5 py-24">
      <div className="w-full max-w-5xl">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 05 · Credentials"}</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          Proof of <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">work</span>
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Card heading="Certifications" color="#22d3ee" items={CERTS} />
          <Card heading="Achievements" color="#a78bfa" items={ACHIEVEMENTS} />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-slate-400">Languages</span>
          {LANGS.map((l) => (
            <span key={l} className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-100">{l}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
