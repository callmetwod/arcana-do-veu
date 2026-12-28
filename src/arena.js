// Arena de testes: escolha o chefe, a horda, a cartomante e as cartas e experimente.
import { CARDS, CHARS, ENTITIES } from './data.js';
import { TYPES } from './foes.js';
import { MAPS } from './maps.js';

const chip = (action, value, label, on) =>
  `<button class="chip" data-a="${action}" data-v="${value}" aria-pressed="${Boolean(on)}">${label}</button>`;

// O painel. Recebe o que está ligado agora e devolve o HTML.
export function arenaPanel({ boss, horde, immortal, char, ent, cards }) {
  const bosses = MAPS.map(
    (map) =>
      `<small>${map.name}</small><div class="chips">${map.bosses
        .filter((id) => MAPS.find((m) => m.bosses.includes(id)) === map)
        .map((id) => chip('boss', id, TYPES[id].short, boss === id))
        .join('')}</div>`,
  ).join('');
  const deck = Object.entries(CARDS)
    .map(([id, card]) => {
      const level = cards[id] || 0;
      return `<div class="step${level ? ' has' : ''}"><span>${card.n}</span>
        <button data-a="less" data-v="${id}" aria-label="Menos ${card.n}">−</button>
        <b>${level}</b>
        <button data-a="more" data-v="${id}" aria-label="Mais ${card.n}">+</button></div>`;
    })
    .join('');
  return `<div class="arena">
    <button class="main" data-a="go">Jogar</button>
    <h3>Chefe</h3>${bosses}
    <div class="chips">${chip('noboss', '', 'Tirar chefe')}</div>
    <h3>Ambiente</h3>
    <div class="chips">${chip('horde', '', `Horda ${horde ? 'ligada' : 'desligada'}`, horde)}
      ${chip('siege', '', 'Chamar cerco')}${chip('wipe', '', 'Limpar tudo')}
      ${chip('immortal', '', `Imortal ${immortal ? 'ligado' : 'desligado'}`, immortal)}</div>
    <h3>Cartomante</h3>
    <div class="chips">${CHARS.map((c) => chip('char', c.id, c.n, char === c.id)).join('')}</div>
    <h3>Orixá</h3>
    <div class="chips">${ENTITIES.map((e) => chip('ent', e.id, e.n, ent === e.id)).join('')}</div>
    <h3>Cartas</h3>
    <div class="chips">${chip('nocards', '', 'Zerar cartas')}</div>
    <div class="deck">${deck}</div>
    <button data-a="leave">Sair da arena</button>
  </div>`;
}
