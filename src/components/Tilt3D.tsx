"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";

type Tilt3DProps = {
  children: ReactNode;
  /** max tilt in degrees */
  max?: number;
  /** hover scale */
  scale?: number;
  /** specular glare strength 0-1 */
  glare?: number;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
};

/**
 * Wraps a card in real 3D: the surface tilts toward the cursor, children with
 * translateZ() float at different depths, and a glare highlight follows the mouse.
 */
export default function Tilt3D({
  children,
  max = 8,
  scale = 1.02,
  glare = 0.14,
  className = "",
  innerClassName = "",
  style,
}: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, on: false });

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setT({ rx: -py * max, ry: px * max, gx: (px + 0.5) * 100, gy: (py + 0.5) * 100, on: true });
  };

  const onLeave = () => setT({ rx: 0, ry: 0, gx: 50, gy: 50, on: false });

  return (
    <div className={className} style={{ perspective: "1200px" }}>
      <div
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className={`relative h-full ${innerClassName}`}
        style={{
          transform: `rotateX(${t.rx}deg) rotateY(${t.ry}deg) scale(${t.on ? scale : 1})`,
          transformStyle: "preserve-3d",
          transition: t.on ? "transform 120ms ease-out" : "transform 500ms ease",
          ...style,
        }}
      >
        {children}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            background: `radial-gradient(circle at ${t.gx}% ${t.gy}%, rgba(255,255,255,${t.on ? glare : 0}), transparent 55%)`,
            transform: "translateZ(70px)",
          }}
        />
      </div>
    </div>
  );
}
