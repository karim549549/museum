'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DOOR_HEIGHT, DOOR_WIDTH, doorAngle, wallMount, type RoomLayout } from '../logic/layout';
import { smoothstep } from '../logic/motion';
import { motion, startExit } from '../store';

function signTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1f6b45';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#f4fff8';
  g.font = '600 58px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('EXIT  →  GRID', 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The exit door. Clicking it walks the visitor out to the grid wall. */
export function Door({ layout }: { layout: RoomLayout }) {
  const m = wallMount(layout, doorAngle(layout), 0, DOOR_WIDTH / 2 + 0.12, 0.04);
  const leaf = useRef<THREE.Group>(null);
  const sign = useMemo(() => signTexture(), []);
  useFrame(() => {
    if (!leaf.current) return;
    const t = motion.exitStart >= 0 ? performance.now() / 1000 - motion.exitStart : 0;
    leaf.current.rotation.y = -1.9 * smoothstep((t - 0.25) / 0.9);
  });
  const W = DOOR_WIDTH;
  const H = DOOR_HEIGHT;
  const frame = '#2e2a26';
  return (
    <group position={[m.position.x, 0, m.position.z]} rotation={[0, m.rotationY, 0]}>
      {/* light from the next room, revealed when the door opens */}
      <mesh position={[0, H / 2, 0.005]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial color="#fffaf0" fog={false} />
      </mesh>
      {/* frame */}
      <mesh position={[-W / 2 - 0.06, H / 2, 0.04]}>
        <boxGeometry args={[0.12, H + 0.12, 0.1]} />
        <meshBasicMaterial color={frame} />
      </mesh>
      <mesh position={[W / 2 + 0.06, H / 2, 0.04]}>
        <boxGeometry args={[0.12, H + 0.12, 0.1]} />
        <meshBasicMaterial color={frame} />
      </mesh>
      <mesh position={[0, H + 0.06, 0.04]}>
        <boxGeometry args={[W + 0.24, 0.12, 0.1]} />
        <meshBasicMaterial color={frame} />
      </mesh>
      {/* leaf, hinged on the left */}
      <group ref={leaf} position={[-W / 2, 0, 0.05]}>
        <mesh
          position={[W / 2, H / 2, 0]}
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
          <boxGeometry args={[W - 0.02, H - 0.02, 0.05]} />
          <meshBasicMaterial color="#5a4636" />
        </mesh>
        {/* panels and handle */}
        <mesh position={[W / 2, H * 0.72, 0.027]}>
          <planeGeometry args={[W - 0.36, H * 0.36]} />
          <meshBasicMaterial color="#4d3b2d" />
        </mesh>
        <mesh position={[W / 2, H * 0.27, 0.027]}>
          <planeGeometry args={[W - 0.36, H * 0.36]} />
          <meshBasicMaterial color="#4d3b2d" />
        </mesh>
        <mesh position={[W - 0.16, 1.05, 0.05]}>
          <boxGeometry args={[0.04, 0.26, 0.04]} />
          <meshBasicMaterial color="#c9a86a" />
        </mesh>
      </group>
      {/* exit sign */}
      <mesh position={[0, H + 0.42, 0.03]}>
        <planeGeometry args={[0.9, 0.225]} />
        <meshBasicMaterial map={sign} fog={false} />
      </mesh>
    </group>
  );
}
