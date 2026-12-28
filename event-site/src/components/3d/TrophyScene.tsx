"use client";

import { supportsWebGL } from "./support";
import React, { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";

type TrophyTier = "FIRST" | "SECOND" | "THIRD";

class TrophyErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function TrophyModel({
  position,
  scale,
  metalColor,
  emissiveColor,
  active,
}: {
  position: [number, number, number];
  scale: number;
  metalColor: string;
  emissiveColor: string;
  active: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const gemRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (ref.current) {
      ref.current.rotation.y += dt * (active ? 0.9 : 0.35);
      const targetScale = active ? scale * 1.12 : scale * 0.94;
      ref.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), dt * 5);
    }
    if (gemRef.current) {
      gemRef.current.rotation.y -= dt * 1.2;
      gemRef.current.position.y = 1.68 + Math.sin(state.clock.elapsedTime * 2.5) * 0.07;
    }
  });

  return (
    <group position={position} ref={ref}>
      {/* Base pedestal */}
      <mesh position={[0, -1.1, 0]}>
        <cylinderGeometry args={[0.72, 0.85, 0.32, 6]} />
        <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.82, 0]}>
        <cylinderGeometry args={[0.5, 0.66, 0.24, 6]} />
        <meshStandardMaterial
          color={metalColor}
          metalness={0.95}
          roughness={0.18}
          emissive={emissiveColor}
          emissiveIntensity={active ? 0.38 : 0.14}
        />
      </mesh>
      {/* Stem */}
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.14, 0.26, 0.92, 16]} />
        <meshStandardMaterial color={metalColor} metalness={0.95} roughness={0.16} />
      </mesh>
      {/* Sculpted cup */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.72, 0.22, 0.98, 8]} />
        <meshStandardMaterial
          color={metalColor}
          metalness={0.94}
          roughness={0.14}
          emissive={emissiveColor}
          emissiveIntensity={active ? 0.45 : 0.16}
        />
      </mesh>
      {/* Halo ring */}
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.74, 0.04, 12, 48]} />
        <meshStandardMaterial
          color={emissiveColor}
          emissive={emissiveColor}
          emissiveIntensity={active ? 1.5 : 0.7}
        />
      </mesh>
      {/* Floating crown crystal */}
      <mesh ref={gemRef} position={[0, 1.68, 0]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive={emissiveColor}
          emissiveIntensity={active ? 1.8 : 0.85}
          metalness={0.7}
          roughness={0.05}
        />
      </mesh>
    </group>
  );
}

export function TrophyScene({ activeTier = "FIRST" }: { activeTier?: TrophyTier }) {
  const [lost, setLost] = useState(false);

  const fallback = (
    <div className="flex h-64 items-center justify-center rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-500/10 via-violet-500/10 to-cyan-500/10">
      <div className="text-center font-mono text-xs uppercase tracking-[0.2em] text-amber-300">
        Championship Podium • 3D Stage
      </div>
    </div>
  );

  if (lost || !supportsWebGL()) return fallback;

  return (
    <TrophyErrorBoundary fallback={fallback}>
      <div className="relative h-[300px] w-full sm:h-[340px]">
        <Canvas
          camera={{ position: [0, 0.6, 7.2], fov: 40 }}
          dpr={[1, 1.6]}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setLost(true);
            });
          }}
        >
          <ambientLight intensity={0.5} />
          <pointLight position={[0, 5, 5]} intensity={2.4} color="#FBBF24" />
          <pointLight position={[-5, 2, 4]} intensity={1.8} color="#A78BFA" />
          <pointLight position={[5, 2, 4]} intensity={1.8} color="#00F0FF" />
          <Float speed={1.6} rotationIntensity={0.06} floatIntensity={0.22}>
            {/* Silver - 2nd */}
            <TrophyModel
              position={[-2.35, -0.22, -0.3]}
              scale={0.86}
              metalColor="#CBD5E1"
              emissiveColor="#8B5CF6"
              active={activeTier === "SECOND"}
            />
            {/* Gold - 1st */}
            <TrophyModel
              position={[0, 0.15, 0.35]}
              scale={1.08}
              metalColor="#FBBF24"
              emissiveColor="#00F0FF"
              active={activeTier === "FIRST"}
            />
            {/* Bronze - 3rd */}
            <TrophyModel
              position={[2.35, -0.32, -0.3]}
              scale={0.8}
              metalColor="#D97745"
              emissiveColor="#EC4899"
              active={activeTier === "THIRD"}
            />
            <Sparkles count={45} scale={7} size={2} speed={0.3} color="#FDE68A" opacity={0.55} />
          </Float>
        </Canvas>
      </div>
    </TrophyErrorBoundary>
  );
}
