"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";


export type Pal = { a1: string; a2: string; a3: string; a4: string; core: string; light: string; star: string; glow: string };
const FALLBACK: Pal = { a1: "#a35cff", a2: "#c45cff", a3: "#7c5cff", a4: "#e879f9", core: "#8b2cf5", light: "#c79bff", star: "#d9b8ff", glow: "#4c1d95" };
const KEYS: [keyof Pal, string][] = [["a1", "--t-a1"], ["a2", "--t-a2"], ["a3", "--t-a3"], ["a4", "--t-a4"], ["core", "--t-core"], ["light", "--t-light"], ["star", "--t-star"], ["glow", "--t-glow"]];
function readPal(): Pal {
  const cs = getComputedStyle(document.documentElement);
  const out = { ...FALLBACK };
  for (const [k, v] of KEYS) {
    const val = cs.getPropertyValue(v).trim();
    if (val) out[k] = val;
  }
  return out;
}
/** Reads theme colours from CSS variables and follows theme changes (data-theme, class or style on <html>). */
function usePal(): Pal {
  const [pal, setPal] = useState<Pal>(FALLBACK);
  useEffect(() => {
    const update = () => setPal(readPal());
    update();
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    window.addEventListener("themechange", update);
    return () => {
      mo.disconnect();
      window.removeEventListener("themechange", update);
    };
  }, []);
  return pal;
}

type Node = {
  key: string;
  label: string;
  value: string;
  href?: string;
  tok: "a1" | "a2" | "a3" | "a4";
  icon: "mail" | "github" | "linkedin" | "pin";
};

const NODES: Node[] = [
  { key: "email", label: "EMAIL", value: "sonawanehardik080@gmail.com", href: "mailto:sonawanehardik080@gmail.com", tok: "a1", icon: "mail" },
  { key: "github", label: "GITHUB", value: "github.com/Hardik-Sonawane", href: "https://github.com/Hardik-Sonawane", tok: "a2", icon: "github" },
  { key: "linkedin", label: "LINKEDIN", value: "linkedin.com/in/hardik-so", href: "https://linkedin.com/in/hardik-so", tok: "a3", icon: "linkedin" },
  { key: "location", label: "LOCATION", value: "Pune, Maharashtra, India", tok: "a4", icon: "pin" },
];

const ICONS: Record<Node["icon"], string> = {
  mail: "M3 5h18v14H3z M3 7l9 6 9-6",
  github:
    "M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z",
  linkedin:
    "M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45Z",
  pin: "M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
};

function Icon({ name, color }: { name: Node["icon"]; color: string }) {
  const filled = name === "github" || name === "linkedin";
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill={filled ? color : "none"} stroke={filled ? "none" : color} strokeWidth="2" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Shared drag state, read every frame by the scene. */
type Drag = { dragging: boolean; vel: number; tilt: number; tiltTarget: number; hover: number };

function Core({ pal }: { pal: Pal }) {
  const inner = useRef<THREE.Mesh>(null);
  const wire = useRef<THREE.Mesh>(null);
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const r3 = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (inner.current) inner.current.scale.setScalar(1 + Math.sin(t * 1.6) * 0.06);
    if (wire.current) {
      wire.current.rotation.y = t * 0.35;
      wire.current.rotation.x = t * 0.2;
    }
    if (r1.current) r1.current.rotation.z = t * 0.5;
    if (r2.current) r2.current.rotation.z = -t * 0.35;
    if (r3.current) r3.current.rotation.z = t * 0.22;
    if (halo.current) (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.1 + Math.sin(t * 1.6) * 0.03;
  });
  return (
    <group>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.55, 3]} />
        <meshStandardMaterial color="#0a0010" emissive={pal.core} emissiveIntensity={1.6} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh ref={wire}>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshBasicMaterial color={pal.light} wireframe transparent opacity={0.55} />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[1.35, 32, 32]} />
        <meshBasicMaterial color={pal.core} transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={r1} rotation={[Math.PI / 2.3, 0.3, 0]}>
        <torusGeometry args={[1.25, 0.012, 8, 160]} />
        <meshBasicMaterial color={pal.a1} />
      </mesh>
      <mesh ref={r2} rotation={[Math.PI / 3, -0.6, 0.4]}>
        <torusGeometry args={[1.55, 0.01, 8, 160]} />
        <meshBasicMaterial color={pal.a4} transparent opacity={0.8} />
      </mesh>
      <mesh ref={r3} rotation={[Math.PI / 1.7, 0.9, 0]}>
        <torusGeometry args={[1.85, 0.008, 8, 160]} />
        <meshBasicMaterial color={pal.a3} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function Stars({ count, spread, color }: { count: number; spread: number; color: string }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = spread * (0.35 + Math.random() * 0.65);
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      a[i * 3] = r * Math.sin(ph) * Math.cos(th);
      a[i * 3 + 1] = r * Math.cos(ph) * 0.7;
      a[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    return a;
  }, [count, spread]);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.03;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={color} size={0.035} sizeAttenuation transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

function Beam({ to, color }: { to: THREE.Vector3; color: string }) {
  const geo = useMemo(() => new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), to]), [to]);
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.45 }), [color]);
  const obj = useMemo(() => new THREE.Line(geo, mat), [geo, mat]);
  return <primitive object={obj} />;
}

function Pulse({ to, color, offset }: { to: THREE.Vector3; color: string; offset: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const k = (clock.elapsedTime * 0.45 + offset) % 1;
    ref.current.position.copy(to).multiplyScalar(k);
    ref.current.scale.setScalar(0.6 + Math.sin(k * Math.PI) * 0.8);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.045, 12, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function NodeCard({ node, pos, color }: { node: Node; pos: THREE.Vector3; color: string }) {
  const group = useRef<THREE.Group>(null);
  const orb = useRef<THREE.Mesh>(null);
  const box = useRef<HTMLDivElement>(null);
  const world = useMemo(() => new THREE.Vector3(), []);
  const [hot, setHot] = useState(false);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.getWorldPosition(world);
    const depth = THREE.MathUtils.clamp((world.z + 3.2) / 6.4, 0, 1);
    if (box.current) {
      box.current.style.opacity = String(0.35 + depth * 0.65);
      box.current.style.transform = `scale(${(0.82 + depth * 0.22).toFixed(3)})`;
      box.current.style.pointerEvents = depth < 0.35 ? "none" : "auto";
    }
    if (orb.current) {
      const s = (hot ? 1.5 : 1) * (1 + Math.sin(clock.elapsedTime * 2 + pos.x) * 0.12);
      orb.current.scale.lerp(new THREE.Vector3(s, s, s), 0.2);
    }
  });
  const body = (
    <>
      <span className="cs-ico" style={{ borderColor: color + "88", boxShadow: `0 0 18px ${color}55` }}>
        <Icon name={node.icon} color={color} />
      </span>
      <span className="cs-txt">
        <span className="cs-lab" style={{ color: color }}>{node.label}</span>
        <span className="cs-val">{node.value}</span>
      </span>
    </>
  );
  return (
    <group ref={group} position={pos}>
      <mesh ref={orb}>
        <sphereGeometry args={[0.13, 20, 20]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hot ? 3 : 1.8} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.3, 20, 20]} />
        <meshBasicMaterial color={color} transparent opacity={hot ? 0.28 : 0.14} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Html center position={[0, -0.7, 0]} zIndexRange={[20, 0]} style={{ transition: "none" }}>
        <div ref={box} className="cs-card-wrap" onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)}>
          {node.href ? (
            <a
              href={node.href}
              {...(node.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="cs-card"
              style={{ ["--c" as string]: color }}
              aria-label={`${node.label}: ${node.value}`}
            >
              {body}
            </a>
          ) : (
            <div className="cs-card cs-static" style={{ ["--c" as string]: color }}>
              {body}
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}

function Rig({ drag, active, pal }: { drag: React.MutableRefObject<Drag>; active: boolean; pal: Pal }) {
  const rot = useRef<THREE.Group>(null);
  const { size, pointer } = useThree();
  const radius = 3.1;
  const s = THREE.MathUtils.clamp(size.width / 820, 0.7, 1.05);
  const narrow = size.width < 560;
  const positions = useMemo(
    () =>
      NODES.map((_, i) => {
        const a = (i / NODES.length) * Math.PI * 2;
        const rx = narrow ? 1.0 : 1.45;
        return new THREE.Vector3(Math.cos(a + 0.4) * radius * rx, narrow ? (i % 2 ? 0.9 : -0.7) : i % 2 ? 0.35 : -0.15, Math.sin(a + 0.4) * radius * 0.9);
      }),
    [narrow]
  );
  useFrame((_, d) => {
    const g = rot.current;
    if (!g) return;
    const dr = drag.current;
    if (!dr.dragging) {
      dr.vel += (0.12 - dr.vel) * Math.min(1, d * 1.2);
      dr.tilt += (dr.tiltTarget * 0 + pointer.y * 0.18 - dr.tilt) * Math.min(1, d * 2);
    }
    g.rotation.y += dr.vel * d * (dr.dragging ? 0 : 1);
    g.rotation.x = dr.tilt;
    g.scale.setScalar(s);
  });
  // expose rotation setter for drag handler
  useEffect(() => {
    (drag.current as Drag & { apply?: (dy: number, dx: number) => void }).apply = (dx: number, dy: number) => {
      if (!rot.current) return;
      rot.current.rotation.y += dx;
      drag.current.tilt = THREE.MathUtils.clamp(drag.current.tilt + dy, -0.7, 0.7);
    };
  }, [drag]);
  return (
    <group ref={rot}>
      <Core pal={pal} />
      {positions.map((p, i) => (
        <group key={NODES[i].key}>
          <Beam to={p} color={pal[NODES[i].tok]} />
          <Pulse to={p} color={pal[NODES[i].tok]} offset={i * 0.25} />
          <NodeCard node={NODES[i]} pos={p} color={pal[NODES[i].tok]} />
        </group>
      ))}
      <Stars count={active ? 900 : 300} spread={7} color={pal.star} />
    </group>
  );
}

export default function ContactScene() {
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag>({ dragging: false, vel: 0.12, tilt: 0, tiltTarget: 0, hover: 0 });
  const [visible, setVisible] = useState(false);
  const last = useRef({ x: 0, y: 0, moved: 0, t: 0 });
  const pal = usePal();

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => setVisible(e[0].isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const apply = (dx: number, dy: number) => (drag.current as Drag & { apply?: (dx: number, dy: number) => void }).apply?.(dx, dy);

  return (
    <div
      ref={wrap}
      className="cs-wrap relative h-[480px] w-full select-none overflow-hidden rounded-3xl border border-[color:var(--t-a2,#c45cff)]/20 bg-[radial-gradient(ellipse_at_center,var(--t-glow,#3b1580)_0%,var(--t-bg,#030006)_70%)] sm:h-[560px]"
      style={{ touchAction: "pan-y", cursor: "grab" }}
      onPointerDown={(e) => {
        drag.current.dragging = true;
        last.current = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
        drag.current.vel = 0;
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        (e.currentTarget as HTMLElement).style.cursor = "grabbing";
      }}
      onPointerMove={(e) => {
        if (!drag.current.dragging) return;
        const dx = e.clientX - last.current.x;
        const dy = e.clientY - last.current.y;
        last.current.x = e.clientX;
        last.current.y = e.clientY;
        last.current.moved += Math.abs(dx) + Math.abs(dy);
        const now = performance.now();
        const dt = Math.max(1, now - last.current.t) / 1000;
        last.current.t = now;
        apply(dx * 0.008, e.pointerType === "touch" ? 0 : dy * 0.004);
        drag.current.vel = (dx * 0.008) / dt;
      }}
      onPointerUp={(e) => {
        drag.current.dragging = false;
        drag.current.vel = THREE.MathUtils.clamp(drag.current.vel, -6, 6);
        (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
        (e.currentTarget as HTMLElement).style.cursor = "grab";
      }}
      onPointerCancel={() => {
        drag.current.dragging = false;
      }}
      onClickCapture={(e) => {
        if (last.current.moved > 8) {
          e.preventDefault();
          e.stopPropagation();
          last.current.moved = 0;
        }
      }}
    >
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.9, 7.4], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        style={{ touchAction: "pan-y" }}
      >
        <ambientLight intensity={0.5} />
        <pointLight position={[0, 0, 0]} intensity={30} color={pal.a1} />
        <pointLight position={[5, 4, 6]} intensity={40} color={pal.a4} />
        <Rig drag={drag} active={visible} pal={pal} />
      </Canvas>
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-[color:var(--t-light,#c79bff)]/60">
        drag to orbit · tap a node to open
      </p>
      <style>{`
        .cs-card-wrap{will-change:opacity}
        .cs-card{--c:#a35cff;display:flex;align-items:center;gap:12px;min-width:250px;max-width:320px;padding:12px 16px;border-radius:16px;
          border:1px solid color-mix(in srgb,var(--c) 55%,transparent);background:linear-gradient(135deg,var(--t-card1,rgba(24,6,52,.92)),var(--t-card2,rgba(5,0,12,.92)));
          box-shadow:0 0 30px color-mix(in srgb,var(--c) 28%,transparent),inset 0 0 20px rgba(163,92,255,.08);color:#f1e8ff;text-decoration:none;
          backdrop-filter:blur(6px);transition:transform .2s,box-shadow .2s,border-color .2s;min-height:44px}
        a.cs-card:hover,a.cs-card:focus-visible{transform:scale(1.07);border-color:var(--c);box-shadow:0 0 50px color-mix(in srgb,var(--c) 60%,transparent)}
        .cs-ico{display:flex;height:40px;width:40px;flex:none;align-items:center;justify-content:center;border-radius:12px;border:1px solid;background:rgba(0,0,0,.4)}
        .cs-txt{display:flex;flex-direction:column;gap:2px;min-width:0}
        .cs-lab{font:600 10px ui-monospace,monospace;letter-spacing:.25em}
        .cs-val{font:500 13px ui-monospace,monospace;overflow-wrap:anywhere;color:#f1e8ff}
        .cs-static{cursor:default}
        @media (max-width:640px){.cs-card{min-width:176px;max-width:196px;padding:8px 10px;gap:8px}.cs-ico{height:32px;width:32px}.cs-val{font-size:10.5px}.cs-lab{font-size:9px}}
      `}</style>
    </div>
  );
}
