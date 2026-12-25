import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CHARS, COMBOS, ENTITIES, HERBS } from '../../src/data.js';
import * as rules from '../../src/rules.js';

const char = CHARS[0];
const entity = ENTITIES[0];

test('stats partem do personagem e somam a entidade', () => {
  const stats = rules.computeStats({ char, entity });
  assert.equal(stats.hp, char.base.hp + entity.fx.hp);
  assert.equal(stats.regen, 1);
});

test('arcanos, altar e cristais acumulam', () => {
  const stats = rules.computeStats({
    char,
    entity,
    altar: { vigor: 2, poder: 1 },
    cards: { forca: 2 },
    crystals: { ametista: 1 },
  });
  assert.equal(stats.hp, char.base.hp + entity.fx.hp + 16);
  assert.ok(Math.abs(stats.dmg - (0.05 + 0.44 + 0.12)) < 1e-9);
});

test('vida mínima e armadura máxima são respeitadas', () => {
  const stats = rules.computeStats({
    char: { base: { hp: 10, armor: 0.9 } },
    entity: { fx: {} },
  });
  assert.equal(stats.hp, 30);
  assert.equal(stats.armor, 0.6);
});

test('todas as combinações de ervas geram um banho válido', () => {
  for (const a of Object.keys(HERBS)) {
    for (const b of Object.keys(HERBS)) {
      const bath = rules.bathFor(a, b);
      assert.ok(bath.n && bath.d);
      assert.deepEqual(bath, { ...rules.bathFor(b, a), n: bath.n, d: bath.d });
      assert.equal(bath.mul, a === b ? 1.7 : 1);
    }
  }
  assert.equal(rules.bathFor('guine', 'arruda').n, 'Banho de Descarrego');
});

test('o sorteio traz 3 arcanos diferentes e nunca um já no máximo', () => {
  const cards = { louco: CARDS.louco.max };
  for (let i = 0; i < 200; i++) {
    const choices = rules.drawArcana(cards);
    assert.equal(new Set(choices).size, 3);
    assert.ok(!choices.includes('louco'));
  }
});

test('combo desperta uma única vez', () => {
  const [combo] = COMBOS;
  const cards = Object.fromEntries(combo.need.map((id) => [id, 1]));
  assert.deepEqual(rules.newCombos(cards, []), [combo]);
  assert.deepEqual(rules.newCombos(cards, [combo]), []);
});

test('desbloqueio depende do progresso', () => {
  const nico = CHARS.find((c) => c.id === 'nico');
  assert.equal(rules.isUnlocked({ kills: 1499 }, nico), false);
  assert.equal(rules.isUnlocked({ kills: 1500 }, nico), true);
});

test('recompensa considera vitória, sorte e noite', () => {
  const base = { coins: 10, time: 60, won: false, coinBonus: 0, random: false, night: 1 };
  assert.equal(rules.runReward(base), 20);
  assert.equal(rules.runReward({ ...base, won: true }), 120);
  assert.equal(rules.runReward({ ...base, random: true }), 25);
  assert.equal(rules.runReward({ ...base, night: 2 }), 26);
});
