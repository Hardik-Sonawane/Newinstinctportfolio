"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { tm, useThemeColors, blend } from "@/lib/themeColors";
import { useLowPower, dprMax, isCoarse } from "../hooks";
import AdaptiveQuality from "../FrameLimiter";
import { flight } from "./FlightStage";

/**
 * LAYERS 1 + 2: the universe and its content objects.
 *
 * One continuous scene: the camera rides a CatmullRom spline from deep space
 * inward to the Sun, driven only by scroll progress (FlightStage.flight).
 * Each stop planet sits beside the path and carries a portfolio section as
 * physical objects: skills on Uranus' ring, projects as Saturn's moons,
 * experience as Jupiter's moons, credentials as Mars' stones. The Sun is the
 * contact finale.
 *
 * Performance is engineered in, not bolted on: instanced asteroids/stones/
 * moons, one material per class, canvas-generated textures, no shadow maps,
 * frustum culling left on, tight fog + far plane, tiered element counts and
 * adaptive pixel ratio (FrameLimiter). ?perf=1 shows a live HUD.
 */

const GAP = 60;
const N = 7; // stops: 0 hero, 1..6 sections
const SUN_R = 8;
const SUN_POS = new THREE.Vector3(0, -0.5, 6 - (N - 1) * GAP - 60);

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17; s >>>= 0;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeatX = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX) t.wrapS = THREE.RepeatWrapping;
  return t;
}

type Kind = "earth" | "saturn" | "gas" | "rock" | "ice" | "ringed";

/** Luminance-only surface; theme colour tints it, so all 12 themes keep working. */
function surface(kind: Kind, seed: number, size: number) {
  const w = size, h = size / 2;
  return canvasTex(w, h, (g) => {
    const r = rng(seed);
    g.fillStyle = "#777";
    g.fillRect(0, 0, w, h);
    if (kind === "gas" || kind === "saturn" || kind === "ringed") {
      for (let y = 0; y < h; ) {
        const hh = 2 + r() * (h / 13);
        const v = 90 + r() * 140;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(0, y, w, hh);
        y += hh;
      }
      g.globalAlpha = 0.25;
      for (let i = 0; i < 18; i++) {
        g.fillStyle = r() > 0.5 ? "#fff" : "#000";
        g.beginPath();
        g.ellipse(r() * w, r() * h, 8 + r() * 30, 2 + r() * 6, 0, 0, 7);
        g.fill();
      }
    } else if (kind === "earth") {
      g.fillStyle = "#555";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#c8c8c8";
      for (let i = 0; i < 24; i++) {
        g.globalAlpha = 0.9;
        g.beginPath();
        g.ellipse(r() * w, h * 0.15 + r() * h * 0.7, 8 + r() * 28, 6 + r() * 16, r() * 3, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.5;
      g.fillStyle = "#fff";
      for (let i = 0; i < 30; i++) {
        g.beginPath();
        g.ellipse(r() * w, r() * h, 10 + r() * 32, 1 + r() * 3, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = "#eee";
      g.fillRect(0, 0, w, 7);
      g.fillRect(0, h - 7, w, 7);
    } else {
      for (let i = 0; i < 100; i++) {
        const v = 70 + r() * 120;
        g.globalAlpha = 0.35;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath();
        g.arc(r() * w, r() * h, 3 + r() * 22, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.6;
      for (let i = 0; i < 34; i++) {
        const x = r() * w, y = r() * h, rad = 2 + r() * 9;
        g.strokeStyle = "#222";
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x, y, rad, 0, 7);
        g.stroke();
        g.strokeStyle = "#ddd";
        g.beginPath();
        g.arc(x + 1, y + 1, rad, 0.2, 2);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }, true);
}

function ringTex(seed: number) {
  return canvasTex(256, 4, (g) => {
    const r = rng(seed);
    for (let x = 0; x < 256; x++) {
      const gap = x > 118 && x < 132 ? 0.08 : 1;
      const a = (0.25 + r() * 0.6) * gap * Math.min(1, x / 18) * Math.min(1, (256 - x) / 24);
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.fillRect(x, 0, 1, 4);
    }
  });
}

function glowTex() {
  return canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.3, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });
}

function nebulaTex(seed: number) {
  return canvasTex(256, 256, (g) => {
    const r = rng(seed);
    for (let i = 0; i < 5; i++) {
      const x = 60 + r() * 136, y = 60 + r() * 136, rad = 60 + r() * 70;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(255,255,255,${0.10 + r() * 0.10})`);
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    }
    // Radial mask so the sprite edge fades to zero (no visible square boundary).
    g.globalCompositeOperation = "destination-in";
    const mask = g.createRadialGradient(128, 128, 40, 128, 128, 128);
    mask.addColorStop(0, "rgba(0,0,0,1)");
    mask.addColorStop(0.75, "rgba(0,0,0,0.55)");
    mask.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = mask;
    g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = "source-over";
  });
}

/** Lumpy faceted rock from one displaced icosahedron. */
function rockGeometry() {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const p = geo.attributes.position;
  const r = rng(7);
  const lump = Array.from({ length: 24 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 0.1 + r() * 0.35] as const);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let d = 1;
    for (const [x, y, z, a] of lump) d += Math.max(0, v.x * x + v.y * y + v.z * z - 0.45) * a;
    v.multiplyScalar(d * (0.78 + 0.25 * Math.sin(v.x * 3 + v.y * 5)));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

type Body = {
  stop?: number;
  prog?: number;
  kind: Kind | "sun";
  token: string;
  r: number;
  tilt: number;
  ring?: boolean;
  moons?: number;
  ringStones?: number;
  name: string;
};

const BODIES: Body[] = [
  { stop: 1, kind: "ice", token: "#7c5cff", r: 1.7, tilt: 0.3, name: "Neptune" },
  { stop: 2, kind: "ringed", token: "#a35cff", r: 1.55, tilt: 1.15, ring: true, name: "Uranus" },
  { stop: 3, kind: "saturn", token: "#e879f9", r: 1.5, tilt: 0.45, ring: true, ringStones: 60, moons: 6, name: "Saturn" },
  { stop: 4, kind: "gas", token: "#c45cff", r: 2.6, tilt: 0.1, moons: 7, name: "Jupiter" },
  { stop: 5, kind: "rock", token: "#c79bff", r: 0.85, tilt: 0.35, moons: 5, name: "Mars" },
  { prog: 5.45, kind: "earth", token: "#7c9cff", r: 0.95, tilt: 0.4, name: "Earth" },
  { prog: 5.68, kind: "rock", token: "#e8c79f", r: 0.7, tilt: 0.2, name: "Venus" },
  { prog: 5.86, kind: "rock", token: "#b8b0a8", r: 0.45, tilt: 0.1, name: "Mercury" },
];

function bodyPos(b: Body, i: number): THREE.Vector3 {
  if (b.stop != null) {
    const side = b.stop % 2 === 1 ? 1 : -1;
    return new THREE.Vector3(
      side * (2.6 + b.r * 0.9),
      ((b.stop % 3) - 1) * (1.5 + b.r * 0.4),
      6 - b.stop * GAP - 17
    );
  }
  const side = i % 2 === 0 ? 1 : -1;
  return new THREE.Vector3(side * 7.5, (i % 3) * 2.5 - 2, 6 - (b.prog ?? 5.5) * GAP);
}

/** The scroll-driven camera path: one smooth spline from deep space to the Sun. */
function useFlightCurve() {
  return useMemo(() => {
    const pts: THREE.Vector3[] = [new THREE.Vector3(0, 0.6, 14)];
    for (let i = 0; i < N; i++) {
      const side = i % 2 === 1 ? 1 : -1;
      pts.push(new THREE.Vector3(side * 1.5, ((i % 3) - 1) * 0.8 + 0.2, 6 - i * GAP));
    }
    pts.push(new THREE.Vector3(0.4, 0, SUN_POS.z + 52));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    curve.arcLengthDivisions = 400;
    return curve;
  }, []);
}

/** Live numbers for the ?perf=1 HUD. */
function PerfSampler({ tier }: { tier: number }) {
  const gl = useThree((s) => s.gl);
  const buf = useRef<number[]>([]);
  const acc = useRef({ t: 0, n: 0 });
  useFrame((st, dt) => {
    if (dt <= 0 || dt > 0.5) return;
    buf.current.push(dt * 1000);
    if (buf.current.length > 180) buf.current.shift();
    acc.current.t += dt;
    acc.current.n++;
    if (acc.current.t < 0.5) return;
    const arr = [...buf.current].sort((a, b) => a - b);
    const avg = acc.current.t / acc.current.n;
    (window as unknown as { __perfU?: object }).__perfU = {
      fps: 1 / avg,
      avg: avg * 1000,
      p95: arr[Math.floor(arr.length * 0.95)] ?? 0,
      dpr: st.viewport.dpr,
      calls: gl.info.render.calls,
      tris: gl.info.render.triangles,
      tier,
    };
    acc.current.t = 0;
    acc.current.n = 0;
  });
  return null;
}

function Scene({ tier }: { tier: number }) {
  useThemeColors();
  const texSize = [256, 384, 512][tier];
  const starCount = [3200, 5500, 9000][tier];
  const beltCount = [90, 160, 260][tier];
  const nebCount = [1, 2, 4][tier];
  const curve = useFlightCurve();
  const { camera } = useThree();

  const tex = useMemo(() => {
    const surf = {
      ice: surface("ice", 11, texSize),
      ringed: surface("ringed", 12, texSize),
      saturn: surface("saturn", 13, texSize),
      gas: surface("gas", 14, texSize),
      rock: surface("rock", 15, texSize),
      earth: surface("earth", 16, texSize),
    };
    return { surf, ring: ringTex(21), glow: glowTex(), neb: [nebulaTex(31), nebulaTex(32), nebulaTex(33), nebulaTex(34)], rock: rockGeometry() };
  }, [texSize]);

  const positions = useMemo(() => BODIES.map((b, i) => bodyPos(b, i)), []);
  const planetRefs = useRef<(THREE.Group | null)[]>([]);
  const moonRefs = useRef<(THREE.Group | null)[]>([]);

  const starGeo = useMemo(() => {
    const r = rng(42);
    const pos = new Float32Array(starCount * 3);
    const col = new Float32Array(starCount * 3);
    const c = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      pos[i * 3] = (r() - 0.5) * 320;
      pos[i * 3 + 1] = (r() - 0.5) * 200;
      pos[i * 3 + 2] = 20 - r() * 480;
      const w = 0.55 + r() * 0.45;
      c.setHSL(0.6 + r() * 0.12, 0.4, w);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [starCount]);

  const belt = useMemo(() => {
    const r = rng(99);
    return Array.from({ length: beltCount }, () => {
      const z = 16 - r() * 450;
      const a = r() * Math.PI * 2;
      const rad = 9 + r() * 12;
      return {
        p: new THREE.Vector3(Math.cos(a) * rad, (r() - 0.5) * 14, z),
        s: 0.12 + r() * r() * 0.6,
        rot: new THREE.Euler(r() * 3, r() * 3, r() * 3),
      };
    });
  }, [beltCount]);
  const beltRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const m = beltRef.current;
    if (!m) return;
    const tmp = new THREE.Object3D();
    belt.forEach((b, i) => {
      tmp.position.copy(b.p);
      tmp.rotation.copy(b.rot);
      tmp.scale.setScalar(b.s);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [belt]);

  const cam = useRef({ s: 0, lastS: 0, v: 0 });
  const look = useMemo(() => new THREE.Vector3(), []);
  const sunLook = useMemo(() => new THREE.Vector3(SUN_POS.x + 9, SUN_POS.y + 1.5, SUN_POS.z), []);

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05);
    const c = cam.current;
    const target = flight.p / (N - 1);
    c.s = THREE.MathUtils.damp(c.s, target, 2.0, dt);
    c.v = THREE.MathUtils.damp(c.v, (c.s - c.lastS) / Math.max(dt, 0.001), 4, dt);
    c.lastS = c.s;
    const u = THREE.MathUtils.clamp(c.s, 0, 1);
    const t = state.clock.elapsedTime;
    const { x: px, y: py } = state.pointer;
    const pos = curve.getPointAt(u);
    camera.position.set(
      pos.x + Math.sin(t * 0.37) * 0.5 + px * 0.5,
      pos.y + Math.cos(t * 0.29) * 0.35 + py * 0.3,
      pos.z
    );
    const ahead = curve.getPointAt(Math.min(1, u + 0.025));
    look.copy(ahead);
    // Final approach: aim just right of the Sun so it sits ~10 deg left of
    // center on every aspect ratio (inside narrow phone frames too).
    look.lerp(sunLook, THREE.MathUtils.smoothstep(u, 0.955, 1));
    look.x += px * 2.2;
    look.y += py * 1.4;
    camera.lookAt(look);
    camera.rotation.z += Math.sin(t * 0.17) * 0.03 + THREE.MathUtils.clamp(c.v * 0.9, -0.1, 0.1);

    for (let i = 0; i < BODIES.length; i++) {
      const g = planetRefs.current[i];
      if (!g) continue;
      g.position.copy(positions[i]);
      g.rotation.y = t * 0.05 + i;
    }
    for (let i = 0; i < moonRefs.current.length; i++) {
      const g = moonRefs.current[i];
      if (g) g.rotation.y = t * (0.05 + i * 0.013);
    }
  });

  const bg = tm("#030006");
  const surfByKind: Record<Kind, THREE.Texture> = tex.surf;

  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 24, 130]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[-12, 8, 10]} intensity={3.2} color={tm("#f3eaff")} />
      <pointLight position={[SUN_POS.x, SUN_POS.y + 2, SUN_POS.z]} intensity={90} color={tm("#ffd9a0")} />

      <points geometry={starGeo}>
        <pointsMaterial
          size={0.3}
          map={tex.glow}
          vertexColors
          transparent
          depthWrite={false}
          blending={blend()}
          sizeAttenuation
          fog={false}
        />
      </points>

      {tex.neb.slice(0, nebCount).map((nt, i) => (
        <sprite key={i} position={[i % 2 === 0 ? -26 : 24, (i % 3) * 8 - 6, -50 - i * 110]} scale={[85, 85, 1]}>
          <spriteMaterial map={nt} color={tm(i % 2 === 0 ? "#7c5cff" : "#c45cff")} transparent opacity={0.5} depthWrite={false} blending={blend()} fog={false} />
        </sprite>
      ))}

      <instancedMesh ref={beltRef} args={[tex.rock, undefined, belt.length]}>
        <meshStandardMaterial color={new THREE.Color(tm("#b4c0d6")).multiplyScalar(0.55)} roughness={0.95} metalness={0.05} flatShading />
      </instancedMesh>

      {BODIES.map((b, i) => (
        <group key={b.name} ref={(el) => { planetRefs.current[i] = el; }}>
          <group scale={b.r}>
            <mesh rotation={[0, 0, b.tilt]}>
              <sphereGeometry args={[1, tier === 0 ? 32 : 48, tier === 0 ? 22 : 32]} />
              <meshStandardMaterial map={surfByKind[b.kind as Kind]} color={tm(b.token)} roughness={0.85} metalness={0.02} />
            </mesh>
            <mesh scale={1.06}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshBasicMaterial color={tm(b.token)} transparent opacity={0.13} side={THREE.BackSide} depthWrite={false} blending={blend()} />
            </mesh>
            {b.ring && (
              <mesh rotation={[Math.PI / 2 + b.tilt * 0.6, 0, b.tilt * 0.4]}>
                <ringGeometry args={[1.45, 2.45, 72]} onUpdate={(g) => {
                  const pos = g.attributes.position as THREE.BufferAttribute;
                  const uv = g.attributes.uv as THREE.BufferAttribute;
                  for (let k = 0; k < pos.count; k++) {
                    const d = Math.hypot(pos.getX(k), pos.getY(k));
                    uv.setXY(k, (d - 1.45) / 1.0, 0.5);
                  }
                }} />
                <meshBasicMaterial map={tex.ring} color={tm("#d9b8ff")} transparent side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            )}
          </group>
          {b.ringStones != null && <RingStones tex={tex.rock} count={b.ringStones} radius={b.r * 2.1} tilt={b.tilt} />}
          {b.moons != null && (
            <group ref={(el) => { moonRefs.current[i] = el; }}>
              {Array.from({ length: b.moons }, (_, m) => {
                const orb = b.r + 1.6 + m * 0.85;
                const a = (m / b.moons!) * Math.PI * 2;
                return (
                  <mesh key={m} geometry={tex.rock} position={[Math.cos(a) * orb, Math.sin(a * 2.3) * 0.5, Math.sin(a) * orb]} scale={0.22 + (m % 3) * 0.09}>
                    <meshStandardMaterial color={new THREE.Color(tm("#c9a2ff")).multiplyScalar(0.8)} roughness={0.9} flatShading />
                  </mesh>
                );
              })}
            </group>
          )}
        </group>
      ))}

      {/* The Sun: warm core + soft corona, theme-tinted */}
      <group position={SUN_POS}>
        <sprite renderOrder={-1} scale={[SUN_R * 5, SUN_R * 5, 1]}>
          <spriteMaterial map={tex.glow} color={tm("#ffc27a")} transparent opacity={0.45} blending={blend()} depthWrite={false} />
        </sprite>
        <mesh>
          <sphereGeometry args={[SUN_R, tier === 0 ? 32 : 48, tier === 0 ? 22 : 32]} />
          <meshBasicMaterial color={new THREE.Color(tm("#ff8f3c")).multiplyScalar(0.85)} toneMapped={false} />
        </mesh>
        <mesh scale={0.62}>
          <sphereGeometry args={[SUN_R, 32, 22]} />
          <meshBasicMaterial color={new THREE.Color(tm("#fff3d0")).multiplyScalar(2.1)} toneMapped={false} />
        </mesh>
        <pointLight color="#ffb25c" intensity={1200} distance={0} decay={2} />
      </group>

      <PerfSampler tier={tier} />
    </>
  );
}

/** Saturn's ring of project stones: one instanced mesh. */
function RingStones({ tex, count, radius, tilt }: { tex: THREE.BufferGeometry; count: number; radius: number; tilt: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const stones = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + r() * 0.08;
      const rad = radius * (1.05 + r() * 0.55);
      return { p: new THREE.Vector3(Math.cos(a) * rad, (r() - 0.5) * 0.22, Math.sin(a) * rad), s: 0.05 + r() * 0.1, rot: new THREE.Euler(r() * 3, r() * 3, r() * 3) };
    });
  }, [count, radius]);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const tmp = new THREE.Object3D();
    stones.forEach((s, i) => {
      tmp.position.copy(s.p);
      tmp.rotation.copy(s.rot);
      tmp.scale.setScalar(s.s);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [stones]);
  return (
    <instancedMesh ref={ref} args={[tex, undefined, stones.length]} rotation={[tilt * 0.6, 0, tilt * 0.4]}>
      <meshStandardMaterial color="#8d8496" roughness={0.95} flatShading />
    </instancedMesh>
  );
}

export default function Universe() {
  const low = useLowPower();
  const [forced, setForced] = useState(false);
  useEffect(() => {
    setForced(new URLSearchParams(window.location.search).get("space") === "full");
  }, []);
  const tier = low && !forced ? 0 : isCoarse() ? 1 : 2;
  const dprCap = [1.25, 1.5, 1.75][tier];

  return (
    <Canvas
      camera={{ position: [0, 0.6, 14], fov: 55, near: 0.1, far: 480 }}
      dpr={[1, dprMax(dprCap)]}
      gl={{ antialias: tier > 0, powerPreference: "high-performance" }}
    >
      <Scene tier={tier} />
      <AdaptiveQuality max={dprMax(dprCap)} min={1} />
    </Canvas>
  );
}
