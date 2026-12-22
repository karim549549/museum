'use client';

import { useLoader } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { setUI } from '../store';
import { ReflectiveFloor } from './ReflectiveFloor';

const SURFACES = ['Wall_A', 'Wall_B', 'Floor', 'Ceiling', 'Strip', 'Bench'];

/** Blur a baked image slightly to hide sampling noise. */
function soften(tex: THREE.Texture | null, px: number) {
  if (!tex) return null;
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  if (!px || !img?.width) {
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.filter = `blur(${px}px)`;
  g.drawImage(img, 0, 0);
  const out = new THREE.CanvasTexture(c);
  out.colorSpace = THREE.SRGBColorSpace;
  out.flipY = tex.flipY;
  out.wrapS = tex.wrapS;
  out.wrapT = tex.wrapT;
  out.anisotropy = 4;
  return out;
}

/** Room with lighting pre-rendered in Blender. Each surface shows its baked image, unlit. */
export function BakedRoom({ url, radius }: { url: string; radius: number }) {
  const gltf = useLoader(GLTFLoader, url);
  const baked = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.updateMatrixWorld(true);
    const drop: THREE.Object3D[] = [];
    let floor: { geometry: THREE.BufferGeometry; map: THREE.Texture | null } | null = null;
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (!SURFACES.includes(o.name)) {
        drop.push(o);
        return;
      }
      const src = o.material as THREE.MeshStandardMaterial;
      // the bake is denoised now; only a whisper of blur to hide texel steps
      const map = soften(src.emissiveMap, o.name === 'Strip' ? 0 : 0.6);
      if (o.name === 'Floor') {
        // lay the floor into the XY plane (facing +z) for the live reflection
        const geometry = o.geometry
          .clone()
          .applyMatrix4(o.matrixWorld)
          .rotateX(Math.PI / 2);
        floor = { geometry, map };
        drop.push(o);
        return;
      }
      const lift = o.name.startsWith('Wall')
        ? 1
        : o.name === 'Ceiling'
          ? 1.25
          : o.name === 'Strip'
            ? 0.9
            : 1;
      o.material = new THREE.MeshBasicMaterial({
        map,
        color: new THREE.Color(lift, lift, lift * 0.97),
      });
    });
    drop.forEach((o) => o.parent?.remove(o));
    // only use the bake if it was made for this room size (re-bake after adding or removing works)
    const box = new THREE.Box3().setFromObject(root);
    const bakedRadius = Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z);
    if (Math.abs(bakedRadius - radius) / radius > 0.03) return null;
    return {
      root,
      floor: floor as { geometry: THREE.BufferGeometry; map: THREE.Texture | null } | null,
    };
  }, [gltf, radius]);

  useEffect(() => {
    if (!baked) return;
    setUI({ baked: true });
    return () => setUI({ baked: false });
  }, [baked]);

  if (!baked) return null;
  return (
    <>
      <primitive object={baked.root} />
      {baked.floor && <ReflectiveFloor geometry={baked.floor.geometry} map={baked.floor.map} />}
    </>
  );
}
