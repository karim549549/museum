import * as THREE from 'three';
import { HANG, paintingPlacement } from '../logic/layout';
import {
  clamp,
  damp,
  lookWanted,
  nearestWork,
  smoothstep,
  START,
  START_PORTRAIT,
} from '../logic/motion';
import {
  blendPose,
  facePose,
  introFov,
  introPosition,
  introRotationT,
  introStartPose,
  openPose,
  walkPose,
  type Pose,
} from '../logic/poses';
import { getUI, motion, setUI, world } from '../store';

const UP = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);

export function createRigState() {
  return {
    m: new THREE.Matrix4(),
    q: new THREE.Quaternion(),
    qa: new THREE.Quaternion(),
    qb: new THREE.Quaternion(),
    p: new THREE.Vector3(),
    l: new THREE.Vector3(),
    f: new THREE.Vector3(),
    w: new THREE.Vector3(),
    init: false,
    frames: 0,
    introClock: 0,
    introFrom: null as null | { pose: Pose; q: THREE.Quaternion },
    introTo: null as null | { pose: Pose; q: THREE.Quaternion },
    vo: { x: 0, y: 0 },
    touchIdle: 0,
    slow: 0,
    lastOpen: 0,
  };
}
export type RigState = ReturnType<typeof createRigState>;

/** Start the walk at the first stop. */
export function resetRig(s: RigState, width: number, height: number) {
  if (!s.init) motion.pos = motion.target = width < height ? START_PORTRAIT : START;
}

function quatFor(s: RigState, pose: Pose, out: THREE.Quaternion) {
  s.m.lookAt(s.p.set(...pose.pos), s.l.set(...pose.look), UP);
  return out.setFromRotationMatrix(s.m);
}

/** One frame of camera work. Plain function: no React, no setState per frame. */
export function stepRig(
  s: RigState,
  cam: THREE.PerspectiveCamera,
  gl: THREE.WebGLRenderer,
  size: { width: number; height: number },
  rawDt: number,
  reducedMotion: boolean,
) {
  const layout = world.layout;
  if (!layout) return;
  const dt = Math.min(rawDt, 0.05);
  const ui = getUI();
  const aspect = size.width / size.height;
  const portrait = aspect < 1;
  const now = performance.now() / 1000;

  // adaptive pixel ratio
  if (rawDt > 0.024) s.slow++;
  else s.slow = Math.max(0, s.slow - 1);
  if (s.slow > 60 && gl.getPixelRatio() > 1) {
    gl.setPixelRatio(Math.max(1, gl.getPixelRatio() - 0.25));
    s.slow = 0;
  }

  s.frames++;
  if (s.frames === 3 && !ui.ready) setUI({ ready: true });

  // 1. input -> target is done in input.ts; 2. damp pos
  const rate = motion.touch ? 6.5 : 4.2;
  motion.pos = reducedMotion ? motion.target : damp(motion.pos, motion.target, rate, dt);

  const walk = walkPose(layout, motion.pos, portrait);

  // ---- intro ----
  if (ui.introActive) {
    if (!s.introFrom) {
      const from = introStartPose(layout, portrait);
      s.introFrom = { pose: from, q: quatFor(s, from, new THREE.Quaternion()) };
      s.introTo = { pose: walk, q: quatFor(s, walk, new THREE.Quaternion()) };
      cam.position.set(...from.pos);
      cam.quaternion.copy(s.introFrom.q);
      cam.fov = from.fov;
      cam.updateProjectionMatrix();
    }
    if (ui.ready || s.frames > 3) {
      s.introClock += dt * motion.introSpeed;
      const u = clamp((s.introClock - 1.3) / 4.2, 0, 1);
      const to = s.introTo!;
      const fromP = s.introFrom.pose;
      const toPose = walkPose(layout, motion.pos, portrait);
      const pos = introPosition(layout, fromP.pos, toPose.pos, u);
      cam.position.set(...pos);
      quatFor(s, toPose, to.q);
      cam.quaternion.slerpQuaternions(s.introFrom.q, to.q, introRotationT(u));
      cam.fov = introFov(fromP.fov, toPose.fov, u);
      cam.updateProjectionMatrix();
      if (u >= 1) {
        s.init = true;
        setUI({ introActive: false, introDone: true });
      }
    }
    return;
  }

  // ---- look ----
  const open = ui.openIndex;
  if (motion.mouse && open < 0 && !motion.dragging) motion.lookTarget = lookWanted(motion.mx);
  else if (motion.touch && open < 0) {
    s.touchIdle =
      motion.dragging || Math.abs(motion.target - motion.pos) > 0.02 ? 0 : s.touchIdle + dt;
    const near = Math.abs(((motion.pos + 0.06) / layout.unit) % 1);
    const close = Math.min(near, 1 - near) < 0.2 && (motion.pos + 0.06) / layout.unit > 0.5;
    motion.lookTarget = s.touchIdle > 0.55 && close ? -1 : 0;
  } else motion.lookTarget = 0;
  const lookRate = motion.mouse ? 3.2 : 5.5;
  motion.look = reducedMotion
    ? motion.lookTarget
    : damp(motion.look, motion.lookTarget, lookRate, dt);

  // ---- wanted pose ----
  let pose: Pose;
  const baseFov = portrait ? 88 : 60;
  if (open >= 0) {
    const w = world.works[open];
    pose = openPose(layout, open, w, w.inset, aspect, portrait ? 60 : 60, 1 - 160 / size.height);
  } else {
    pose = walk;
    const amount = Math.abs(motion.look);
    if (amount > 0.005) {
      const idx = nearestWork(motion.pos + 0.06, layout.unit, layout.count);
      const w = world.works[idx];
      pose = blendPose(
        walk,
        facePose(layout, idx, w, aspect, baseFov, 1 - 160 / size.height),
        amount,
      );
    }
  }

  // leaving to another page: back 1.6, up 0.2
  let leaveT = 0;
  if (motion.leaveStart >= 0) leaveT = smoothstep((now - motion.leaveStart) / 0.45);

  quatFor(s, pose, s.q);
  // small look from the cursor (mouse only, not while open)
  if (motion.mouse && open < 0) {
    const yaw = -clamp(motion.mx, -0.34, 0.34) * 0.3;
    const pitch = -motion.my * 0.1 * (1 - Math.abs(motion.look));
    s.qa.setFromAxisAngle(UP, yaw);
    s.qb.setFromAxisAngle(X, pitch);
    s.q.premultiply(s.qa).multiply(s.qb);
  }
  const wanted = s.w.set(...pose.pos);
  if (leaveT > 0) {
    s.f.set(0, 0, -1).applyQuaternion(s.q);
    wanted.addScaledVector(s.f, -1.6 * leaveT);
    wanted.y += 0.2 * leaveT;
  }

  // ---- ease the real camera ----
  if (!s.init || reducedMotion) {
    cam.position.copy(wanted);
    cam.quaternion.copy(s.q);
    s.init = true;
  } else {
    const f = 1 - Math.exp(-(open >= 0 ? 3.4 : 9) * dt);
    cam.position.lerp(wanted, f);
    cam.quaternion.slerp(s.q, f);
  }
  cam.fov = reducedMotion ? pose.fov : damp(cam.fov, pose.fov, 5, dt);

  // ---- shift view beside the panel ----
  const panelW = Math.min(460, size.width * 0.36);
  const wantX = open >= 0 && !portrait ? panelW / 2 : 0;
  const wantY = open >= 0 && portrait ? size.height * 0.2 : 0;
  s.vo.x = damp(s.vo.x, wantX, 4, dt);
  s.vo.y = damp(s.vo.y, wantY, 4, dt);
  if (Math.abs(s.vo.x) > 0.3 || Math.abs(s.vo.y) > 0.3) {
    cam.setViewOffset(size.width, size.height, s.vo.x, s.vo.y, size.width, size.height);
  } else if (cam.view?.enabled) cam.clearViewOffset();
  cam.updateProjectionMatrix();

  // ---- spotlight (HTML overlay, updated directly) ----
  motion.spot = damp(motion.spot, open >= 0 ? 1 : 0, 3, dt);
  const el = motion.spotEl;
  if (el) {
    if (motion.spot < 0.01) el.style.display = 'none';
    else {
      if (open >= 0) s.lastOpen = open;
      const w = world.works[Math.min(s.lastOpen, world.works.length - 1)];
      const place = paintingPlacement(layout, w.index, w.width);
      s.p.set(place.position.x, HANG, place.position.z);
      const dist = s.p.distanceTo(cam.position);
      s.p.project(cam);
      const t = Math.tan((cam.fov * Math.PI) / 360);
      const pxW = (w.width / (2 * dist * t * aspect)) * size.width;
      const pxH = (w.height / (2 * dist * t)) * size.height;
      const cx = (s.p.x * 0.5 + 0.5) * size.width + motion.mx * 0.45 * pxW * 0.3;
      const cy = (-s.p.y * 0.5 + 0.5) * size.height + motion.my * 0.3 * pxH * 0.3;
      const rx = pxW * 0.55;
      const ry = pxH * 0.55;
      el.style.display = 'block';
      el.style.background = `radial-gradient(ellipse ${rx * 1.5}px ${ry * 1.5}px at ${cx}px ${cy}px, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 62%, rgba(0,0,0,${0.6 * motion.spot}) 100%)`;
    }
  }

  // ---- mini map dot ----
  if (motion.mapDot)
    motion.mapDot.setAttribute('transform', `rotate(${(motion.pos * 180) / Math.PI})`);
}
