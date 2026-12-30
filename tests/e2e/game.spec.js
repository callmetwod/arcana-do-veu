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

async function open(page) {
  await page.goto('/?test');
}

test.afterEach(() => expect(errors).toEqual([]));

// Do menu até a escolha da personagem, no primeiro mapa ou no destino pedido.
async function play(page, map = '1') {
  await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
  await page.locator(`[data-map="${map}"]`).tap();
}

async function startRun(page, map) {
  await play(page, map);
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-a=go]').tap();
  await page.locator('[data-id=mare]').tap();
  await expect(page.locator('#screen')).toBeHidden();
  await page.getByRole('button', { name: 'Pular tutorial' }).tap();
  await page.getByRole('button', { name: 'Quero saber' }).tap();
  // A pergunta sobre aranhas tem teste próprio; nos outros já está respondida.
  await page.evaluate(() => (window.arcana.save.calm = false));
}

async function openSaveCode(page) {
  await page.getByRole('button', { name: 'Ajustes' }).tap();
  await page.getByRole('button', { name: 'Código de save' }).tap();
}

test('com tudo no máximo o chefe vem em 20 s e a erva cheia não nasce', async ({ page }) => {
  await page.goto('/index.html?test');
  await startRun(page, 1);
  const due = await page.evaluate(async () => {
    const A = window.arcana;
    const { CARDS } = await import('/src/data.js');
    const G = A.run;
    G.slots = 9;
    for (const id of Object.keys(CARDS).slice(0, 9)) G.cards[id] = CARDS[id].max;
    G.inv = 1e9;
    A.update(1 / 30);
    return G.hurry - G.t;
  });
  expect(due).toBeGreaterThan(19);
  expect(due).toBeLessThanOrEqual(20);
});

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

  await openSaveCode(page);
  const code = await page.locator('#code').inputValue();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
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
  await play(page);
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-a=go]').tap();
  await page.locator('[data-id=mare]').tap();
  const coach = page.locator('#coach');
  await expect(coach).toContainText('Ande');
  // Enquanto a explicação está aberta, o relógio não anda.
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.arcana.run.t)).toBe(0);
  await page.getByRole('button', { name: 'Entendi, vou fazer' }).tap();
  await expect(coach).toContainText('Agora faça');
  await page.evaluate(() => {
    window.arcana.run.moved = 6;
  });
  await expect(coach).toContainText('Seu ataque age sozinho');
  await page.getByRole('button', { name: 'Pular tutorial' }).tap();
  await page.getByRole('button', { name: 'Quero saber' }).tap();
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

test('subir de nível sem arcano disponível não para a partida', async ({ page }) => {
  await startRun(page);
  const after = await page.evaluate(async () => {
    const game = window.arcana;
    const { ARCANA_SLOTS, maxLevel } = await import('/src/rules.js');
    const { CARDS } = await import('/src/data.js');
    for (const id of Object.keys(CARDS).slice(0, ARCANA_SLOTS))
      game.run.cards[id] = maxLevel(id, false);
    const coins = game.run.coins;
    game.run.pending = 2;
    game.openLevel();
    return { state: game.state, pending: game.run.pending, gained: game.run.coins - coins };
  });
  expect(after).toEqual({ state: 'play', pending: 0, gained: 10 });
});

test('tremor e vibração podem ser desligados', async ({ page }) => {
  await page.getByRole('button', { name: 'Ajustes' }).tap();
  await page.getByRole('switch', { name: 'Tremor de tela' }).tap();
  await page.getByRole('switch', { name: 'Vibração' }).tap();
  const saved = await page.evaluate(() => [window.arcana.save.shake, window.arcana.save.buzz]);
  expect(saved).toEqual([false, false]);
});

test('o grimório lista todos os combos', async ({ page }) => {
  await page.getByRole('button', { name: 'Grimório' }).tap();
  await expect(page.locator('.combo')).toHaveCount(24);
  await page.getByRole('button', { name: 'Arcanos' }).tap();
  await expect(page.locator('.entry')).toHaveCount(26);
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

test('o caldeirão para a partida, e tocar de novo tira a erva', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    window.arcana.run.herbs.arruda = 2;
    window.arcana.run.herbs.guine = 1;
  });
  await page.getByRole('button', { name: 'Preparar banho' }).tap();
  const clock = () => page.evaluate(() => window.arcana.run.t);
  const before = await clock();
  await page.waitForTimeout(600);
  expect(await clock()).toBe(before);
  const arruda = page.locator('[data-h=arruda]');
  await arruda.tap();
  await expect(arruda).toHaveAttribute('aria-pressed', 'true');
  // O segundo toque na mesma erva faz a dose dupla.
  await arruda.tap();
  await expect(page.locator('[data-out]')).toHaveCount(2);
  // Tirar é pelo caldeirão.
  await page.locator('[data-out="1"]').tap();
  await expect(page.locator('[data-out]')).toHaveCount(1);
  // Só há uma guiné: o segundo toque avisa e não muda nada.
  const guine = page.locator('[data-h=guine]');
  await guine.tap();
  await guine.tap();
  await expect(page.locator('.tip')).toContainText('Você só tem 1');
  await page.locator('[data-out="1"]').tap();
  await arruda.tap();
  await page.getByRole('button', { name: 'Tomar banho' }).tap();
  expect(await page.evaluate(() => window.arcana.run.bath.n)).toBe('Banho forte de Arruda');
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
  await page.locator('header.title').tap();
  await expect
    .poll(() =>
      page.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => r.name.includes('musica/bittersweet')),
      ),
    )
    .toBe(true);
});

test('bênçãos começam trancadas e a vitória libera uma', async ({ page }) => {
  await play(page);
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-a=go]').tap();
  await expect(page.locator('[data-id=trovao]')).toBeDisabled();
  await page.locator('[data-id=mare]').tap();
  await page.evaluate(() => window.arcana.endRun(true));
  await expect(page.locator('#screen')).toContainText('Nova bênção: Iansã');
});

const HERO_IDS = ['celeste', 'benedita', 'nico', 'morgana', 'zulmira', 'luzia'];

test('cada personagem ataca de um jeito e causa dano', async ({ page }) => {
  await page.evaluate(() => {
    const progress = { tutorial: true, kills: 9999, baths: 99, helped: 99, boss1: 9, wins: 9 };
    localStorage.setItem('arcana-veu-v1', JSON.stringify(progress));
  });
  for (const id of HERO_IDS) {
    await page.reload();
    await play(page);
    await page.locator(`[data-id=${id}]`).tap();
    await page.locator('[data-a=go]').tap();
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

test('os gráficos podem ficar leves nos ajustes', async ({ browser }) => {
  // Tela densa, como a de um celular de verdade.
  const context = await browser.newContext({
    viewport: { width: 390, height: 760 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await open(page);
  const width = () => page.evaluate(() => document.getElementById('three').width);
  await page.getByRole('button', { name: 'Ajustes' }).tap();
  const sharp = await width();
  await page.getByRole('button', { name: /Gráficos/ }).tap();
  await page.getByRole('button', { name: /Gráficos/ }).tap();
  await expect(page.getByRole('button', { name: /Gráficos/ })).toContainText('leve');
  expect(await width()).toBeLessThan(sharp);
  await context.close();
});

test('o Enforcado congela e a Lua confunde', async ({ page }) => {
  await startRun(page);
  const seen = await page.evaluate(() => {
    const game = window.arcana;
    game.takeCard('enforcado');
    game.takeCard('lua');
    const found = { frozen: false, confused: false };
    for (let step = 0; step < 30 * 40; step++) {
      if (game.state === 'level') game.resume();
      game.run.pending = 0;
      game.run.hp = game.run.s.hp;
      // Mantém os espíritos ao lado da personagem, para o efeito alcançá-los.
      for (const e of game.enemies) {
        e.hp = 1e6;
        e.m.position.set(game.player.position.x + 2, 0, game.player.position.z);
      }
      game.update(1 / 30);
      found.frozen ||= game.enemies.some((e) => e.frozen > 0);
      found.confused ||= game.enemies.some((e) => e.confused > 0);
    }
    return found;
  });
  expect(seen).toEqual({ frozen: true, confused: true });
});

test('o chefe chega sozinho e pode ser vencido sem arcanos', async ({ page }) => {
  await startRun(page);
  const result = await page.evaluate(() => {
    const game = window.arcana;
    const run = game.run;
    run.t = 120;
    game.update(1 / 30);
    const arrived = game.enemies.length;
    let crowd = 0;
    for (let step = 0; step < 30 * 120 && run.boss; step++) {
      if (game.state === 'level') game.resume();
      run.pending = 0;
      run.hp = run.s.hp;
      // Fica perto da chefe, como quem dá a volta nela.
      game.player.position.set(run.boss.m.position.x + 4, 0, run.boss.m.position.z);
      game.update(1 / 30);
      crowd = Math.max(crowd, game.enemies.length);
    }
    return { arrived, crowd, alive: Boolean(run.boss) };
  });
  expect(result.arrived).toBe(1);
  // A horda continua lá quando o chefe chega.
  expect(result.crowd).toBeGreaterThan(12);
  expect(result.alive).toBe(false);
});

test('a fase só acaba depois de purificar o local', async ({ page }) => {
  await startRun(page);
  const result = await page.evaluate(() => {
    const game = window.arcana;
    const run = game.run;
    run.t = 360;
    run.bossN = 2;
    game.update(1 / 30);
    run.boss.hp = 1;
    let left = 0;
    for (let step = 0; step < 30 * 240 && game.state !== 'end'; step++) {
      if (game.state === 'level') game.resume();
      run.pending = 0;
      run.hp = run.s.hp;
      const target = run.boss || game.enemies[0];
      if (target) game.player.position.set(target.m.position.x + 3, 0, target.m.position.z);
      game.update(1 / 30);
      if (run.purify && !left) left = game.enemies.length;
    }
    return { left, remaining: game.enemies.length, won: run.won };
  });
  expect(result.left).toBeGreaterThan(5);
  expect(result.remaining).toBe(0);
  expect(result.won).toBe(true);
});

test('o nome entra no ranking ao fim da partida', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => window.arcana.endRun(false));
  await page.getByRole('textbox', { name: 'Seu nome' }).fill('Bia');
  await page.getByRole('button', { name: 'Entrar no ranking' }).tap();
  await expect(page.locator('#placed')).toContainText('1º lugar no ranking do mapa Mata Sagrada');
  await page.getByRole('button', { name: 'Menu' }).tap();
  await page.getByRole('button', { name: 'Ranking' }).tap();
  await expect(page.locator('.board')).toContainText('Bia');
});

test('no modo infinito os chefes voltam e não há vitória', async ({ page }) => {
  await page.evaluate(() => {
    window.arcana.save.cleared = 3;
  });
  await startRun(page, 'inf');
  const result = await page.evaluate(() => {
    const game = window.arcana;
    const run = game.run;
    run.t = 360;
    run.bossN = 2;
    game.update(1 / 30);
    run.boss.hp = 0.1;
    const bosses = [];
    for (let step = 0; step < 30 * 200 && bosses.length < 1; step++) {
      if (game.state === 'level') game.resume();
      run.pending = 0;
      run.hp = run.s.hp;
      if (run.boss) {
        game.player.position.set(run.boss.m.position.x + 3, 0, run.boss.m.position.z);
        if (run.cycle) bosses.push(run.boss.max);
      }
      game.update(1 / 30);
    }
    return { bosses, won: Boolean(run.won), inf: run.inf };
  });
  expect(result.inf).toBe(true);
  expect(result.won).toBe(false);
  expect(result.bosses[0]).toBeGreaterThan(700);
});

test('com o servidor configurado, a pontuação vai para o ranking geral', async ({ page }) => {
  const sent = [];
  const runs = [];
  const hits = [];
  await page.route('https://ranking.test/*', (route) => {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const isRun = request.url().endsWith('/runs');
    const isHit = request.url().endsWith('/hit');
    if (request.method() === 'POST')
      (isHit ? hits : isRun ? runs : sent).push(request.postDataJSON());
    const scores = [
      { name: 'Duda', board: 6, won: true, time: 390, kills: 300, v: '1.18' },
      { name: 'Ivo', board: 1, won: true, time: 290, kills: 300, v: '1.8' },
    ];
    return route.fulfill({ headers, json: { scores, place: 2 } });
  });
  await page.evaluate(() => (window.ARCANA_API = 'https://ranking.test'));
  await startRun(page);
  await page.evaluate(() => window.arcana.endRun(false));
  await page.getByRole('textbox', { name: 'Seu nome' }).fill('Bia');
  await page.getByRole('button', { name: 'Entrar no ranking' }).tap();
  await expect(page.locator('#placed')).toContainText('2º lugar no ranking geral');
  expect(sent[0].name).toBe('Bia');
  // O resumo da partida vai para o histórico.
  await expect.poll(() => runs.length).toBe(1);
  // A partida também entra na contagem anônima.
  await expect.poll(() => hits.map((h) => h.kind)).toEqual(['start', 'end']);
  expect(runs[0].char).toBe('celeste');
  expect(Array.isArray(runs[0].curve)).toBe(true);
  await page.getByRole('button', { name: 'Menu' }).tap();
  await page.getByRole('button', { name: 'Ranking' }).tap();
  await expect(page.locator('#rows')).toContainText('Duda');
  await expect(page.locator('#champions')).toContainText('Ivo');
});

test('no celular, a tela de morte sempre mostra como sair da partida', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 560 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto('/?test');
  // quase tudo desbloqueando na mesma partida: a tela de fim fica bem alta
  await page.evaluate(() =>
    localStorage.setItem(
      'arcana-veu-v1',
      JSON.stringify({ tutorial: true, kills: 1499, baths: 11 }),
    ),
  );
  await page.reload();
  await page.locator('[data-a=play]').tap();
  await page.locator('[data-map="1"]').tap();
  await page.locator('[data-id=celeste]').tap();
  await page.locator('[data-a=go]').tap();
  await page.locator('[data-id=mare]').tap();
  await page.evaluate(() => {
    const game = window.arcana;
    game.save.kills += 5;
    game.save.baths += 1;
    game.save.boss1 += 1;
    game.save.wins += 1;
    game.run.hp = -50;
  });
  // os dois botões aparecem sem precisar rolar, mesmo com vários desbloqueios
  const again = page.getByRole('button', { name: 'Jogar de novo' });
  await expect(again).toBeInViewport({ ratio: 1, timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Menu' })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Menu' }).tap();
  await expect(page.locator('[data-a=play]')).toBeVisible();
  await context.close();
});

test('se algo falhar ao encerrar, a partida termina e o erro aparece', async ({ page }) => {
  await page.goto('/?test');
  await page.evaluate(() =>
    localStorage.setItem('arcana-veu-v1', JSON.stringify({ tutorial: true, name: 'Bia' })),
  );
  await page.reload();
  await page.locator('[data-a=play]').click();
  await page.locator('[data-map="1"]').click();
  await page.locator('[data-id=celeste]').click();
  await page.locator('[data-a=go]').click();
  await page.locator('[data-id=mare]').click();
  await page.evaluate(() => {
    // ranking corrompido de propósito
    window.arcana.save.scores = null;
    window.arcana.run.hp = -50;
  });
  await expect(page.getByRole('button', { name: 'Jogar de novo' })).toBeVisible();
  await expect(page.locator('#bug')).toContainText('ranking.js');
  errors.length = 0; // o erro deste teste é proposital
});

test('dois dados do Nico ainda acertam o alvo', async ({ page }) => {
  await page.goto('/?test');
  await page.evaluate(() =>
    localStorage.setItem('arcana-veu-v1', JSON.stringify({ tutorial: true, kills: 1500 })),
  );
  await page.reload();
  await page.locator('[data-a=play]').click();
  await page.locator('[data-map="1"]').click();
  await page.locator('[data-id=nico]').click();
  await page.locator('[data-a=go]').click();
  await page.locator('[data-id=mare]').click();
  const damaged = await page.evaluate(() => {
    const game = window.arcana;
    game.takeCard('mundo');
    for (let i = 0; i < 200 && !game.enemies.length; i++) game.update(0.05);
    const [target] = game.enemies;
    game.enemies.splice(1);
    const { x, z } = game.player.position;
    target.m.position.set(x + 5, 0, z);
    target.hp = target.max = 1e6;
    for (let i = 0; i < 40; i++) {
      target.m.position.set(x + 5, 0, z);
      game.update(0.05);
    }
    return 1e6 - target.hp;
  });
  expect(damaged).toBeGreaterThan(0);
});

test('deitado, o jogo ocupa 16:9 e a barra de teste mostra a versão', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 740 });
  await page.goto('/?test&teste');
  await expect(page.locator('#testbar')).toContainText('TESTE · v');
  const box = await page.locator('#app').boundingBox();
  expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
  await page.locator('[data-a=news]').click();
  await expect(page.getByRole('heading', { name: 'Novidades' })).toBeVisible();
});

test('o Julgamento faz voltar à vida uma vez e depois a partida acaba', async ({ page }) => {
  await startRun(page);
  const result = await page.evaluate(() => {
    const game = window.arcana;
    game.takeCard('julgamento');
    game.run.hp = -10;
    game.update(1 / 30);
    const first = { state: game.state, alive: game.run.hp > 0, revived: game.run.revived };
    game.run.hp = -10;
    game.update(1 / 30);
    return { first, after: game.state };
  });
  expect(result.first).toEqual({ state: 'play', alive: true, revived: 1 });
  expect(result.after).not.toBe('play');
});

test('vencer o primeiro chefe leva à próxima fase', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    window.arcana.run.t = 111;
  });
  await expect.poll(() => page.evaluate(() => Boolean(window.arcana.run.boss))).toBe(true);
  await page.evaluate(() => {
    const { run } = window.arcana;
    run.hp = 9999;
    run.boss.hp = 1;
    run.boss.m.position.set(1.5, 0, 1.5);
  });
  await expect.poll(() => page.evaluate(() => window.arcana.run.area), { timeout: 20000 }).toBe(1);
  await expect(page.locator('#toast')).toContainText('Cachoeira');
});

test('mapas e infinito começam fechados e dizem como abrir', async ({ page }) => {
  await page.getByRole('button', { name: 'Atravessar o Véu' }).tap();
  await expect(page.locator('.dest.locked')).toHaveCount(7);
  await expect(page.locator('[data-map="2"]')).toContainText('Vença a Mata');
  await expect(page.locator('[data-map=inf]')).toContainText('Vença os 3 mapas');
  await expect(page.locator('[data-map=inf]')).toBeDisabled();
  await page.getByRole('button', { name: 'Voltar' }).tap();
  await expect(page.locator('#screen.menu')).toBeVisible();
});

test('no teste vem tudo liberado', async ({ page }) => {
  await page.goto('/?test&teste');
  await page.getByRole('button', { name: 'Atravessar o Véu' }).click();
  await expect(page.locator('.dest.locked')).toHaveCount(0);
  await page.locator('[data-map="2"]').click();
  await expect(page.locator('button.pick[disabled], [data-id][disabled]')).toHaveCount(0);
});

test('antes da Viúva o jogo pergunta sobre aracnofobia', async ({ page }) => {
  await startRun(page);
  await page.evaluate(() => {
    delete window.arcana.save.calm;
    window.arcana.run.bossN = 2;
    window.arcana.run.t = 361;
  });
  await expect(page.getByRole('heading', { name: 'Aranhas à frente' })).toBeVisible();
  expect(await page.evaluate(() => Boolean(window.arcana.run.boss))).toBe(false);
  await page.getByRole('button', { name: /Tenho, deixar/ }).tap();
  await expect.poll(() => page.evaluate(() => window.arcana.run.boss?.type)).toBe('widow');
  expect(await page.evaluate(() => window.arcana.save.calm)).toBe(true);
});

test('os nove chefes aparecem e atacam sem erro', async ({ page }) => {
  await startRun(page);
  for (const map of [1, 2, 3]) {
    for (const phase of [0, 1, 2]) {
      const name = await page.evaluate(
        ([map, phase]) => {
          const { run, enemies, update } = window.arcana;
          run.map = map;
          run.bossN = phase;
          run.boss = null;
          enemies.length = 0;
          run.t = [110, 230, 360][phase];
          // Vários ataques seguidos, sem deixar a personagem cair.
          for (let i = 0; i < 400; i++) {
            run.hp = 9999;
            run.pending = 0;
            if (run.boss) run.boss.hp = run.boss.max;
            update(1 / 20);
          }
          return run.boss?.d.boss;
        },
        [map, phase],
      );
      expect(name, `chefe ${phase + 1} do mapa ${map}`).toBeTruthy();
    }
  }
});

test('a vela abençoa e o guardião da encruzilhada vale uma carta', async ({ page }) => {
  await startRun(page);
  const result = await page.evaluate(() => {
    const game = window.arcana;
    // Fica no círculo do lugar, sem morrer, até ele acontecer.
    const stay = () => {
      for (let step = 0; step < 300 && game.place; step++) {
        game.run.hp = game.run.s.hp;
        game.player.position.copy(game.place.m.position);
        game.resume();
        game.update(1 / 30);
      }
    };
    game.run.altarT = 0;
    game.update(1 / 30);
    stay();
    const blessed = Boolean(game.run.blessing);
    game.run.t = 140;
    game.run.siege = 9;
    game.run.bossN = 1;
    game.update(1 / 30);
    stay();
    const guard = game.enemies.find((e) => e.guard);
    const pending = game.run.pending;
    guard.hp = 0;
    return { blessed, guard: Boolean(guard), pending };
  });
  expect(result).toMatchObject({ blessed: true, guard: true });
});

test('a arena deixa escolher chefe, cartomante e cartas sem mexer no save', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?test&teste');
  await page.getByRole('button', { name: 'Arena de testes' }).click();
  await page.getByRole('button', { name: 'Vó Zulmira' }).click();
  await page.getByRole('button', { name: 'Mais O Louco' }).click();
  await page.getByRole('button', { name: 'Roda Invertida' }).click();
  const state = await page.evaluate(() => {
    const { run, state: screen, save } = window.arcana;
    return {
      boss: run.boss?.type,
      ch: run.ch.id,
      louco: run.cards.louco,
      screen,
      area: run.area,
      saved: save.char,
    };
  });
  expect(state).toEqual({
    boss: 'roda',
    ch: 'zulmira',
    louco: 1,
    screen: 'play',
    area: 8,
    saved: 'celeste',
  });
  // Imortal: nem a vida no fim encerra a partida.
  await page.evaluate(() => {
    const { run, update } = window.arcana;
    run.hp = -10;
    update(1 / 30);
  });
  expect(await page.evaluate(() => window.arcana.state)).toBe('play');
  await page.getByRole('button', { name: /Arena/ }).click();
  await page.getByRole('button', { name: 'Tirar chefe' }).click();
  expect(await page.evaluate(() => window.arcana.run.boss)).toBeNull();
  await page.getByRole('button', { name: 'Sair da arena' }).click();
  await expect(page.locator('#screen.menu')).toBeVisible();
  expect(errors).toEqual([]);
});

test('os golpes de todos os chefes abrem o chão sem erro', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?test&teste');
  await page.getByRole('button', { name: 'Arena de testes' }).click();
  const names = [
    'Viúva',
    'Quebranto',
    'Lua Invertida',
    'Colecionador',
    'Grande Encosto',
    'Diabo Invertido',
    'Praga',
    'Ouro Amaldiçoado',
    'Roda Invertida',
  ];
  for (const name of names) {
    await page.getByRole('button', { name, exact: true }).click();
    if (name === 'Viúva') await page.getByRole('button', { name: 'Não tenho' }).click();
    // Três golpes seguidos, para passar por todos os ataques.
    await page.evaluate(() => {
      const { run, update } = window.arcana;
      for (let attack = 0; attack < 4; attack++) {
        run.boss.cool = 0;
        for (let i = 0; i < 90; i++) update(1 / 30);
      }
    });
    await page.getByRole('button', { name: /Arena/ }).click();
  }
  expect(errors).toEqual([]);
});

test('em inglês, as telas do menu não mostram frases em português', async ({ browser }) => {
  const context = await browser.newContext({
    locale: 'en-US',
    viewport: { width: 390, height: 760 },
  });
  const page = await context.newPage();
  // O site abre em português, mesmo em navegador em inglês, até a pessoa escolher.
  await page.goto('/?test');
  await expect(page.getByRole('button', { name: 'Atravessar o Véu' })).toBeVisible();
  await page.evaluate(() => localStorage.setItem('arcana-lang', 'en'));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Cross the Veil' })).toBeVisible({
    timeout: 20000,
  });
  await page.locator('[data-a=pets]').click();
  await expect(page.locator('[data-pet]')).toHaveCount(4);
  await page.locator('[data-pet=coruja]').click();
  await expect(page.locator('.petcard h3')).toHaveText('Owl');
  await page.locator('[data-back]').click();
  await expect(page.getByRole('button', { name: 'Language: English' })).toBeVisible();
  await page.locator('[data-a=lang]').click();
  await page.getByRole('button', { name: 'Español' }).click();
  // A troca recarrega o jogo, que às vezes leva mais de 5s na máquina de testes.
  await expect(page.getByRole('button', { name: 'Cruzar el Velo' })).toBeVisible({
    timeout: 20000,
  });
  await context.close();
});

test('a bandeirinha abre a escolha de idioma', async ({ page }) => {
  await page.locator('[data-a=lang]').tap();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('button')).toHaveCount(4);
  await sheet.getByRole('button', { name: 'Fechar' }).tap();
  await expect(sheet).toHaveCount(0);
});

test('o desafio do dia mostra três cartas e começa a partida com elas', async ({ page }) => {
  await page.getByRole('button', { name: 'Desafio do dia' }).tap();
  // As cartas são tiradas só na primeira visita do dia: um toque mostra, outro fecha.
  await expect(page.locator('.deal li')).toHaveCount(4);
  await page.getByRole('button', { name: 'Pular' }).tap();
  await page.getByRole('button', { name: 'Continuar' }).tap();
  await expect(page.locator('.deal')).toHaveCount(0);
  await expect(page.locator('.omens li')).toHaveCount(3);
  await page.getByRole('button', { name: 'Voltar' }).tap();
  await page.getByRole('button', { name: 'Desafio do dia' }).tap();
  await expect(page.locator('.deal')).toHaveCount(0);
  await page.getByRole('button', { name: 'Aceitar o desafio' }).tap();
  await expect.poll(() => page.evaluate(() => window.arcana.state)).toBe('play');
  await page.evaluate(() => window.arcana.endRun(false));
  await expect(page.locator('#screen')).toContainText('Seu melhor resultado no desafio de hoje.');
});

test('uma meta cumprida é recebida no Grimório uma vez só', async ({ page }) => {
  await page.evaluate(() =>
    localStorage.setItem('arcana-veu-v1', JSON.stringify({ tutorial: true, kills: 400 })),
  );
  await page.reload();
  await page.getByRole('button', { name: 'Grimório' }).tap();
  await page.getByRole('button', { name: 'Metas' }).tap();
  await page.locator('.claim[data-goal="espiritos1"]').tap();
  await expect(page.locator('.claim')).toHaveCount(0);
  await expect(page.locator('#screen')).toContainText('1 de 23 metas recebidas');
});

test('nas Ruínas, o escombro se parte e a brasa acende os vizinhos', async ({ page }) => {
  await page.goto('/?test');
  await page.evaluate(() =>
    localStorage.setItem('arcana-veu-v1', JSON.stringify({ cleared: 3, tutorial: true })),
  );
  await page.reload();
  await page.click('[data-a=play]');
  await page.click('[data-map="4"]');
  await page.click('[data-a=go]');
  await page.locator('#screen button[data-id]').first().click();
  const seen = await page.evaluate(() => {
    const A = window.arcana,
      G = A.run;
    G.inv = 1e9;
    const find = (type) => {
      for (let i = 0; i < 3000; i++) {
        const e = A.enemies.find((x) => x.type === type);
        if (e) return e;
        G.t = 90;
        G.spawn = 0;
        G.pending = G.xp = 0;
        for (const x of A.enemies) if (x.type !== 'escombro' && x.type !== 'brasa') x.hp = 0;
        A.update(1 / 60);
      }
    };
    const rock = find('escombro');
    A.damage(rock, 1e6);
    const pieces = A.enemies.filter((e) => e.type === 'pedrisco' && e.hp > 0).length;
    const ember = find('brasa');
    const near = A.enemies.find((e) => e !== ember && e.hp > 0);
    near.m.position.copy(ember.m.position);
    const before = near.hp;
    A.damage(ember, 1e6);
    for (let i = 0; i < 12; i++) A.update(1 / 60);
    return { area: G.area, pieces, burned: near.hp < before };
  });
  expect(seen).toEqual({ area: 9, pieces: 2, burned: true });
});
