import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOLLOW, createFollower } from '../../src/follow.js';

const run = (follower, pet, player, frames, move = () => {}) => {
  let out;
  for (let i = 0; i < frames; i++) {
    move(player);
    out = follower.step(pet, player, 1 / 60);
  }
  return out;
};
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('o mascote não anda junto com um passo curto da personagem', () => {
  const pet = { x: -1.6, z: 0 };
  const out = run(createFollower(), pet, { x: 0, z: 0 }, 30, (p) => (p.x += 0.01));
  assert.equal(out.moving, false);
  assert.deepEqual(pet, { x: -1.6, z: 0 });
});

test('vai atrás quando ela se afasta e para a um passo de distância', () => {
  const follower = createFollower(),
    pet = { x: -1.6, z: 0 },
    player = { x: 0, z: 0 };
  run(follower, pet, player, 120, (p) => (p.x += 0.08));
  assert.ok(gap(pet, player) < 4);
  const out = run(follower, pet, player, 240);
  assert.equal(out.moving, false);
  assert.ok(gap(pet, player) > 0.6 && gap(pet, player) <= FOLLOW.start);
});

test('parada a personagem, ele vem descansar ao lado, à vista', () => {
  const pet = { x: 0, z: -1.6 },
    player = { x: 0, z: 0 };
  const out = run(createFollower(), pet, player, 240);
  assert.equal(out.moving, false);
  assert.ok(Math.abs(pet.x) > 1 && pet.z > 0);
});

test('se ficar muito para trás, reaparece perto', () => {
  const pet = { x: 0, z: 0 };
  createFollower().step(pet, { x: 20, z: 0 }, 1 / 60);
  assert.ok(gap(pet, { x: 20, z: 0 }) < FOLLOW.stop);
});

test('andando devagar não fica parando e voltando', () => {
  const f = createFollower(),
    pos = { x: 0, z: 0 },
    player = { x: 1.3, z: 0 };
  let last = false,
    changes = 0;
  for (let i = 0; i < 600; i++) {
    player.x += 1.5 / 60;
    const { moving } = f.step(pos, player, 1 / 60);
    if (moving !== last) changes++;
    last = moving;
  }
  assert.ok(changes <= 3, `mudou ${changes} vezes`);
});

test('não entra na personagem', () => {
  const f = createFollower(),
    pos = { x: 0.2, z: 0 },
    player = { x: 0, z: 0 };
  for (let i = 0; i < 120; i++) f.step(pos, player, 1 / 60);
  assert.ok(Math.hypot(pos.x, pos.z) >= 1.05);
});

test('o corpo não treme de um lado para o outro', () => {
  const paths = [
    (p) => (p.x += 4.3 / 60),
    (p, t) => {
      p.x += (Math.cos(t * 1.5) * 4.3) / 60;
      p.z += (Math.sin(t * 1.5) * 4.3) / 60;
    },
    (p) => (p.x += 1.5 / 60),
  ];
  for (const walk of paths) {
    const f = createFollower(),
      pos = { x: 1.3, z: 0.5 },
      player = { x: 0, z: 0 };
    let last,
      before = 0,
      flips = 0;
    for (let i = 0; i < 1200; i++) {
      walk(player, i / 60);
      const { heading } = f.step(pos, player, 1 / 60);
      if (heading === undefined) continue;
      const turn = last === undefined ? 0 : Math.sin(heading - last);
      if (turn * before < 0 && Math.abs(turn) > 0.1) flips++;
      before = turn;
      last = heading;
    }
    assert.ok(flips <= 4, `virou de repente ${flips} vezes`);
  }
});
