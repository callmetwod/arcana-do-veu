import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, PHASES, bossFor, pickMob } from '../../src/maps.js';

test('são 7 mapas com 3 fases e 21 chefes diferentes', () => {
  assert.equal(MAPS.length, 7);
  assert.equal(PHASES.length, 21);
  assert.equal(new Set(MAPS.flatMap((m) => m.bosses)).size, 21);
});

test('no infinito os chefes de todos os mapas se revezam', () => {
  assert.equal(bossFor(2, 0, false), 'collector');
  assert.equal(bossFor(1, 3, true), 'collector');
  assert.equal(bossFor(1, 21, true), 'quebranto');
});

test('inimigos novos só entram depois da hora deles', () => {
  const { mobs } = MAPS[1];
  assert.equal(pickMob(mobs, 0, 0.05, MAPS[1].base), 'caveira');
  assert.equal(pickMob(mobs, 200, 0.05, MAPS[1].base), 'encosto');
});

test('nenhum espírito comum se repete de um mapa para o outro', () => {
  const all = MAPS.flatMap((m) => [...new Set([m.base, m.heavy, ...m.mobs.map(([id]) => id)])]);
  assert.equal(new Set(all).size, all.length);
});
