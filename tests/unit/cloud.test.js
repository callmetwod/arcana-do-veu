import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Ranking } from '../../server/worker.js';
import { verifyGoogle } from '../../server/auth.js';
import { GOOGLE_CLIENT_ID } from '../../src/config.js';
import { freshSave } from '../../src/save.js';
import { adopt, combine, decide, print } from '../../src/sync.js';
import { PREVIOUS } from '../../src/version.js';

const site = 'https://callmetwod.github.io';
const b64 = (data) => Buffer.from(data).toString('base64url');
const algorithm = {
  name: 'RSASSA-PKCS1-v1_5',
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: 'SHA-256',
};
// Faz o papel do Google: um par de chaves e tokens assinados com ele.
const pair = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']);
const keys = async () => [{ ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k' }];
async function token(claims = {}) {
  const body = {
    iss: 'https://accounts.google.com',
    aud: GOOGLE_CLIENT_ID,
    sub: '123',
    exp: Math.floor(Date.now() / 1000) + 600,
    ...claims,
  };
  const text = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k' }))}.${b64(JSON.stringify(body))}`;
  const signature = await crypto.subtle.sign(algorithm, pair.privateKey, Buffer.from(text));
  return `${text}.${b64(new Uint8Array(signature))}`;
}

function server() {
  const data = new Map();
  const storage = {
    get: async (k) => structuredClone(data.get(k)),
    put: async (k, v) => data.set(k, structuredClone(v)),
    delete: async (k) => data.delete(k),
  };
  const object = new Ranking({ storage }, {}, keys);
  const env = { RANKING: { idFromName: () => 'id', get: () => object } };
  let ip = 0;
  const call = async (path, { method = 'GET', body, session, origin = site } = {}) => {
    const response = await worker.fetch(
      new Request(`https://x.dev/${path}`, {
        method,
        headers: {
          Origin: origin,
          'CF-Connecting-IP': String(++ip),
          ...(session && { Authorization: `Bearer ${session}` }),
        },
        body: body && JSON.stringify(body),
      }),
      env,
    );
    return { status: response.status, ...(await response.json().catch(() => ({}))) };
  };
  return { call, data };
}
const login = async (call, origin) =>
  (await call('login', { method: 'POST', body: { credential: await token() }, origin })).session;

test('só aceita token do Google, para este jogo e dentro do prazo', async () => {
  assert.equal(await verifyGoogle(await token(), GOOGLE_CLIENT_ID, keys), '123');
  for (const bad of [{ aud: 'outro' }, { iss: 'https://mal.example' }, { exp: 1 }])
    assert.equal(await verifyGoogle(await token(bad), GOOGLE_CLIENT_ID, keys), null);
  const forged = (await token()).split('.');
  forged[1] = b64(JSON.stringify({ sub: '999' }));
  assert.equal(await verifyGoogle(forged.join('.'), GOOGLE_CLIENT_ID, keys), null);
  assert.equal(await verifyGoogle('lixo', GOOGLE_CLIENT_ID, keys), null);
});

test('guarda o save por conta, recusa gravar por cima e apaga tudo', async () => {
  const { call, data } = server();
  assert.equal((await call('save')).status, 401);
  const session = await login(call);
  assert.equal((await call('save', { session })).rev, 0);
  const put = (rev, coins) =>
    call('save', { method: 'PUT', session, body: { rev, data: { coins } } });
  assert.equal((await put(0, 5)).rev, 1);
  assert.equal((await put(0, 9)).status, 409);
  assert.deepEqual((await call('save', { session })).data, { coins: 5 });
  // Sessão do endereço de teste não toca o save de verdade, nem fingindo ser o site.
  const testing = await login(call, 'https://raw.githack.com');
  assert.equal((await call('save', { session: testing })).rev, 0);
  await call('save', { method: 'DELETE', session: testing });
  assert.equal((await call('save', { session })).rev, 1);
  assert.equal((await call('save', { session, origin: 'https://outro.site' })).status, 403);
  // Nada que identifique a pessoa fica guardado.
  assert.ok(![...data.keys()].some((k) => k.includes('123456')));
  await call('save', { method: 'DELETE', session });
  assert.equal(data.size, 0);
});

test('só quem enviou logado ganha o selo, e o selo não vem do navegador', async () => {
  const { call } = server();
  const score = { board: 1, time: 300, kills: 200, won: true, v: PREVIOUS };
  await call('scores', { method: 'POST', body: { ...score, name: 'Ana', g: true } });
  const session = await login(call);
  await call('scores', { method: 'POST', session, body: { ...score, name: 'Bia' } });
  const { scores } = await call('scores');
  assert.equal(scores.find((s) => s.name === 'Ana').g, undefined);
  assert.equal(scores.find((s) => s.name === 'Bia').g, true);
});

const save = (extra) => ({ ...freshSave(), ...extra });

test('a sincronização só pergunta quando as compras dos dois lados divergem', () => {
  const a = save({ coins: 10, kills: 50 });
  const b = save({ coins: 90, kills: 80 });
  assert.equal(decide(a, null, undefined), 'push');
  assert.equal(decide(a, { ...a, music: false }, undefined), 'same');
  assert.equal(decide(a, b, print(a)), 'pull');
  assert.equal(decide(a, b, print(b)), 'push');
  assert.equal(decide(save(), b, undefined), 'pull');
  assert.equal(decide(a, b, undefined), 'ask');
  assert.equal(decide(a, save({ coins: 10, kills: 99 }), undefined), 'merge');
});

test('juntar soma desbloqueios e não duplica moedas nem compras', () => {
  const mine = save({ coins: 500, kills: 10, cleared: 1, pets: {}, music: false });
  const theirs = save({ coins: 20, kills: 900, cleared: 3, pets: { gato: 2 } });
  const cloud = combine(mine, theirs, 'cloud');
  assert.equal(cloud.coins, 20);
  assert.deepEqual(cloud.pets, { gato: 2 });
  assert.equal(cloud.kills, 900);
  assert.equal(cloud.cleared, 3);
  assert.equal(cloud.music, false);
  const local = combine(mine, theirs, 'local');
  assert.equal(local.coins, 500);
  assert.deepEqual(local.pets, {});
  assert.equal(adopt(mine, theirs).music, false);
});
