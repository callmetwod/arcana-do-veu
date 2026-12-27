import { MODEL } from '../../src/models.js';
import { TYPES } from '../../src/foes.js';
import { SHOTS } from '../../src/shots.js';
import { GROUNDS } from '../../src/ground.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBoss, RIGGED } from '../../src/rigs.js';
import { createIntro, INTROS } from '../../src/intros.js';
import { createHero } from '../../src/puppet.js';
import { CHARS } from '../../src/data.js';

// Faces de todas as peças, no lugar onde aparecem na tela.
function faces(root) {
  root.updateMatrixWorld(true);
  const list = [];
  let id = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    id += 1;
    const { position, color } = o.geometry.attributes;
    for (let f = 0; f < position.count; f += 4) {
      const pts = [0, 1, 2, 3].map((i) =>
        new THREE.Vector3().fromBufferAttribute(position, f + i).applyMatrix4(o.matrixWorld),
      );
      const u = pts[1].clone().sub(pts[0]);
      const n = u.clone().cross(pts[3].clone().sub(pts[0])).normalize();
      if (n.lengthSq() < 0.5) continue;
      const c = new THREE.Color().fromBufferAttribute(color, f);
      list.push({ id, pts, n, d: n.dot(pts[0]), c });
    }
  });
  return list;
}

// Duas faces no mesmo plano, uma por cima da outra e de cores diferentes, piscam.
function overlaps(a, b) {
  const u = a.pts[1].clone().sub(a.pts[0]).normalize();
  const v = a.n.clone().cross(u);
  const flat = (f) => f.pts.map((p) => [p.dot(u), p.dot(v)]);
  const [p, q] = [flat(a), flat(b)];
  for (const poly of [p, q]) {
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % 4];
      const axis = [y1 - y2, x2 - x1];
      const len = Math.hypot(...axis);
      if (len < 1e-6) continue;
      const span = (pts) => pts.map(([x, y]) => (x * axis[0] + y * axis[1]) / len);
      const [s, t] = [span(p), span(q)];
      if (
        Math.min(Math.max(...s), Math.max(...t)) - Math.max(Math.min(...s), Math.min(...t)) <
        0.01
      )
        return false;
    }
  }
  return true;
}

function flicker(root) {
  const all = faces(root);
  let count = 0;
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i],
        b = all[j];
      if (a.id === b.id || a.n.dot(b.n) < 0.9999 || Math.abs(a.d - b.d) > 0.0008) continue;
      if (Math.abs(a.c.r - b.c.r) + Math.abs(a.c.g - b.c.g) + Math.abs(a.c.b - b.c.b) < 0.02)
        continue;
      if (overlaps(a, b)) count += 1;
    }
  return count;
}

const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const solid = new THREE.MeshLambertMaterial({ vertexColors: true });

for (const type of RIGGED) {
  test(`chefe ${type} não tem blocos piscando um por cima do outro`, () => {
    for (const angry of [false, true]) {
      const boss = createBoss(type, solid, material);
      for (let i = 1; i <= 90; i++) {
        boss.tick(1 / 30, i / 30, { angry });
        if (i % 30 === 0) assert.equal(flicker(boss), 0, `bravo: ${angry}, quadro ${i}`);
      }
    }
  });
}

for (const ch of CHARS) {
  test(`cartomante ${ch.id} não tem blocos piscando`, () => {
    const hero = createHero(ch, solid);
    hero.tick(1 / 30, false);
    assert.equal(flicker(hero), 0);
  });
}

for (const type of RIGGED) {
  test(`chefe ${type}: a boca não entra nos olhos`, () => {
    for (const angry of [false, true]) {
      const boss = createBoss(type, solid, material);
      for (let i = 1; i <= 90; i++) {
        boss.tick(1 / 30, i / 30, { angry });
        boss.updateMatrixWorld(true);
        const eyes = [];
        const mouths = [];
        boss.traverse((o) => {
          const list = { eye: eyes, mouth: mouths }[o.userData.face];
          if (list) list.push(new THREE.Box3().setFromObject(o));
        });
        for (const mouth of mouths)
          for (const eye of eyes) {
            const overX = Math.min(mouth.max.x, eye.max.x) - Math.max(mouth.min.x, eye.min.x);
            const overY = Math.min(mouth.max.y, eye.max.y) - Math.max(mouth.min.y, eye.min.y);
            assert.ok(overX <= 0 || overY <= 0, `bravo: ${angry}, quadro ${i}`);
          }
      }
    }
  });
}

test('todo chefe é maior que o mini-chefe (brutamontes ancestral)', () => {
  const big = (object) => {
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    return Math.max(size.x, size.y);
  };
  const elite = big(new THREE.Mesh(MODEL.brute(), solid)) * 1.45;
  for (const type of RIGGED) {
    const boss = createBoss(type, solid, material);
    boss.scale.setScalar(TYPES[type].size || 1);
    assert.ok(big(boss) > elite, `${type}: ${big(boss).toFixed(2)} contra ${elite.toFixed(2)}`);
  }
});

test('quem atira tem um projétil próprio e um chão próprio', () => {
  const shooters = Object.keys(TYPES).filter((id) => TYPES[id].shoot);
  for (const id of shooters) assert.ok(SHOTS[id], id);
  for (const id of RIGGED) assert.ok(GROUNDS[id], id);
});

test('toda chegada de chefe termina com ele no lugar e sem sobrar nada na cena', () => {
  assert.deepEqual([...INTROS].sort(), [...RIGGED].sort());
  for (const type of INTROS) {
    const scene = new THREE.Scene(),
      root = new THREE.Group(),
      body = createBoss(type, new THREE.MeshLambertMaterial(), new THREE.MeshBasicMaterial());
    let dark = 0;
    const nothing = () => {};
    const intro = createIntro(type, {
      scene,
      root,
      body,
      fx: { ring: nothing, burst: nothing, shatter: nothing, shake: nothing },
      dark: (k) => (dark = k),
    });
    let frames = 0;
    while (intro.advance(1 / 30)) frames += 1;
    assert.ok(frames > 60, type);
    assert.equal(scene.children.length, 0, type);
    assert.deepEqual(body.position.toArray(), [0, 0, 0], type);
    assert.deepEqual(body.scale.toArray(), [1, 1, 1], type);
    assert.equal(body.visible, true, type);
    assert.equal(dark, 0, type);
  }
});
