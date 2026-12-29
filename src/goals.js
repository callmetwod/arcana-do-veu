// Metas do Grimório: cada uma tem um número para alcançar e um prêmio em moedas.
import { CHARS, COMBOS } from './data.js';

const goal = (id, n, d, coins, target, value) => ({ id, n, d, coins, target, value });
const kills = (s) => s.kills;
const helped = (s) => s.helped;
const baths = (s) => s.baths;
const cleared = (s) => s.cleared;
const combos = (s) => s.combos.length;
const heroes = (s) => s.heroes.length;
const days = (s) => s.daily.days;

export const GOALS = [
  goal('espiritos1', 'Primeiros passos', 'Liberte 300 espíritos', 20, 300, kills),
  goal('primeiro', 'Olho fechado', 'Vença o primeiro chefe', 20, 1, (s) => s.boss1),
  goal('banho1', 'Água de cheiro', 'Prepare 15 banhos', 30, 15, baths),
  goal('alma1', 'Mão estendida', 'Banhe 10 almas', 40, 10, helped),
  goal('combo1', 'Boa leitura', 'Desperte 5 combos diferentes', 50, 5, combos),
  goal('dia1', 'Três manhãs', 'Jogue o desafio em 3 dias', 50, 3, days),
  goal('mata', 'Mata purificada', 'Vença o primeiro mapa', 60, 1, cleared),
  goal('espiritos2', 'Mil velas', 'Liberte 3000 espíritos', 60, 3000, kills),
  goal('tiragem', 'Destino aceito', 'Vença um desafio do dia', 80, 1, (s) => s.daily.wins),
  goal('cemiterio', 'Descanso das almas', 'Vença o segundo mapa', 80, 2, cleared),
  goal('infinito', 'Sem relógio', 'Resista 10 minutos', 100, 600, (s) => Math.floor(s.best)),
  goal('combo2', 'Grimório aberto', 'Desperte 12 combos diferentes', 100, 12, combos),
  goal('herois1', 'Três destinos', 'Vença com 3 personagens', 100, 3, heroes),
  goal('alma2', 'Guardiã das almas', 'Banhe 50 almas', 100, 50, helped),
  goal('banho2', 'Mestra erveira', 'Prepare 60 banhos', 100, 60, baths),
  goal('acampamento', 'Fogueira acesa', 'Vença o terceiro mapa', 120, 3, cleared),
  goal('torre', 'Pedra sobre pedra', 'Vença o quarto mapa', 150, 4, cleared),
  goal('espelhos', 'Cara a cara', 'Vença o quinto mapa', 180, 5, cleared),
  goal('deserto', 'Sombra ao meio-dia', 'Vença o sexto mapa', 220, 6, cleared),
  goal('mundo', 'Fim da jornada', 'Vença O Mundo Invertido', 400, 7, cleared),
  goal('espiritos3', 'O Véu em paz', 'Liberte 15000 espíritos', 150, 15000, kills),
  goal('herois2', 'Baralho completo', 'Vença com todas as personagens', 250, CHARS.length, heroes),
  goal('combo3', 'Todos os segredos', 'Desperte todos os combos', 250, COMBOS.length, combos),
];

export const progressOf = (goal, save) => Math.min(goal.target, goal.value(save));
export const isDone = (goal, save) => goal.value(save) >= goal.target;
export const readyGoals = (save) =>
  GOALS.filter((g) => isDone(g, save) && !save.goals.includes(g.id));

// Entrega o prêmio de uma meta cumprida, uma única vez.
export function claim(save, id) {
  const goal = readyGoals(save).find((g) => g.id === id);
  if (!goal) return 0;
  save.goals.push(goal.id);
  save.coins += goal.coins;
  return goal.coins;
}

// As que dá para receber vêm primeiro; as já recebidas, por último.
export function goalList(save) {
  const rank = (g) => (save.goals.includes(g.id) ? 2 : isDone(g, save) ? 0 : 1);
  const rows = [...GOALS]
    .sort((a, b) => rank(a) - rank(b))
    .map((g) => {
      const got = progressOf(g, save);
      const action = [
        `<button class="claim" data-goal="${g.id}">+${g.coins} moedas</button>`,
        `<em>+${g.coins} moedas</em>`,
        '<em class="got">✓ recebido</em>',
      ][rank(g)];
      return `<div class="goal g${rank(g)}"><div><b>${g.n}</b><small>${g.d}</small>
        <span class="bar"><i style="width:${(100 * got) / g.target}%"></i></span><small class="count">${got}/${g.target}</small></div>${action}</div>`;
    })
    .join('');
  return `<p>${save.goals.length} de ${GOALS.length} metas recebidas</p>${rows}`;
}
