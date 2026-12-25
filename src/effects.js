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
export function updateFx(dt) {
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
