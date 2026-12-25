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
  await open(page);
});

const enter = (page) => page.getByRole('button', { name: 'Toque para começar' }).tap();
async function open(page) {
  await page.goto('/?test');
  await enter(page);
}

test.afterEach(() => expect(errors).toEqual([]));

async function startRun(page) {
  await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-id=mare]').tap();
  await expect(page.locator('#screen')).toBeHidden();
  await page.getByRole('button', { name: 'Pular tutorial' }).tap();
}

async function openSaveCode(page) {
  await page.getByRole('button', { name: 'Ajustes' }).tap();
  await page.getByRole('button', { name: 'Código de save' }).tap();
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
  await enter(page);
  expect(await page.evaluate(() => window.arcana.save.coins)).toBe(coins);

  await openSaveCode(page);
  const code = await page.locator('#code').inputValue();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await enter(page);
  await openSaveCode(page);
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

test('o tutorial avança conforme o jogador aprende', async ({ page }) => {
  await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-id=mare]').tap();
  const coach = page.locator('#coach');
  await expect(coach).toContainText('Ande');
  await page.evaluate(() => {
    window.arcana.run.moved = 6;
  });
  await expect(coach).toContainText('Seu ataque age sozinho');
  await page.getByRole('button', { name: 'Pular tutorial' }).tap();
  await expect(coach).toBeHidden();
  expect(await page.evaluate(() => window.arcana.save.tutorial)).toBe(true);
});

test('o arcano mostra com o que combina e só vale ao aceitar', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    window.arcana.run.pending = 1;
    window.arcana.openLevel();
  });
  await expect(page.locator('.reading')).toContainText('Combina com');
  const id = await page.locator('.tarot').first().getAttribute('data-id');
  await page.locator('.tarot').first().tap();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Aceitar destino' }).tap();
  expect(await page.evaluate((card) => window.arcana.run.cards[card], id)).toBe(1);
});

test('o grimório lista todos os combos', async ({ page }) => {
  await page.getByRole('button', { name: 'Grimório' }).tap();
  await expect(page.locator('.combo')).toHaveCount(9);
  await page.getByRole('button', { name: 'Arcanos' }).tap();
  await expect(page.locator('.entry')).toHaveCount(18);
});

test('a alma só é banhada ficando dentro do círculo', async ({ page }) => {
  await startRun(page);
  const result = await page.evaluate(() => {
    const game = window.arcana;
    game.spawnSoul();
    game.run.herbs[game.soul.want] = 1;
    const stay = (seconds) => {
      for (let step = 0; step < seconds * 30 && game.soul; step++) {
        game.run.hp = game.run.s.hp;
        game.player.position.copy(game.soul.m.position);
        game.update(1 / 30);
      }
    };
    stay(2);
    const halfway = game.run.helped;
    stay(2.5);
    return { halfway, helped: game.run.helped, soul: Boolean(game.soul) };
  });
  expect(result).toEqual({ halfway: 0, helped: 1, soul: false });
});

test('depois de um banho, o próximo precisa esperar', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    const game = window.arcana;
    game.run.herbs.arruda = 2;
    game.run.herbs.guine = 2;
    game.takeBath('arruda', 'guine');
  });
  await expect(page.getByRole('button', { name: /Novo banho em/ })).toBeDisabled();
});

test('a vitória e a derrota têm telas diferentes', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => window.arcana.endRun(true));
  await expect(page.getByRole('heading', { name: 'Vitória!' })).toBeVisible();
  await expect(page.locator('#fx span:visible')).toHaveCount(0);
});

test('a música começa no primeiro toque', async ({ page }) => {
  await expect
    .poll(() =>
      page.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => r.name.includes('musica/menu-')),
      ),
    )
    .toBe(true);
});

test('bênçãos começam trancadas e a vitória libera uma', async ({ page }) => {
  await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
  await page.locator('[data-id=celeste]').tap();
  await expect(page.locator('[data-id=trovao]')).toBeDisabled();
  await page.locator('[data-id=mare]').tap();
  await page.evaluate(() => window.arcana.endRun(true));
  await expect(page.locator('#screen')).toContainText('Nova bênção: Xangô');
});

const HERO_IDS = ['celeste', 'benedita', 'nico', 'morgana', 'zulmira'];

test('cada personagem ataca de um jeito e causa dano', async ({ page }) => {
  await page.evaluate(() => {
    const progress = { tutorial: true, kills: 9999, baths: 99, helped: 99, boss1: 9, wins: 9 };
    localStorage.setItem('arcana-veu-v1', JSON.stringify(progress));
  });
  for (const id of HERO_IDS) {
    await page.reload();
    await enter(page);
    await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
    await page.locator(`[data-id=${id}]`).tap();
    await page.locator('[data-id=mare]').tap();
    const kills = await page.evaluate(() => {
      const game = window.arcana;
      for (let step = 0; step < 30 * 25 && game.state !== 'end'; step++) {
        if (game.state === 'level') game.resume();
        game.run.pending = 0;
        game.run.hp = game.run.s.hp;
        game.update(1 / 30);
        game.updateFx(1 / 30);
      }
      return game.run.kills;
    });
    expect(kills, id).toBeGreaterThan(3);
  }
});
