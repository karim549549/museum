'use client';

import { useMemo } from 'react';
import { HANG, TITLE_WIDTH, slotAngle, wallMount, type RoomLayout } from '../logic/layout';
import { makeTitleTexture } from './textures';

export function TitleCard({
  title,
  subtitle,
  layout,
}: {
  title: string;
  subtitle: string;
  layout: RoomLayout;
}) {
  const map = useMemo(() => makeTitleTexture(title, subtitle), [title, subtitle]);
  const m = wallMount(layout, slotAngle(layout, 0), 0, TITLE_WIDTH / 2);
  return (
    <group position={[m.position.x, 0, m.position.z]} rotation={[0, m.rotationY, 0]}>
      <mesh position={[0, HANG + 0.2, 0]}>
        <planeGeometry args={[TITLE_WIDTH, TITLE_WIDTH * (448 / 1024)]} />
        <meshBasicMaterial map={map} transparent />
      </mesh>
    </group>
  );
}
