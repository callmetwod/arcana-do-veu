import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PETS, PET_MAX, petPower, petPrice } from '../../src/pets.js';
import { convertCoins, freshSave, sanitize } from '../../src/save.js';

test('cada mascote tem três níveis, cada um melhor que o anterior', () => {
  for (const p of PETS) {
    assert.equal(p.power.length, PET_MAX);
    assert.equal(petPrice(p, 0), p.cost);
    assert.equal(petPrice(p, 1), 800);
    assert.equal(petPrice(p, 2), 1600);
    assert.equal(petPrice(p, 3), null);
  }
  assert.ok(petPower('gato', 3) < petPower('gato', 1));
  assert.ok(petPower('corvo', 3) > petPower('corvo', 1));
});

test('save antigo tem as moedas convertidas e o Altar recomeça, uma vez só', () => {
  // 900 guardadas + 90 gastas em Vigor nível 2 = 990, um terço = 330.
  const old = sanitize({ coins: 900, altar: { vigor: 2 } });
  assert.equal(old.coins, 330);
  assert.deepEqual(old.altar, {});
  assert.deepEqual(sanitize(old), old);
  assert.equal(convertCoins(1e6), 1200);
});

test('mascote só vai junto se foi desbloqueado', () => {
  const save = { ...freshSave(), pets: { gato: 9 }, pet: 'gato' };
  assert.equal(sanitize(save).pets.gato, PET_MAX);
  assert.equal(sanitize(save).pet, 'gato');
  assert.equal(sanitize({ ...save, pet: 'corvo' }).pet, '');
});
