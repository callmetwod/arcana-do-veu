// Dois aparelhos, a mesma conta: o servidor de verdade roda aqui dentro e o Google é de mentira.
import { expect, test } from '@playwright/test';
import worker, { Ranking } from '../../server/worker.js';
import { GOOGLE_CLIENT_ID } from '../../src/config.js';

const b64 = (data) => Buffer.from(data).toString('base64url');
const algorithm = {
  name: 'RSASSA-PKCS1-v1_5',
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: 'SHA-256',
};

async function fakeCloud() {
  const pair = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k' };
  const claims = { iss: 'accounts.google.com', aud: GOOGLE_CLIENT_ID, sub: '1' };
  const body = { ...claims, exp: Math.floor(Date.now() / 1000) + 600 };
  const text = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k' }))}.${b64(JSON.stringify(body))}`;
  const signature = await crypto.subtle.sign(algorithm, pair.privateKey, Buffer.from(text));
  const credential = `${text}.${b64(new Uint8Array(signature))}`;
  const data = new Map();
  const storage = {
    get: async (k) => structuredClone(data.get(k)),
    put: async (k, v) => data.set(k, structuredClone(v)),
    delete: async (k) => data.delete(k),
  };
  const object = new Ranking({ storage }, {}, async () => [jwk]);
  const env = { RANKING: { idFromName: () => 'id', get: () => object } };
  let ip = 0;
  return async function device(browser, save) {
    const context = await browser.newContext({ viewport: { width: 390, height: 760 } });
    await context.addInitScript((save) => {
      window.ARCANA_API = 'https://nuvem.test';
      if (!localStorage.getItem('arcana-veu-v1'))
        localStorage.setItem('arcana-veu-v1', JSON.stringify(save));
    }, save);
    await context.route('https://nuvem.test/**', async (route) => {
      const request = route.request();
      const headers = { ...request.headers(), origin: 'https://callmetwod.github.io' };
      headers['cf-connecting-ip'] = String(++ip);
      const response = await worker.fetch(
        new Request(request.url(), {
          method: request.method(),
          headers,
          body: request.postData() ?? undefined,
        }),
        env,
      );
      await route.fulfill({
        status: response.status,
        headers: {
          ...Object.fromEntries(response.headers),
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
        body: await response.text(),
      });
    });
    await context.route('https://accounts.google.com/gsi/client', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: `window.google={accounts:{id:{initialize(o){this.o=o},renderButton(box){
          const b=document.createElement('button');b.textContent='Google';
          b.onclick=()=>this.o.callback({credential:'${credential}'});box.append(b)}}}}`,
      }),
    );
    const page = await context.newPage();
    await page.goto('/');
    return page;
  };
}

const signIn = async (page) => {
  await page.locator('[data-a=gear]').click();
  await page.locator('[data-a=account]').click();
  await page.getByRole('button', { name: 'Google', exact: true }).click();
};
const coins = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('arcana-veu-v1')).coins);
const save = (extra) => ({ eco: 2, tutorial: true, ...extra });

test('o progresso segue a conta de um aparelho para o outro', async ({ browser }) => {
  const device = await fakeCloud();
  const phone = await device(browser, save({ coins: 70, kills: 500 }));
  // Quem já jogou vê o convite uma vez só.
  await expect(phone.getByRole('dialog')).toBeVisible();
  await phone.screenshot({ path: 'test-results/aviso.png' });
  await phone.getByRole('button', { name: 'Agora não' }).click();
  await phone.reload();
  await expect(phone.locator('[data-a=gear]')).toBeVisible();
  await expect(phone.getByRole('dialog')).toHaveCount(0);
  await signIn(phone);
  await expect(phone.getByRole('button', { name: 'Sair da conta' })).toBeVisible();

  // Aparelho novo, sem nada: recebe o progresso sem perguntar.
  const fresh = await device(browser, save({}));
  await signIn(fresh);
  await expect.poll(() => coins(fresh)).toBe(70);

  // Aparelho com outras compras: pergunta qual lado manter.
  const computer = await device(browser, save({ coins: 15, kills: 900, cloudTip: true }));
  await signIn(computer);
  await computer.getByRole('button', { name: /Da nuvem/ }).waitFor();
  await computer.getByRole('button', { name: /Da nuvem/ }).click();
  await expect.poll(() => coins(computer)).toBe(70);

  // O celular recebe os recordes que vieram do computador.
  await phone.reload();
  await expect
    .poll(() => phone.evaluate(() => JSON.parse(localStorage.getItem('arcana-veu-v1')).kills))
    .toBe(900);
});
