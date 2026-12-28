import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, PHASES, bossFor, pickMob } from '../../src/maps.js';

test('são 5 mapas com 3 fases e 15 chefes diferentes', () => {
  assert.equal(MAPS.length, 5);
  assert.equal(PHASES.length, 15);
  assert.equal(new Set(MAPS.flatMap((m) => m.bosses)).size, 15);
});

test('no infinito os chefes de todos os mapas se revezam', () => {
  assert.equal(bossFor(2, 0, false), 'collector');
  assert.equal(bossFor(1, 3, true), 'collector');
  assert.equal(bossFor(1, 15, true), 'quebranto');
});

test('inimigos novos só entram depois da hora deles', () => {
  const { mobs } = MAPS[1];
  assert.equal(pickMob(mobs, 0, 0.1), 'ghost');
  assert.equal(pickMob(mobs, 200, 0.1), 'encosto');
});
