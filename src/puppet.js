// Personagem em peças: passos, braços e um chapéu com mola.
import * as THREE from 'three';
import { MODEL, Vox } from './models.js';

const SIZE = 0.1;
const GOLD = '#e8b85c';
const cache = new Map();

function build(ch) {
  const part = (draw) => {
    const v = Vox();
    draw(v);
    return v.geo(SIZE);
  };
  return {
    body: part((v) => v.c(8, 4, 3, 6, ch.robe).c(6, 7, 3, 5, ch.robe).c(2, 7, 3, 1, GOLD, 0, 3)),
    // A barra do manto: a faixa dourada embaixo e uma volta de tecido em cima, sem sobrepor.
    hem: part((v) => v.c(10, -2, 1, 8, GOLD).c(10, -1, 1, 8, ch.robe)),
    head: part((v) => {
      v.c(8, 0, 6, 7, ch.skin);
      v.c(8, 1, 6, 1, ch.hair, 0, -4)
        .box(-5, 1, -3, 1, 5, 6, ch.hair)
        .box(4, 1, -3, 1, 5, 6, ch.hair)
        .c(8, 5, 1, 7, ch.hair);
      v.pair(1, 2, 3, 1, 2, 1, '#20101c').pair(2, 1, 3, 1, 1, 1, '#e98a86');
    }),
    brim: part((v) => v.c(14, 0, 1, 12, ch.hat).c(8, 1, 1, 8, GOLD).c(6, 2, 2, 6, ch.hat)),
    cone: part((v) => v.c(4, 0, 2, 4, ch.hat)),
    tip: part((v) => v.c(2, 0, 2, 2, ch.hat)),
    arm: part((v) =>
      v
        .box(-1, -3, -1, 2, 4, 2, ch.robe)
        .box(-1, -3, -1, 2, 1, 2, GOLD)
        .box(-1, -4, -1, 1, 1, 2, ch.skin),
    ),
    leg: part((v) => v.box(-1, -2, -1, 2, 2, 2, '#2a1a2e')),
  };
}

export function createHero(ch, material) {
  if (!cache.has(ch.id)) cache.set(ch.id, build(ch));
  const geo = cache.get(ch.id);
  const mesh = (key, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo[key], material);
    m.position.set(x, y, z);
    return m;
  };
  const group = new THREE.Group();
  const torso = new THREE.Group();
  const head = mesh('head', 0, 1, 0);
  const hat = [
    mesh('brim', 0, 0.6, 0),
    mesh('cone', 0, 0.4, 0),
    mesh('tip', 0, 0.2, -0.05),
    mesh('tip', 0.08, 0.2, -0.08),
  ];
  head.add(hat[0]);
  hat.slice(1).forEach((h, i) => hat[i].add(h));
  const hem = mesh('hem', 0, 0.4, 0);
  const arms = [mesh('arm', -0.4, 0.9, 0), mesh('arm', 0.4, 0.9, 0)];
  const legs = [mesh('leg', -0.2, 0.2, 0), mesh('leg', 0.2, 0.2, 0)];
  torso.add(mesh('body'), hem, head, ...arms);
  group.add(torso, ...legs);

  const spring = [0, 0];
  const speed = [0, 0];
  let lean = 0;
  let clock = 0;
  group.arms = arms;
  group.tick = (dt, moving) => {
    clock += dt;
    arms[0].rotation.z = arms[1].rotation.z = 0;
    const step = moving ? Math.sin(clock * 12) : 0;
    legs[0].rotation.x = step * 0.8;
    legs[1].rotation.x = -step * 0.8;
    arms[0].rotation.x = -step * 0.7;
    arms[1].rotation.x = step * 0.7;
    const bounce = Math.abs(step);
    torso.position.y = moving ? bounce * 0.09 : Math.sin(clock * 2) * 0.02;
    torso.scale.y = 1 + (moving ? bounce * 0.06 - 0.03 : 0);
    lean += ((moving ? 0.14 : 0) - lean) * Math.min(1, dt * 8);
    torso.rotation.x = lean;
    // A mola puxa o chapéu para o alvo, passa do ponto e volta.
    const target = [moving ? -0.3 : 0, step * 0.12];
    for (let i = 0; i < 2; i++) {
      speed[i] += ((target[i] - spring[i]) * 90 - speed[i] * 6) * dt;
      spring[i] += speed[i] * dt;
    }
    hat.forEach((h, i) => {
      h.rotation.x = spring[0] * (0.35 + i * 0.4);
      h.rotation.z = spring[1] * i * 0.5;
    });
    hem.rotation.x = Math.max(-0.12, Math.min(0.12, -spring[0] * 0.4));
  };
  return group;
}

// No menu ela embaralha: as cartas giram em volta, sobem em leque e ela dá um pulo.
export function createShow(hero, material) {
  const card = MODEL.card();
  const cards = Array.from({ length: 5 }, () => new THREE.Mesh(card, material));
  const stage = new THREE.Group();
  stage.add(...cards);
  let clock = 0;
  const ease = (k) => {
    const x = Math.max(0, Math.min(1, k));
    return x * x * (3 - 2 * x);
  };
  stage.tick = (dt) => {
    clock += dt;
    hero.tick(dt, false);
    const t = clock % 9;
    // 0 a 1: quanto do número de mágica está acontecendo.
    const magic = ease((t - 3.5) / 0.8) * (1 - ease((t - 6.6) / 0.8));
    const jump = t > 6.4 && t < 7.2 ? Math.sin(((t - 6.4) / 0.8) * Math.PI) : 0;
    const [left, right] = hero.arms;
    left.rotation.z = -magic * 2.4;
    right.rotation.z = magic * 2.4 + (1 - magic) * Math.max(0, Math.sin(clock * 1.6)) * 0.5;
    hero.position.y = jump * 0.45;
    hero.spin = ease((t - 6.4) / 0.8) * Math.PI * 2;
    cards.forEach((c, i) => {
      const a = clock * 1.1 + (i / cards.length) * Math.PI * 2;
      const spread = (i - 2) * 0.4;
      // O leque se abre na frente do manto, sem cobrir o título do jogo.
      c.position.set(
        Math.cos(a) * 1.05 * (1 - magic) + spread * magic,
        (0.8 + Math.sin(a * 2) * 0.18) * (1 - magic) + (0.55 - Math.abs(i - 2) * 0.1) * magic,
        Math.sin(a) * 1.05 * (1 - magic) + 0.9 * magic,
      );
      c.rotation.set(-0.2 * magic, (1 - magic) * -a, -spread * 0.45 * magic);
      c.scale.setScalar(0.8);
    });
  };
  return stage;
}
