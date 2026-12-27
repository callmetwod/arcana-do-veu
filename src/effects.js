// Partículas, anéis, raios e números de dano.
import * as THREE from 'three';
import { M, scene } from './world.js';
import { rand } from './utils.js';
import { mark } from './overlay.js';
import { perf } from './perf.js';

let parts = [];
let texts = [];

export const ringGeo = new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2);
export function ring(color, x, z, from, to, life, op = 0.8) {
  const m = M(
    ringGeo,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }),
  );
  m.position.set(x, 0.08, z);
  scene.add(m);
  parts.push({ m, t: 0, life, from, to, op, ring: true });
}
const cube = new THREE.BoxGeometry(0.13, 0.13, 0.13),
  cubeMats = {};
export function burst(x, y, z, color, n = 8, sp = 3) {
  const mat = cubeMats[color] || (cubeMats[color] = new THREE.MeshBasicMaterial({ color }));
  for (let i = 0; i < n && parts.length < (perf.lite ? 70 : 260); i++) {
    const m = M(cube, mat);
    m.position.set(x, y, z);
    scene.add(m);
    parts.push({
      m,
      t: 0,
      life: rand(0.3, 0.6),
      vx: rand(-sp, sp),
      vy: rand(1, sp + 2),
      vz: rand(-sp, sp),
    });
  }
}

export function zap(a, b, color) {
  const mat = cubeMats[color] || (cubeMats[color] = new THREE.MeshBasicMaterial({ color }));
  for (let i = 0; i <= 8; i++) {
    const m = M(cube, mat);
    m.position.set(
      a.x + ((b.x - a.x) * i) / 8 + rand(-0.15, 0.15),
      0.9 + rand(-0.2, 0.2),
      a.z + ((b.z - a.z) * i) / 8 + rand(-0.15, 0.15),
    );
    scene.add(m);
    parts.push({ m, t: 0, life: 0.15, vx: 0, vy: 0, vz: 0, still: true });
  }
}
export function floatText(p, s, c, size = 14) {
  if (texts.length < (perf.lite ? 16 : 50))
    texts.push({ x: p.x + rand(-0.3, 0.3), y: 1.6, z: p.z, s, c, t: 0, size });
}
// O espírito se desmancha nos próprios cubos. Um desenho só para todos, com limite fixo.
const SHARDS = 180;
const shards = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.18, 0.18, 0.18),
  new THREE.MeshLambertMaterial(),
  SHARDS,
);
shards.frustumCulled = false;
shards.count = 0;
scene.add(shards);
let flying = [];
const dummy = new THREE.Object3D();
const tint = new THREE.Color();

export function shatter(geometry, at, scale = 1, n = 12) {
  const pos = geometry.getAttribute('position');
  const col = geometry.getAttribute('color');
  const faces = pos.count / 4;
  for (let i = 0; i < n; i++) {
    const v = ((Math.random() * faces) | 0) * 4;
    flying.push({
      x: at.x + pos.getX(v) * scale,
      y: 0.2 + pos.getY(v) * scale,
      z: at.z + pos.getZ(v) * scale,
      vx: pos.getX(v) * 3 + rand(-1, 1),
      vy: rand(1.5, 4.5),
      vz: pos.getZ(v) * 3 + rand(-1, 1),
      size: scale,
      color: tint.fromBufferAttribute(col, v).getHex(),
      t: 0,
      life: rand(0.8, 1.2),
    });
  }
  const limit = perf.lite ? 60 : SHARDS;
  if (flying.length > limit) flying.splice(0, flying.length - limit);
}
function updateShards(dt) {
  flying = flying.filter((q) => (q.t += dt) < q.life);
  flying.forEach((q, i) => {
    q.vy -= 14 * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    if (q.y < 0.07) {
      q.y = 0.07;
      q.vy = Math.abs(q.vy) * 0.45;
      q.vx *= 0.6;
      q.vz *= 0.6;
    }
    dummy.position.set(q.x, q.y, q.z);
    dummy.scale.setScalar(q.size * Math.min(1, (q.life - q.t) * 3));
    dummy.updateMatrix();
    shards.setMatrixAt(i, dummy.matrix);
    shards.setColorAt(i, tint.setHex(q.color));
  });
  shards.count = flying.length;
  shards.instanceMatrix.needsUpdate = true;
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
}

// O chão quebrado: rachaduras escuras e lascas levantadas, que depois assentam.
const PIECES = 420;
const rubble = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshLambertMaterial(),
  PIECES,
);
rubble.frustumCulled = false;
rubble.count = 0;
scene.add(rubble);
let broken = [];
const LIFE = 6;

export function breakGround(x, z, radius, color) {
  const lite = perf.lite;
  const branches = Math.round((lite ? 3 : 4) + radius);
  const stone = tint.set(color).getHex();
  const piece = (data) => broken.push({ t: 0, color: stone, ...data });
  for (let b = 0; b < branches; b++) {
    let a = (b / branches) * 6.283 + rand(-0.3, 0.3),
      px = x,
      pz = z;
    // Cada rachadura anda em ziguezague, afinando até a ponta.
    for (let d = 0; d < radius; d += 0.5) {
      a += rand(-0.6, 0.6);
      px += Math.cos(a) * 0.5;
      pz += Math.sin(a) * 0.5;
      piece({
        x: px - Math.cos(a) * 0.25,
        y: 0.04,
        z: pz - Math.sin(a) * 0.25,
        sx: 0.58,
        sy: 0.04,
        sz: 0.34 * (1 - d / radius) + 0.08,
        ry: -a,
        rx: 0,
        color: 0x0b0710,
      });
      if (Math.random() < (lite ? 0.2 : 0.45))
        piece({
          x: px + rand(-0.3, 0.3),
          y: 0.1,
          z: pz + rand(-0.3, 0.3),
          sx: rand(0.26, 0.55),
          sy: rand(0.16, 0.4),
          sz: rand(0.26, 0.55),
          ry: rand(0, 3),
          rx: rand(-0.5, 0.5),
        });
    }
  }
  const limit = lite ? 150 : PIECES;
  if (broken.length > limit) broken.splice(0, broken.length - limit);
}
function updateBroken(dt) {
  broken = broken.filter((q) => (q.t += dt) < LIFE);
  broken.forEach((q, i) => {
    // Salta ao quebrar e afunda no fim.
    const pop = q.sy > 0.05 ? Math.sin(Math.min(1, q.t / 0.3) * Math.PI) * 0.35 : 0;
    const fade = Math.min(1, LIFE - q.t);
    dummy.position.set(q.x, q.y * fade + pop, q.z);
    dummy.rotation.set(q.rx, q.ry, 0);
    dummy.scale.set(q.sx * fade, q.sy * fade, q.sz * fade);
    dummy.updateMatrix();
    rubble.setMatrixAt(i, dummy.matrix);
    rubble.setColorAt(i, tint.setHex(q.color));
  });
  rubble.count = broken.length;
  rubble.instanceMatrix.needsUpdate = true;
  if (rubble.instanceColor) rubble.instanceColor.needsUpdate = true;
  dummy.rotation.set(0, 0, 0);
}

export function updateFx(dt) {
  updateShards(dt);
  updateBroken(dt);
  for (const q of parts) {
    q.t += dt;
    const k = q.t / q.life;
    if (q.ring) {
      q.m.scale.setScalar(q.from + (q.to - q.from) * k);
      q.m.material.opacity = q.op * (1 - k * k);
    } else if (!q.still) {
      q.vy -= 14 * dt;
      q.m.position.x += q.vx * dt;
      q.m.position.y = Math.max(0.05, q.m.position.y + q.vy * dt);
      q.m.position.z += q.vz * dt;
      q.m.scale.setScalar(Math.max(0.05, 1 - k));
    }
  }
  parts = parts.filter(
    (q) => q.t < q.life || (scene.remove(q.m), q.ring && q.m.material.dispose(), false),
  );
}

export function clearEffects() {
  for (const part of parts) scene.remove(part.m);
  parts = [];
  texts = [];
  flying = [];
  shards.count = 0;
  broken = [];
  rubble.count = 0;
}

export function drawTexts(project, dt) {
  for (const q of texts) {
    q.t += dt;
    const [x, y] = project(q.x, q.y + q.t * 1.4, q.z);
    const el = mark('dmg', x, y, String(q.s));
    el.style.color = q.c;
    el.style.fontSize = q.size + 'px';
    el.style.opacity = Math.max(0, 1 - q.t / 0.7);
  }
  texts = texts.filter((q) => q.t < 0.7);
}
