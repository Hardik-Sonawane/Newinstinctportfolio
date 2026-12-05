"use client";

import { Suspense, memo, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Text3D } from "@react-three/drei";
import { tm, useThemeColors } from "@/lib/themeColors";
import * as THREE from "three";
import AdaptiveQuality from "./FrameLimiter";

const DPR_MAX = typeof window === "undefined" ? 2 : Math.min(2, Math.max(1, window.devicePixelRatio || 1));
const FONT = "/1-helvetiker_bold.typeface.json";
// Drag rotation is horizontal only: up to 180 degrees each way, so the name
// can turn fully around to its back but never tilts up or down.
const YAW_LIMIT = Math.PI;

type Drag = { active: boolean; id: number; x: number; y: number; vy: number; vx: number; px: number; py: number; touch: boolean; reset: boolean; t: number };
const AXIS_Y = new THREE.Vector3(0, 1, 0);

/**
 * One line of the lettering. Rendered twice, back to back: the second copy is
 * rotated 180 degrees and only shown when the name is turned past 90 degrees,
 * so the side facing you always reads correctly instead of showing a mirrored
 * back, and the two copies never overlay each other.
 */
function LineText({ txt }: { txt: string }) {
  return (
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
  );
}

/**
 * The name as real extruded 3D lettering. Drag with mouse or finger to spin it
 * left or right, up to a full half-turn either way; it keeps a little momentum,
 * then drifts slowly on its own. It never tilts up or down.
 */
function Name({ lines, drag }: { lines: string[]; drag: React.MutableRefObject<Drag> }) {
  useThemeColors();
  const spin = useRef<THREE.Group>(null);
  const fit = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const q = useRef(new THREE.Quaternion());
  const dq = useRef(new THREE.Quaternion());
  // Scalar yaw behind the quaternion, so the 180 degree limit is exact.
  const yaw = useRef(0);

  const frames = useRef(0);
  const lineRefs = useRef<(THREE.Group | null)[]>([]);
  const frontRefs = useRef<(THREE.Group | null)[]>([]);
  const backRefs = useRef<(THREE.Group | null)[]>([]);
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
        const fr = frontRefs.current[i];
        const br = backRefs.current[i];
        if (!lg || !fr || !br) { ok = false; return; }
        lg.position.set(0, 0, 0);
        fr.position.set(0, 0, 0);
        br.position.set(0, 0, 0);
        lg.updateMatrixWorld(true);
        // Centre each face of the lettering on its own: the front copy and the
        // 180-degree back copy must overlap exactly, not sit side by side.
        const fb = new THREE.Box3().setFromObject(fr);
        if (fb.isEmpty()) { ok = false; return; }
        const c = fb.getCenter(new THREE.Vector3());
        fr.position.set(-c.x, -c.y, 0);
        br.position.set(-c.x, -c.y, 0);
        lg.position.set(0, (lines.length - 1) * gap * 0.5 - i * gap, 0);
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
    // Horizontal rotation with a hard 180 degree limit each way: every drag
    // turns the name around the screen's vertical axis until it faces fully
    // backward, then stops; hitting the limit eats the fling.
    const K = 1;
    if (d.reset) {
      yaw.current = 0;
      q.current.identity();
      d.vx = 0;
      d.vy = 0;
      d.px = 0;
      d.py = 0;
      d.reset = false;
    }
    let ax = 0;
    if (d.active) {
      ax = d.px * K;
      d.px = 0;
    } else {
      ax = d.vx * K;
      d.vx *= 0.94;
      if (Math.abs(d.vx) < 0.0002) d.vx = 0;
    }
    if (ax !== 0) {
      const newYaw = THREE.MathUtils.clamp(yaw.current + ax, -YAW_LIMIT, YAW_LIMIT);
      if (newYaw !== yaw.current + ax) d.vx = 0;
      yaw.current = newYaw;
      dq.current.setFromAxisAngle(AXIS_Y, yaw.current);
      q.current.copy(dq.current);
    }
    // Show only the copy that faces the camera: the front copy on the front
    // half-turn, the rotated copy on the back half-turn.
    const frontFacing = Math.cos(yaw.current) >= 0;
    for (let i = 0; i < frontRefs.current.length; i++) {
      const fr = frontRefs.current[i];
      const br = backRefs.current[i];
      if (fr) fr.visible = frontFacing;
      if (br) br.visible = !frontFacing;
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
              <group ref={(el) => { frontRefs.current[i] = el; }}>
                <LineText txt={txt} />
              </group>
              <group rotation={[0, Math.PI, 0]}>
                <group ref={(el) => { backRefs.current[i] = el; }}>
                  <LineText txt={txt} />
                </group>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/**
 * Lighting environment. Memoised on its own so a re-render of the hero never
 * rebuilds the cube map (each rebuild is six extra renders of the scene).
 */
const Env = memo(function Env() {
  useThemeColors();
  return (
    <Environment resolution={128}>
      <Lightformer form="rect" intensity={4} color={tm("#c9a2ff")} position={[0, 4, 4]} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={3} color={tm("#c4b5fd")} position={[-5, 0, 3]} scale={[3, 6, 1]} />
      <Lightformer form="rect" intensity={2} color="#ffffff" position={[5, -2, 3]} scale={[3, 4, 1]} />
    </Environment>
  );
});

export default function Name3D() {
  useThemeColors();
  const [narrow, setNarrow] = useState(false);
  const [vis, setVis] = useState(true);
  const [coarse, setCoarse] = useState(false);
  const drag = useRef<Drag>({ active: false, id: -1, x: 0, y: 0, vy: 0, vx: 0, px: 0, py: 0, touch: false, reset: false, t: 0 });
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    // stop rendering the name while the hero is scrolled out of view
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: "80px" });
    if (wrap.current) io.observe(wrap.current);
    return () => {
      mq.removeEventListener("change", on);
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={wrap}
      className="pointer-events-auto relative mt-2 w-full max-w-5xl cursor-grab select-none active:cursor-grabbing"
      style={{
        height: narrow ? "min(52vw, 260px)" : "clamp(150px, 20vw, 260px)",
        // Horizontal drags here spin the name; vertical swipes scroll the page.
        touchAction: "pan-y",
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
        d.x = e.clientX;
        d.y = e.clientY;
        d.t = performance.now();
        d.vx = dx * 0.012;
        d.px += d.vx;
      }}
      onPointerUp={() => {
        const d = drag.current;
        d.active = false;
        // Held still before letting go: no fling.
        if (performance.now() - d.t > 90) { d.vx = 0; }
      }}
      onPointerCancel={() => { drag.current.active = false; }}
    >
      <h1 className="sr-only">Hardik Sonawane</h1>
      <Canvas
        camera={{ position: [0, 0, 30], fov: 13 }}
        dpr={[1, DPR_MAX]}
        frameloop={vis ? "always" : "never"}
        gl={{ antialias: true, alpha: true }}
        style={{ touchAction: "pan-y", background: "transparent" }}
      >
        <AdaptiveQuality max={DPR_MAX} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 5, 6]} intensity={2.2} color={tm("#f3eaff")} />
        <pointLight position={[-6, -2, 4]} intensity={40} color={tm("#c45cff")} />
        <pointLight position={[6, 2, -3]} intensity={30} color={tm("#a35cff")} />
        <Suspense fallback={null}>
          <Env />
          <Name drag={drag} lines={narrow ? ["HARDIK", "SONAWANE"] : ["HARDIK SONAWANE"]} />
        </Suspense>
      </Canvas>
    </div>
  );
}
