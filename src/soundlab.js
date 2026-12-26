// Seletor de trilha, só no ambiente de teste: ouvir cada faixa dentro do jogo,
// marcar o que combina com cada momento e copiar o resultado.
import {
  PLAYLISTS,
  auditionTrack,
  musicContext,
  playingTrack,
  setRotation,
  remoteTrack,
} from './music.js';

const KEY = 'arcana-trilha';
const MOMENTS = { menu: 'Menu', partida: 'Partida', chefe: 'Chefes' };
const local = (id, title) => ({ id, title });
const candidate = (title) => ({ id: remoteTrack(title), title });

export const TRACKS = [
  local('menu-1', 'Meditation Impromptu 01'),
  local('menu-2', 'Midnight Tale'),
  local('partida-1', 'Darkest Child'),
  local('partida-2', 'Shadowlands 1 - Horizon'),
  local('partida-3', 'Ossuary 6 - Air'),
  local('chefe-1', 'Volatile Reaction'),
  local('chefe-2', 'The Descent'),
  candidate('Ancient Rite'),
  local('bittersweet', 'Bittersweet'),
  candidate('Willow and the Light'),
  candidate('Dreamlike'),
  candidate('Ossuary 1 - A Beginning'),
  candidate('Ossuary 5 - Rest'),
  local('dark-walk', 'Dark Walk'),
  local('lost-frontier', 'Lost Frontier'),
  local('magic-forest', 'Magic Forest'),
  candidate('Gathering Darkness'),
  local('tabuk', 'Tabuk'),
  candidate('Spellbound'),
  candidate('Rites'),
  candidate('Crypto'),
  candidate('Darkest Child var A'),
  candidate('Teller of the Tales'),
  candidate('This House'),
  candidate('Windswept'),
  candidate('Thatched Villagers'),
  candidate('Shamanistic'),
  candidate('Ritual'),
  candidate('Lightless Dawn'),
  candidate('Minima'),
  candidate('Gloom Horizon'),
  candidate('Dragon and Toast'),
  candidate('Interloper'),
];

// Marcas feitas quando a faixa ainda vinha do site do autor passam para a cópia local.
function migrate(marks) {
  const entries = Object.entries(marks).map(([id, value]) => {
    const track = TRACKS.find((t) => !t.id.startsWith('https://') && remoteTrack(t.title) === id);
    return [track?.id || id, value];
  });
  return Object.fromEntries(entries);
}

function load() {
  const empty = { menu: {}, partida: {}, chefe: {} };
  try {
    const saved = { ...empty, ...JSON.parse(localStorage.getItem(KEY)) };
    return Object.fromEntries(Object.entries(saved).map(([m, marks]) => [m, migrate(marks)]));
  } catch {
    return empty;
  }
}
let votes = load();

// Com alguma faixa aprovada, só as aprovadas tocam; senão, as atuais sem as reprovadas.
export function rotationFor(moment, marks) {
  const liked = TRACKS.filter((t) => marks[t.id] === 1);
  const list = liked.length ? liked : TRACKS.filter((t) => PLAYLISTS[moment].includes(t.id));
  return list.filter((t) => marks[t.id] !== -1).map((t) => t.id);
}

export function summary(marks) {
  const names = (moment, value) =>
    TRACKS.filter((t) => marks[moment][t.id] === value)
      .map((t) => t.title)
      .join(', ') || '-';
  return Object.entries(MOMENTS)
    .map(([m, n]) => `${n}\n  combina: ${names(m, 1)}\n  não combina: ${names(m, -1)}`)
    .join('\n');
}

const apply = () => Object.keys(MOMENTS).forEach((m) => setRotation(m, rotationFor(m, votes[m])));

function vote(moment, id, value) {
  votes = {
    ...votes,
    [moment]: { ...votes[moment], [id]: votes[moment][id] === value ? 0 : value },
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(votes));
  } catch {
    // Sem armazenamento: as marcas valem só até fechar a página.
  }
  apply();
}

const nowTitle = () => TRACKS.find((t) => t.id === playingTrack())?.title || '-';

function render(panel, moment) {
  const scroll = panel.querySelector('.tracks')?.scrollTop || 0;
  const row = (t) => {
    const mark = votes[moment][t.id];
    return `<li class="${playingTrack() === t.id ? 'on' : ''}">
      <button data-play="${t.id}">▶ ${t.title}<small>${Object.values(PLAYLISTS).flat().includes(t.id) ? 'no jogo' : 'fora'}</small></button>
      <button data-vote="1" data-id="${t.id}" aria-label="Aprovar ${t.title}" aria-pressed="${mark === 1}">👍</button>
      <button data-vote="-1" data-id="${t.id}" aria-label="Reprovar ${t.title}" aria-pressed="${mark === -1}">👎</button></li>`;
  };
  panel.innerHTML = `<h2>Trilha (teste)</h2>
    <p class="now">Tocando: <b>${nowTitle()}</b></p>
    <div class="tabs">${Object.entries(MOMENTS)
      .map(([m, n]) => `<button data-tab="${m}" aria-pressed="${m === moment}">${n}</button>`)
      .join('')}</div>
    <ul class="tracks">${TRACKS.map(row).join('')}</ul>
    <p class="by">Kevin MacLeod (incompetech.com), CC BY 4.0</p>
    <div class="actions"><button data-do="normal">Voltar ao normal</button>
      <button data-do="copy">Copiar escolha</button><button data-do="close">Fechar</button></div>`;
  panel.querySelector('.tracks').scrollTop = scroll;
}

function close(panel) {
  auditionTrack(null);
  panel.remove();
}

function open() {
  if (document.getElementById('soundlab')) return;
  const panel = document.createElement('div');
  panel.id = 'soundlab';
  let moment = musicContext();
  panel.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { play, vote: value, id, tab, do: action } = button.dataset;
    if (action === 'close') return close(panel);
    if (action === 'copy') {
      const text = summary(votes);
      const show = () => {
        panel.querySelector('.by').innerHTML = `<textarea rows="6" readonly>${text}</textarea>`;
        panel.querySelector('textarea').select();
      };
      navigator.clipboard?.writeText(text).then(() => {
        button.textContent = 'Copiado!';
      }, show) ?? show();
      return;
    }
    if (tab) moment = tab;
    if (play) auditionTrack(play);
    if (action === 'normal') auditionTrack(null);
    if (value) vote(moment, id, Number(value));
    render(panel, moment);
  });
  document.body.append(panel);
  render(panel, moment);
}

export function initSoundLab(bar, onOpen) {
  apply();
  const button = document.createElement('button');
  button.id = 'soundlab-open';
  button.textContent = '♪ músicas';
  button.addEventListener('click', () => {
    onOpen();
    open();
  });
  bar.append(button);
}
