import { RIGGED } from '../../src/rigs.js';
import { TYPES } from '../../src/foes.js';
import { mobPose } from '../../src/anim.js';
import { surging } from '../../src/places.js';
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
  assert.equal(stats.armor, 0.5);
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
  const base = { coins: 10, time: 60, won: false, coinBonus: 0, random: false, map: 1 };
  assert.equal(rules.runReward(base), 20);
  assert.equal(rules.runReward({ ...base, won: true }), 120);
  assert.equal(rules.runReward({ ...base, random: true }), 25);
  assert.equal(rules.runReward({ ...base, map: 2 }), 26);
});

test('com todos os arcanos escolhidos, só vêm melhorias deles', () => {
  const cards = Object.fromEntries(
    Object.keys(CARDS)
      .slice(0, rules.ARCANA_SLOTS)
      .map((id) => [id, 1]),
  );
  for (let i = 0; i < 100; i++) for (const id of rules.drawArcana(cards)) assert.ok(cards[id], id);
});

test('o infinito aperta sem teto e acaba com a cura', () => {
  assert.deepEqual(rules.infinitePressure(300), { hp: 1, damage: 1, speed: 1, healing: 1 });
  const late = rules.infinitePressure(1200);
  assert.ok(late.hp > 15 && late.damage > 5);
  assert.equal(late.healing, 0);
});

test('nenhum arcano copia as cartas em órbita da Morgana', () => {
  for (const card of Object.values(CARDS)) assert.ok(!('orbit' in card.fx(1)), card.n);
});

test('O Julgamento dá uma volta à vida por nível, nunca sem limite', () => {
  // Uma volta só; o que cresce é a vida, e o nível bônus devolve tudo.
  assert.equal(CARDS.julgamento.fx(CARDS.julgamento.max).revive, 1);
  assert.equal(CARDS.julgamento.fx(1).reviveHp, 0.25);
  assert.equal(CARDS.julgamento.fx(CARDS.julgamento.bonus).reviveHp, 1);
});

test('estão no jogo os 22 arcanos maiores, sem número repetido', () => {
  const numbers = Object.values(CARDS)
    .map((card) => card.num)
    .filter((num) => num !== 'Menor');
  assert.equal(new Set(numbers).size, 22);
  assert.equal(numbers.length, 22);
});

test('o nível bônus só aparece na carta da alma', () => {
  const cards = { julgamento: 3 };
  for (let i = 0; i < 50; i++) assert.ok(!rules.drawArcana(cards).includes('julgamento'));
  assert.equal(rules.drawArcana(cards, Math.random, true)[0], 'julgamento');
});

test('cura, multidão e defesa têm limite', () => {
  assert.equal(rules.softRegen(1.5), 1.5);
  assert.equal(rules.softRegen(8), 4);
  assert.equal(rules.swarmDamage(1), 1);
  assert.equal(rules.swarmDamage(30), 2);
});

test('o Véu só se rasga antes do último chefe', () => {
  const times = [110, 230, 360];
  assert.equal(surging(340, 2, times), true);
  assert.equal(surging(320, 2, times), false);
  assert.equal(surging(220, 1, times), false);
});

test('cada espírito tem seu jeito de andar, sem mudar de volume à toa', () => {
  assert.ok(mobPose('brute', 1, 0).y >= 0);
  assert.equal(mobPose('inveja', 1, 0).y, 0.02);
  const { sx, sy } = mobPose('ghost', 0.4, 0);
  assert.ok(Math.abs(sx * sx * sy - 1) < 0.02);
});

test('todo chefe tem o seu boneco animado', () => {
  const bosses = Object.keys(TYPES).filter((id) => TYPES[id].boss);
  assert.deepEqual([...RIGGED].sort(), bosses.sort());
});
