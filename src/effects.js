// Partículas, anéis, raios e números de dano.
import * as THREE from 'three';
import { M, breakTiles, depthAt, healTiles, scene, updateTiles } from './world.js';
import { rand } from './utils.js';
import { mark } from './overlay.js';
import { perf } from './perf.js';
import { sfx } from './sfx.js';
import { createGround } from './ground.js';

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
const SHARDS = 420;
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
  const limit = perf.lite ? 90 : SHARDS;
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

const ground = createGround(scene, 520, depthAt);
export const breakGround = (kind, x, z, radius, floor) =>
  ground.add(kind, x, z, radius, floor, perf.lite);

// Arranca os blocos e joga os pedaços: para fora, ou para os lados de uma investida.
export function shatterGround(x, z, radius, hold, dir) {
  const each = perf.lite ? 2 : 4;
  const broken = breakTiles(x, z, radius, hold);
  if (broken.length) {
    sfx.crack();
    burst(x, 0.3, z, '#b9a88a', 12, 2.4);
  }
  for (const tile of broken) {
    for (let i = 0; i < each; i++) {
      let vx = tile.x - x + rand(-1.5, 1.5),
        vz = tile.z - z + rand(-1.5, 1.5);
      if (dir) {
        const side = (tile.x - x) * dir.z - (tile.z - z) * dir.x >= 0 ? 1 : -1;
        const push = rand(2.5, 6) * side;
        vx = dir.z * push + rand(-1, 1);
        vz = -dir.x * push + rand(-1, 1);
      }
      flying.push({
        x: tile.x + rand(-0.4, 0.4),
        y: 0.1,
        z: tile.z + rand(-0.4, 0.4),
        vx,
        vy: rand(3, 7),
        vz,
        size: rand(1.2, 2.6),
        color: tile.color,
        t: 0,
        life: rand(0.8, 1.5),
      });
    }
  }
  const limit = perf.lite ? 90 : SHARDS;
  if (flying.length > limit) flying.splice(0, flying.length - limit);
}
// Raízes que brotam de repente e voltam para a terra.
const thorn = new THREE.ConeGeometry(0.22, 1.5, 4);
export function spikes(x, z, color) {
  const mat = cubeMats[color] || (cubeMats[color] = new THREE.MeshBasicMaterial({ color }));
  for (let i = 0; i < 3; i++) {
    const m = M(thorn, mat);
    m.position.set(x + rand(-0.45, 0.45), -1, z + rand(-0.45, 0.45));
    m.rotation.set(rand(-0.35, 0.35), rand(0, 3), rand(-0.35, 0.35));
    scene.add(m);
    parts.push({ m, t: 0, life: 0.9, spike: true });
  }
}

export function updateFx(dt) {
  updateTiles(dt);
  updateShards(dt);
  ground.update(dt);
  for (const q of parts) {
    q.t += dt;
    const k = q.t / q.life;
    if (q.ring) {
      q.m.scale.setScalar(q.from + (q.to - q.from) * k);
      q.m.material.opacity = q.op * (1 - k * k);
    } else if (q.spike) {
      q.m.position.y = -0.8 + Math.min(1, k * 7, (1 - k) * 3) * 1.4;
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
  ground.clear();
  healTiles();
}

export function drawTexts(project, dt) {
  for (const q of texts) {
    q.t += dt;
    const [x, y] = project(q.x, q.y + q.t * 1.4, q.z);
    const el = mark('dmg', x, y, String(q.s));
    el.style.color = q.c;
    // O número nasce maior e assenta: o olho pega o golpe na hora.
    el.style.fontSize = q.size * (1 + Math.max(0, 0.12 - q.t) * 4) + 'px';
    el.style.opacity = Math.max(0, 1 - q.t / 0.7);
  }
  texts = texts.filter((q) => q.t < 0.7);
}
