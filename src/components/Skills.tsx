"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useEffect, useMemo, useRef, useState } from "react";
import { tm, useThemeColors, blend, isLight } from "@/lib/themeColors";
import * as THREE from "three";
import { dprMax } from "./hooks";
import AdaptiveQuality from "./FrameLimiter";

type Cat = "AI/ML" | "Web" | "Data" | "Tools";

const CATS: { name: Cat; color: string }[] = [
  { name: "AI/ML", get color() { return tm("#a35cff"); } },
  { name: "Web", get color() { return tm("#c45cff"); } },
  { name: "Data", get color() { return tm("#7c5cff"); } },
  { name: "Tools", get color() { return tm("#e879f9"); } },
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
  { name: "Python & AI/ML", pct: 85, get color() { return tm("#a35cff"); } },
  { name: "Computer Vision (OpenCV)", pct: 80, get color() { return tm("#c45cff"); } },
  { name: "Data Science & EDA", pct: 80, get color() { return tm("#7c5cff"); } },
  { name: "Web Development", pct: 78, get color() { return tm("#e879f9"); } },
  { name: "Deep Learning (TensorFlow)", pct: 75, get color() { return tm("#a35cff"); } },
  { name: "Flask / Node.js APIs", pct: 70, get color() { return tm("#c45cff"); } },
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
const CAT_R: Record<Cat, number> = { "AI/ML": 9.5, Web: 11.3, Data: 13.1, Tools: 14.9 };

type Sel = { kind: "bar"; i: number } | { kind: "tool"; name: string } | null;
type Shared = { sel: Sel; focus: THREE.Vector3; hasFocus: boolean; returnUntil: number; zoom: number };


type Look = "earth" | "moon" | "mercury" | "mars" | "jupiter" | "saturn" | "venus" | "uranus" | "neptune" | "io" | "europa" | "titan" | "pluto" | "ganymede" | "callisto" | "sun";
const GLOW: Record<Look, string> = { earth: "#5aa9ff", moon: "#cfd2d8", mercury: "#b9a999", mars: "#ff7a4a", jupiter: "#f0c79a", saturn: "#f2dca0", venus: "#ffd58a", uranus: "#8ff0f0", neptune: "#4f7dff", io: "#ffe24a", europa: "#f2ead8", titan: "#ffb347", pluto: "#e6cfb5", ganymede: "#b8a898", callisto: "#8a8178", sun: "#ffb020" };

function h3(x: number, y: number, z: number) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 & 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
const sm = (t: number) => t * t * (3 - 2 * t);
function vn(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = sm(x - xi), fy = sm(y - yi), fz = sm(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(h3(xi, yi, zi), h3(xi + 1, yi, zi), fx), l(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), fx), fy),
    l(l(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), fx), l(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), fx), fy),
    fz
  );
}
function fbm(x: number, y: number, z: number, o = 5) {
  let a = 0.5, f = 1, t = 0, n = 0;
  for (let i = 0; i < o; i++) { t += a * vn(x * f + i * 17, y * f + i * 5, z * f + i * 11); n += a; a *= 0.5; f *= 2; }
  return t / n;
}
type C3 = [number, number, number];
const mix = (a: C3, b: C3, t: number): C3 => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const ss = (a: number, b: number, x: number) => sm(Math.max(0, Math.min(1, (x - a) / (b - a))));

function colorAt(kind: Look, x: number, y: number, z: number, lat: number, lon: number): C3 {
  const ay = Math.abs(y);
  switch (kind) {
    case "earth": {
      const h = fbm(x * 2.2, y * 2.2, z * 2.2, 5);
      let c: C3;
      if (h < 0.5) c = mix([8, 30, 95], [30, 105, 190], h / 0.5);
      else {
        const e = (h - 0.5) * 5;
        c = e < 0.5 ? mix([45, 125, 55], [95, 140, 60], e * 2) : mix([95, 140, 60], [165, 135, 85], Math.min(1, (e - 0.5) * 1.6));
        if (ay < 0.35) c = mix(c, [190, 160, 95], fbm(x * 5 + 3, y * 5, z * 5, 3) * 0.6);
      }
      if (ay > 0.86 + 0.06 * vn(x * 6, 0, z * 6)) c = [240, 246, 252];
      const cl = ss(0.5, 0.72, fbm(x * 3.2 + 7, y * 5.5 + 2, z * 3.2 + 4, 5));
      return mix(c, [255, 255, 255], cl * 0.88);
    }
    case "moon": case "mercury": case "ganymede": case "callisto": {
      const base = kind === "moon" ? 150 : kind === "mercury" ? 125 : kind === "ganymede" ? 125 : 80;
      const tint: C3 = kind === "mercury" ? [1.05, 0.98, 0.9] : kind === "ganymede" ? [1.05, 1, 0.92] : kind === "callisto" ? [1.05, 1, 0.95] : [1, 1, 1];
      let v = base * (0.7 + 0.5 * fbm(x * 3, y * 3, z * 3, 5));
      if (kind === "moon" || kind === "ganymede") v *= 0.7 + 0.5 * ss(0.4, 0.55, fbm(x * 1.4 + 9, y * 1.4, z * 1.4, 3));
      const cr = vn(x * 16, y * 16, z * 16);
      const ring = Math.abs(cr - 0.5);
      if (ring < 0.035) v *= 1.3; else if (cr > 0.8) v *= 0.7;
      const sp = vn(x * 40, y * 40, z * 40);
      if (sp > 0.86) v *= 1.3;
      return [v * tint[0], v * tint[1], v * tint[2]];
    }
    case "mars": {
      const n = fbm(x * 2.5, y * 2.5, z * 2.5, 5);
      let c = mix([200, 100, 55], [120, 55, 32], ss(0.35, 0.65, n));
      c = mix(c, [225, 150, 95], ss(0.6, 0.8, fbm(x * 6, y * 6, z * 6, 3)) * 0.4);
      if (ay > 0.92 + 0.03 * vn(x * 6, 0, z * 6)) c = [245, 245, 250];
      return c;
    }
    case "jupiter": {
      const w = fbm(x * 3, y * 0.4, z * 3, 4);
      const b = Math.sin(y * 13 + w * 3.2) * 0.5 + 0.5;
      const b2 = Math.sin(y * 31 + w * 5) * 0.5 + 0.5;
      let c = mix([236, 218, 190], [176, 108, 66], b);
      c = mix(c, [120, 76, 50], b2 * 0.25 * ss(0.4, 0.8, fbm(x * 8, y * 3, z * 8, 3)));
      const dl = Math.atan2(Math.sin(lon - 2.3), Math.cos(lon - 2.3));
      const d = (dl / 0.28) ** 2 + ((lat + 0.33) / 0.1) ** 2;
      if (d < 1) c = mix(c, [190, 78, 48], (1 - d) * 1.6);
      return c;
    }
    case "saturn": {
      const w = fbm(x * 2, y * 0.3, z * 2, 3);
      const b = Math.sin(y * 20 + w * 2) * 0.5 + 0.5;
      return mix([238, 215, 160], [196, 164, 110], b * 0.8 + 0.1 * w);
    }
    case "venus": {
      const n = fbm(x * 2 + y * 0.5, y * 3, z * 2, 5);
      const sw = fbm(x * 4 + n * 3, y * 7, z * 4 + n * 3, 4);
      return mix([245, 218, 150], [200, 150, 90], sw * 0.9 + 0.1);
    }
    case "uranus": {
      const b = Math.sin(y * 9 + fbm(x, y, z, 2) * 2) * 0.5 + 0.5;
      return mix([150, 226, 232], [120, 205, 220], b * 0.6);
    }
    case "neptune": {
      const w = fbm(x * 3, y * 0.7, z * 3, 4);
      let c = mix([28, 62, 190], [70, 120, 230], Math.sin(y * 11 + w * 3) * 0.5 + 0.5);
      const st = ss(0.62, 0.78, fbm(x * 5, y * 14, z * 5, 3));
      c = mix(c, [220, 235, 255], st * 0.7);
      const dl = Math.atan2(Math.sin(lon - 1), Math.cos(lon - 1));
      const d = (dl / 0.3) ** 2 + ((lat + 0.3) / 0.12) ** 2;
      if (d < 1) c = mix(c, [10, 25, 110], 0.7 * (1 - d));
      return c;
    }
    case "io": {
      const n = fbm(x * 3, y * 3, z * 3, 4);
      let c = mix([235, 215, 95], [215, 160, 55], n);
      const sp = vn(x * 9, y * 9, z * 9);
      if (sp > 0.78) c = mix(c, [70, 40, 30], 0.85);
      else if (sp < 0.12) c = mix(c, [225, 110, 40], 0.7);
      return c;
    }
    case "europa": {
      const n = fbm(x * 3, y * 3, z * 3, 4);
      let c = mix([232, 224, 205], [200, 185, 160], n);
      const l = Math.abs(vn(x * 7, y * 7, z * 7) - 0.5) + Math.abs(vn(x * 11 + 3, y * 11, z * 11) - 0.5) * 0.4;
      if (l < 0.03) c = mix(c, [150, 95, 65], 0.85);
      return c;
    }
    case "titan": {
      const n = fbm(x * 2, y * 4, z * 2, 4);
      return mix([225, 165, 70], [185, 115, 40], n);
    }
    case "pluto": {
      const n = fbm(x * 3, y * 3, z * 3, 5);
      let c = mix([135, 95, 70], [205, 175, 145], n);
      const dl = Math.atan2(Math.sin(lon - 0.8), Math.cos(lon - 0.8));
      const d = (dl / 0.45) ** 2 + ((lat - 0.05) / 0.35) ** 2;
      if (d < 1) c = mix(c, [240, 228, 210], Math.min(1, (1 - d) * 2));
      return c;
    }
    default: {
      const n = fbm(x * 5, y * 5, z * 5, 5);
      const g = fbm(x * 14, y * 14, z * 14, 3);
      let c = mix([255, 110, 5], [255, 215, 90], n * 0.7 + g * 0.5 - 0.1);
      const sp = ss(0.7, 0.85, fbm(x * 3 + 5, y * 3, z * 3, 3));
      c = mix(c, [150, 40, 0], sp * 0.6);
      return c;
    }
  }
}

const texCache = new Map<string, THREE.CanvasTexture>();
function planetTexture(kind: Look, big: boolean): THREE.CanvasTexture {
  const key = kind + (big ? "B" : "S");
  const hit = texCache.get(key);
  if (hit) return hit;
  const w = big ? 512 : 256, h = big ? 256 : 128;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    const lat = (0.5 - (j + 0.5) / h) * Math.PI;
    const cl = Math.cos(lat), y = Math.sin(lat);
    for (let i = 0; i < w; i++) {
      const lon = ((i + 0.5) / w) * Math.PI * 2;
      const [r, g, b] = colorAt(kind, cl * Math.cos(lon), y, cl * Math.sin(lon), lat, lon);
      const k = (j * w + i) * 4;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

let ringTex: THREE.CanvasTexture | null = null;
function saturnRingTexture() {
  if (ringTex) return ringTex;
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 4;
  const ctx = cv.getContext("2d")!;
  const img = ctx.createImageData(512, 4);
  for (let i = 0; i < 512; i++) {
    const t = i / 511;
    let a = 0.15 + 0.85 * vn(t * 60, 1, 2);
    if (t < 0.12) a *= 0.25;
    if (t > 0.5 && t < 0.56) a *= 0.05;
    if (t > 0.97) a *= 0.2;
    const c = mix([160, 140, 110], [235, 215, 170], vn(t * 24, 4, 5));
    for (let j = 0; j < 4; j++) { const k = (j * 512 + i) * 4; img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = Math.min(1, a) * 235; }
  }
  ctx.putImageData(img, 0, 0);
  ringTex = new THREE.CanvasTexture(cv);
  ringTex.colorSpace = THREE.SRGBColorSpace;
  return ringTex;
}

function SaturnRings({ size, op }: { size: number; op: number }) {
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(size * 1.3, size * 2.2, 96, 1);
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i));
      uv.setXY(i, (r - size * 1.3) / (size * 0.9), 0.5);
    }
    return g;
  }, [size]);
  return (
    <mesh geometry={geo} rotation={[Math.PI / 2 - 0.45, 0, 0.25]}>
      <meshBasicMaterial map={saturnRingTexture()} transparent opacity={op} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

const BAR_LOOKS: Look[] = ["earth", "jupiter", "saturn", "mars", "neptune", "venus"];
const TOOL_LOOKS: Look[] = ["moon", "mercury", "io", "europa", "titan", "pluto", "ganymede", "callisto", "uranus", "moon", "mercury", "io", "europa", "titan", "ganymede", "pluto", "callisto", "uranus", "neptune"];

const idOf = (s: Sel) => (!s ? "" : s.kind === "bar" ? `bar${s.i}` : `tool${s.name}`);

function Planet({ look, id, radius, speed, phase, tilt, size, color, label, sub, ring, dim, shared, onPick, big, compact }: {
  look: Look; compact?: boolean; id: string; radius: number; speed: number; phase: number; tilt: number; size: number; color: string; label: string; sub?: string; ring?: number; dim: boolean; shared: Shared; onPick: () => void; big: boolean;
}) {
  const orbit = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const pos = useRef<THREE.Group>(null);
  const ang = useRef(phase);
  const wp = useRef(new THREE.Vector3());
  const [hov, setHov] = useState(false);
  const tex = useMemo(() => planetTexture(look, !!big), [look, big]);
  const moon = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    if (!shared.hasFocus) ang.current += dt * speed;
    if (pos.current) pos.current.position.set(Math.cos(ang.current) * radius, 0, Math.sin(ang.current) * radius);
    if (body.current) {
      body.current.rotation.y += dt * 0.6;
      const t = THREE.MathUtils.damp(body.current.scale.x, hov ? 1.35 : 1, 8, dt);
      body.current.scale.setScalar(t);
    }
    if (moon.current) { const a = state.clock.elapsedTime * 1.4; moon.current.position.set(Math.cos(a) * size * 2.1, Math.sin(a * 0.7) * size * 0.25, Math.sin(a) * size * 2.1); }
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
        <group rotation={[0, 0, look === "earth" ? 0.41 : look === "uranus" ? 1.4 : 0.15]}>
          <mesh
            ref={body}
            onClick={(e) => { e.stopPropagation(); onPick(); }}
            onPointerOver={(e) => { e.stopPropagation(); setHov(true); document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { setHov(false); document.body.style.cursor = ""; }}
          >
            <sphereGeometry args={[size, big ? 48 : 32, big ? 48 : 32]} />
            <meshStandardMaterial map={tex} roughness={0.9} metalness={0} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.18} transparent opacity={op} />
          </mesh>
        </group>
        <mesh scale={1.12}>
          <sphereGeometry args={[size, 24, 24]} />
          <meshBasicMaterial color={GLOW[look]} transparent opacity={dim ? 0.02 : look === "earth" || look === "venus" ? 0.22 : 0.1} blending={blend()} depthWrite={false} side={THREE.BackSide} />
        </mesh>
        {look === "saturn" && <SaturnRings size={size} op={op} />}
        {look === "earth" && (
          <group ref={moon}>
            <mesh>
              <sphereGeometry args={[size * 0.27, 20, 20]} />
              <meshStandardMaterial map={planetTexture("moon", false)} roughness={1} transparent opacity={op} />
            </mesh>
          </group>
        )}
        {ring !== undefined && (
          <group rotation={[Math.PI / 2.3, 0.4, 0]}>
            <mesh>
              <torusGeometry args={[size * (look === "saturn" ? 2.6 : 1.75), 0.035, 8, 64]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.12 * op} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[size * (look === "saturn" ? 2.6 : 1.75), 0.07, 8, 64, Math.PI * 2 * ring]} />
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
  const thc = useThemeColors();
  const { positions, ks } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const kk = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 0.7) * 26 + 1;
      const arm = (i % 3) * ((Math.PI * 2) / 3);
      const spin = r * 0.32;
      const rnd = () => (Math.random() - 0.5) * Math.pow(Math.random(), 2) * 5 * (0.4 + r / 26);
      p[i * 3] = Math.cos(arm + spin) * r + rnd();
      p[i * 3 + 1] = rnd() * 0.5 - 1.5;
      p[i * 3 + 2] = Math.sin(arm + spin) * r + rnd();
      kk[i] = r / 27;
    }
    return { positions: p, ks: kk };
  }, [count]);
  const colors = useMemo(() => {
    const c = new Float32Array(count * 3);
    const inner = new THREE.Color("#fde68a");
    const mid = new THREE.Color(thc.a2);
    const outer = new THREE.Color(thc.a1);
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const k = ks[i];
      col.copy(inner).lerp(mid, Math.min(1, k * 1.6)).lerp(outer, Math.max(0, k * 1.6 - 0.6));
      c.set([col.r, col.g, col.b], i * 3);
    }
    return c;
  }, [count, ks, thc.a1, thc.a2]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.015; });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.14} vertexColors transparent opacity={0.85} sizeAttenuation depthWrite={false} blending={blend()} />
    </points>
  );
}

function Scene({ filter, shared, active, fine, onPick, portrait, count, locked }: {locked: boolean;  filter: Cat | null; shared: Shared; active: boolean; fine: boolean; onPick: (s: Sel) => void; portrait: boolean; count: number }) {
  useThemeColors();
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const home = useMemo(() => (portrait ? new THREE.Vector3(0, 21, 28) : new THREE.Vector3(0, 9, 20)), [portrait]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const lastSel = useRef<string>("");
  const init = useRef(false);
  const core = useRef<THREE.Mesh>(null);
  const sunTex = useMemo(() => planetTexture("sun", true), []);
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
    if (core.current) { core.current.rotation.y += dt * 0.08; }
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
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 0]} intensity={130} color="#fff1d0" distance={80} decay={1.5} />
      <Stars radius={90} depth={50} count={portrait ? 1200 : 2500} factor={4} fade speed={0.5} />
      <Galaxy count={count} />
      <mesh ref={core}>
        <sphereGeometry args={[1.25, 48, 48]} />
        <meshBasicMaterial map={sunTex} />
      </mesh>
      <mesh scale={1.18}>
        <sphereGeometry args={[1.25, 32, 32]} />
        <meshBasicMaterial color="#ff8a10" transparent opacity={0.16} blending={blend()} depthWrite={false} />
      </mesh>
      <mesh scale={2.1}>
        <sphereGeometry args={[1.25, 32, 32]} />
        <meshBasicMaterial color="#ff7a00" transparent opacity={0.1} blending={blend()} depthWrite={false} />
      </mesh>
      <mesh scale={3.2}>
        <sphereGeometry args={[1.25, 24, 24]} />
        <meshBasicMaterial color="#ffb040" transparent opacity={0.05} blending={blend()} depthWrite={false} />
      </mesh>
      {BARS.map((b, i) => (
        <Planet
          key={b.name}
          id={`bar${i}`}
          look={BAR_LOOKS[i]}
          radius={3.6 + i * 0.95}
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
            look={TOOL_LOOKS[SKILLS.indexOf(s)]}
            radius={CAT_R[cat.name]}
            speed={(ci % 2 ? -1 : 1) * (0.07 + ci * 0.008)}
            phase={(i / arr.length) * Math.PI * 2 + ci}
            tilt={(ci - 1.5) * 0.07}
            size={0.3}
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
  useThemeColors();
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
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-0"
        style={{
          background: "radial-gradient(ellipse 70% 50% at 25% 60%, rgb(var(--t-deep-rgb)/0.22), transparent 70%), radial-gradient(ellipse 60% 45% at 80% 35%, rgb(var(--t-deep2-rgb)/0.25), transparent 70%), var(--t-sky)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 12%, #000 88%, transparent 100%)",
          maskImage: "linear-gradient(to bottom, transparent 0, #000 12%, #000 88%, transparent 100%)",
        }}
      />
      <div className="relative mx-auto w-full max-w-6xl px-5">
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-cyan-300/80">{"// 02 · Skills"}</p>
        <h2 className="mt-3 text-3xl font-bold text-white sm:text-5xl">
          My <span className="bg-gradient-to-r from-amber-200 via-cyan-300 to-violet-400 bg-clip-text text-transparent">skill galaxy</span>
        </h2>
        <p className="mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
          The big planets are my core skills, the ring around each one shows how deep I go. Small planets are my tools. Drag to spin, tap any planet to fly to it.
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
                color: filter === c.name ? (isLight() ? tm("#f1e8ff") : "#fff") : isLight() ? `color-mix(in srgb, ${c.color} 45%, #000)` : c.color,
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
          dpr={[1, dprMax(1.5)]}
          frameloop={inView ? "always" : "never"}
          style={{ touchAction: touchLocked ? "pan-y" : "none" }}
          onPointerMissed={() => { if (shared.hasFocus) { /* keep focus until Back */ } }}
        >
          <AdaptiveQuality max={dprMax(1.5)} />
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
