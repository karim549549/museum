'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { doorAngle, H, HANG, point, slotAngle, type RoomLayout } from '../logic/layout';

/** Where each ceiling spotlight hangs and what it points at (the Blender bake uses the same numbers). */
export function fixtureSpots(layout: RoomLayout) {
  const spots = [{ angle: slotAngle(layout, 0), aimY: HANG + 0.2 }];
  for (let i = 0; i < layout.count; i++)
    spots.push({ angle: slotAngle(layout, i + 1), aimY: HANG + 0.1 });
  const all = spots.map(({ angle, aimY }) => ({
    from: point(angle, layout.radius - 1.6, H - 0.35),
    to: point(angle, layout.radius, aimY),
  }));
  // a downlight over the exit door
  const door = doorAngle(layout);
  all.push({
    from: point(door, layout.radius - 1.0, H - 0.1),
    to: point(door, layout.radius, 1.2),
  });
  return all;
}

function coneTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.6, '#555');
  grad.addColorStop(1, '#000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

/** Track spotlights hanging from the ceiling, aimed at each work, with a faint beam. */
export function Fixtures({ layout }: { layout: RoomLayout }) {
  const spots = useMemo(() => fixtureSpots(layout), [layout]);
  const alpha = useMemo(() => coneTexture(), []);
  const beams = useMemo(
    () =>
      spots.map(({ from, to }) => {
        const len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
        const g = new THREE.ConeGeometry(Math.tan((14 * Math.PI) / 180) * len, len, 32, 1, true);
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0, len / 2);
        return g;
      }),
    [spots],
  );
  const rail = layout.radius - 1.6;

  return (
    <group>
      {/* ceiling track ring the spots hang from */}
      <mesh position={[0, H - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[rail, 0.025, 6, 160]} />
        <meshBasicMaterial color="#2a2a2a" />
      </mesh>
      {spots.map(({ from, to }, i) => (
        <group key={i}>
          <mesh position={[from.x, (H + from.y) / 2, from.z]}>
            <cylinderGeometry args={[0.012, 0.012, H - from.y, 6]} />
            <meshBasicMaterial color="#2a2a2a" />
          </mesh>
          <group
            position={[from.x, from.y, from.z]}
            ref={(o) => {
              o?.lookAt(to.x, to.y, to.z);
            }}
          >
            <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.075, 0.095, 0.26, 20]} />
              <meshBasicMaterial color="#1e1e1e" />
            </mesh>
            <mesh position={[0, 0, 0.052]}>
              <circleGeometry args={[0.07, 20]} />
              <meshBasicMaterial color="#fff3d6" fog={false} />
            </mesh>
            <mesh geometry={beams[i]}>
              <meshBasicMaterial
                color="#fff1cf"
                alphaMap={alpha}
                transparent
                opacity={0.07}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                fog={false}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
