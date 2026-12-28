"use client";

import { supportsWebGL } from "./support";
import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useTheme } from "../ThemeProvider";

class WebGLErrorBoundary extends React.Component<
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

function QuantumCore({
  primary,
  secondary,
  tertiary,
}: {
  primary: string;
  secondary: string;
  tertiary: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const nodeGroupRef = useRef<THREE.Group>(null);

  const orbitalNodes = useMemo(() => {
    const arr: Array<{ pos: [number, number, number]; idx: number; size: number }> = [];
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const radius = 2.4 + Math.sin(i * 2.3) * 0.36;
      arr.push({
        pos: [
          Math.cos(angle) * radius,
          Math.sin(angle * 2) * 0.85,
          Math.sin(angle) * radius,
        ],
        idx: i % 3,
        size: i % 4 === 0 ? 0.085 : 0.05,
      });
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      const targetX = state.pointer.y * 0.3;
      const targetY = state.pointer.x * 0.4;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, dt * 3);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, dt * 3);
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.55;
      coreRef.current.rotation.x += dt * 0.25;
      const pulse = 1 + Math.sin(t * 2.2) * 0.04;
      coreRef.current.scale.set(pulse, pulse, pulse);
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= dt * 0.9;
      innerRef.current.rotation.z += dt * 0.5;
    }
    if (wireRef.current) {
      wireRef.current.rotation.y -= dt * 0.26;
      wireRef.current.rotation.z += dt * 0.16;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.42;
      ring1Ref.current.rotation.x = Math.PI * 0.36 + Math.sin(t * 0.55) * 0.12;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= dt * 0.52;
      ring2Ref.current.rotation.z = Math.PI * 0.22;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x += dt * 0.28;
      ring3Ref.current.rotation.y += dt * 0.22;
    }
    if (nodeGroupRef.current) {
      nodeGroupRef.current.rotation.y += dt * 0.18;
    }
  });

  const colors = [primary, secondary, tertiary];

  return (
    <group ref={groupRef}>
      <Float speed={2.1} rotationIntensity={0.25} floatIntensity={0.5}>
        {/* Inner glowing plasma diamond */}
        <mesh ref={innerRef}>
          <octahedronGeometry args={[0.58, 0]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive={primary}
            emissiveIntensity={1.6}
            roughness={0.08}
            metalness={0.5}
          />
        </mesh>

        {/* Faceted energy core */}
        <mesh ref={coreRef}>
          <dodecahedronGeometry args={[1.05, 0]} />
          <meshStandardMaterial
            color="#110924"
            emissive={secondary}
            emissiveIntensity={0.65}
            metalness={0.92}
            roughness={0.14}
            transparent
            opacity={0.76}
            flatShading
          />
        </mesh>

        {/* Outer geodesic wireframe cage */}
        <mesh ref={wireRef}>
          <icosahedronGeometry args={[1.6, 1]} />
          <meshStandardMaterial
            color={primary}
            emissive={primary}
            emissiveIntensity={0.6}
            wireframe
            transparent
            opacity={0.75}
          />
        </mesh>

        {/* Gyroscopic energy rings */}
        <mesh ref={ring1Ref}>
          <torusGeometry args={[2.12, 0.036, 14, 96]} />
          <meshStandardMaterial color={primary} emissive={primary} emissiveIntensity={1.35} metalness={0.8} roughness={0.1} />
        </mesh>

        <mesh ref={ring2Ref}>
          <torusGeometry args={[2.52, 0.025, 14, 96]} />
          <meshStandardMaterial color={secondary} emissive={secondary} emissiveIntensity={1.15} metalness={0.8} roughness={0.14} />
        </mesh>

        <mesh ref={ring3Ref} rotation={[Math.PI * 0.2, Math.PI * 0.26, 0]}>
          <torusGeometry args={[2.92, 0.016, 12, 88]} />
          <meshStandardMaterial color={tertiary} emissive={tertiary} emissiveIntensity={1.0} transparent opacity={0.78} />
        </mesh>

        {/* Floating orbital tech cubes */}
        <group ref={nodeGroupRef}>
          {orbitalNodes.map((node, i) => {
            const col = colors[node.idx]!;
            return (
              <mesh key={i} position={node.pos} rotation={[i * 0.4, i * 0.6, 0]}>
                <boxGeometry args={[node.size * 1.6, node.size * 1.6, node.size * 1.6]} />
                <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.5} roughness={0.15} />
              </mesh>
            );
          })}
        </group>

        <Sparkles count={56} scale={6.2} size={2.2} speed={0.4} color={primary} opacity={0.68} />
        <Sparkles count={30} scale={5.2} size={2.6} speed={0.3} color={tertiary} opacity={0.5} />
      </Float>
    </group>
  );
}

function HeroFallback() {
  return (
    <div className="relative flex h-[300px] w-full items-center justify-center sm:h-[420px] lg:h-[540px]">
      <div
        className="absolute h-64 w-64 animate-pulse rounded-full blur-3xl opacity-30"
        style={{ background: "var(--accent-1)" }}
      />
      <div className="loader-stage relative flex h-56 w-56 items-center justify-center">
        <div className="loader-ring-1 absolute h-56 w-56 rounded-full border-2 border-transparent" />
        <div className="loader-ring-2 absolute h-40 w-40 rounded-full border-2 border-transparent" />
        <div className="loader-cube relative h-10 w-10">
          <div className="loader-face loader-front" />
          <div className="loader-face loader-back" />
          <div className="loader-face loader-left" />
          <div className="loader-face loader-right" />
          <div className="loader-face loader-top" />
          <div className="loader-face loader-bottom" />
        </div>
      </div>
    </div>
  );
}

export function HeroScene() {
  const { meta } = useTheme();
  const [contextLost, setContextLost] = useState(false);

  if (contextLost || !supportsWebGL()) return <HeroFallback />;

  return (
    <WebGLErrorBoundary fallback={<HeroFallback />}>
      <div className="relative h-[300px] w-full sm:h-[420px] lg:h-[540px]">
        <Canvas
          camera={{ position: [0, 0, 7.6], fov: 42 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <ambientLight intensity={0.55} />
          <pointLight position={[6, 5, 6]} intensity={2.4} color={meta.primary} />
          <pointLight position={[-6, -4, 4]} intensity={2.0} color={meta.secondary} />
          <pointLight position={[0, 6, -5]} intensity={1.4} color={meta.tertiary} />
          <QuantumCore primary={meta.primary} secondary={meta.secondary} tertiary={meta.tertiary} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
