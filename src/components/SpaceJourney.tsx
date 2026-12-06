"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { tm, useThemeColors, blend, isLight } from "@/lib/themeColors";
import { useLowPower, dprMax } from "./hooks";
import AdaptiveQuality from "./FrameLimiter";

/**
 * Space journey background. Scrolling drifts the camera through space: stars
 * stream past, big rocks tumble by, and planets slide past close beside you.
 * The page content floats in space; planets are not tied to sections.
 * Everything is made in code (no model or image files): canvas textures, one
 * instanced rock mesh, one star field.
 */

const SECTIONS = ["about", "skills", "projects", "experience", "credentials", "contact"];
const GAP = 44; // distance between stops
const PASS = [0.8, 1.5, 2.55, 3.5, 4.6, 5.5]; // where along the journey each planet is passed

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
      // rock / ice: blotches and craters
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

const PLANETS: { kind: Kind; token: string; r: number; ring?: boolean; tilt: number }[] = [
  { kind: "earth", token: "#a35cff", r: 1, tilt: 0.3 },
  { kind: "saturn", token: "#e879f9", r: 1.15, ring: true, tilt: 0.45 },
  { kind: "gas", token: "#7c5cff", r: 1.25, tilt: 0.2 },
  { kind: "rock", token: "#c45cff", r: 0.85, tilt: 0.1 },
  { kind: "ice", token: "#c79bff", r: 0.9, tilt: 0.35 },
  { kind: "ringed", token: "#a35cff", r: 1.05, ring: true, tilt: -0.5 },
];

type Stops = { scroll: number[] };

function readStops(): Stops {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const scroll = [0];
  for (const id of SECTIONS) {
    const el = document.getElementById(id);
    let s = scroll[scroll.length - 1] + 200;
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      s = id === "credentials" ? top + window.innerHeight * 0.1 : top + el.offsetHeight / 2 - window.innerHeight / 2;
    }
    scroll.push(Math.min(Math.max(s, scroll[scroll.length - 1] + 60), maxScroll + scroll.length));
  }
  return { scroll };
}

function Scene({ small }: { small: boolean }) {
  useThemeColors();
  const { camera } = useThree();
  const light = isLight();
  const stops = useRef<Stops>({ scroll: [0, 1, 2, 3, 4, 5, 6] });
  const cam = useRef({ z: 6, s: 0, v: 0, lastS: 0 });
  const planetRefs = useRef<(THREE.Group | null)[]>([]);
  const rocks = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const upd = () => (stops.current = readStops());
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(document.body);
    window.addEventListener("resize", upd);
    const t = window.setTimeout(upd, 1500);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", upd);
      clearTimeout(t);
    };
  }, []);

  // textures, built once
  const tex = useMemo(
    () => ({
      surf: PLANETS.map((p, i) => surface(p.kind, 11 + i * 17)),
      ring: ringTex(5),
      glow: glowTex(),
      rock: rockGeometry(),
    }),
    []
  );

  const lastZ = 6 - SECTIONS.length * GAP - 20;

  // rocks: fixed layout, tumbling in place
  const rockData = useMemo(() => {
    const r = rng(99);
    const n = small ? 26 : 44;
    return Array.from({ length: n }, (_, i) => {
      const z = 2 - (i / n) * (6 + SECTIONS.length * GAP) - r() * 4;
      const side = r() > 0.5 ? 1 : -1;
      const big = r() > 0.8;
      const sc = (big ? 1.6 + r() * 2.2 : 0.35 + r() * 0.9) * (z > -8 ? 0.55 : 1);
      return {
        p: new THREE.Vector3(side * (big ? 3.4 + r() * 6 : 2 + r() * 9), (r() - 0.5) * 12, z),
        s: new THREE.Vector3(sc * (0.8 + r() * 0.5), sc * (0.7 + r() * 0.5), sc * (0.8 + r() * 0.5)),
        a: new THREE.Vector3(r() * 6, r() * 6, r() * 6),
        w: new THREE.Vector3((r() - 0.5) * 0.4, (r() - 0.5) * 0.4, (r() - 0.5) * 0.3),
        d: new THREE.Vector3((r() - 0.5) * 0.25, (r() - 0.5) * 0.2, (r() - 0.5) * 0.25),
      };
    });
  }, [small]);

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
      pos[i * 3 + 2] = 40 - r() * (80 + SECTIONS.length * GAP);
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
    const st = stops.current.scroll;
    const y = window.scrollY;
    // scroll position -> stop number (0..6), piecewise linear
    let s = st.length - 1;
    for (let i = 0; i < st.length - 1; i++) {
      if (y < st[i + 1]) {
        s = i + (y - st[i]) / Math.max(1, st[i + 1] - st[i]);
        break;
      }
    }
    // swim: the camera follows the scroll with a soft, floaty lag
    const c = cam.current;
    c.s = THREE.MathUtils.damp(c.s, s, 2.2, dt);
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

    // planets float in the space around the journey, not tied to any section:
    // each one grows from far away, slides past close beside you, and is gone.
    for (let i = 0; i < PLANETS.length; i++) {
      const g = planetRefs.current[i];
      if (!g) continue;
      const side = i % 2 === 0 ? 1 : -1;
      const up = i % 3 === 1 ? -1 : 1;
      const R = (small ? 3.6 : 4.6) * PLANETS[i].r;
      g.scale.setScalar(R);
      // above or below the flight path (portrait phones are tall, so they see it early)
      g.position.set(side * (R * 0.4 + 1), up * (R * 0.95 + 1.2), 6 - PASS[i] * GAP);
      g.rotation.y = t * 0.05 + i;
    }

    // rocks tumble and drift
    const m = rocks.current;
    if (m) {
      for (let i = 0; i < rockData.length; i++) {
        const d = rockData[i];
        tmp.position.set(d.p.x + d.d.x * t, d.p.y + d.d.y * t, d.p.z + d.d.z * t);
        tmp.rotation.set(d.a.x + d.w.x * t, d.a.y + d.w.y * t, d.a.z + d.w.z * t);
        tmp.scale.copy(d.s);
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
      <fog attach="fog" args={[bg, 18, 90]} />
      <ambientLight intensity={light ? 1.1 : 0.45} />
      <directionalLight position={[-12, 8, 10]} intensity={light ? 2 : 3.4} color={light ? "#ffffff" : tm("#f3eaff")} />
      <pointLight position={[10, -6, -10]} intensity={light ? 0 : 60} color={tm("#c45cff")} />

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

      <instancedMesh ref={rocks} args={[tex.rock, undefined, rockData.length]} frustumCulled={false}>
        <meshStandardMaterial color={new THREE.Color(tm("#b4c0d6")).multiplyScalar(light ? 0.6 : 0.5)} roughness={0.95} metalness={0.05} flatShading />
      </instancedMesh>

      {PLANETS.map((p, i) => (
        <group key={i} ref={(el) => { planetRefs.current[i] = el; }}>
          <mesh rotation={[0, 0, p.tilt]}>
            <sphereGeometry args={[1, small ? 32 : 48, small ? 22 : 32]} />
            <meshStandardMaterial map={tex.surf[i]} color={new THREE.Color(tm(p.token)).lerp(new THREE.Color(tm("#030006")), light ? 0.4 : 0)} roughness={0.85} metalness={0.02} />
          </mesh>
          {/* thin atmosphere halo */}
          <mesh scale={1.06}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshBasicMaterial color={tm(p.token)} transparent opacity={light ? 0.1 : 0.14} side={THREE.BackSide} depthWrite={false} blending={blend()} />
          </mesh>
          {p.ring && (
            <mesh rotation={[Math.PI / 2 + p.tilt * 0.6, 0, p.tilt * 0.4]}>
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
      ))}
      {/* keep the tail of the journey from running out of stars */}
      <mesh position={[0, 0, lastZ]} visible={false}>
        <boxGeometry args={[0.01, 0.01, 0.01]} />
      </mesh>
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
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const on = () => setSmall(mq.matches);
    on();
    mq.addEventListener("change", on);
    const cred = document.getElementById("credentials");
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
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

  if (low) {
    return (
      <div className="h-full w-full bg-[color:var(--t-bg)] bg-[radial-gradient(circle_at_50%_38%,rgb(var(--t-a3b-rgb)/0.30),transparent_55%),radial-gradient(circle_at_72%_62%,rgb(var(--t-a1-rgb)/0.16),transparent_50%),radial-gradient(circle_at_20%_75%,rgb(var(--t-a3-rgb)/0.10),transparent_45%)]" />
    );
  }

  return (
    <div className="h-full w-full">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 55, near: 0.1, far: 220 }}
        dpr={[1, dprMax(1.75)]}
        frameloop={covered ? "never" : "always"}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <AdaptiveQuality max={dprMax(1.75)} />
        <Scene small={small} />
      </Canvas>
    </div>
  );
}
