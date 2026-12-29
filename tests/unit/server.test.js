import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Ranking, merge, tally, validate } from '../../server/worker.js';
import { champions } from '../../src/ranking.js';
import { PREVIOUS, VERSION } from '../../src/version.js';

const score = {
  name: 'Ana',
  board: 1,
  time: 300,
  kills: 200,
  won: true,
  v: PREVIOUS,
};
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

test('o servidor aceita vitória adiantada e horda cheia dos mapas novos', () => {
  assert.ok(validate({ ...score, board: 12, time: 290, kills: 4000, v: VERSION }));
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
  // Sem versão é 1.4, que já saiu do ranking.
  assert.equal(validate({ ...score, v: undefined }), null);
  assert.equal(validate({ ...score, v: VERSION }).v, VERSION);
  const old = { ...score, v: PREVIOUS, time: 280 };
  const { scores, place } = merge([old], { ...score, v: VERSION });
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

test('o histórico guarda a partida, marca as de teste e recusa o que não existe', async () => {
  const env = fakeEnv();
  const run = {
    v: '1.6',
    won: false,
    map: 2,
    time: 371,
    level: 21,
    bosses: 3,
    kills: 900,
    baths: 4,
    souls: 2,
    revived: 1,
    crystals: 3,
    char: 'celeste',
    ent: 'mare',
    cards: { julgamento: 4, forca: 5 },
  };
  const send = (body, ip, origin = site) =>
    worker.fetch(
      new Request('https://x.dev/runs', {
        method: 'POST',
        headers: { Origin: origin, 'CF-Connecting-IP': ip },
        body: JSON.stringify(body),
      }),
      env,
    );
  assert.equal((await send({ ...run, name: 'Ana' }, '1')).status, 200);
  assert.equal((await send({ ...run, cards: { forca: 9 } }, '2')).status, 400);
  const { runs } = await (await worker.fetch(new Request('https://x.dev/runs'), env)).json();
  assert.equal(runs.length, 1);
  assert.deepEqual(runs[0].cards, run.cards);
  assert.equal(runs[0].name, 'Ana');
  assert.equal(runs[0].test, false);
  assert.equal((await send(run, '3', 'https://raw.githack.com')).status, 200);
  assert.equal((await send(run, '4', 'https://outro.site')).status, 403);
  const after = await (await worker.fetch(new Request('https://x.dev/runs'), env)).json();
  assert.equal(after.runs[1].test, true);
});

test('conta visitas e partidas por dia, separando o teste do site', async () => {
  const env = fakeEnv();
  const hit = (body, origin = site, ip = '1') =>
    worker.fetch(
      new Request('https://x.dev/hit', {
        method: 'POST',
        headers: { Origin: origin, 'CF-Connecting-IP': ip },
        body: JSON.stringify(body),
      }),
      env,
    );
  await hit({ kind: 'visit', first: true });
  await hit({ kind: 'start' });
  await hit({ kind: 'end', won: true });
  await hit({ kind: 'visit' }, 'https://raw.githack.com', '2');
  assert.equal((await hit({ kind: 'visit' })).status, 429);
  assert.equal((await hit({ kind: 'outro' }, site, '3')).status, 400);
  assert.equal((await hit({ kind: 'visit' }, 'https://outro.site', '4')).status, 403);
  const response = await worker.fetch(new Request('https://x.dev/stats'), env);
  const [day] = Object.values((await response.json()).days);
  assert.deepEqual(day.site, { visits: 1, people: 1, starts: 1, ends: 1, wins: 1 });
  assert.deepEqual(day.test, { visits: 1, people: 0, starts: 0, ends: 0, wins: 0 });
});

test('a contagem guarda só os últimos 400 dias', () => {
  let stats = {};
  for (let i = 0; i < 405; i++)
    stats = tally(stats, { kind: 'start' }, new Date(i * 864e5).toISOString().slice(0, 10), 'site');
  assert.equal(Object.keys(stats).length, 400);
});
