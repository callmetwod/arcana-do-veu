import { VERSION } from '../../src/version.js';
import { createMonitor, decideLite } from '../../src/perf.js';
import { addScore, boardOf, cleanName, sanitizeScores } from '../../src/ranking.js';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { CARDS, CHARS, COMBOS, HERBS, WEAPONS } from '../../src/data.js';
import { bathEffects, cardArt, comboHint } from '../../src/grimoire.js';
import { STEPS, isReading, nextStep } from '../../src/tutorial.js';
import { levelChanges } from '../../src/grimoire.js';
import { bathFor, weaponSpec, xpForLevel } from '../../src/rules.js';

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
  assert.match(comboHint({}, 'torre'), /Combina com <b>A Lua<\/b>, que você <b>ainda não tem/);
  assert.match(comboHint({ lua: 1 }, 'torre'), /Combo disponível!.*despertar Tempestade Lunar/s);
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
  assert.match(comboHint({ lua: 1 }, 'torre'), /Combo disponível/);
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

test('cada personagem tem um ataque só seu', () => {
  const weapons = CHARS.map((c) => c.weapon);
  assert.equal(new Set(weapons).size, CHARS.length);
  for (const id of weapons) assert.ok(WEAPONS[id]);
});

test('os arcanos melhoram todos os ataques', () => {
  const stats = (extra = {}) => ({
    dmg: 0,
    rate: 0,
    count: 0,
    pierce: 0,
    range: 0,
    homing: 0,
    orbit: 0,
    orbitMul: 0,
    ...extra,
  });
  for (const id of Object.keys(WEAPONS)) {
    const base = weaponSpec(id, stats());
    assert.ok(weaponSpec(id, stats({ dmg: 1 })).damage > base.damage, id);
    assert.ok(weaponSpec(id, stats({ rate: 1 })).cooldown < base.cooldown, id);
    assert.equal(weaponSpec(id, stats({ count: 1 })).amount, base.amount + 1, id);
    for (const key of ['pierce', 'range'])
      assert.notDeepEqual(weaponSpec(id, stats({ [key]: 1 })), base, `${id} ${key}`);
    for (const card of ['louco', 'mago', 'mundo'])
      for (const change of levelChanges(card, 1, id)) assert.notEqual(change.from, change.to);
  }
});

test('o modo leve liga em aparelhos modestos, a menos que o jogador escolha', () => {
  assert.equal(decideLite('auto', 4, false), true);
  assert.equal(decideLite('auto', 8, false), false);
  assert.equal(decideLite('auto', 8, true), true);
  assert.equal(decideLite('alta', 2, true), false);
  assert.equal(decideLite('leve', 8, false), true);
});

test('o monitor só reclama quando a lentidão persiste', () => {
  const smooth = createMonitor();
  for (let i = 0; i < 600; i++) assert.equal(smooth(1 / 60), false);
  const slow = createMonitor();
  const alerts = Array.from({ length: 300 }, () => slow(1 / 25)).filter(Boolean);
  assert.equal(alerts.length, 1);
});

test('todo arcano ensina o significado no tarô', () => {
  for (const card of Object.values(CARDS)) assert.ok(card.tarot.length > 10, card.n);
});

test('o ranking separa Noites e infinito, e limpa o nome', () => {
  assert.equal(cleanName('  <img src=x> Ana  Clara Souza'), 'img srcx Ana');
  const entry = (name, board, won, time) => ({ name, board, won, time, kills: 0, v: VERSION });
  let scores = [];
  for (const e of [
    entry('lenta', 1, true, 400),
    entry('caiu', 1, false, 500),
    entry('rapida', 1, true, 300),
    entry('curta', 0, false, 100),
    entry('longa', 0, false, 900),
  ])
    scores = addScore(scores, e).scores;
  assert.deepEqual(
    boardOf(scores, 1).map((s) => s.name),
    ['rapida', 'lenta', 'caiu'],
  );
  assert.deepEqual(
    boardOf(scores, 0).map((s) => s.name),
    ['longa', 'curta'],
  );
  for (let i = 0; i < 15; i++) scores = addScore(scores, entry(`p${i}`, 2, false, i)).scores;
  assert.equal(boardOf(scores, 2).length, 10);
  assert.equal(
    sanitizeScores([
      { name: '<>', board: 1 },
      { name: 'ok', board: 99 },
    ]).length,
    0,
  );
});

test('a versão atual tem novidades escritas', async () => {
  const { NEWS } = await import('../../src/news.js');
  const { VERSION } = await import('../../src/version.js');
  assert.equal(NEWS[0].version, VERSION);
});
