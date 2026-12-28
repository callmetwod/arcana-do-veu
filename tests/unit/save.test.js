import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportCode,
  freshSave,
  importCode,
  loadSave,
  sanitize,
  storeSave,
  openMaps,
  infiniteOpen,
} from '../../src/save.js';

const memory = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};

test('salva e carrega o progresso', () => {
  const storage = memory();
  const save = { ...freshSave(), coins: 42, altar: { vigor: 2 } };
  assert.equal(storeSave(storage, save), true);
  assert.deepEqual(loadSave(storage), save);
});

test('armazenamento ausente ou corrompido não quebra o jogo', () => {
  assert.deepEqual(loadSave(null), freshSave());
  assert.deepEqual(loadSave({ getItem: () => '{quebrado' }), freshSave());
  assert.equal(storeSave(null, freshSave()), false);
});

test('valores inválidos são corrigidos', () => {
  const save = sanitize({
    eco: 2,
    coins: '<img>',
    kills: -5,
    map: 99,
    cleared: 99,
    char: 'ninguem',
    altar: { vigor: 1000, outro: 3 },
  });
  assert.equal(save.coins, 0);
  assert.equal(save.kills, 0);
  assert.equal(save.map, 5);
  assert.equal(save.char, 'celeste');
  assert.deepEqual(save.altar, { vigor: 5 });
});

test('código de save vai e volta, e recusa código alterado', () => {
  const save = { ...freshSave(), coins: 7, wins: 1 };
  const code = exportCode(save);
  assert.deepEqual(importCode(`  ${code}\n`), save);
  assert.equal(importCode(code.slice(0, -1)), null);
  assert.equal(importCode('qualquer coisa'), null);
});

test('os mapas abertos antes recomeçam, sem perder o resto', () => {
  const old = { eco: 2, coins: 50, wins: 4, maxMap: 3, maxNight: 5, map: 3, infinite: true };
  const save = sanitize(old);
  assert.equal(save.coins, 50);
  assert.equal(save.wins, 4);
  assert.equal(openMaps(save), 1);
  assert.equal(save.map, 1);
  assert.equal(save.infinite, false);
});

test('cada mapa abre ao vencer o anterior e o infinito só depois de todos', () => {
  assert.equal(openMaps(sanitize({ cleared: 1 })), 2);
  assert.equal(infiniteOpen(sanitize({ cleared: 2 })), false);
  assert.equal(sanitize({ cleared: 3, infinite: true }).infinite, true);
});
