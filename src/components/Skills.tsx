"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

type Cat = "AI/ML" | "Web" | "Data" | "Tools";

const CATS: { name: Cat; color: string }[] = [
  { name: "AI/ML", color: "#22d3ee" },
  { name: "Web", color: "#a78bfa" },
  { name: "Data", color: "#34d399" },
  { name: "Tools", color: "#f472b6" },
];

const SKILLS: { name: string; cat: Cat }[] = [
  { name: "Python", cat: "AI/ML" },
  { name: "TensorFlow", cat: "AI/ML" },
  { name: "PyTorch", cat: "AI/ML" },
  { name: "OpenCV", cat: "AI/ML" },
  { name: "MediaPipe", cat: "AI/ML" },
  { name: "YOLOv8", cat: "AI/ML" },
  { name: "CNN", cat: "AI/ML" },
  { name: "React", cat: "Web" },
  { name: "Next.js", cat: "Web" },
  { name: "Flask", cat: "Web" },
  { name: "Node.js", cat: "Web" },
  { name: "Tailwind", cat: "Web" },
  { name: "Pandas", cat: "Data" },
  { name: "NumPy", cat: "Data" },
  { name: "EDA", cat: "Data" },
  { name: "SQL", cat: "Data" },
  { name: "Git", cat: "Tools" },
  { name: "ROS2", cat: "Tools" },
  { name: "Linux", cat: "Tools" },
];

const BARS = [
  { name: "Python & AI/ML", pct: 85, color: "#22d3ee" },
  { name: "Computer Vision (OpenCV)", pct: 80, color: "#a78bfa" },
  { name: "Data Science & EDA", pct: 80, color: "#34d399" },
  { name: "Web Development", pct: 78, color: "#f472b6" },
  { name: "Deep Learning (TensorFlow)", pct: 75, color: "#22d3ee" },
  { name: "Flask / Node.js APIs", pct: 70, color: "#a78bfa" },
];

const colorOf = (c: Cat) => CATS.find((x) => x.name === c)!.color;
const RING_Y = [1.0, 2.7, 4.4, 6.1];
const RING_R = 5.6;
const PILLAR_R = 2.5;
const MAXH = 4.2;

type Shared = { reveal: number };

function Pillar({ i, shared, dim }: { i: number; shared: Shared; dim: boolean }) {
  const b = BARS[i];
  const a = (i / BARS.length) * Math.PI * 2;
  const full = (b.pct / 100) * MAXH;
  const body = useRef<THREE.Mesh>(null);
  const cap = useRef<THREE.Mesh>(null);
  const label = useRef<HTMLDivElement>(null);
  const lg = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const stagger = Math.min(1, Math.max(0, shared.reveal * 1.6 - i * 0.12));
    const e = 1 - Math.pow(1 - stagger, 3);
    const h = Math.max(0.02, full * e);
    if (body.current) {
      body.current.scale.y = h;
      body.current.position.y = h / 2;
    }
    if (cap.current) cap.current.position.y = h + 0.06;
    if (lg.current) lg.current.position.y = h + 0.95;
    if (label.current) {
      label.current.style.opacity = String((dim ? 0.25 : 1) * e);
    }
    void dt;
  });
  return (
    <group position={[Math.cos(a) * PILLAR_R, 0, Math.sin(a) * PILLAR_R]}>
      <mesh ref={body}>
        <boxGeometry args={[0.62, 1, 0.62]} />
        <meshStandardMaterial color={b.color} emissive={b.color} emissiveIntensity={0.55} metalness={0.4} roughness={0.25} transparent opacity={dim ? 0.35 : 0.92} />
      </mesh>
      <mesh ref={cap}>
        <boxGeometry args={[0.8, 0.08, 0.8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {/* base glow plate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0.45, 0.72, 32]} />
        <meshBasicMaterial color={b.color} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      <group ref={lg}>
      <Html center distanceFactor={11} style={{ pointerEvents: "none" }}>
        <div ref={label} className="w-[110px] text-center leading-tight" style={{ opacity: 0 }}>
          <div className="font-mono text-lg font-bold" style={{ color: b.color, textShadow: `0 0 10px ${b.color}` }}>{b.pct}%</div>
          <div className="text-[10px] font-semibold text-white" style={{ textShadow: "0 1px 6px #000" }}>{b.name}</div>
        </div>
      </Html>
      </group>
    </group>
  );
}

function Orb({ name, cat, ang, y, active, hovered, onHover }: { name: string; cat: Cat; ang: number; y: number; active: boolean; hovered: boolean; onHover: (n: string | null) => void }) {
  const color = colorOf(cat);
  const mesh = useRef<THREE.Mesh>(null);
  const lab = useRef<HTMLSpanElement>(null);
  const v = useRef(new THREE.Vector3());
  const c = useRef(new THREE.Vector3());
  useFrame((state, dt) => {
    if (!mesh.current) return;
    const s = THREE.MathUtils.damp(mesh.current.scale.x, active ? (hovered ? 1.9 : 1.15) : 0.5, 6, dt);
    mesh.current.scale.setScalar(s);
    if (lab.current) {
      v.current.setFromMatrixPosition(mesh.current.matrixWorld).applyMatrix4(state.camera.matrixWorldInverse);
      c.current.set(0, RING_Y[1], 0).applyMatrix4(state.camera.matrixWorldInverse);
      const front = v.current.z > c.current.z - 1;
      lab.current.style.opacity = !active ? "0.1" : front ? (hovered ? "1" : "0.95") : "0.15";
    }
  });
  return (
    <group position={[Math.cos(ang) * RING_R, y, Math.sin(ang) * RING_R]}>
      <mesh
        ref={mesh}
        onPointerOver={(e) => { e.stopPropagation(); onHover(name); }}
        onPointerOut={() => onHover(null)}
      >
        <icosahedronGeometry args={[0.2, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} transparent opacity={active ? 1 : 0.3} />
      </mesh>
      <Html center distanceFactor={11} position={[0, 0.5, 0]} style={{ pointerEvents: "none" }}>
        <span ref={lab} className="whitespace-nowrap font-mono text-[12px] font-semibold" style={{ color, textShadow: `0 0 8px ${color}, 0 1px 6px #000` }}>
          {name}
        </span>
      </Html>
    </group>
  );
}

function OrbitRing({ ci, filter, hovered, onHover }: { ci: number; filter: Cat | null; hovered: string | null; onHover: (n: string | null) => void }) {
  const g = useRef<THREE.Group>(null);
  const cat = CATS[ci];
  const list = SKILLS.filter((s) => s.cat === cat.name);
  const dir = ci % 2 ? -1 : 1;
  const active = !filter || filter === cat.name;
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dir * dt * (hovered ? 0.04 : 0.16 + ci * 0.03);
  });
  return (
    <group ref={g} position={[0, RING_Y[ci], 0]} rotation={[0, ci * 0.9, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RING_R, 0.025, 8, 96]} />
        <meshBasicMaterial color={cat.color} transparent opacity={active ? 0.85 : 0.15} />
      </mesh>
      {list.map((s, i) => (
        <Orb key={s.name} name={s.name} cat={s.cat} ang={(i / list.length) * Math.PI * 2} y={0} active={active} hovered={hovered === s.name} onHover={onHover} />
      ))}
    </group>
  );
}

function Scene({ filter, hovered, onHover, shared }: { filter: Cat | null; hovered: string | null; onHover: (n: string | null) => void; shared: Shared }) {
  const root = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const portrait = size.width < 640;
  useFrame((state, dt) => {
    if (!root.current) return;
    const t = state.clock.elapsedTime;
    const targetY = t * 0.12 + shared.reveal * 2.4 + state.pointer.x * 0.5;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, targetY, 2.5, dt);
    const cy = (portrait ? 9 : 7.2) + state.pointer.y * 0.8;
    const cz = portrait ? 21 : 14.5;
    camera.position.y = THREE.MathUtils.damp(camera.position.y, cy, 3, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, cz, 3, dt);
    camera.lookAt(0, 3, 0);
  });
  const grid = useMemo(() => new THREE.GridHelper(16, 32, "#22d3ee", "#4c1d95"), []);
  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[0, 9, 0]} intensity={90} color="#a78bfa" />
      <pointLight position={[6, 2, 6]} intensity={50} color="#22d3ee" />
      <Stars radius={40} depth={30} count={900} factor={3} fade speed={0.6} />
      <group ref={root}>
        <primitive object={grid} position={[0, 0, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <circleGeometry args={[8, 64]} />
          <meshBasicMaterial color="#0a0f24" transparent opacity={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[7.7, 8, 96]} />
          <meshBasicMaterial color="#22d3ee" side={THREE.DoubleSide} />
        </mesh>
        {/* central energy column */}
        <mesh position={[0, 3.6, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 7.2, 12]} />
          <meshBasicMaterial color="#c4b5fd" transparent opacity={0.7} />
        </mesh>
        <mesh position={[0, 7.4, 0]}>
          <octahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial color="#a78bfa" emissive="#7c3aed" emissiveIntensity={1.4} wireframe />
        </mesh>
        {BARS.map((_, i) => (
          <Pillar key={i} i={i} shared={shared} dim={!!filter} />
        ))}
        {CATS.map((_, i) => (
          <OrbitRing key={i} ci={i} filter={filter} hovered={hovered} onHover={onHover} />
        ))}
      </group>
    </>
  );
}

export default function Skills() {
  const [filter, setFilter] = useState<Cat | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const shared = useRef<Shared>({ reveal: 0 }).current;

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "150px" });
    io.observe(el);
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the stage enters at the bottom, 1 when it is centred
      const p = (vh - r.top) / (vh * 0.5 + r.height * 0.5);
      shared.reveal = Math.min(1, Math.max(0, p));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [shared]);

  return (
    <section id="skills" className="relative flex min-h-screen flex-col items-center justify-center px-5 py-24">
      <div className="w-full max-w-6xl">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 02 · Skills"}</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          The <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">skill tower</span> I build on
        </h2>
        <p className="mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
          Glowing pillars show how deep I go. The rings around them hold every tool I use. Move your mouse or scroll to turn the tower, hover a tool to focus it, or pick a category.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => setFilter(null)}
            aria-pressed={filter === null}
            className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-1.5 font-mono text-xs uppercase tracking-widest transition ${
              filter === null ? "border-white/70 bg-white/15 text-white" : "border-white/20 text-slate-300 hover:border-white/50"
            }`}
          >
            All
          </button>
          {CATS.map((c) => (
            <button
              key={c.name}
              onClick={() => setFilter(filter === c.name ? null : c.name)}
              aria-pressed={filter === c.name}
              className="inline-flex min-h-[44px] items-center rounded-full border px-4 py-1.5 font-mono text-xs uppercase tracking-widest transition"
              style={{
                borderColor: filter === c.name ? c.color : "rgba(255,255,255,0.2)",
                color: filter === c.name ? "#fff" : c.color,
                background: filter === c.name ? `${c.color}33` : "transparent",
                boxShadow: filter === c.name ? `0 0 18px ${c.color}66` : "none",
              }}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div ref={viewRef} className="relative mt-6 h-[560px] w-full overflow-hidden rounded-3xl border border-cyan-400/25 bg-[#04060d]/85 shadow-[0_0_80px_rgba(124,58,237,0.25)] sm:h-[700px]">
          <Canvas camera={{ position: [0, 7.5, 15], fov: 48 }} dpr={[1, 1.5]} frameloop={inView ? "always" : "never"}>
            <Scene filter={filter} hovered={hovered} onHover={setHovered} shared={shared} />
          </Canvas>
          <ul className="sr-only">
            {BARS.map((b) => (
              <li key={b.name}>{b.name}: {b.pct}%</li>
            ))}
            {SKILLS.map((s) => (
              <li key={s.name}>{s.name} ({s.cat})</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
