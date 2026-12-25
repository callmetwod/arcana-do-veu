// Trilha sonora: uma faixa por momento, com troca suave. Créditos em CREDITS.md.
const TRACKS = {
  menu: 'assets/musica/menu.mp3',
  partida: 'assets/musica/partida.mp3',
  chefe: 'assets/musica/chefe.mp3',
};
const VOLUME = 0.4;
const FADE_MS = 700;

const players = {};
let wanted = 'menu';
let enabled = () => true;
let unlocked = false;
let timer;

function player(name) {
  if (!players[name]) {
    const audio = new Audio(TRACKS[name]);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;
    players[name] = audio;
  }
  return players[name];
}

function fade() {
  clearInterval(timer);
  timer = setInterval(() => {
    let done = true;
    for (const [name, audio] of Object.entries(players)) {
      const target = name === wanted && enabled() ? VOLUME : 0;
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
    // O navegador pode recusar o play; o jogo segue sem música.
    player(wanted)
      .play()
      .catch(() => {});
  }
  fade();
}

export function playTrack(name) {
  if (name === wanted) return;
  wanted = name;
  refreshMusic();
}

export function initMusic(isEnabled) {
  enabled = isEnabled;
  // Navegadores só liberam áudio depois de um toque.
  addEventListener(
    'pointerdown',
    () => {
      unlocked = true;
      refreshMusic();
    },
    { once: true },
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const audio of Object.values(players)) audio.pause();
    else refreshMusic();
  });
}
