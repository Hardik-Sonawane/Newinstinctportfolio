"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { dprMax } from "./hooks";
import AdaptiveQuality from "./FrameLimiter";
import { tm, useThemeColors, blend, isLight } from "@/lib/themeColors";

export type Item = { title: string; by: string; tag: string; group: "Certification" | "Achievement" };

export const ITEMS: Item[] = [
  { group: "Certification", title: "Data Science Certification (300 Hours)", by: "Sanjivani College of Engineering", tag: "300 hrs" },
  { group: "Certification", title: "E-Business", by: "NPTEL (recognized certification)", tag: "NPTEL" },
  { group: "Certification", title: "Agentic AI Engineering Masterclass 2026", by: "Udemy", tag: "2026" },
  { group: "Certification", title: "Generative AI for Engineers", by: "CodeSignal", tag: "GenAI" },
  { group: "Achievement", title: "Published research paper", by: "IoT-Enabled Smart Humidity and Temperature Monitoring System (MAT Journal)", tag: "Paper" },
  { group: "Achievement", title: "Copyright", by: "ML-Based Patient Appointment No-Show Prediction System", tag: "Copyright" },
  { group: "Achievement", title: "Copyright", by: "FSM-Based Chatbot with State Management", tag: "Copyright" },
];

export const LANGS = ["English · Professional", "Marathi · Native", "Hindi · Native"];
const CYAN = "#a35cff";
const VIOLET = "#c45cff";
const N = ITEMS.length;
const SPACING = 7;
const DIST = 5.2;

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 5) {
  const words = text.split(" ");
  let line = "";
  let n = 0;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + n * lh);
      line = w;
      n++;
      if (n >= maxLines) return n;
    } else line = test;
  }
  ctx.fillText(line, x, y + n * lh);
  return n + 1;
}

function makeCardTexture(item: Item, index: number, color: string) {
  const W = 1024;
  const H = 640;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, tm("#090314"));
  bg.addColorStop(1, tm("#1c0a3d"));
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // grid lines
  g.strokeStyle = color + "22";
  g.lineWidth = 2;
  for (let x = 0; x < W; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y < H; y += 64) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  // glow corner
  const rg = g.createRadialGradient(W, 0, 10, W, 0, 520);
  rg.addColorStop(0, color + "66");
  rg.addColorStop(1, color + "00");
  g.fillStyle = rg;
  g.fillRect(0, 0, W, H);
  // border
  g.strokeStyle = color;
  g.lineWidth = 8;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.textBaseline = "alphabetic";
  // big number
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 30;
  g.font = "bold 150px ui-monospace, Menlo, Consolas, monospace";
  g.fillText(String(index + 1).padStart(2, "0"), 56, 190);
  g.shadowBlur = 0;
  // group label
  g.font = "600 34px ui-monospace, Menlo, Consolas, monospace";
  g.fillText(item.group.toUpperCase(), 56, 250);
  // tag pill
  g.font = "600 34px ui-monospace, Menlo, Consolas, monospace";
  const tw = g.measureText(item.tag.toUpperCase()).width + 56;
  g.fillStyle = color + "26";
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(W - 56 - tw, 66, tw, 64, 32);
  g.fill();
  g.stroke();
  g.fillStyle = color;
  g.fillText(item.tag.toUpperCase(), W - 56 - tw + 28, 110);
  // title
  g.fillStyle = isLight() ? tm("#f1e8ff") : "#ffffff";
  g.font = "bold 60px Arial, Helvetica, sans-serif";
  const used = wrap(g, item.title, 56, 340, W - 112, 70, 3);
  // by
  g.fillStyle = tm("#b4c0d6");
  g.font = "38px Arial, Helvetica, sans-serif";
  wrap(g, item.by, 56, 340 + used * 70 + 22, W - 112, 50, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeGlow() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,0.9)");
  r.addColorStop(0.4, "rgba(255,255,255,0.25)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** eased progress that pauses on each card */
function stepProgress(p: number) {
  const t = Math.min(Math.max(p, 0), 1) * (N - 1);
  const k = Math.min(Math.floor(t), N - 2);
  const f = t - k;
  const e = THREE.MathUtils.smoothstep(f, 0.3, 0.7);
  return k + e;
}

type Shared = { progress: number };

function Card({ item, index, shared, glow, cardScale }: { item: Item; index: number; shared: Shared; glow: THREE.Texture; cardScale: number }) {
  const thc = useThemeColors();
  const color = item.group === "Certification" ? tm(CYAN) : tm(VIOLET);
  const group = useRef<THREE.Group>(null);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const tex = useMemo(() => makeCardTexture(item, index, color), [item, index, color]);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 2, 0.16)), []);
  const side = index % 2 === 0 ? -1 : 1;
  const offX = aspect < 0.8 ? 0.12 : aspect < 1.2 ? 1.2 : 2.1;
  const baseX = side * offX;
  const baseY = Math.sin(index * 1.7) * 0.35;
  const z = -index * SPACING;
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const sp = stepProgress(shared.progress);
    const near = Math.max(0, 1 - Math.abs(sp - index));
    const tt = state.clock.elapsedTime;
    g.position.set(baseX, baseY + Math.sin(tt * 0.9 + index * 2) * 0.08, z);
    g.rotation.set(Math.sin(tt * 0.6 + index) * 0.04, -side * (0.5 - near * 0.3), side * 0.03 * (1 - near));
    const s = cardScale * (1 + near * 0.08);
    g.scale.setScalar(s);
  });
  return (
    <group ref={group}>
      <mesh>
        <boxGeometry args={[3.2, 2, 0.16]} />
        <meshBasicMaterial color={tm("#080312")} />
      </mesh>
      <mesh position={[0, 0, 0.085]}>
        <planeGeometry args={[3.2, 2]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={color} />
      </lineSegments>
      <sprite position={[0, 0, -0.4]} scale={[7, 5, 1]}>
        <spriteMaterial map={glow} color={color} transparent opacity={0.55} depthWrite={false} blending={blend()} />
      </sprite>
      {/* floating shards in front of the card for parallax depth */}
      <mesh position={[side * -1.9, 1.0, 0.9]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshBasicMaterial color={color} wireframe />
      </mesh>
      <mesh position={[side * 1.9, -0.9, 1.3]}>
        <icosahedronGeometry args={[0.12, 0]} />
        <meshBasicMaterial color={tm("#e879f9")} wireframe />
      </mesh>
    </group>
  );
}

function Rings({ shared }: { shared: Shared }) {
  const thc = useThemeColors();
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const count = N * 2;
  useFrame((_, dt) => {
    refs.current.forEach((m, i) => {
      if (m) {
        m.rotation.z += dt * (i % 2 ? 0.25 : -0.2);
      }
    });
    void shared;
  });
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m;
          }}
          position={[0, 0, -i * (SPACING / 2) + 2]}
        >
          <torusGeometry args={[6.5 + (i % 3) * 0.8, 0.025, 6, 64]} />
          <meshBasicMaterial color={i % 2 ? tm(VIOLET) : tm(CYAN)} transparent opacity={0.7} />
        </mesh>
      ))}
    </>
  );
}

function Stars({ count }: { count: number }) {
  const thc = useThemeColors();
  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const pal = [new THREE.Color(tm(CYAN)), new THREE.Color(tm(VIOLET)), new THREE.Color("#ffffff"), new THREE.Color(tm("#e879f9"))];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 2] = 8 - Math.random() * (N * SPACING + 20);
      const c = pal[i % pal.length];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [count, thc.a1, thc.a2, thc.a4]);
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.07} vertexColors transparent opacity={0.9} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Floor() {
  const thc = useThemeColors();
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(80, 80, tm(CYAN), tm("#4c1d95"));
    const m = g.material as THREE.Material;
    m.transparent = true;
    m.opacity = 0.35;
    return g;
  }, [thc.a1, thc.deep]);
  return <primitive object={grid} position={[0, -2.8, -N * SPACING * 0.5]} scale={[1, 1, 1]} />;
}

function Rig({ shared }: { shared: Shared }) {
  const { camera, pointer } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const sp = stepProgress(shared.progress);
    const i0 = Math.floor(sp);
    const i1 = Math.min(i0 + 1, N - 1);
    const f = sp - i0;
    const sideOf = (i: number) => (i % 2 === 0 ? -1 : 1);
    const camSide = THREE.MathUtils.lerp(sideOf(i0), sideOf(i1), f);
    const aspect = (camera as THREE.PerspectiveCamera).aspect;
    const offX = aspect < 0.8 ? 0.12 : aspect < 1.2 ? 1.2 : 2.1;
    const z = -sp * SPACING + DIST;
    const x = -camSide * offX * 0.85 + pointer.x * 0.5;
    const y = 0.3 + pointer.y * 0.3;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, x, 4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, y, 4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 6, dt);
    look.set(camSide * offX * -0.1, 0, camera.position.z - 8);
    camera.lookAt(look);
    camera.rotation.z += camSide * 0.02;
  });
  return null;
}

function Scene({ shared, onIndex }: { shared: Shared; onIndex: (i: number) => void }) {
  const thc = useThemeColors();
  const aspect = useThree((s) => s.size.width / s.size.height);
  const glow = useMemo(() => makeGlow(), []);
  const last = useRef(-1);
  const cardScale = aspect < 0.8 ? 0.5 : aspect < 1.2 ? 0.85 : 1;
  const stars = aspect < 0.8 ? 450 : 900;
  useFrame(() => {
    const i = Math.round(stepProgress(shared.progress));
    if (i !== last.current) {
      last.current = i;
      onIndex(i);
    }
  });
  return (
    <>
      <color attach="background" args={[tm("#030006")]} />
      <fog attach="fog" args={[tm("#030006"), 6, 26]} />
      <Rig shared={shared} />
      <Stars count={stars} />
      <Floor />
      <Rings shared={shared} />
      {ITEMS.map((it, i) => (
        <Card key={i} item={it} index={i} shared={shared} glow={glow} cardScale={cardScale} />
      ))}
    </>
  );
}

export default function Credentials() {
  const thc = useThemeColors();
  const sectionRef = useRef<HTMLElement>(null);
  const shared = useRef<Shared>({ progress: 0 }).current;
  const [active, setActive] = useState(0);
  const [near, setNear] = useState(false);
  const [gl, setGl] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      if (!(c.getContext("webgl2") || c.getContext("webgl"))) setGl(false);
    } catch {
      setGl(false);
    }
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      shared.progress = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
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

  const cur = ITEMS[active];
  return (
    <section id="credentials" ref={sectionRef} className="relative" style={{ height: `${N * 90 + 100}vh` }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[color:var(--t-bg)]">
        {gl && (
          <div className="absolute inset-0" aria-hidden="true">
            <Canvas
              frameloop={near ? "always" : "never"}
              dpr={[1, dprMax(1.5)]}
              camera={{ fov: 58, position: [0, 0.3, DIST], near: 0.1, far: 60 }}
              gl={{ antialias: true, powerPreference: "high-performance" }}
              onCreated={({ gl: r }) => r.setClearColor(tm("#030006"))}
            >
              <AdaptiveQuality max={dprMax(1.5)} />
              <Scene shared={shared} onIndex={setActive} />
            </Canvas>
          </div>
        )}
        {/* readable fallback and screen-reader list */}
        <ul className={gl ? "sr-only" : "relative z-10 mx-auto max-w-2xl space-y-3 px-5 pt-40 text-slate-200"}>
          {ITEMS.map((it) => (
            <li key={it.title + it.by}>
              {it.group}: {it.title}, {it.by}
            </li>
          ))}
        </ul>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[color:var(--t-bg)] via-[color:var(--t-bg)]/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[color:var(--t-bg)] to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 px-5 pt-20 sm:pt-24">
          <div className="mx-auto max-w-5xl">
            <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 05 · Credentials"}</p>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-5xl">
              Proof of <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">work</span>
            </h2>
            <p className="mt-2 max-w-md text-xs text-slate-400 sm:text-sm">Scroll to fly through certifications, research and copyrights.</p>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-6">
          <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-slate-400">Languages</span>
              {LANGS.map((l) => (
                <span key={l} className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[11px] text-cyan-100">
                  {l}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: cur.group === "Certification" ? tm(CYAN) : tm(VIOLET) }}>
                {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
              </span>
              <div className="flex gap-1.5" aria-hidden="true">
                {ITEMS.map((_, i) => (
                  <span key={i} className="h-1.5 rounded-full transition-all" style={{ width: i === active ? 22 : 6, background: i === active ? tm(CYAN) : "#334155" }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
