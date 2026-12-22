'use client';

import { useMemo } from 'react';
import { HANG, TITLE_WIDTH, slotAngle, type RoomLayout } from '../logic/layout';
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
  const a = slotAngle(layout, 0);
  const R = layout.radius;
  return (
    <group position={[Math.cos(a) * R, 0, Math.sin(a) * R]} rotation={[0, -Math.PI / 2 - a, 0]}>
      <mesh position={[0, HANG + 0.2, 0.05]}>
        <planeGeometry args={[TITLE_WIDTH, TITLE_WIDTH * (448 / 1024)]} />
        <meshBasicMaterial map={map} transparent />
      </mesh>
    </group>
  );
}
