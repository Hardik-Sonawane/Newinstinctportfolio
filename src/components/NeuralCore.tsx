"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

function Core() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 0.3;
      ref.current.rotation.x += dt * 0.1;
    }
  });
  return (
    <Float speed={1.5} floatIntensity={1}>
      <mesh ref={ref}>
        <icosahedronGeometry args={[1.4, 2]} />
        <meshStandardMaterial color="#22d3ee" emissive="#7c3aed" emissiveIntensity={0.8} wireframe />
      </mesh>
    </Float>
  );
}

export default function NeuralCore() {
  return (
    <Canvas camera={{ position: [0, 0, 5], fov: 55 }}>
      <color attach="background" args={["#05070f"]} />
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={20} color="#22d3ee" />
      <Stars radius={60} depth={40} count={2500} factor={3} fade />
      <Core />
    </Canvas>
  );
                                      }
