'use client';

import { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { EYE, H, type RoomLayout } from '../logic/layout';
import { useUI } from '../store';
import { BakedRoom } from './BakedRoom';
import { ReflectiveFloor } from './ReflectiveFloor';
import { makeRadialTexture, makeWallTexture } from './textures';

/** All room surfaces live here so a baked model can replace them later. */
export function RoomSurfaces({ layout }: { layout: RoomLayout }) {
  const { radius: R, skyRadius } = layout;
  const t = useMemo(
    () => ({
      wall: makeWallTexture(H, EYE),
      floor: makeRadialTexture('#2f2e2c', '#242322', 0.0),
      ceiling: makeRadialTexture('#f4f2ec', '#c9c7c0', 0.2),
    }),
    [],
  );

  const baked = useUI((u) => u.baked);
  const floorGeometry = useMemo(() => new THREE.CircleGeometry(R, 96), [R]);
  return (
    <group>
      <Suspense fallback={null}>
        <BakedRoom url="/room/room.glb" radius={R} />
      </Suspense>
      <group visible={!baked}>
        {/* wall, seen from inside */}
        <mesh position={[0, H / 2, 0]}>
          <cylinderGeometry args={[R, R, H, 128, 1, true]} />
          <meshBasicMaterial map={t.wall} side={THREE.BackSide} />
        </mesh>
        {/* ceiling ring with a round skylight */}
        <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[skyRadius, R, 96]} />
          <meshBasicMaterial map={t.ceiling} />
        </mesh>
      </group>
      {/* polished ceramic floor (the baked room brings its own) */}
      {!baked && <ReflectiveFloor geometry={floorGeometry} map={t.floor} />}
      {/* skylight shaft and sky */}
      <mesh position={[0, H + 0.4, 0]}>
        <cylinderGeometry args={[skyRadius, skyRadius, 0.8, 64, 1, true]} />
        <meshBasicMaterial color="#e8e8e4" side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, H + 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[skyRadius, 64]} />
        <meshBasicMaterial color="#f6f9fb" fog={false} />
      </mesh>
      {/* round bench */}
      <group position={[0, 0.225, 0]} visible={!baked}>
        <mesh>
          <cylinderGeometry args={[1.6, 1.6, 0.45, 64]} />
          <meshBasicMaterial color="#8f8478" />
        </mesh>
        <mesh position={[0, 0.226, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.6, 64]} />
          <meshBasicMaterial color="#a69a8c" />
        </mesh>
      </group>
      <group visible={!baked}>
        {/* warm light strip where wall meets floor */}
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[R - 0.14, R - 0.02, 128]} />
          <meshBasicMaterial color="#f1dcc0" fog={false} />
        </mesh>
      </group>
    </group>
  );
}
