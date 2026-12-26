import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Ranking, merge, validate } from '../../server/worker.js';
import { champions } from '../../src/ranking.js';

const score = { name: 'Ana', board: 1, time: 300, kills: 200, won: true };
const site = 'https://callmetwod.github.io';

// Imita o armazenamento e o roteamento da Cloudflare.
function fakeEnv() {
  const data = new Map();
  const object = new Ranking({
    storage: { get: async (k) => data.get(k), put: async (k, v) => data.set(k, v) },
  });
  return { RANKING: { idFromName: () => 'id', get: () => object } };
}
const post = (env, body, origin = site, ip = '1') =>
  worker.fetch(
    new Request('https://x.dev/scores', {
      method: 'POST',
      headers: { Origin: origin, 'CF-Connecting-IP': ip },
      body: JSON.stringify(body),
    }),
    env,
  );

test('o servidor recusa resultados impossíveis', () => {
  assert.ok(validate(score));
  assert.equal(validate({ ...score, time: 100 }), null);
  assert.equal(validate({ ...score, kills: 999999 }), null);
  assert.equal(validate({ ...score, board: 0 }), null);
  assert.equal(validate({ ...score, name: '<>' }), null);
});

test('cada nome fica só com o melhor resultado', () => {
  let { scores } = merge([], score);
  ({ scores } = merge(scores, { ...score, name: 'ana', time: 400 }));
  assert.equal(scores.length, 1);
  assert.equal(scores[0].time, 300);
});

test('envia, lista, limita a repetição e bloqueia outra origem', async () => {
  const env = fakeEnv();
  assert.equal((await (await post(env, score)).json()).place, 1);
  assert.equal((await post(env, score)).status, 429);
  assert.equal((await post(env, score, 'https://outro.site', '2')).status, 403);
  assert.equal((await post(env, { nada: 1 }, site, '3')).status, 400);
  const list = await worker.fetch(new Request('https://x.dev/scores'), env);
  assert.equal((await list.json()).scores.length, 1);
});

test('as marcas antigas do infinito saem uma única vez', async () => {
  const night = { ...score, board: 2 };
  const old = { ...score, board: 0, won: false };
  const data = new Map([['scores', [night, old]]]);
  const object = new Ranking({
    storage: { get: async (k) => data.get(k), put: async (k, v) => data.set(k, v) },
  });
  const read = async () => (await object.fetch(new Request('https://x.dev/scores'))).json();
  assert.deepEqual((await read()).scores, [night]);
  data.set('scores', [night, old]);
  assert.equal((await read()).scores.length, 2);
});

test('cada versão tem o seu quadro e quem não informa a versão conta como 1.4', () => {
  assert.equal(validate(score).v, '1.4');
  assert.equal(validate({ ...score, v: '0.9' }), null);
  const old = { ...score, v: '1.3', time: 280 };
  const { scores, place } = merge([old], { ...score, v: '1.4' });
  assert.equal(place, 1);
  assert.equal(scores.length, 2);
});

test('as entradas TST saem uma única vez', async () => {
  const data = new Map([
    ['infinito-regras-2', true],
    ['scores', [score, { ...score, name: 'Tst' }]],
  ]);
  const object = new Ranking({
    storage: { get: async (k) => data.get(k), put: async (k, v) => data.set(k, v) },
  });
  const response = await object.fetch(new Request('https://x.dev/scores'));
  assert.deepEqual((await response.json()).scores, [score]);
});

test('o endereço de teste não envia pontos', async () => {
  assert.equal((await post(fakeEnv(), score, 'https://raw.githack.com')).status, 403);
});

test('os campeões da versão anterior são o 1º de cada quadro', () => {
  const scores = [
    { ...score, v: '1.3', time: 320 },
    { ...score, name: 'Bia', v: '1.3' },
  ];
  assert.deepEqual(champions(scores, '1.3'), [scores[1]]);
  assert.deepEqual(champions(scores, ''), []);
});
