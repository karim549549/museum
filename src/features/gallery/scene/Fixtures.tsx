'use client';

import { useMemo } from 'react';
import {
  doorAngle,
  H,
  HANG,
  point,
  slotAngle,
  SPOT_DROP,
  SPOT_OFFSET,
  type RoomLayout,
} from '../logic/layout';

/** Where each ceiling spotlight hangs and what it points at (the Blender bake uses the same numbers). */
export function fixtureSpots(layout: RoomLayout) {
  const spots = [{ angle: slotAngle(layout, 0), aimY: HANG }];
  for (let i = 0; i < layout.count; i++)
    spots.push({ angle: slotAngle(layout, i + 1), aimY: HANG });
  const all = spots.map(({ angle, aimY }) => ({
    from: point(angle, layout.radius - SPOT_OFFSET, H - SPOT_DROP),
    to: point(angle, layout.radius, aimY),
  }));
  // a downlight over the exit door
  const door = doorAngle(layout);
  all.push({
    from: point(door, layout.radius - SPOT_OFFSET, H - SPOT_DROP),
    to: point(door, layout.radius, 1.5),
  });
  return all;
}

/** Track spotlights hanging from the ceiling, aimed at each work. The light itself is baked into the walls, as in a real gallery. */
export function Fixtures({ layout }: { layout: RoomLayout }) {
  const spots = useMemo(() => fixtureSpots(layout), [layout]);
  const rail = layout.radius - SPOT_OFFSET;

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
              <meshBasicMaterial color="#e9e7e2" />
            </mesh>
            <mesh position={[0, 0, 0.052]}>
              <circleGeometry args={[0.07, 20]} />
              <meshBasicMaterial color="#fff3d6" fog={false} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
