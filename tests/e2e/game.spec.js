import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  // Usa o Three.js instalado, para o teste não depender de CDN.
  const three = await readFile('node_modules/three/build/three.module.js', 'utf8');
  await page.route('**/three.module.js', (route) =>
    route.fulfill({ body: three, contentType: 'text/javascript' }),
  );
  await page.goto('/?test');
});

test.afterEach(() => expect(errors).toEqual([]));

async function startRun(page) {
  await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-id=mare]').tap();
  await expect(page.locator('#screen')).toBeHidden();
}

test('menu, partida, arrastar para andar e pausa', async ({ page }) => {
  await startRun(page);
  const before = await page.evaluate(() => window.arcana.player.position.x);
  await page.mouse.move(200, 560);
  await page.mouse.down();
  await page.mouse.move(260, 560);
  await page.waitForTimeout(800);
  await page.mouse.up();
  const after = await page.evaluate(() => window.arcana.player.position.x);
  expect(after).toBeGreaterThan(before + 1);

  await page.locator('#pause').tap();
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
});

test('preparar um banho gasta duas ervas', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    window.arcana.run.herbs.arruda = 1;
    window.arcana.run.herbs.guine = 1;
  });
  await page.getByRole('button', { name: 'Preparar banho' }).tap();
  await page.locator('[data-h=arruda]').tap();
  await page.locator('[data-h=guine]').tap();
  await page.getByRole('button', { name: 'Tomar banho' }).tap();
  const bath = await page.evaluate(() => window.arcana.run.bath?.n);
  expect(bath).toBe('Banho de Descarrego');
});

test('cinco minutos e meio de simulação sem erros', async ({ page }) => {
  await startRun(page);
  const result = await page.evaluate(() => {
    const game = window.arcana;
    for (let step = 0; step < 30 * 330 && game.state !== 'end'; step++) {
      if (game.state === 'level') game.resume(); // pula a escolha de arcano
      if (game.state !== 'play') break;
      game.run.hp = game.run.s.hp; // imortal, para chegar aos dois chefes
      game.stick.x = Math.cos(step / 70);
      game.stick.y = Math.sin(step / 70);
      game.run.pending = 0;
      game.update(1 / 30);
      game.updateFx(1 / 30);
    }
    return { kills: game.run.kills, bosses: game.run.bossN, time: game.run.t };
  });
  expect(result.kills).toBeGreaterThan(50);
  expect(result.time).toBeGreaterThan(120);
  expect(result.bosses).toBeGreaterThanOrEqual(1);
});

test('o progresso sobrevive a recarregar e viaja por código', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    window.arcana.run.coins = 50;
    window.arcana.endRun(false);
  });
  const coins = await page.evaluate(() => window.arcana.save.coins);
  expect(coins).toBeGreaterThanOrEqual(50);

  await page.reload();
  expect(await page.evaluate(() => window.arcana.save.coins)).toBe(coins);

  await page.getByRole('button', { name: 'Código de save' }).tap();
  const code = await page.locator('#code').inputValue();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Código de save' }).tap();
  await page.locator('#code').fill(code);
  await page.getByRole('button', { name: 'Carregar o código colado' }).tap();
  await expect(page.locator('#msg')).toHaveText('Progresso carregado!');
  expect(await page.evaluate(() => window.arcana.save.coins)).toBe(coins);
});

test('sem WebGL, mostra um aviso em vez de tela preta', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: /sem gráficos 3D/ })).toBeVisible();
  errors.length = 0; // o Three.js também registra a falha, e isso é esperado
});
