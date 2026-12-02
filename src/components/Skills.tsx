"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useLowPower } from "./hooks";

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

type Node = { name: string; cat: Cat; pos: THREE.Vector3 };

function Star({
  node, active, hovered, onHover,
}: {
  node: Node; active: boolean; hovered: boolean; onHover: (n: string | null) => void;
}) {
  const color = colorOf(node.cat);
  const ref = useRef<THREE.Mesh>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const v = useRef(new THREE.Vector3());
  const c = useRef(new THREE.Vector3());
  useFrame((state, dt) => {
    if (!ref.current) return;
    const target = active ? (hovered ? 1.8 : 1) : 0.5;
    const s = THREE.MathUtils.damp(ref.current.scale.x, target, 6, dt);
    ref.current.scale.setScalar(s);
    // fade labels on the far side of the constellation so they never pile up
    const el = labelRef.current;
    if (el) {
      v.current.setFromMatrixPosition(ref.current.matrixWorld).applyMatrix4(state.camera.matrixWorldInverse);
      c.current.set(0, 0, 0).applyMatrix4(state.camera.matrixWorldInverse);
      const front = v.current.z > c.current.z + 0.2;
      el.style.opacity = !active ? "0.12" : front ? (hovered ? "1" : "0.9") : "0.05";
    }
  });
  return (
    <group position={node.pos}>
      <mesh
        ref={ref}
        onPointerOver={(e) => { e.stopPropagation(); onHover(node.name); }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 1 : 0.25} />
      </mesh>
      <Html center distanceFactor={9} position={[0, 0.38, 0]} style={{ pointerEvents: "none" }}>
        <span
          ref={labelRef}
          className="whitespace-nowrap font-mono text-[11px] font-semibold tracking-wide"
          style={{ color, textShadow: `0 0 8px ${color}, 0 1px 6px rgba(0,0,0,0.9)` }}
        >
          {node.name}
        </span>
      </Html>
    </group>
  );
}

function Constellation({ filter, hovered, onHover }: { filter: Cat | null; hovered: string | null; onHover: (n: string | null) => void }) {
  const group = useRef<THREE.Group>(null);
  const nodes = useMemo<Node[]>(() => {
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

  // synapses: connect each star to its nearest same-category neighbour
  const synapseGeo = useMemo(() => {
    const pts: number[] = [];
    const cols: number[] = [];
    const seen = new Set<string>();
    nodes.forEach((a, i) => {
      let best = -1;
      let bestD = Infinity;
      nodes.forEach((b, j) => {
        if (i === j || a.cat !== b.cat) return;
        const d = a.pos.distanceToSquared(b.pos);
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      });
      if (best < 0) return;
      const key = i < best ? `${i}-${best}` : `${best}-${i}`;
      if (seen.has(key)) return;
      seen.add(key);
      const b = nodes[best];
      pts.push(a.pos.x, a.pos.y, a.pos.z, b.pos.x, b.pos.y, b.pos.z);
      const ca = new THREE.Color(colorOf(a.cat));
      const cb = new THREE.Color(colorOf(b.cat));
      cols.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    return g;
  }, [nodes]);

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
      <lineSegments geometry={synapseGeo}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={filter ? 0.08 : 0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
      {nodes.map((s) => (
        <Star
          key={s.name}
          node={s}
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
  const low = useLowPower();
  const viewRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "150px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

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

        {low ? (
          // light fallback: grouped chips, no WebGL
          <div className="mt-6 space-y-5 rounded-3xl border border-cyan-400/20 bg-black/30 p-6 backdrop-blur-sm">
            {CATS.map((c) => (
              <div key={c.name}>
                <p className="font-mono text-xs uppercase tracking-widest" style={{ color: c.color }}>
                  {c.name}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SKILLS.filter((s) => s.cat === c.name).map((s) => (
                    <span
                      key={s.name}
                      className="rounded-full border px-3 py-1 font-mono text-xs transition-opacity"
                      style={{
                        borderColor: `${c.color}55`,
                        color: c.color,
                        background: `${c.color}0d`,
                        opacity: filter && filter !== c.name ? 0.25 : 1,
                      }}
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div ref={viewRef} className="relative mt-6 h-[420px] w-full overflow-hidden rounded-3xl border border-cyan-400/20 bg-[#05070f]/70 shadow-[0_0_60px_rgba(124,58,237,0.15)] backdrop-blur-sm sm:h-[560px]">
            <Canvas camera={{ position: [0, 0, 10.5], fov: 50 }} dpr={[1, 1.5]} frameloop={inView ? "always" : "never"}>
              <Constellation filter={filter} hovered={hovered} onHover={setHovered} />
            </Canvas>
          </div>
        )}
      </div>
    </section>
  );
}
