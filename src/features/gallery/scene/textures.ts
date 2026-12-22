import * as THREE from 'three';

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

function tex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Wall: lighter around eye height, darker towards ceiling and floor. Vertical only. */
export function makeWallTexture(height: number, eye: number) {
  const { c, g } = canvas(4, 512);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  const eyeT = 1 - eye / height; // canvas y: 0 = top
  grad.addColorStop(0, '#a9a7a1');
  grad.addColorStop(Math.max(0.1, eyeT - 0.25), '#d9d7d1');
  grad.addColorStop(eyeT, '#ecebe6');
  grad.addColorStop(Math.min(0.95, eyeT + 0.3), '#cfcdc7');
  grad.addColorStop(1, '#9d9b95');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 512);
  return tex(c);
}

/** Radial disc used for floor (dark, centre lit) and ceiling. */
export function makeRadialTexture(inner: string, outer: string, innerStop = 0) {
  const { c, g } = canvas(512, 512);
  const grad = g.createRadialGradient(256, 256, innerStop * 256, 256, 256, 256);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  return tex(c);
}

/** Soft white/warm pool of light (use additive). */
export function makePoolTexture() {
  const { c, g } = canvas(256, 256);
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,236,200,0.42)');
  grad.addColorStop(0.5, 'rgba(255,230,190,0.16)');
  grad.addColorStop(1, 'rgba(255,230,190,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return tex(c);
}

/** Soft shadow behind a painting. */
export function makeShadowTexture() {
  const { c, g } = canvas(256, 256);
  const grad = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  grad.addColorStop(0, 'rgba(30,26,20,0.55)');
  grad.addColorStop(0.6, 'rgba(30,26,20,0.28)');
  grad.addColorStop(1, 'rgba(30,26,20,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return tex(c);
}

/** Label card for beside a work. */
export function makeLabelTexture(title: string, line2: string) {
  const { c, g } = canvas(512, 256);
  g.clearRect(0, 0, 512, 256);
  g.fillStyle = '#f3f2ee';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = 'rgba(40,40,38,0.25)';
  g.lineWidth = 3;
  g.strokeRect(6, 6, 500, 244);
  g.fillStyle = '#2b2b29';
  g.textBaseline = 'alphabetic';
  let size = 54;
  g.font = `${size}px Georgia, serif`;
  while (g.measureText(title).width > 450 && size > 24) {
    size -= 2;
    g.font = `${size}px Georgia, serif`;
  }
  g.fillText(title, 30, 120);
  g.fillStyle = 'rgba(43,43,41,0.55)';
  g.font = '28px Arial, sans-serif';
  g.fillText(line2.toUpperCase(), 30, 190);
  return tex(c);
}

/** Large portfolio title for slot 0. */
export function makeTitleTexture(title: string, subtitle: string) {
  const { c, g } = canvas(1024, 448);
  g.clearRect(0, 0, 1024, 448);
  g.fillStyle = '#2b2b29';
  g.textAlign = 'center';
  let size = 140;
  g.font = `${size}px Georgia, serif`;
  while (g.measureText(title).width > 960 && size > 40) {
    size -= 6;
    g.font = `${size}px Georgia, serif`;
  }
  g.fillText(title, 512, 210);
  g.fillStyle = 'rgba(43,43,41,0.6)';
  g.font = '44px Arial, sans-serif';
  g.fillText(subtitle.toUpperCase().split('').join(' '), 512, 300);
  const t = tex(c);
  return t;
}
