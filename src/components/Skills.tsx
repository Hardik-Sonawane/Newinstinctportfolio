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


import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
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

const RELATED: Record<number, string[]> = {
  0: ["Python", "TensorFlow", "PyTorch", "NumPy"],
  1: ["OpenCV", "MediaPipe", "YOLOv8", "CNN"],
  2: ["Pandas", "NumPy", "EDA", "SQL"],
  3: ["React", "Next.js", "Tailwind", "Git"],
  4: ["TensorFlow", "PyTorch", "CNN", "Python"],
  5: ["Flask", "Node.js", "SQL", "Linux"],
};
const CAT_R: Record<Cat, number> = { "AI/ML": 8.5, Web: 10.3, Data: 12.1, Tools: 13.9 };

type Sel = { kind: "bar"; i: number } | { kind: "tool"; name: string } | null;
type Shared = { sel: Sel; focus: THREE.Vector3; hasFocus: boolean; returnUntil: number; zoom: number };

const idOf = (s: Sel) => (!s ? "" : s.kind === "bar" ? `bar${s.i}` : `tool${s.name}`);

function Planet({ id, radius, speed, phase, tilt, size, color, label, sub, ring, dim, shared, onPick, big, compact }: {
  compact?: boolean; id: string; radius: number; speed: number; phase: number; tilt: number; size: number; color: string; label: string; sub?: string; ring?: number; dim: boolean; shared: Shared; onPick: () => void; big: boolean;
}) {
  const orbit = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const pos = useRef<THREE.Group>(null);
  const ang = useRef(phase);
  const wp = useRef(new THREE.Vector3());
  const [hov, setHov] = useState(false);
  useFrame((state, dt) => {
    if (!shared.hasFocus) ang.current += dt * speed;
    if (pos.current) pos.current.position.set(Math.cos(ang.current) * radius, 0, Math.sin(ang.current) * radius);
    if (body.current) {
      body.current.rotation.y += dt * 0.6;
      const t = THREE.MathUtils.damp(body.current.scale.x, hov ? 1.35 : 1, 8, dt);
      body.current.scale.setScalar(t);
    }
    if (idOf(shared.sel) === id && pos.current) {
      pos.current.getWorldPosition(wp.current);
      shared.focus.copy(wp.current);
    }
    void state;
  });
  const op = dim ? 0.25 : 1;
  return (
    <group ref={orbit} rotation={[tilt, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.012, 6, 120]} />
        <meshBasicMaterial color={color} transparent opacity={dim ? 0.05 : big ? 0.28 : 0.16} />
      </mesh>
      <group ref={pos}>
        <mesh
          ref={body}
          onClick={(e) => { e.stopPropagation(); onPick(); }}
          onPointerOver={(e) => { e.stopPropagation(); setHov(true); document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { setHov(false); document.body.style.cursor = ""; }}
        >
          <sphereGeometry args={[size, 24, 24]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={big ? 0.7 : 0.9} roughness={0.35} metalness={0.2} transparent opacity={op} />
        </mesh>
        <mesh scale={1.6}>
          <sphereGeometry args={[size, 16, 16]} />
          <meshBasicMaterial color={color} transparent opacity={dim ? 0.02 : 0.13} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} />
        </mesh>
        {ring !== undefined && (
          <group rotation={[Math.PI / 2.3, 0.4, 0]}>
            <mesh>
              <torusGeometry args={[size * 1.75, 0.035, 8, 64]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.12 * op} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[size * 1.75, 0.07, 8, 64, Math.PI * 2 * ring]} />
              <meshBasicMaterial color={color} transparent opacity={op} />
            </mesh>
          </group>
        )}
        <Html center position={[0, size + (big ? 0.75 : 0.5), 0]} style={{ pointerEvents: "none", opacity: dim ? 0.2 : 1 }} zIndexRange={[5, 0]}>
          <div className="whitespace-nowrap text-center leading-tight" style={{ textShadow: `0 0 8px ${color}, 0 1px 6px #000` }}>
            {sub && <div className="font-mono text-sm font-bold" style={{ color }}>{sub}</div>}
            {!compact && <div className={`${big ? "text-[11px] font-semibold text-white" : "font-mono text-[10px] font-semibold"}`} style={big ? undefined : { color }}>{label}</div>}
          </div>
        </Html>
      </group>
    </group>
  );
}

function Galaxy({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, colors } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const inner = new THREE.Color("#fde68a");
    const mid = new THREE.Color("#a78bfa");
    const outer = new THREE.Color("#22d3ee");
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 0.7) * 26 + 1;
      const arm = (i % 3) * ((Math.PI * 2) / 3);
      const spin = r * 0.32;
      const rnd = () => (Math.random() - 0.5) * Math.pow(Math.random(), 2) * 5 * (0.4 + r / 26);
      p[i * 3] = Math.cos(arm + spin) * r + rnd();
      p[i * 3 + 1] = rnd() * 0.5 - 1.5;
      p[i * 3 + 2] = Math.sin(arm + spin) * r + rnd();
      const k = r / 27;
      col.copy(inner).lerp(mid, Math.min(1, k * 1.6)).lerp(outer, Math.max(0, k * 1.6 - 0.6));
      c.set([col.r, col.g, col.b], i * 3);
    }
    return { positions: p, colors: c };
  }, [count]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.015; });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.14} vertexColors transparent opacity={0.85} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function Scene({ filter, shared, active, fine, onPick, portrait, count, locked }: {locked: boolean;  filter: Cat | null; shared: Shared; active: boolean; fine: boolean; onPick: (s: Sel) => void; portrait: boolean; count: number }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const home = useMemo(() => (portrait ? new THREE.Vector3(0, 30, 40) : new THREE.Vector3(0, 9, 20)), [portrait]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const lastSel = useRef<string>("");
  const init = useRef(false);
  const core = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const el = controls.current?.domElement as HTMLElement | undefined;
    if (el) el.style.touchAction = locked ? "pan-y" : "none";
  }, [locked]);
  useEffect(() => {
    camera.position.copy(home);
    init.current = true;
  }, [camera, home]);
  useFrame((state, dt) => {
    const c = controls.current;
    if (core.current) { core.current.rotation.y += dt * 0.5; core.current.rotation.x += dt * 0.3; }
    if (!c) return;
    const want = locked ? "pan-y" : "none";
    if ((c.domElement as HTMLElement).style.touchAction !== want) (c.domElement as HTMLElement).style.touchAction = want;
    const sid = idOf(shared.sel);
    if (sid !== lastSel.current) {
      if (!sid) shared.returnUntil = state.clock.elapsedTime + 1.6;
      lastSel.current = sid;
    }
    if (shared.zoom !== 1) {
      tmp.copy(camera.position).sub(c.target).multiplyScalar(shared.zoom);
      const d = Math.min(70, Math.max(7, tmp.length()));
      tmp.setLength(d);
      camera.position.copy(c.target).add(tmp);
      shared.zoom = 1;
    }
    if (shared.hasFocus && sid) {
      tmp.copy(shared.focus);
      const out = tmp.clone().setY(0);
      if (out.lengthSq() < 0.01) out.set(0, 0, 1);
      out.normalize();
      const dest = tmp.clone().addScaledVector(out, portrait ? 7 : 7.5).add(new THREE.Vector3(0, portrait ? 3 : 2.6, 0));
      camera.position.lerp(dest, 1 - Math.exp(-3.2 * dt));
      c.target.lerp(shared.focus, 1 - Math.exp(-3.5 * dt));
    } else if (state.clock.elapsedTime < shared.returnUntil) {
      camera.position.lerp(home, 1 - Math.exp(-3 * dt));
      c.target.lerp(tmp.set(0, 0, 0), 1 - Math.exp(-3.5 * dt));
    }
    c.update();
  });
  const bigDim = (cats: Cat[]) => !!filter && !cats.includes(filter);
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[0, 0, 0]} intensity={260} color="#fde68a" distance={60} decay={1.6} />
      <Stars radius={90} depth={50} count={portrait ? 1200 : 2500} factor={4} fade speed={0.5} />
      <Galaxy count={count} />
      <mesh ref={core}>
        <icosahedronGeometry args={[1.1, 1]} />
        <meshBasicMaterial color="#fde68a" wireframe />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.8, 24, 24]} />
        <meshBasicMaterial color="#fff7d6" />
      </mesh>
      <mesh scale={2.6}>
        <sphereGeometry args={[0.8, 24, 24]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {BARS.map((b, i) => (
        <Planet
          key={b.name}
          id={`bar${i}`}
          radius={3.2 + i * 0.85}
          speed={0.2 - i * 0.017}
          phase={i * 1.9}
          tilt={((i % 3) - 1) * 0.08}
          size={0.38 + (b.pct / 100) * 0.5}
          color={b.color}
          label={b.name}
          sub={`${b.pct}%`}
          ring={b.pct / 100}
          dim={bigDim(i < 2 ? ["AI/ML"] : i === 2 ? ["Data"] : i === 3 || i === 5 ? ["Web"] : ["AI/ML"])}
          shared={shared}
          big
          compact={portrait}
          onPick={() => onPick({ kind: "bar", i })}
        />
      ))}
      {CATS.map((cat, ci) =>
        SKILLS.filter((s) => s.cat === cat.name).map((s, i, arr) => (
          <Planet
            key={s.name}
            id={`tool${s.name}`}
            radius={CAT_R[cat.name]}
            speed={(ci % 2 ? -1 : 1) * (0.07 + ci * 0.008)}
            phase={(i / arr.length) * Math.PI * 2 + ci}
            tilt={(ci - 1.5) * 0.07}
            size={0.26}
            color={cat.color}
            label={s.name}
            dim={!!filter && filter !== cat.name}
            shared={shared}
            big={false}
            compact={portrait && filter !== cat.name}
            onPick={() => onPick({ kind: "tool", name: s.name })}
          />
        ))
      )}
      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        enableRotate={fine || active}
        enableZoom={active}
        minDistance={6}
        maxDistance={70}
        rotateSpeed={0.7}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE }}
        autoRotate={!active && !shared.hasFocus}
        autoRotateSpeed={0.35}
      />
    </>
  );
}

export default function Skills() {
  const [filter, setFilter] = useState<Cat | null>(null);
  const [sel, setSel] = useState<Sel>(null);
  const [active, setActive] = useState(false);
  const [fine, setFine] = useState(true);
  const [portrait, setPortrait] = useState(false);
  const viewRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const shared = useRef<Shared>({ sel: null, focus: new THREE.Vector3(), hasFocus: false, returnUntil: 0, zoom: 1 }).current;

  const pick = (s: Sel) => { shared.sel = s; shared.hasFocus = !!s; setSel(s); };
  const back = () => pick(null);

  useEffect(() => {
    const m = window.matchMedia("(pointer: coarse)");
    const upd = () => { setFine(!m.matches); setPortrait(window.innerWidth < 700); };
    upd();
    m.addEventListener("change", upd);
    window.addEventListener("resize", upd);
    return () => { m.removeEventListener("change", upd); window.removeEventListener("resize", upd); };
  }, []);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const info = (() => {
    if (!sel) return null;
    if (sel.kind === "bar") {
      const b = BARS[sel.i];
      return { title: b.name, big: `${b.pct}%`, color: b.color, line: "Proficiency", chips: RELATED[sel.i] };
    }
    const s = SKILLS.find((x) => x.name === sel.name)!;
    const used = BARS.map((b, i) => ({ b, i })).filter(({ i }) => RELATED[i].includes(s.name)).map(({ b }) => b.name);
    return { title: s.name, big: s.cat, color: colorOf(s.cat), line: used.length ? "Used in" : "Part of my toolbox", chips: used };
  })();

  const touchLocked = !fine && !active;

  return (
    <section id="skills" className="relative overflow-hidden py-24">
      <div className="mx-auto w-full max-w-6xl px-5">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 02 · Skills"}</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          My <span className="bg-gradient-to-r from-amber-200 via-cyan-300 to-violet-400 bg-clip-text text-transparent">skill galaxy</span>
        </h2>
        <p className="mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
          Big planets are my core skills, the ring around each one shows how deep I go. Small planets are my tools. Drag to spin, tap any planet to fly to it.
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
      </div>

      <div className="relative mt-4 h-[72vh] min-h-[500px] w-full sm:h-[85vh]">
      <div
        ref={viewRef}
        className="absolute inset-0"
        style={{
          WebkitMaskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, #000 55%, transparent 100%)",
          maskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, #000 55%, transparent 100%)",
        }}
      >
        <Canvas
          camera={{ position: [0, 11, 26], fov: portrait ? 58 : 48 }}
          dpr={[1, 1.5]}
          frameloop={inView ? "always" : "never"}
          style={{ touchAction: touchLocked ? "pan-y" : "none" }}
          onPointerMissed={() => { if (shared.hasFocus) { /* keep focus until Back */ } }}
        >
          <Scene filter={filter} shared={shared} active={active} fine={fine} onPick={pick} portrait={portrait} count={portrait ? 3500 : 7000} locked={touchLocked} />
        </Canvas>
      </div>

      <div className="pointer-events-none absolute inset-0 z-10 mx-auto w-full max-w-6xl">
        <div className="pointer-events-auto absolute right-5 top-2 flex flex-row-reverse items-center gap-2">
          {!fine && (
            <button
              onClick={() => setActive(!active)}
              className="min-h-[44px] rounded-full border border-cyan-300/60 bg-black/60 px-4 font-mono text-xs uppercase tracking-widest text-cyan-200 backdrop-blur"
            >
              {active ? "Done · scroll page" : "Tap to explore 3D"}
            </button>
          )}
          <div className="flex gap-2">
            <button aria-label="Zoom in" onClick={() => (shared.zoom = 0.75)} className="h-11 w-11 rounded-full border border-white/25 bg-black/50 text-xl text-white backdrop-blur">+</button>
            <button aria-label="Zoom out" onClick={() => (shared.zoom = 1.33)} className="h-11 w-11 rounded-full border border-white/25 bg-black/50 text-xl text-white backdrop-blur">−</button>
          </div>
        </div>
        {fine && !sel && <p className="absolute bottom-8 left-5 font-mono text-[11px] uppercase tracking-widest text-slate-400">Drag to spin · use +/− to zoom · click a planet</p>}
        {info && (
          <div className="pointer-events-auto absolute left-5 right-5 top-16 max-w-[17rem] sm:top-3 sm:right-auto rounded-2xl border bg-black/60 p-4 backdrop-blur-md sm:right-auto" style={{ borderColor: `${info.color}88`, boxShadow: `0 0 30px ${info.color}44` }}>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-slate-400">{sel?.kind === "bar" ? "Core skill" : "Tool"}</p>
            <h3 className="mt-1 text-lg font-bold text-white">{info.title}</h3>
            <p className="font-mono text-3xl font-bold" style={{ color: info.color, textShadow: `0 0 14px ${info.color}` }}>{info.big}</p>
            {info.chips.length > 0 && (
              <>
                <p className="mt-2 text-xs text-slate-400">{info.line}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {info.chips.map((c) => (
                    <span key={c} className="rounded-full border border-white/20 px-2 py-0.5 font-mono text-[10px] text-slate-200">{c}</span>
                  ))}
                </div>
              </>
            )}
            <button onClick={back} className="mt-3 min-h-[40px] rounded-full border border-white/30 px-4 font-mono text-xs uppercase tracking-widest text-white">← Back to galaxy</button>
          </div>
        )}
      </div>
      </div>

      <ul className="sr-only">
        {BARS.map((b) => (<li key={b.name}>{b.name}: {b.pct}%</li>))}
        {SKILLS.map((s) => (<li key={s.name}>{s.name} ({s.cat})</li>))}
      </ul>
    </section>
  );
}
