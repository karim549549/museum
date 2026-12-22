'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

/** Polished ceramic: the floor texture plus a soft, blurred live reflection of the room. */
const CeramicShader = {
  name: 'CeramicFloor',
  uniforms: {
    color: { value: new THREE.Color(0.14, 0.14, 0.15) },
    tDiffuse: { value: null as THREE.Texture | null },
    textureMatrix: { value: new THREE.Matrix4() },
    map: { value: null as THREE.Texture | null },
    strength: { value: 0.55 },
    blur: { value: 0.0026 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec2 vUv0;
    varying vec3 vWorld;
    void main() {
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      vUv = textureMatrix * vec4(position, 1.0);
      vUv0 = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform sampler2D map;
    uniform float strength;
    uniform float blur;
    varying vec4 vUv;
    varying vec2 vUv0;
    varying vec3 vWorld;
    void main() {
      vec3 base = texture2D(map, vUv0).rgb * color;
      vec2 uv = vUv.xy / vUv.w;
      vec3 refl = vec3(0.0);
      float total = 0.0;
      for (int x = -3; x <= 3; x++) {
        for (int y = -3; y <= 3; y++) {
          vec2 o = vec2(float(x), float(y));
          float w = exp(-dot(o, o) / 6.0);
          refl += texture2D(tDiffuse, uv + o * vec2(blur, blur * 4.0)).rgb * w;
          total += w;
        }
      }
      refl /= total;
      // dark polished ceramic: darkened tiles, reflection strongest at grazing angles (Fresnel)
      vec3 V = normalize(cameraPosition - vWorld);
      float fresnel = 0.12 + 0.88 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
      gl_FragColor = vec4(base + refl * strength * fresnel, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

function setFloorMap(mesh: Reflector, map: THREE.Texture | null) {
  (mesh.material as THREE.ShaderMaterial).uniforms.map.value = map;
}

/** Geometry must lie in the XY plane facing +z (it is laid flat here). */
export function ReflectiveFloor({
  geometry,
  map,
}: {
  geometry: THREE.BufferGeometry;
  map: THREE.Texture | null;
}) {
  const mesh = useMemo(() => {
    const r = new Reflector(geometry, {
      textureWidth: 1024,
      textureHeight: 1024,
      clipBias: 0.003,
      // Reflector writes this into the colour uniform: it darkens the tiles to near-black ceramic
      color: new THREE.Color(0.85, 0.85, 0.87),
      shader: CeramicShader,
    });
    r.rotation.x = -Math.PI / 2;
    return r;
  }, [geometry]);
  useEffect(() => setFloorMap(mesh, map), [mesh, map]);
  useEffect(() => () => mesh.dispose(), [mesh]);
  return <primitive object={mesh} />;
}
