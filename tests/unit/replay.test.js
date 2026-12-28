import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dailyFor, dayOf, giftCards, OMENS, omenRules, betterDaily } from '../../src/daily.js';
import { CARDS } from '../../src/data.js';
import { GOALS, claim, goalList, readyGoals } from '../../src/goals.js';
import { createTranslator } from '../../src/i18n.js';
import { freshSave, sanitize } from '../../src/save.js';
import { drawArcana } from '../../src/rules.js';
import { mergeDaily, validateDaily } from '../../server/worker.js';

test('o desafio é o mesmo no mesmo dia, com três cartas que existem', () => {
  assert.deepEqual(dailyFor('2026-12-28'), dailyFor('2026-12-28'));
  const days = new Set();
  for (let d = 1; d <= 28; d++) {
    const daily = dailyFor(`2027-01-${String(d).padStart(2, '0')}`);
    assert.equal(daily.omens.length, 3);
    for (const omen of daily.omens) assert.ok(CARDS[omen.card]);
    days.add(JSON.stringify(daily.omens.map((o) => o.id)) + daily.char);
  }
  assert.ok(days.size > 20);
});

test('o dia vira à meia-noite de Brasília', () => {
  assert.equal(dayOf(Date.parse('2026-12-29T02:59:00Z')), '2026-12-28');
  assert.equal(dayOf(Date.parse('2026-12-29T03:01:00Z')), '2026-12-29');
});

test('as três cartas somam as regras', () => {
  const rules = omenRules([OMENS.ajuda[0], OMENS.peso[0], OMENS.virada[1]]);
  assert.equal(rules.fx.dmg, 0.55);
  assert.equal(rules.hp, -30);
  assert.equal(rules.slots, 6);
  assert.equal(omenRules().hurt, 1);
});

test('os presentes d’O Louco são dois arcanos diferentes e iguais para todos', () => {
  const gifts = giftCards('2026-12-28', 2, { sol: 1 });
  assert.equal(new Set(gifts).size, 2);
  assert.ok(!gifts.includes('sol'));
  assert.deepEqual(gifts, giftCards('2026-12-28', 2, { sol: 1 }));
});

test('com menos vagas, o sorteio só repete o que já se tem', () => {
  const cards = { louco: 1, mago: 1, sol: 1, lua: 1, paus: 1, copas: 1 };
  for (const id of drawArcana(cards, Math.random, false, 6)) assert.ok(cards[id], id);
});

test('cada meta paga uma vez só', () => {
  const save = freshSave();
  assert.deepEqual(readyGoals(save), []);
  save.kills = 400;
  assert.equal(claim(save, 'espiritos1'), 20);
  assert.equal(claim(save, 'espiritos1'), 0);
  assert.equal(save.coins, 20);
  assert.deepEqual(sanitize(save).goals, ['espiritos1']);
  assert.equal(new Set(GOALS.map((g) => g.id)).size, GOALS.length);
  assert.match(goalList(save), /1 de 22 metas recebidas/);
});

test('metas e cartas do dia têm inglês', () => {
  const en = createTranslator('en');
  for (const goal of GOALS) {
    assert.notEqual(en(goal.d), goal.d, goal.d);
    if (goal.n !== 'Mil velas') assert.notEqual(en(goal.n), goal.n, goal.n);
  }
  for (const omen of Object.values(OMENS).flat()) assert.notEqual(en(omen.d), omen.d, omen.d);
});

test('o ranking do dia guarda o melhor de cada nome', () => {
  const now = Date.parse('2026-12-28T15:00:00Z');
  const run = { name: 'Ana', day: '2026-12-28', time: 100, kills: 50, won: false };
  assert.ok(validateDaily(run, now));
  assert.equal(validateDaily({ ...run, day: '2026-12-20' }, now), null);
  assert.equal(validateDaily({ ...run, won: true }, now), null);
  let board = mergeDaily([], run);
  board = mergeDaily(board.rows, { ...run, time: 50 });
  assert.equal(board.rows.length, 1);
  assert.equal(board.rows[0].time, 100);
  assert.ok(betterDaily({ won: true, time: 400 }, { won: false, time: 999 }));
});
