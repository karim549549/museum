'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import type * as THREE from 'three';
import { createRigState, resetRig, stepRig } from './rig';

export function CameraRig({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { camera, size, gl } = useThree();
  const [rig] = useState(createRigState);

  useEffect(() => {
    resetRig(rig, size.width, size.height);
  }, [rig, size.width, size.height]);

  useFrame((_state, dt) => {
    stepRig(rig, camera as THREE.PerspectiveCamera, gl, size, dt, reducedMotion);
  });

  return null;
}
