import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARS } from '../../src/data.js';
import { nextAim } from '../../src/nudge.js';
import { freshSave, sanitize } from '../../src/save.js';
import { SKINS, countRun, dressed, openSkins, wornSkin } from '../../src/skins.js';
import { createTranslator } from '../../src/i18n.js';

test('toda cartomante tem as três skins, com cores próprias', () => {
  for (const ch of CHARS)
    for (const skin of SKINS) {
      const look = dressed(ch, skin.id);
      assert.equal(look.key, `${ch.id}~${skin.id}`);
      assert.equal(look.weapon, ch.weapon);
      assert.ok(look.robe !== ch.robe || look.hat !== ch.hat, look.key);
    }
});

test('partida curta não conta, e a skin abre ao cumprir o desafio', () => {
  const save = freshSave();
  countRun(save, 'nico', { time: 30, kills: 10, infinite: false });
  assert.deepEqual(save.hero.nico, { runs: 0, kills: 10, inf: 0 });
  save.skin.nico = 'lua';
  assert.equal(wornSkin(save, 'nico'), '');
  for (let i = 0; i < 15; i++) countRun(save, 'nico', { time: 90, kills: 1, infinite: false });
  assert.equal(wornSkin(save, 'nico'), 'lua');
  assert.deepEqual(openSkins(save), ['nico~lua']);
  assert.deepEqual(sanitize(save).hero.nico, save.hero.nico);
  assert.equal(sanitize(save).skin.nico, 'lua');
});

test('o próximo objetivo é o mais adiantado, e aparece traduzido', () => {
  const save = freshSave();
  assert.equal(nextAim(save, CHARS[0]), null);
  save.hero.celeste = { runs: 14, kills: 0, inf: 0 };
  const aim = nextAim(save, CHARS[0]);
  assert.equal(aim.skin, 'lua');
  assert.equal(aim.near, true);
  const en = createTranslator('en');
  assert.equal(en(aim.task), 'Play 15 runs as Celeste');
  assert.equal(en(aim.left), '1 run to go');
});
