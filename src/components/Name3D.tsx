"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Text3D } from "@react-three/drei";
import { tm, useThemeColors } from "@/lib/themeColors";
import * as THREE from "three";

const FONT = "/1-helvetiker_bold.typeface.json";
// Drag rotation is limited to 180 degrees total on each axis (90 each way),
// so the lettering can turn edge-on but its back side is never shown.
const SPIN_LIMIT = Math.PI / 2;

type Drag = { active: boolean; id: number; x: number; y: number; vy: number; vx: number; px: number; py: number; touch: boolean; reset: boolean; t: number };
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_X = new THREE.Vector3(1, 0, 0);

/**
 * The name as real extruded 3D lettering. Drag with mouse or finger to spin it
 * up to 180 degrees; it keeps a little momentum, then drifts slowly on its own.
 */
function Name({ lines, drag }: { lines: string[]; drag: React.MutableRefObject<Drag> }) {
  useThemeColors();
  const spin = useRef<THREE.Group>(null);
  const fit = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const q = useRef(new THREE.Quaternion());
  const dq = useRef(new THREE.Quaternion());
  // Scalar yaw/pitch behind the quaternion, so the 180 degree limit is exact.
  const yaw = useRef(0);
  const pitch = useRef(0);

  const frames = useRef(0);
  const lineRefs = useRef<(THREE.Group | null)[]>([]);
  const lastKey = useRef("");
  const key = `${viewport.width.toFixed(2)}x${viewport.height.toFixed(2)}:${lines.join("|")}`;
  if (key !== lastKey.current) {
    lastKey.current = key;
    frames.current = 0;
  }

  useFrame((state, dt) => {
    const g = spin.current;
    if (!g) return;
    const d = drag.current;
    // Centre each line and fit the lettering to the box once the font has loaded.
    const f = fit.current;
    if (f && frames.current < 90) {
      frames.current++;
      const saved = g.quaternion.clone();
      g.quaternion.identity();
      f.scale.setScalar(1);
      g.updateMatrixWorld(true);
      let ok = lineRefs.current.length === lines.length;
      const gap = 1.35;
      lineRefs.current.forEach((lg, i) => {
        if (!lg) { ok = false; return; }
        lg.position.set(0, 0, 0);
        lg.updateMatrixWorld(true);
        const lb = new THREE.Box3().setFromObject(lg);
        if (lb.isEmpty()) { ok = false; return; }
        const c = lb.getCenter(new THREE.Vector3());
        lg.position.set(-c.x, (lines.length - 1) * gap * 0.5 - i * gap - c.y, 0);
      });
      f.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(f);
      const w = box.max.x - box.min.x;
      const h = box.max.y - box.min.y;
      if (ok && w > 0.5 && h > 0.1) {
        f.scale.setScalar(Math.min((viewport.width * 0.8) / w, (viewport.height * 0.75) / h));
        frames.current = 90;
      }
      g.quaternion.copy(saved);
    }
    // Trackball rotation with a hard 180 degree limit: every drag turns the
    // name around the screen's vertical and horizontal axes until it is
    // edge-on, then stops; hitting the limit eats the fling in that direction.
    const K = 1;
    if (d.reset) {
      yaw.current = 0;
      pitch.current = 0;
      q.current.identity();
      d.vx = 0;
      d.vy = 0;
      d.px = 0;
      d.py = 0;
      d.reset = false;
    }
    let ax = 0;
    let ay = 0;
    if (d.active) {
      ax = d.px * K;
      ay = d.py * K;
      d.px = 0;
      d.py = 0;
    } else {
      ax = d.vx * K;
      ay = d.vy * K;
      d.vx *= 0.94;
      d.vy *= 0.94;
      if (Math.abs(d.vx) < 0.0002) d.vx = 0;
      if (Math.abs(d.vy) < 0.0002) d.vy = 0;
    }
    if (ax !== 0 || ay !== 0) {
      const newYaw = THREE.MathUtils.clamp(yaw.current + ax, -SPIN_LIMIT, SPIN_LIMIT);
      const newPitch = THREE.MathUtils.clamp(pitch.current + ay, -SPIN_LIMIT, SPIN_LIMIT);
      if (newYaw !== yaw.current + ax) d.vx = 0;
      if (newPitch !== pitch.current + ay) d.vy = 0;
      yaw.current = newYaw;
      pitch.current = newPitch;
      dq.current.setFromAxisAngle(AXIS_Y, yaw.current);
      q.current.copy(dq.current);
      dq.current.setFromAxisAngle(AXIS_X, pitch.current);
      q.current.premultiply(dq.current);
      q.current.normalize();
    }
    const t = state.clock.elapsedTime;
    g.quaternion.copy(q.current);
    g.position.y = Math.sin(t * 0.9) * 0.04;
  });

  return (
    <group ref={spin}>
      <group ref={fit}>
        <group>
          {lines.map((txt, i) => (
            <group key={txt} ref={(el) => { lineRefs.current[i] = el; }}>
              <Text3D
                font={FONT}
                size={1}
                height={0.34}
                curveSegments={10}
                bevelEnabled
                bevelSize={0.022}
                bevelThickness={0.045}
                bevelSegments={4}
                letterSpacing={0.03}
              >
                {txt}
                <meshPhysicalMaterial
                  attach="material-0"
                  color={tm("#a35cff")}
                  emissive={tm("#06b6d4")}
                  emissiveIntensity={0.7}
                  metalness={0.3}
                  roughness={0.18}
                  clearcoat={1}
                  clearcoatRoughness={0.08}
                />
                <meshPhysicalMaterial
                  attach="material-1"
                  color={tm("#a855f7")}
                  emissive={tm("#6d28d9")}
                  emissiveIntensity={0.45}
                  metalness={0.6}
                  roughness={0.25}
                  clearcoat={1}
                />
              </Text3D>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

export default function Name3D() {
  useThemeColors();
  const [narrow, setNarrow] = useState(false);
  const drag = useRef<Drag>({ active: false, id: -1, x: 0, y: 0, vy: 0, vx: 0, px: 0, py: 0, touch: false, reset: false, t: 0 });
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    <div
      ref={wrap}
      className="pointer-events-auto relative mt-2 w-full max-w-5xl cursor-grab select-none active:cursor-grabbing"
      style={{
        height: narrow ? "min(52vw, 260px)" : "clamp(150px, 20vw, 260px)",
        // Dragging here spins the name up to 180 degrees.
        touchAction: "none",
      }}
      onDoubleClick={() => { drag.current.reset = true; }}
      role="img"
      aria-label="Hardik Sonawane, drag to rotate"
      onPointerDown={(e) => {
        const d = drag.current;
        d.active = true;
        d.id = e.pointerId;
        d.x = e.clientX;
        d.y = e.clientY;
        d.vx = 0;
        d.vy = 0;
        d.t = 0;
        d.touch = e.pointerType === "touch";
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d.active || e.pointerId !== d.id) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        d.x = e.clientX;
        d.y = e.clientY;
        d.t = performance.now();
        d.vx = dx * 0.012;
        d.vy = dy * 0.012;
        d.px += d.vx;
        d.py += d.vy;
      }}
      onPointerUp={() => {
        const d = drag.current;
        d.active = false;
        // Held still before letting go: no fling.
        if (performance.now() - d.t > 90) { d.vx = 0; d.vy = 0; }
      }}
      onPointerCancel={() => { drag.current.active = false; }}
    >
      <h1 className="sr-only">Hardik Sonawane</h1>
      <Canvas
        camera={{ position: [0, 0, 30], fov: 13 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{ touchAction: "none", background: "transparent" }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 5, 6]} intensity={2.2} color={tm("#f3eaff")} />
        <pointLight position={[-6, -2, 4]} intensity={40} color={tm("#c45cff")} />
        <pointLight position={[6, 2, -3]} intensity={30} color={tm("#a35cff")} />
        <Suspense fallback={null}>
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={4} color={tm("#c9a2ff")} position={[0, 4, 4]} scale={[10, 3, 1]} />
            <Lightformer form="rect" intensity={3} color={tm("#c4b5fd")} position={[-5, 0, 3]} scale={[3, 6, 1]} />
            <Lightformer form="rect" intensity={2} color="#ffffff" position={[5, -2, 3]} scale={[3, 4, 1]} />
          </Environment>
          <Name drag={drag} lines={narrow ? ["HARDIK", "SONAWANE"] : ["HARDIK SONAWANE"]} />
        </Suspense>
      </Canvas>
    </div>
  );
}
