"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { tm, useThemeColors, blend, isLight } from "@/lib/themeColors";
import { useLowPower, dprMax } from "./hooks";
import AdaptiveQuality from "./FrameLimiter";
import { flight } from "./SpaceFlight";

/**
 * Solar-system flight. The page is a journey from the outer edge inward
 * toward the Sun: scrolling flies the camera forward past Neptune, Uranus,
 * Saturn (ring of stones), Jupiter (moons), Mars, and finally the Sun.
 * Each planet sits near the flight path at its own stop and carries a
 * section of the portfolio (the HTML side, SpaceFlight, parks the matching
 * section next to it). Thin orbit rings sweep past as you cross each
 * planet's distance from the Sun. Everything is made in code: canvas
 * textures, one instanced rock mesh for stones and moons, one star field.
 */

const GAP = 60; // world distance between two stops
const PLANET_AHEAD = 24; // how far ahead of its stop the planet rests

// small seeded random so the scene is the same on every load
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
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

/** Luminance-only surface textures. The theme colour tints them, so every theme gets its own planets. */
function surface(kind: Kind, seed: number) {
  return canvasTex(256, 128, (g) => {
    const r = rng(seed);
    g.fillStyle = "#777";
    g.fillRect(0, 0, 256, 128);
    if (kind === "gas" || kind === "saturn" || kind === "ringed") {
      for (let y = 0; y < 128; ) {
        const hh = 2 + r() * 10;
        const v = 90 + r() * 140;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(0, y, 256, hh);
        y += hh;
      }
      g.globalAlpha = 0.25;
      for (let i = 0; i < 16; i++) {
        g.fillStyle = r() > 0.5 ? "#fff" : "#000";
        g.beginPath();
        g.ellipse(r() * 256, r() * 128, 8 + r() * 26, 2 + r() * 5, 0, 0, 7);
        g.fill();
      }
    } else if (kind === "earth") {
      g.fillStyle = "#555";
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = "#c8c8c8";
      for (let i = 0; i < 22; i++) {
        g.globalAlpha = 0.9;
        g.beginPath();
        g.ellipse(r() * 256, 20 + r() * 88, 8 + r() * 26, 6 + r() * 16, r() * 3, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.5;
      g.fillStyle = "#fff";
      for (let i = 0; i < 26; i++) {
        g.beginPath();
        g.ellipse(r() * 256, r() * 128, 10 + r() * 30, 1 + r() * 3, 0, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = "#eee";
      g.fillRect(0, 0, 256, 7);
      g.fillRect(0, 121, 256, 7);
    } else {
      for (let i = 0; i < 90; i++) {
        const v = 70 + r() * 120;
        g.globalAlpha = 0.35;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath();
        g.arc(r() * 256, r() * 128, 3 + r() * 20, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.6;
      for (let i = 0; i < 30; i++) {
        const x = r() * 256, y = r() * 128, rad = 2 + r() * 8;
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

/** Rock with lumpy, faceted shape from a single displaced icosahedron. */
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
  stop?: number;      // which flight stop it carries (planets with sections)
  prog?: number;      // decorative flyby at this progress
  kind: Kind | "sun";
  token: string;
  r: number;
  tilt: number;
  ring?: boolean;
  ringStones?: number;
  moons?: number;
  stones?: number;
  name: string;
};

const BODIES: Body[] = [
  { stop: 1, kind: "ice", token: "#7c5cff", r: 1.7, tilt: 0.3, stones: 3, name: "Neptune" },
  { stop: 2, kind: "ringed", token: "#a35cff", r: 1.55, tilt: 1.15, ring: true, stones: 4, name: "Uranus" },
  { stop: 3, kind: "saturn", token: "#e879f9", r: 1.5, tilt: 0.45, ring: true, ringStones: 60, name: "Saturn" },
  { stop: 4, kind: "gas", token: "#c45cff", r: 2.6, tilt: 0.1, moons: 7, name: "Jupiter" },
  { stop: 5, kind: "rock", token: "#c79bff", r: 0.85, tilt: 0.35, stones: 5, name: "Mars" },
  { prog: 5.45, kind: "earth", token: "#7c9cff", r: 0.95, tilt: 0.4, name: "Earth" },
  { prog: 5.68, kind: "rock", token: "#e8c79f", r: 0.7, tilt: 0.2, name: "Venus" },
  { prog: 5.86, kind: "rock", token: "#b8b0a8", r: 0.45, tilt: 0.1, name: "Mercury" },
  { kind: "sun", token: "#ffd9a0", r: 13, tilt: 0, name: "Sun" },
];

const SUN_R = 13;

function bodyPos(b: Body, i: number): THREE.Vector3 {
  if (b.kind === "sun") return new THREE.Vector3(0, 0.6, 6 - (flight.n - 1) * GAP - PLANET_AHEAD);
  if (b.stop != null) {
    const side = b.stop % 2 === 1 ? 1 : -1;
    return new THREE.Vector3(
      side * (4.5 + b.r * 1.1),
      ((b.stop % 3) - 1) * (1.6 + b.r * 0.5),
      6 - b.stop * GAP - PLANET_AHEAD
    );
  }
  const side = i % 2 === 0 ? 1 : -1;
  return new THREE.Vector3(side * 7.5, (i % 3) * 2.5 - 2, 6 - (b.prog ?? 5.5) * GAP);
}

function Scene({ small }: { small: boolean }) {
  useThemeColors();
  const { camera, scene } = useThree();
  useEffect(() => { (window as unknown as { __sj: unknown }).__sj = { scene, camera, flight }; }, [scene, camera]);
  const light = isLight();
  const cam = useRef({ s: 0, v: 0, lastS: 0 });
  const planetRefs = useRef<(THREE.Group | null)[]>([]);
  const rocks = useRef<THREE.InstancedMesh>(null);
  const ringRefs = useRef<(THREE.LineLoop | null)[]>([]);

  const tex = useMemo(
    () => ({
      surf: [surface("ice", 11), surface("ringed", 28), surface("saturn", 45), surface("gas", 62), surface("rock", 79), surface("earth", 96)],
      ring: ringTex(5),
      glow: glowTex(),
      rock: rockGeometry(),
    }),
    []
  );
  const surfByKind = useMemo(
    () => ({ ice: tex.surf[0], ringed: tex.surf[1], saturn: tex.surf[2], gas: tex.surf[3], rock: tex.surf[4], earth: tex.surf[5], sun: tex.surf[3] }),
    [tex]
  );

  const positions = useMemo(() => BODIES.map((b, i) => bodyPos(b, i)), []);
  const sunZ = 6 - (flight.n - 1) * GAP - 70;

  // orbit rings: one thin circle per stop planet, centered on the Sun,
  // so crossing the circle means crossing that planet's distance from the Sun
  const orbitGeos = useMemo(() => {
    return BODIES.filter((b) => b.stop != null).map((b) => {
      const p = bodyPos(b, 0);
      const rad = Math.hypot(p.x, p.y, p.z - sunZ);
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k < 128; k++) {
        const a = (k / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, sunZ));
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // stones and moons: one instanced mesh, laid out per planet
  const stoneData = useMemo(() => {
    const r = rng(99);
    const out: { center: THREE.Vector3; rad: number; ang: number; speed: number; y: number; s: number; tilt: number }[] = [];
    BODIES.forEach((b, i) => {
      const c = positions[i];
      const sc = small ? 0.7 : 1;
      if (b.ringStones) {
        for (let k = 0; k < b.ringStones; k++) {
          out.push({
            center: c,
            rad: (2.1 + r() * 0.9) * b.r,
            ang: r() * Math.PI * 2,
            speed: 0.05 + r() * 0.05,
            y: (r() - 0.5) * 0.22,
            s: (0.05 + r() * 0.1) * sc,
            tilt: b.tilt,
          });
        }
      }
      if (b.moons) {
        for (let k = 0; k < b.moons; k++) {
          out.push({
            center: c,
            rad: (3.4 + k * 0.62 + r() * 0.3) * (b.r / 2.6) * 2.2,
            ang: (k / b.moons) * Math.PI * 2,
            speed: 0.06 + r() * 0.05,
            y: (r() - 0.5) * 1.6,
            s: (0.12 + r() * 0.14) * sc,
            tilt: 0,
          });
        }
      }
      if (b.stones) {
        for (let k = 0; k < b.stones; k++) {
          out.push({
            center: c,
            rad: (2.6 + r() * 2.4) * b.r,
            ang: r() * Math.PI * 2,
            speed: 0.03 + r() * 0.04,
            y: (r() - 0.5) * 3.4,
            s: (0.1 + r() * 0.16) * sc,
            tilt: 0,
          });
        }
      }
    });
    // a few drifters along the whole path so space never feels empty
    for (let k = 0; k < (small ? 14 : 26); k++) {
      out.push({
        center: new THREE.Vector3((r() - 0.5) * 22, (r() - 0.5) * 14, 6 - r() * (flight.n - 1) * GAP - 30),
        rad: 0,
        ang: r() * Math.PI * 2,
        speed: 0,
        y: 0,
        s: (0.2 + r() * 0.8) * (small ? 0.7 : 1),
        tilt: 0,
      });
    }
    return out;
  }, [small, positions]);

  // stars: long corridor so they stream past as we travel
  const starGeo = useMemo(() => {
    const n = small ? 1100 : 2200;
    const r = rng(3);
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const base = new THREE.Color(light ? tm("#090314") : "#ffffff");
    const tint = new THREE.Color(tm("#c79bff"));
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - 0.5) * 90;
      pos[i * 3 + 1] = (r() - 0.5) * 60;
      pos[i * 3 + 2] = 40 - r() * (100 + flight.n * GAP);
      const c = base.clone().lerp(tint, r() * 0.6).multiplyScalar(0.35 + r() * 0.65);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [small, light]);

  const tmp = useMemo(() => new THREE.Object3D(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05);
    // swim: the camera follows the flight progress with a soft, floaty lag
    const c = cam.current;
    c.s = THREE.MathUtils.damp(c.s, flight.p, 2.2, dt);
    c.v = THREE.MathUtils.damp(c.v, (c.s - c.lastS) / Math.max(dt, 0.001), 4, dt);
    c.lastS = c.s;
    const z = 6 - c.s * GAP;
    const t = state.clock.elapsedTime;
    const { x: px, y: py } = state.pointer;
    camera.position.set(
      Math.sin(t * 0.37) * 0.55 + px * 0.5,
      Math.cos(t * 0.29) * 0.4 + py * 0.3,
      z
    );
    q.setFromEuler(
      new THREE.Euler(
        Math.sin(t * 0.23) * 0.03 - py * 0.03,
        Math.sin(t * 0.31 + 1) * 0.04 - px * 0.04,
        Math.sin(t * 0.17) * 0.05 + THREE.MathUtils.clamp(c.v * 0.05, -0.12, 0.12)
      )
    );
    camera.quaternion.copy(q);

    for (let i = 0; i < BODIES.length; i++) {
      const g = planetRefs.current[i];
      if (!g) continue;
      g.position.copy(positions[i]);
      g.rotation.y = t * 0.05 + i;
    }

    // stones and moons orbit slowly
    const m = rocks.current;
    if (m) {
      for (let i = 0; i < stoneData.length; i++) {
        const d = stoneData[i];
        if (d.rad > 0) {
          const a = d.ang + t * d.speed;
          tmp.position.set(
            d.center.x + Math.cos(a) * d.rad,
            d.center.y + d.y + (d.tilt ? Math.sin(a) * d.rad * Math.sin(d.tilt) * 0.4 : 0),
            d.center.z + Math.sin(a) * d.rad * (d.tilt ? Math.cos(d.tilt) : 1)
          );
        } else {
          tmp.position.copy(d.center);
        }
        tmp.rotation.set(d.ang, d.ang * 1.7 + t * 0.05, d.ang * 0.6);
        tmp.scale.setScalar(d.s);
        tmp.updateMatrix();
        m.setMatrixAt(i, tmp.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
  });

  const bg = tm("#030006");
  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 26, 150]} />
      <ambientLight intensity={light ? 1.1 : 0.45} />
      <directionalLight position={[-12, 8, 10]} intensity={light ? 2 : 3.4} color={light ? "#ffffff" : tm("#f3eaff")} />
      <pointLight position={[0, 2, sunZ]} intensity={light ? 40 : 90} color={tm("#ffd9a0")} />

      <points geometry={starGeo}>
        <pointsMaterial
          size={small ? 0.34 : 0.28}
          map={tex.glow}
          vertexColors
          transparent
          depthWrite={false}
          blending={blend()}
          sizeAttenuation
          fog={false}
        />
      </points>

      <instancedMesh ref={rocks} args={[tex.rock, undefined, stoneData.length]} frustumCulled={false}>
        <meshStandardMaterial color={new THREE.Color(tm("#b4c0d6")).multiplyScalar(light ? 0.6 : 0.5)} roughness={0.95} metalness={0.05} flatShading />
      </instancedMesh>

      {orbitGeos.map((g, i) => (
        <lineLoop key={i} ref={(el) => { ringRefs.current[i] = el; }} geometry={g}>
          <lineBasicMaterial color={tm("#a35cff")} transparent opacity={light ? 0.22 : 0.14} />
        </lineLoop>
      ))}

      {BODIES.map((b, i) =>
        b.kind === "sun" ? (
          <group key={i} ref={(el) => { planetRefs.current[i] = el; }}>
            <mesh frustumCulled={false}>
              <sphereGeometry args={[SUN_R, small ? 32 : 48, small ? 22 : 32]} />
              <meshBasicMaterial color={"#ffb347"} fog={false} toneMapped={false} />
            </mesh>
            <sprite scale={[SUN_R * 5, SUN_R * 5, 1]}>
              <spriteMaterial map={tex.glow} color={"#ff9d5c"} transparent opacity={light ? 0.5 : 0.75} depthWrite={false} blending={blend()} fog={false} />
            </sprite>
            <sprite scale={[SUN_R * 2.4, SUN_R * 2.4, 1]}>
              <spriteMaterial map={tex.glow} color={"#fff3d6"} transparent opacity={0.9} depthWrite={false} blending={blend()} fog={false} />
            </sprite>
          </group>
        ) : (
          <group key={i} ref={(el) => { planetRefs.current[i] = el; }} scale={b.r}>
            <mesh rotation={[0, 0, b.tilt]}>
              <sphereGeometry args={[1, small ? 32 : 48, small ? 22 : 32]} />
              <meshStandardMaterial map={surfByKind[b.kind as Kind]} color={new THREE.Color(tm(b.token)).lerp(new THREE.Color(tm("#030006")), light ? 0.4 : 0)} roughness={0.85} metalness={0.02} />
            </mesh>
            <mesh scale={1.06}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshBasicMaterial color={tm(b.token)} transparent opacity={light ? 0.1 : 0.14} side={THREE.BackSide} depthWrite={false} blending={blend()} />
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
        )
      )}
    </>
  );
}

export default function SpaceJourney() {
  useThemeColors();
  const lowDetected = useLowPower();
  // ?space=full forces the full scene on weak devices, for testing
  const [forced, setForced] = useState(false);
  useEffect(() => {
    setForced(new URLSearchParams(window.location.search).get("space") === "full");
  }, []);
  const low = lowDetected && !forced;
  const [small, setSmall] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const on = () => setSmall(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => {
      mq.removeEventListener("change", on);
    };
  }, []);

  if (low) {
    return (
      <div className="h-full w-full bg-[color:var(--t-bg)] bg-[radial-gradient(circle_at_50%_38%,rgb(var(--t-a3b-rgb)/0.30),transparent_55%),radial-gradient(circle_at_72%_62%,rgb(var(--t-a1-rgb)/0.16),transparent_50%),radial-gradient(circle_at_20%_75%,rgb(var(--t-a3-rgb)/0.10),transparent_45%)]" />
    );
  }

  return (
    <div className="h-full w-full">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 55, near: 0.1, far: 700 }}
        dpr={[1, dprMax(1.75)]}
        frameloop="always"
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <AdaptiveQuality max={dprMax(1.75)} />
        <Scene small={small} />
      </Canvas>
    </div>
  );
}
