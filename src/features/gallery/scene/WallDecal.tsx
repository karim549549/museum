'use client';

import * as THREE from 'three';

/** A soft decal that follows the curved wall (a slice of an open cylinder seen from inside). */
export function WallDecal({
  radius,
  angle,
  y,
  width,
  height,
  map,
  additive = false,
}: {
  radius: number;
  angle: number;
  y: number;
  width: number;
  height: number;
  map: THREE.Texture;
  additive?: boolean;
}) {
  // three.js cylinders measure theta from +z towards +x; our angles run from +x towards +z
  const theta = Math.PI / 2 - angle;
  const len = width / radius;
  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[radius, radius, height, 24, 1, true, theta - len / 2, len]} />
      <meshBasicMaterial
        map={map}
        transparent
        depthWrite={false}
        side={THREE.BackSide}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        fog={!additive}
      />
    </mesh>
  );
}
