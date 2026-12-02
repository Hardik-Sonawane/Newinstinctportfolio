"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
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

function colorOf(c: Cat) {
  return CATS.find((x) => x.name === c)!.color;
}

function Star({
  name, cat, pos, active, hovered, onHover,
}: {
  name: string; cat: Cat; pos: THREE.Vector3; active: boolean; hovered: boolean; onHover: (n: string | null) => void;
}) {
  const color = colorOf(cat);
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const target = active ? (hovered ? 1.8 : 1) : 0.5;
    const s = THREE.MathUtils.damp(ref.current.scale.x, target, 6, dt);
    ref.current.scale.setScalar(s);
  });
  return (
    <group position={pos}>
      <mesh
        ref={ref}
        onPointerOver={(e) => { e.stopPropagation(); onHover(name); }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 1 : 0.25} />
      </mesh>
      <Html center distanceFactor={9} position={[0, 0.38, 0]} style={{ pointerEvents: "none" }}>
        <span
          className="whitespace-nowrap font-mono text-[11px] font-semibold tracking-wide"
          style={{ color, opacity: active ? 1 : 0.2, textShadow: `0 0 8px ${color}` }}
        >
          {name}
        </span>
      </Html>
    </group>
  );
}

function Constellation({ filter, hovered, onHover }: { filter: Cat | null; hovered: string | null; onHover: (n: string | null) => void }) {
  const group = useRef<THREE.Group>(null);
  const nodes = useMemo(() => {
    const n = SKILLS.length;
    return SKILLS.map((s, i) => {
      // fibonacci sphere, radius varies per category so they read as orbits
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      const rad = 2.5 + (CATS.findIndex((c) => c.name === s.cat) % 2) * 0.9;
      return { ...s, pos: new THREE.Vector3(Math.cos(th) * r * rad, y * rad * 0.8, Math.sin(th) * r * rad) };
    });
  }, []);
  useFrame((state, dt) => {
    if (!group.current) return;
    group.current.rotation.y += dt * (hovered ? 0.03 : 0.15);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, state.pointer.y * -0.3, 3, dt);
  });
  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[0.9, 2]} />
        <meshBasicMaterial color="#7c3aed" wireframe transparent opacity={0.6} />
      </mesh>
      {nodes.map((s) => (
        <Star
          key={s.name}
          name={s.name}
          cat={s.cat}
          pos={s.pos}
          active={!filter || filter === s.cat}
          hovered={hovered === s.name}
          onHover={onHover}
        />
      ))}
    </group>
  );
}

export default function Skills() {
  const [filter, setFilter] = useState<Cat | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <section id="skills" className="relative flex min-h-screen flex-col items-center justify-center px-5 py-24">
      <div className="w-full max-w-5xl">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 02 · Skills"}</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          The <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">constellation</span> I work in
        </h2>
        <p className="mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
          Every star is a tool I use. Hover one to focus it, or pick a category to pull its stars forward.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => setFilter(null)}
            className={`rounded-full border px-4 py-1.5 font-mono text-xs uppercase tracking-widest transition ${
              filter === null ? "border-white/70 bg-white/15 text-white" : "border-white/20 text-slate-300 hover:border-white/50"
            }`}
          >
            All
          </button>
          {CATS.map((c) => (
            <button
              key={c.name}
              onClick={() => setFilter(filter === c.name ? null : c.name)}
              className="rounded-full border px-4 py-1.5 font-mono text-xs uppercase tracking-widest transition"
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

        <div className="relative mt-6 h-[420px] w-full overflow-hidden rounded-3xl border border-cyan-400/20 bg-black/30 shadow-[0_0_60px_rgba(124,58,237,0.15)] backdrop-blur-sm sm:h-[560px]">
          <Canvas camera={{ position: [0, 0, 10.5], fov: 50 }} dpr={[1, 1.5]}>
            <Constellation filter={filter} hovered={hovered} onHover={setHovered} />
          </Canvas>
        </div>
      </div>
    </section>
  );
}
