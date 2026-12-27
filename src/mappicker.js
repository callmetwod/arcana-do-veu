// Escolha do mapa na tela inicial: uma fileira com os três mapas e o Infinito.
import { MAPS } from './maps.js';
import { infiniteOpen, openMaps } from './save.js';

const SHORT = ['Mata', 'Cemitério', 'Acampamento'];
const WITH_ARTICLE = ['a Mata Sagrada', 'o Cemitério das Almas', 'o Acampamento'];
const lock =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/></svg>';

function mapNote(save) {
  if (save.infinite) return 'Infinito · as 9 fases, e de novo, sem fim';
  const i = save.map - 1;
  const next = WITH_ARTICLE[i + 1] ?? 'o Infinito';
  const goal = save.map <= save.cleared ? 'já purificado' : `vença para abrir ${next}`;
  return `${MAPS[i].name} · 3 fases · ${goal}`;
}

export const lockedNote = (map) =>
  map === 'inf'
    ? 'Vença os três mapas para abrir o Infinito'
    : `Vença ${WITH_ARTICLE[Number(map) - 2]} para abrir este mapa`;

export const openedNote = (save) =>
  infiniteOpen(save)
    ? 'O Infinito foi aberto.'
    : `Novo mapa aberto: ${MAPS[openMaps(save) - 1].name}.`;

function option({ id, kind, selected, label, name, inside }) {
  return `<button class="${kind}" data-map="${id}" aria-pressed="${selected}" aria-label="${name}">
    <span class="medal">${inside}</span><span>${label}</span></button>`;
}

export function mapPicker(save) {
  const maps = MAPS.map((map, i) => {
    const n = i + 1;
    const locked = n > openMaps(save);
    const done = n <= save.cleared;
    return option({
      id: n,
      kind: locked ? 'locked' : done ? 'done' : '',
      selected: !save.infinite && save.map === n,
      label: locked ? 'Fechado' : `${SHORT[i]}${done ? ' ✓' : ''}`,
      name: locked ? `${map.name}, fechado` : map.name,
      inside: locked ? lock : `<img src="assets/mapas/${n}.jpg" alt="">`,
    });
  });
  const open = infiniteOpen(save);
  const infinite = option({
    id: 'inf',
    kind: open ? 'inf' : 'inf locked',
    selected: save.infinite,
    label: open ? 'Infinito' : 'Fechado',
    name: open ? 'Infinito' : 'Infinito, fechado',
    inside: '∞',
  });
  return `<div class="maps">${maps.join('')}${infinite}</div>
    <p id="mapnote" aria-live="polite">${mapNote(save)}</p>`;
}
