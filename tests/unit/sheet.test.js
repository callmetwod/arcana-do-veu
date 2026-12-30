import test from 'node:test';
import assert from 'node:assert/strict';
import { sheet } from '../../src/sheet.js';
import { computeStats } from '../../src/rules.js';
import { CHARS, ENTITIES } from '../../src/data.js';
import { freshSave, sanitize } from '../../src/save.js';

test('a ficha da pausa mostra os números de cada personagem', () => {
  for (const char of CHARS) {
    const s = computeStats({ char, entity: ENTITIES[0] });
    const rows = Object.fromEntries(sheet(s, char.weapon, { hp: 10 }));
    assert.equal(rows.Vida, `10 / ${s.hp}`);
    assert.ok(rows['Projéteis por vez']);
    assert.ok(!Object.values(rows).join().includes('NaN'));
  }
});

test('o volume fica entre 0 e 200 e começa em 100', () => {
  assert.equal(freshSave().musicVol, 100);
  assert.equal(sanitize({ musicVol: 999, sfxVol: -5 }).musicVol, 200);
  assert.equal(sanitize({ musicVol: 999, sfxVol: -5 }).sfxVol, 0);
});
