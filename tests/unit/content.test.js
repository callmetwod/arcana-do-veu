import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { CARDS, COMBOS, HERBS } from '../../src/data.js';
import { bathEffects, cardArt, comboHint } from '../../src/grimoire.js';
import { STEPS, isReading, nextStep } from '../../src/tutorial.js';
import { levelChanges } from '../../src/grimoire.js';
import { bathFor, xpForLevel } from '../../src/rules.js';

test('todo arcano participa de algum combo', () => {
  for (const id of Object.keys(CARDS)) {
    assert.ok(
      COMBOS.some((combo) => combo.need.includes(id)),
      `${id} não combina com nada`,
    );
  }
});

test('todo arcano tem ilustração', async () => {
  for (const id of Object.keys(CARDS)) await access(cardArt(id));
});

test('a dica do combo diz qual carta falta, ou avisa que desperta', () => {
  assert.match(comboHint({}, 'torre'), /Combina com <b>A Lua/);
  assert.match(comboHint({ lua: 1 }, 'torre'), /Desperta agora <b>Tempestade Lunar/);
});

test('o tutorial só avança quando o passo é cumprido', () => {
  assert.equal(nextStep(0, { moved: 1 }), 0);
  assert.equal(nextStep(0, { moved: 5 }), 1);
  assert.ok(isReading(STEPS.length - 1));
});

test('todo arcano explica o que muda em cada nível', () => {
  for (const [id, card] of Object.entries(CARDS)) {
    for (let level = 0; level < card.max; level++) {
      const changes = levelChanges(id, level);
      assert.ok(changes.length, id);
      for (const change of changes) {
        assert.equal(change.from === null, level === 0);
        assert.notEqual(change.from, change.to);
      }
    }
  }
});

test('cada nível pede mais experiência que o anterior', () => {
  assert.equal(xpForLevel(1), 5);
  for (let level = 2; level < 40; level++)
    assert.equal(xpForLevel(level) - xpForLevel(level - 1), 8);
});

test('o aviso de combo diferencia falta, despertar e já ativo', () => {
  assert.match(comboHint({}, 'torre'), /Combina com/);
  assert.match(comboHint({ lua: 1 }, 'torre'), /Desperta agora/);
  assert.match(comboHint({ lua: 1, torre: 1 }, 'torre'), /já ativo/);
});

test('o banho descreve cada efeito com números', () => {
  const herbs = Object.keys(HERBS);
  for (const a of herbs)
    for (const b of herbs) {
      const { now, during } = bathEffects(bathFor(a, b));
      assert.ok(now.length + during.length > 0);
      assert.ok([...now, ...during].every((text) => !/undefined|NaN/.test(text)));
    }
  assert.deepEqual(bathEffects(bathFor('guine', 'guine')).during, ['+60% de dano']);
});
