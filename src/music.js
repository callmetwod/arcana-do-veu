// Trilha sonora: uma lista por momento, que vai alternando. Créditos em CREDITS.md.
export const PLAYLISTS = {
  menu: ['bittersweet', 'dark-walk', 'lost-frontier', 'magic-forest'],
  partida: ['midnight-tale', 'darkest-child'],
  chefe: ['volatile-reaction', 'the-descent', 'tabuk'],
};
// Baixa de propósito: os efeitos precisam passar por cima.
const VOLUME = 0.18;
const FADE_MS = 700;

const players = {};
const turn = { menu: 0, partida: 0, chefe: 0 };
let context = 'menu';
let enabled = () => true;
let level = () => 1;
let unlocked = false;
let held = false;
let off = false;
let timer;

const current = () => PLAYLISTS[context][turn[context] % PLAYLISTS[context].length];

function player(name) {
  if (!players[name]) {
    const audio = new Audio(`assets/musica/${name}.mp3`);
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
      const target = name === current() && enabled() ? VOLUME * level() : 0;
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
  if (enabled() && !document.hidden && !held && !off) {
    // O navegador pode recusar o play; o próximo toque tenta de novo.
    player(current())
      .play()
      .catch(() => {});
  }
  fade();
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

export function initMusic(isEnabled, volume = () => 1) {
  enabled = isEnabled;
  level = volume;
  // Navegadores só liberam áudio depois de um toque completo: no celular,
  // o "pointerdown" ainda não conta, por isso escutamos o fim do toque.
  const unlock = () => {
    unlocked = true;
    if (players[current()]?.paused !== false) refreshMusic();
  };
  for (const event of ['pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(event, unlock, true);
  addEventListener('arcana:mute', (e) => {
    off = e.detail;
    if (off) for (const audio of Object.values(players)) audio.pause();
    else refreshMusic();
  });
  addEventListener('arcana:hold', (e) => {
    held = e.detail;
    if (held) for (const audio of Object.values(players)) audio.pause();
    else refreshMusic();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const audio of Object.values(players)) audio.pause();
    else refreshMusic();
  });
}
