import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, PHASES, bossFor, pickMob } from '../../src/maps.js';

test('são 4 mapas com 3 fases e 12 chefes diferentes', () => {
  assert.equal(MAPS.length, 4);
  assert.equal(PHASES.length, 12);
  assert.equal(new Set(MAPS.flatMap((m) => m.bosses)).size, 12);
});

test('no infinito os chefes de todos os mapas se revezam', () => {
  assert.equal(bossFor(2, 0, false), 'collector');
  assert.equal(bossFor(1, 3, true), 'collector');
  assert.equal(bossFor(1, 12, true), 'quebranto');
});

test('inimigos novos só entram depois da hora deles', () => {
  const { mobs } = MAPS[1];
  assert.equal(pickMob(mobs, 0, 0.1), 'ghost');
  assert.equal(pickMob(mobs, 200, 0.1), 'encosto');
});
