import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LORE, wantsLore } from '../../src/lore.js';
import PHRASES from '../../src/lang/phrases.js';

const known = new Set(PHRASES.map(([pt]) => pt));

test('cada carta de chefe existe e está traduzida', () => {
  for (const [boss, { card, pages }] of Object.entries(LORE)) {
    assert.ok(existsSync(`assets/arcanos/${card}.webp`), boss);
    for (const page of pages)
      for (const text of [page.title, page.text, ...(page.parts ?? []).flat()].filter(Boolean))
        assert.ok(known.has(text), `sem tradução: ${text}`);
  }
});

test('a carta aparece uma vez, a não ser que peçam para parar ou seja o teste', () => {
  const save = { lore: [], loreOff: false };
  assert.equal(wantsLore(save, 'lua'), true);
  assert.equal(wantsLore({ ...save, lore: ['lua'] }, 'lua'), false);
  assert.equal(wantsLore({ ...save, lore: ['lua'] }, 'lua', true), true);
  assert.equal(wantsLore({ ...save, loreOff: true }, 'lua', true), false);
  assert.equal(wantsLore(save, 'guirlanda'), false);
});
