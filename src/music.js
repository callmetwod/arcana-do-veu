// Trilha sonora: uma lista por momento, que vai alternando. Créditos em CREDITS.md.
// Faixas ainda não embutidas no jogo tocam direto do site do autor.
export const remoteTrack = (title) =>
  `https://incompetech.com/music/royalty-free/mp3-royaltyfree/${encodeURIComponent(title)}.mp3`;

export const PLAYLISTS = {
  menu: ['Bittersweet', 'Dark Walk', 'Lost Frontier', 'Magic Forest'].map(remoteTrack),
  partida: ['menu-2', 'partida-1'], // Midnight Tale e Darkest Child
  chefe: ['chefe-1', 'chefe-2', remoteTrack('Tabuk')],
};
const VOLUME = 0.4;
const FADE_MS = 700;

const players = {};
const turn = { menu: 0, partida: 0, chefe: 0 };
let context = 'menu';
let enabled = () => true;
let unlocked = false;
let timer;

let audition = null;
const rotation = { ...PLAYLISTS };

const current = () => audition || rotation[context][turn[context] % rotation[context].length];

function player(name) {
  if (!players[name]) {
    // Faixas em avaliação no ambiente de teste vêm direto do site do autor.
    const url = name.startsWith('https://') ? name : `assets/musica/${name}.mp3`;
    const audio = new Audio(url);
    audio.preload = 'none';
    audio.volume = 0;
    // Acabou a faixa: passa para a próxima da mesma lista.
    audio.addEventListener('ended', () => {
      if (name !== current()) return;
      turn[context]++;
      refreshMusic();
    });
    players[name] = audio;
  }
  return players[name];
}

function fade() {
  clearInterval(timer);
  timer = setInterval(() => {
    let done = true;
    for (const [name, audio] of Object.entries(players)) {
      const target = name === current() && enabled() ? VOLUME : 0;
      const step = (VOLUME * 50) / FADE_MS;
      const next = audio.volume + Math.sign(target - audio.volume) * step;
      audio.volume = Math.abs(target - audio.volume) <= step ? target : next;
      if (audio.volume !== target) done = false;
      else if (!target) audio.pause();
    }
    if (done) clearInterval(timer);
  }, 50);
}

export function refreshMusic() {
  if (!unlocked) return;
  if (enabled() && !document.hidden) {
    // O navegador pode recusar o play; o próximo toque tenta de novo.
    player(current())
      .play()
      .catch(() => {});
  }
  fade();
}

export const musicContext = () => context;
export const playingTrack = () => current();

// Seletor do ambiente de teste: ouvir uma faixa agora e trocar a rotação.
export function auditionTrack(name) {
  audition = name;
  refreshMusic();
}

export function setRotation(moment, names) {
  rotation[moment] = names.length ? names : PLAYLISTS[moment];
  refreshMusic();
}

export function playTrack(name) {
  if (name === context) return;
  // Ao voltar depois, a lista que ficou para trás começa na faixa seguinte.
  const left = players[current()];
  if (left) {
    turn[context]++;
  }
  context = name;
  const audio = players[current()];
  if (audio) audio.currentTime = 0;
  refreshMusic();
}

export function initMusic(isEnabled) {
  enabled = isEnabled;
  // Navegadores só liberam áudio depois de um toque completo: no celular,
  // o "pointerdown" ainda não conta, por isso escutamos o fim do toque.
  const unlock = () => {
    unlocked = true;
    if (players[current()]?.paused !== false) refreshMusic();
  };
  for (const event of ['pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(event, unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const audio of Object.values(players)) audio.pause();
    else refreshMusic();
  });
}
