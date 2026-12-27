import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as data from '../../src/data.js';
import { MAPS } from '../../src/maps.js';
import { NEWS } from '../../src/news.js';
import { PETS } from '../../src/pets.js';
import { createTranslator, pickLang } from '../../src/i18n.js';
import PHRASES from '../../src/lang/phrases.js';

const known = new Set(PHRASES.map(([pt]) => pt));

test('o idioma segue a escolha, depois o navegador, e cai no inglês', () => {
  assert.equal(pickLang('es', 'pt-BR'), 'es');
  assert.equal(pickLang(null, 'pt-BR'), 'pt');
  assert.equal(pickLang(null, 'fr-FR'), 'en');
});

test('toda frase tem inglês e espanhol, com os mesmos pedaços que mudam', () => {
  const slots = (s) => (s.match(/\{\d\}/g) || []).sort().join('');
  for (const [pt, en, es] of PHRASES) {
    assert.ok(en && es, pt);
    assert.equal(slots(en), slots(pt), pt);
    assert.equal(slots(es), slots(pt), pt);
  }
});

test('nomes e descrições do conteúdo estão na tabela', () => {
  const texts = [
    ...Object.values(data.CARDS).flatMap((c) => [c.n, c.d, c.tarot]),
    ...Object.values(data.HERBS).flatMap((h) => [h.n, h.d]),
    ...data.COMBOS.flatMap((c) => [c.n, c.d]),
    ...data.ALTAR.flatMap((a) => [a.n, a.d]),
    ...Object.values(data.WEAPONS).flatMap((w) => [w.n, w.d, ...Object.values(w.extra)]),
    ...data.CHARS.flatMap((c) => [c.role, c.d, c.need?.[2]]),
    ...data.ENTITIES.flatMap((e) => [e.d, e.need?.[2]]),
    ...NEWS.flatMap((n) => [n.title, ...n.items]),
    ...PETS.flatMap((p) => [p.n, p.d]),
    ...MAPS.map((m) => m.name),
  ];
  const missing = texts.filter((s) => s && !known.has(s));
  assert.deepEqual(missing, []);
});

test('traduz frases com pedaços que mudam, listas e espaços', () => {
  const en = createTranslator('en');
  assert.equal(en('Chefe em 1:30'), 'Boss in 1:30');
  assert.equal(
    en('Combo desperto: Alvorada (O Sol + A Estrela)'),
    'Combo awakened: Daybreak (The Sun + The Star)',
  );
  assert.equal(en('Banho de Arruda e Guiné'), 'Rue and Guinea hen weed Bath');
  assert.equal(en(' Música: '), ' Music: ');
  assert.equal(en('Arruda 2'), 'Rue 2');
  assert.equal(
    en(
      'Arremessa cartas no espírito mais próximo. Equilibrada. Começa com 1 nova sorte por partida.',
    ),
    'Throws cards at the nearest spirit. Balanced. Starts with 1 reshuffle per run.',
  );
  assert.equal(createTranslator('pt')('Ajustes'), 'Ajustes');
});
