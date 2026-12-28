// "Para onde vamos?": a escolha do mapa ou do Infinito, depois de tocar em jogar.
import { MAPS } from './maps.js';
import { infiniteOpen, openMaps } from './save.js';

const BEFORE = ['a Mata', 'o Cemitério', 'o Acampamento', 'as Ruínas', 'o Salão', 'o Deserto'];
const PURIFIED = [
  'Purificada ✓',
  'Purificado ✓',
  'Purificado ✓',
  'Purificadas ✓',
  'Purificado ✓',
  'Purificado ✓',
  'Jornada completa ✓',
];

export const openedNote = (save) => {
  const map = save.cleared < MAPS.length && `Novo mapa aberto: ${MAPS[openMaps(save) - 1].name}.`;
  const infinite = save.cleared === 3 && 'O Infinito foi aberto.';
  return [infinite, map].filter(Boolean).join(' ');
};

const row = ({ id, name, note, state, current, picture }) =>
  `<button class="dest ${state}" data-map="${id}" aria-current="${current}" ${state === 'locked' ? 'disabled' : ''}>
    <span class="medal">${picture}</span><span><b>${name}</b><small>${note}</small></span></button>`;

export function destinationList(save) {
  const maps = MAPS.map((map, i) => {
    const n = i + 1;
    const state = n > openMaps(save) ? 'locked' : n <= save.cleared ? 'done' : 'open';
    const note = {
      locked: `Vença ${BEFORE[i - 1]} para abrir`,
      done: PURIFIED[i],
      open: 'Toque para entrar',
    }[state];
    return row({
      id: n,
      name: map.name,
      note,
      state,
      current: !save.infinite && save.map === n,
      picture: `<img src="assets/mapas/${n}.jpg" alt="">`,
    });
  });
  const open = infiniteOpen(save);
  const infinite = row({
    id: 'inf',
    name: 'Infinito',
    note: open ? 'Todas as fases, e de novo, sem fim' : 'Vença os 3 mapas para abrir',
    state: open ? 'open inf' : 'locked',
    current: save.infinite,
    picture: '∞',
  });
  return maps.join('') + infinite;
}
