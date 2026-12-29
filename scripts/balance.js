// Mede a dificuldade: um jogador automático simples joga várias partidas.
// Uso: npm start em outro terminal e depois
// node scripts/balance.js [partidas] [armas|experiente|todos] [mapa]
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const RUNS = Number(process.argv[2]) || 30;
const MAP = Number(process.argv[4]) || 1;
const PROFILES = [
  { name: 'iniciante', altar: {}, skill: 0.5 },
  { name: 'experiente', altar: {}, skill: 1 },
  { name: 'experiente com altar', altar: { vigor: 5, poder: 5, ima: 3, sorte: 3 }, skill: 1 },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
const three = await readFile('node_modules/three/build/three.module.js', 'utf8');
await page.route('**/three.module.js', (route) =>
  route.fulfill({ body: three, contentType: 'text/javascript' }),
);

async function play({ altar, skill, char = 'celeste' }) {
  await page.goto(`http://localhost:${process.env.PORT || 4173}/?test`);
  await page.evaluate(
    (levels) => {
      localStorage.setItem(
        'arcana-veu-v1',
        JSON.stringify({
          cleared: levels.map - 1,
          ...levels,
          tutorial: true,
          calm: false,
          mute: true,
          music: false,
          // Libera todo mundo, para medir cada ataque.
          kills: 9999,
          baths: 99,
          helped: 99,
          boss1: 9,
          wins: 9,
        }),
      );
    },
    { altar, map: MAP },
  );
  await page.reload();
  await page.click('[data-a=play]');
  await page.click(`[data-map="${MAP}"]`);
  await page.click(`[data-id=${char}]`);
  await page.click('[data-a=go]');
  await page.click('[data-id=random]');
  return page.evaluate((ability) => {
    const game = window.arcana;
    const ids = () => [...document.querySelectorAll('.tarot')].map((b) => b.dataset.id);
    let aim = { x: 1, z: 0 };
    for (let step = 0; step < 20 * 600; step++) {
      if (game.state === 'level') {
        const options = ids();
        game.takeCard(options[(Math.random() * options.length) | 0]);
        game.run.pending--;
        game.resume();
      }
      if (game.state !== 'play') break;
      const run = game.run;
      const me = game.player.position;
      // Um iniciante reage mais devagar.
      if (step % (ability < 1 ? 8 : 3) === 0) {
        let x = 0;
        let z = 0;
        const flee = (q, range, weight) => {
          const dx = me.x - q.x;
          const dz = me.z - q.z;
          const d = Math.hypot(dx, dz) || 0.1;
          if (d < range) {
            x += (dx / d) * (range - d) * weight;
            z += (dz / d) * (range - d) * weight;
          }
        };
        // Quem ataca de perto precisa deixar os espíritos chegarem mais.
        const close = { orbita: 0.2, arruda: 1 }[run.ch.weapon];
        for (const e of game.enemies) flee(e.m.position, (close ?? 2.4) + e.r + ability, 1);
        for (const b of game.bullets) flee(b.m.position, 1 + ability, 2);
        for (const h of run.hazards) flee(h, h.r + ability, 3);
        const loot = game.drops
          .map((d) => d.m.position)
          .sort((a, b) => a.distanceTo(me) - b.distanceTo(me))[0];
        if (loot) {
          const d = loot.distanceTo(me) || 1;
          x += ((loot.x - me.x) / d) * 1.1;
          z += ((loot.z - me.z) / d) * 1.1;
        }
        // Banhar uma alma: ir até ela e ficar no círculo.
        const soul = game.soul;
        if (soul && run.herbs[soul.want] > 0) {
          const q = soul.m.position;
          const d = q.distanceTo(me) || 1;
          const pull = d > 0.8 ? 2.5 : 0.3;
          x += ((q.x - me.x) / d) * pull;
          z += ((q.z - me.z) / d) * pull;
        }
        if (Math.abs(me.x) > 15) x -= Math.sign(me.x) * 3;
        if (Math.abs(me.z) > 15) z -= Math.sign(me.z) * 3;
        const d = Math.hypot(x, z) || 1;
        aim = { x: x / d, z: z / d };
      }
      game.stick.x = aim.x;
      game.stick.y = aim.z;
      const herbs = Object.entries(run.herbs).flatMap(([k, n]) => Array(n).fill(k));
      if (herbs.length >= 2 && !run.bath && run.bathCd <= 0) game.takeBath(herbs[0], herbs[1]);
      game.update(1 / 20);
      game.updateFx(1 / 20);
    }
    const run = game.run;
    const maxed = Object.keys(run.cards).length;
    return { time: run.t, level: run.lvl, won: !!run.won, bosses: run.bossN, cards: maxed };
  }, skill);
}

// Com "armas", mede cada personagem com o perfil experiente.
const list =
  process.argv[3] === 'armas'
    ? ['celeste', 'benedita', 'nico', 'morgana', 'zulmira', 'luzia'].map((char) => ({
        name: char,
        altar: {},
        skill: 1,
        char,
      }))
    : process.argv[3] === 'experiente'
      ? [PROFILES[1]]
      : PROFILES;

for (const profile of list) {
  const results = [];
  for (let i = 0; i < RUNS; i++) results.push(await play(profile));
  const times = results.map((r) => r.time).sort((a, b) => a - b);
  const pct = (test) => Math.round((100 * results.filter(test).length) / RUNS) + '%';
  console.log(
    `${profile.name.padEnd(22)} mediana ${Math.round(times[RUNS >> 1])}s · chegou ao 1º chefe ${pct((r) => r.bosses >= 1)} · ao 2º ${pct((r) => r.bosses >= 2)} · ao 3º ${pct((r) => r.bosses >= 3)} · venceu ${pct((r) => r.won)} · nível médio ${Math.round(results.reduce((a, r) => a + r.level, 0) / RUNS)}`,
  );
}
await browser.close();
