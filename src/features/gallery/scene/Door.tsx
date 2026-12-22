'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  DOOR_HEIGHT,
  DOOR_WIDTH,
  doorAngle,
  H as ROOM_H,
  SPOT_DROP,
  SPOT_OFFSET,
  wallMount,
  type RoomLayout,
} from '../logic/layout';
import { smoothstep } from '../logic/motion';
import { motion, startExit } from '../store';

/** A box with softly bevelled edges, centred on the origin, so every edge catches the light. */
function bevelBox(w: number, h: number, d: number, b = 0.006) {
  const bb = Math.min(b, w / 4, h / 4, d / 4);
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + bb, -h / 2 + bb);
  s.lineTo(w / 2 - bb, -h / 2 + bb);
  s.lineTo(w / 2 - bb, h / 2 - bb);
  s.lineTo(-w / 2 + bb, h / 2 - bb);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.0005, d - 2 * bb),
    bevelEnabled: true,
    bevelThickness: bb,
    bevelSize: bb,
    bevelSegments: 2,
    curveSegments: 1,
  });
  g.translate(0, 0, -(d - 2 * bb) / 2);
  return g;
}

/** Light of the next room seen through the open doorway: bright at the top, falling off to the floor. */
function glowTexture() {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#fffdf7');
  grad.addColorStop(0.65, '#f6f1e6');
  grad.addColorStop(1, '#d8d1c3');
  g.fillStyle = grad;
  g.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function exitTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#16804f';
  g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#f2fff7';
  g.font = '600 52px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('EXIT', 128, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Part = { g: THREE.BufferGeometry; p: [number, number, number] };

/** Door parts in door space: x along the wall, y up, z out of the wall into the room. */
function doorParts(W: number, Hd: number) {
  const REVEAL = 0.2; // wall thickness shown in the opening
  const LEAF_Z = 0.07;
  const LEAF_T = 0.045;
  const face = LEAF_Z + LEAF_T / 2;
  const frame: Part[] = [];
  // reveal linings (the depth of the opening)
  frame.push({
    g: bevelBox(0.04, Hd + 0.02, REVEAL, 0.004),
    p: [-W / 2 - 0.02, Hd / 2, REVEAL / 2],
  });
  frame.push({
    g: bevelBox(0.04, Hd + 0.02, REVEAL, 0.004),
    p: [W / 2 + 0.02, Hd / 2, REVEAL / 2],
  });
  frame.push({ g: bevelBox(W + 0.08, 0.04, REVEAL, 0.004), p: [0, Hd + 0.02, REVEAL / 2] });
  // architrave: flat band plus a raised bead, on plinth blocks, under a capped head
  const CW = 0.11;
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 + 0.04 + CW / 2);
    frame.push({
      g: bevelBox(CW, Hd + 0.06, 0.028, 0.006),
      p: [x, (Hd + 0.06) / 2, REVEAL + 0.014],
    });
    frame.push({
      g: bevelBox(0.03, Hd + 0.04, 0.046, 0.012),
      p: [x - sx * (CW / 2 - 0.022), (Hd + 0.04) / 2, REVEAL + 0.02],
    });
    frame.push({ g: bevelBox(CW + 0.02, 0.24, 0.05, 0.008), p: [x, 0.12, REVEAL + 0.02] });
  }
  const headW = W + 0.08 + 2 * CW + 0.06;
  frame.push({ g: bevelBox(headW, 0.16, 0.032, 0.006), p: [0, Hd + 0.08 + 0.06, REVEAL + 0.016] });
  frame.push({
    g: bevelBox(headW + 0.06, 0.045, 0.07, 0.01),
    p: [0, Hd + 0.16 + 0.08, REVEAL + 0.03],
  });
  // stone threshold
  frame.push({
    g: bevelBox(W + 0.1, 0.018, REVEAL + 0.06, 0.005),
    p: [0, 0.009, (REVEAL + 0.06) / 2],
  });

  // leaf, built from x = 0 (hinge) to x = W
  const leaf: Part[] = [
    { g: bevelBox(W - 0.012, Hd - 0.012, LEAF_T, 0.005), p: [W / 2, Hd / 2, 0] },
  ];
  const ST = 0.13;
  const top = 0.13;
  const lockY = 1.02;
  const lock = 0.2;
  const bottom = 0.24;
  const panels = [
    { y0: lockY + lock / 2, y1: Hd - top },
    { y0: bottom, y1: lockY - lock / 2 },
  ];
  for (const z of [1, -1]) {
    const zf = z * (LEAF_T / 2 + 0.004);
    for (const { y0, y1 } of panels) {
      const ph = y1 - y0 - 0.05;
      const pw = W - 2 * ST - 0.05;
      // sunk moulding around the panel, then the raised field
      leaf.push({ g: bevelBox(pw + 0.05, ph + 0.05, 0.008, 0.004), p: [W / 2, (y0 + y1) / 2, zf] });
      leaf.push({
        g: bevelBox(pw, ph, 0.02, 0.009),
        p: [W / 2, (y0 + y1) / 2, zf + z * 0.004],
      });
    }
  }
  return { frame, leaf, face, LEAF_Z };
}

/** The exit door: a real panelled door in a recessed, moulded frame. Clicking it walks out to the grid wall. */
export function Door({ layout }: { layout: RoomLayout }) {
  const W = DOOR_WIDTH;
  const Hd = DOOR_HEIGHT;
  const m = wallMount(layout, doorAngle(layout), 0, W / 2 + 0.3, 0.0);
  const leaf = useRef<THREE.Group>(null);
  const parts = useMemo(() => doorParts(W, Hd), [W, Hd]);
  const glow = useMemo(() => glowTexture(), []);
  const exit = useMemo(() => exitTexture(), []);
  const signBox = useMemo(() => bevelBox(0.4, 0.16, 0.05, 0.008), []);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 1.4, 0);
    return o;
  }, []);

  useFrame(() => {
    if (!leaf.current) return;
    const now = performance.now() / 1000;
    let open = 0;
    if (motion.exitStart >= 0) open = smoothstep((now - motion.exitStart - 0.25) / 0.9);
    else if (motion.returnStart >= 0) {
      const t = motion.returnStart > 0 ? now - motion.returnStart : 0;
      open = 1 - smoothstep((t - 0.7) / 1.0);
    }
    leaf.current.rotation.y = -1.9 * open;
  });

  const paint = '#efede8';
  return (
    <group position={[m.position.x, 0, m.position.z]} rotation={[0, m.rotationY, 0]}>
      {/* the door's own light: the ceiling spot above it (30° rule) and soft room bounce */}
      <hemisphereLight args={['#fffaf2', '#8a857c', 2.4]} />
      <primitive object={target} />
      <spotLight
        position={[0, ROOM_H - SPOT_DROP, SPOT_OFFSET]}
        target={target}
        angle={0.62}
        penumbra={0.9}
        decay={2}
        intensity={85}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
        shadow-normalBias={0.025}
        shadow-radius={6}
      />

      {/* the lit room beyond, revealed as the door opens */}
      <mesh position={[0, Hd / 2, 0.002]}>
        <planeGeometry args={[W + 0.04, Hd + 0.02]} />
        <meshBasicMaterial map={glow} fog={false} />
      </mesh>

      {parts.frame.map((f, i) => (
        <mesh key={i} geometry={f.g} position={f.p} castShadow receiveShadow>
          <meshStandardMaterial color={paint} roughness={0.55} />
        </mesh>
      ))}

      <group
        ref={leaf}
        position={[-W / 2 + 0.006, 0, parts.LEAF_Z]}
        onClick={(e) => {
          if (e.delta >= 8) return;
          e.stopPropagation();
          startExit();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
      >
        {parts.leaf.map((f, i) => (
          <mesh key={i} geometry={f.g} position={f.p} castShadow receiveShadow>
            <meshStandardMaterial color={paint} roughness={0.5} />
          </mesh>
        ))}
        {/* lever handle on both faces */}
        {[1, -1].map((z) => (
          <group key={z} position={[W - 0.1, 1.02, z * 0.03]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.028, 0.03, 0.014, 24]} />
              <meshStandardMaterial color="#b9b6ae" metalness={0.45} roughness={0.32} />
            </mesh>
            <mesh position={[-0.06, 0, z * 0.032]} castShadow>
              <boxGeometry args={[0.13, 0.018, 0.018]} />
              <meshStandardMaterial color="#b9b6ae" metalness={0.45} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0, z * 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.011, 0.011, 0.03, 12]} />
              <meshStandardMaterial color="#b9b6ae" metalness={0.45} roughness={0.32} />
            </mesh>
          </group>
        ))}
      </group>

      {/* lit exit sign over the door */}
      <group position={[0, Hd + 0.62, 0.24]}>
        <mesh geometry={signBox} castShadow>
          <meshStandardMaterial color="#e8e6e0" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[0.36, 0.13]} />
          <meshBasicMaterial map={exit} fog={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
