import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { CARDS, COMBOS } from '../../src/data.js';
import { cardArt, comboHint } from '../../src/grimoire.js';
import { STEPS, isReading, nextStep } from '../../src/tutorial.js';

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
