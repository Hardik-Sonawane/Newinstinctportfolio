"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { tm, useThemeColors, blend } from "@/lib/themeColors";
import { useLowPower } from "./hooks";
import FrameLimiter from "./FrameLimiter";

const PAL_BASE = ["#a35cff", "#c45cff", "#7c5cff", "#e879f9"];

/** soft round glow sprite so points read as neurons, not squares */
function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.65)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function Core({ small }: { small: boolean }) {
  useThemeColors();
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 0.3;
      ref.current.rotation.x += dt * 0.1;
      const { x, y } = state.pointer;
      ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, x * 0.6, 3, dt);
      ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, y * 0.4, 3, dt);
    }
  });
  return (
    <Float speed={1.5} floatIntensity={1}>
      <mesh ref={ref} scale={small ? 0.6 : 1}>
        <icosahedronGeometry args={[1.6, 3]} />
        <meshStandardMaterial color={tm("#a35cff")} emissive={tm("#7c3aed")} emissiveIntensity={1.2} wireframe />
      </mesh>
    </Float>
  );
}

type NeuronField = {
  palIdx: Uint8Array; // palette slot per neuron
  connNeuron: Uint16Array;
  points: THREE.BufferGeometry;
  lines: THREE.BufferGeometry;
  pulses: THREE.BufferGeometry;
  pulsePath: Uint16Array; // connection index per pulse
  pulseT: Float32Array; // progress along the connection
  pulseSpeed: Float32Array;
  conn: Uint16Array; // connection endpoint neuron indices, pairs
  pos: Float32Array; // neuron xyz
};

/** Neurons + synapse lines + signals travelling along the synapses. */
function buildField(count: number): NeuronField {
  // neurons in a flattened cloud around the core
  const pos = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palIdx = new Uint8Array(count);
  const pal0 = PAL_BASE.map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    const r = 3 + Math.pow(Math.random(), 0.7) * 5.5;
    const th = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 7;
    pos[i * 3] = Math.cos(th) * r * 1.5;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(th) * r;
    palIdx[i] = (Math.random() * PAL_BASE.length) | 0;
    const c = pal0[palIdx[i]];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const points = new THREE.BufferGeometry();
  points.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  points.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  // synapses: link every neuron to near neighbours, capped
  const pairs: number[] = [];
  const maxD = 2.6;
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      const dx = pos[i * 3] - pos[j * 3];
      const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
      const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
      if (dx * dx + dy * dy + dz * dz < maxD * maxD) pairs.push(i, j);
    }
  }
  const maxLinks = 260;
  let conn = new Uint16Array(pairs);
  if (conn.length / 2 > maxLinks) {
    const keep = new Uint16Array(maxLinks * 2);
    for (let k = 0; k < maxLinks; k++) {
      const src = ((Math.random() * (conn.length / 2)) | 0) * 2;
      keep[k * 2] = conn[src];
      keep[k * 2 + 1] = conn[src + 1];
    }
    conn = keep;
  }
  const linePos = new Float32Array(conn.length * 3);
  const lineCol = new Float32Array(conn.length * 3);
  for (let k = 0; k < conn.length; k++) {
    const n = conn[k];
    linePos[k * 3] = pos[n * 3];
    linePos[k * 3 + 1] = pos[n * 3 + 1];
    linePos[k * 3 + 2] = pos[n * 3 + 2];
    lineCol[k * 3] = colors[n * 3] * 0.8;
    lineCol[k * 3 + 1] = colors[n * 3 + 1] * 0.8;
    lineCol[k * 3 + 2] = colors[n * 3 + 2] * 0.8;
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  lines.setAttribute("color", new THREE.BufferAttribute(lineCol, 3));

  // pulses: bright dots that travel along random synapses
  const pulseCount = Math.min(26, conn.length / 2);
  const pulsePath = new Uint16Array(pulseCount);
  const pulseT = new Float32Array(pulseCount);
  const pulseSpeed = new Float32Array(pulseCount);
  const pulsePos = new Float32Array(pulseCount * 3);
  for (let p = 0; p < pulseCount; p++) {
    pulsePath[p] = (Math.random() * (conn.length / 2)) | 0;
    pulseT[p] = Math.random();
    pulseSpeed[p] = 0.25 + Math.random() * 0.5;
  }
  const pulses = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pulsePos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  pulses.setAttribute("position", attr);

  return { points, lines, pulses, pulsePath, pulseT, pulseSpeed, conn, pos, palIdx, connNeuron: conn };
}

function NeuronCloud({ small }: { small: boolean }) {
  const thc = useThemeColors();
  const field = useMemo(() => buildField(small ? 70 : 130), [small]);
  const glow = useMemo(() => (typeof document === "undefined" ? null : makeGlowTexture()), []);
  const group = useRef<THREE.Group>(null);
  const tmp = useRef(0);

  useEffect(() => {
    const pal = PAL_BASE.map((c) => new THREE.Color(tm(c)));
    const pc = field.points.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < field.palIdx.length; i++) {
      const c = pal[field.palIdx[i]];
      pc.setXYZ(i, c.r, c.g, c.b);
    }
    pc.needsUpdate = true;
    const lc = field.lines.attributes.color as THREE.BufferAttribute;
    for (let k = 0; k < field.connNeuron.length; k++) {
      const c = pal[field.palIdx[field.connNeuron[k]]];
      lc.setXYZ(k, c.r * 0.8, c.g * 0.8, c.b * 0.8);
    }
    lc.needsUpdate = true;
  }, [field, thc.a1, thc.a2, thc.a3, thc.a4]);

  useFrame((state, dt) => {
    if (!group.current) return;
    // slow rotation of the whole neural field + gentle pointer parallax
    tmp.current += dt * 0.05;
    group.current.rotation.y = tmp.current + state.pointer.x * 0.22;
    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      state.pointer.y * -0.12,
      3,
      dt
    );
    // advance signals along their synapses
    const a = field.pulses.attributes.position as THREE.BufferAttribute;
    for (let p = 0; p < field.pulsePath.length; p++) {
      field.pulseT[p] += dt * field.pulseSpeed[p];
      if (field.pulseT[p] >= 1) {
        field.pulseT[p] = 0;
        field.pulsePath[p] = (Math.random() * (field.conn.length / 2)) | 0;
      }
      const c = field.pulsePath[p] * 2;
      const i = field.conn[c];
      const j = field.conn[c + 1];
      const t = field.pulseT[p];
      a.array[p * 3] = field.pos[i * 3] + (field.pos[j * 3] - field.pos[i * 3]) * t;
      a.array[p * 3 + 1] = field.pos[i * 3 + 1] + (field.pos[j * 3 + 1] - field.pos[i * 3 + 1]) * t;
      a.array[p * 3 + 2] = field.pos[i * 3 + 2] + (field.pos[j * 3 + 2] - field.pos[i * 3 + 2]) * t;
    }
    a.needsUpdate = true;
  });

  return (
    <group ref={group}>
      <points geometry={field.points}>
        <pointsMaterial
          size={0.16}
          map={glow ?? undefined}
          vertexColors
          transparent
          opacity={0.95}
          sizeAttenuation
          blending={blend()}
          depthWrite={false}
        />
      </points>
      <lineSegments geometry={field.lines}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.32}
          blending={blend()}
          depthWrite={false}
        />
      </lineSegments>
      <points geometry={field.pulses}>
        <pointsMaterial
          size={0.3}
          map={glow ?? undefined}
          color={tm("#f1e8ff")}
          transparent
          opacity={0.9}
          sizeAttenuation
          blending={blend()}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

export default function NeuralCore() {
  useThemeColors();
  const low = useLowPower();
  const [small, setSmall] = useState(false);
  const [dim, setDim] = useState(false);
  // Pause the background scene while the opaque Credentials section covers the whole screen.
  const [covered, setCovered] = useState(false);
  const [coarse, setCoarse] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const on = () => setSmall(mq.matches);
    on();
    mq.addEventListener("change", on);
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    const cred = document.getElementById("credentials");
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        // soften the field once the hero is behind so content stays readable
        setDim(window.scrollY > window.innerHeight * 0.7);
        if (cred) {
          const r = cred.getBoundingClientRect();
          setCovered(r.top <= -10 && r.bottom >= window.innerHeight + 10);
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      mq.removeEventListener("change", on);
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // light fallback: no WebGL at all on weak devices
  if (low) {
    return (
      <div className="h-full w-full bg-[color:var(--t-bg)] bg-[radial-gradient(circle_at_50%_38%,rgb(var(--t-a3b-rgb)/0.30),transparent_55%),radial-gradient(circle_at_72%_62%,rgb(var(--t-a1-rgb)/0.16),transparent_50%),radial-gradient(circle_at_20%_75%,rgb(var(--t-a3-rgb)/0.10),transparent_45%)]" />
    );
  }

  return (
    <div
      className="h-full w-full transition-opacity duration-700"
      style={{ opacity: dim ? 0.45 : 1 }}
    >
      <Canvas
        camera={{ position: [0, 0, 6], fov: 55 }}
        dpr={[1, coarse || small ? 1 : 1.75]}
        frameloop={covered ? "never" : coarse || small ? "demand" : "always"}
        gl={{ antialias: !(coarse || small), powerPreference: "high-performance" }}
      >
        {(coarse || small) && <FrameLimiter fps={30} active={!covered} />}
        <color attach="background" args={[tm("#030006")]} />
        <ambientLight intensity={0.6} />
        <pointLight position={[5, 5, 5]} intensity={20} color={tm("#a35cff")} />
        <Stars radius={60} depth={40} count={small ? 900 : 1800} factor={3} fade />
        <Core small={small} />
        <NeuronCloud small={small} />
      </Canvas>
    </div>
  );
}
