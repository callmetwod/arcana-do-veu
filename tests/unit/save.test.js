import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportCode,
  freshSave,
  importCode,
  loadSave,
  sanitize,
  storeSave,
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
    coins: '<img>',
    kills: -5,
    map: 99,
    maxMap: 99,
    char: 'ninguem',
    altar: { vigor: 1000, outro: 3 },
  });
  assert.equal(save.coins, 0);
  assert.equal(save.kills, 0);
  assert.equal(save.map, 3);
  // Noites abertas no save antigo viram mapas abertos.
  assert.equal(sanitize({ maxNight: 5 }).maxMap, 3);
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
