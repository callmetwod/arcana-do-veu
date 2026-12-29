// Skins: três visuais por cartomante, cada um aberto por um desafio jogado com ela.
import { CHARS } from './data.js';

export const SKINS = [
  { id: 'lua', n: 'Noite de Lua', stat: 'runs', target: 15 },
  { id: 'jardim', n: 'Jardim', stat: 'kills', target: 3000 },
  { id: 'ouro', n: 'Véu Dourado', stat: 'inf', target: 480 },
];
// Uma partida só conta depois de um minuto, para sair na hora não valer.
export const MIN_RUN = 60;

const paint = (hat, robe, trim) => ({ hat, robe, ...(trim && { trim }) });
const PALETTE = {
  celeste: {
    lua: paint('#171c4d', '#3447a0', '#cfd8ff'),
    jardim: paint('#c4508f', '#2f8a6a'),
    ouro: paint('#7a2a8c', '#f2e8d0', '#ffd257'),
  },
  benedita: {
    lua: paint('#2a2f66', '#1d5c70', '#cfd8ff'),
    jardim: paint('#e8c14f', '#8a3f6c'),
    ouro: paint('#f4ecd8', '#1f6b4f', '#ffd257'),
  },
  nico: {
    lua: paint('#0e1230', '#4a3a8c', '#cfd8ff'),
    jardim: paint('#2f6e4a', '#d98a3a'),
    ouro: paint('#1f2a4d', '#efe3c2', '#ffd257'),
  },
  morgana: {
    lua: paint('#0b0b22', '#232a5e', '#cfd8ff'),
    jardim: paint('#4a1f52', '#7a9a48'),
    ouro: paint('#101018', '#e9dff2', '#ffd257'),
  },
  zulmira: {
    lua: paint('#cfd8ff', '#2c3f8a', '#cfd8ff'),
    jardim: paint('#f6d5e0', '#4f9a6a'),
    ouro: paint('#f7f3e8', '#c9a24a', '#fff0b0'),
  },
  luzia: {
    lua: paint('#2b3270', '#4a2a68', '#cfd8ff'),
    jardim: paint('#f3d9d0', '#3f7a5c'),
    ouro: paint('#fff8e6', '#9a2f45', '#ffd257'),
  },
};

export const skinKey = (char, skin) => (PALETTE[char]?.[skin] ? `${char}~${skin}` : char);

// A cartomante com o visual escolhido: mesmas regras, outras cores e um enfeite.
export function dressed(ch, skin) {
  const colors = PALETTE[ch.id]?.[skin];
  return colors ? { ...ch, ...colors, deco: skin, key: skinKey(ch.id, skin) } : ch;
}

export const heroStats = (save, char) => save.hero[char] ?? { runs: 0, kills: 0, inf: 0 };
export const skinProgress = (skin, save, char) =>
  Math.min(skin.target, heroStats(save, char)[skin.stat]);
export const skinOpen = (skin, save, char) => skinProgress(skin, save, char) >= skin.target;
export const openSkins = (save) =>
  CHARS.flatMap((c) =>
    SKINS.filter((s) => skinOpen(s, save, c.id)).map((s) => skinKey(c.id, s.id)),
  );
export const wornSkin = (save, char, free = false) => {
  const skin = SKINS.find((s) => s.id === save.skin[char]);
  return skin && (free || skinOpen(skin, save, char)) ? skin.id : '';
};

export const skinTask = (skin, name) =>
  ({
    runs: `Jogue ${skin.target} partidas com ${name}`,
    kills: `Liberte ${skin.target} espíritos com ${name}`,
    inf: `Resista ${skin.target / 60} minutos no infinito com ${name}`,
  })[skin.stat];

// Soma o que a partida valeu para a cartomante usada.
export function countRun(save, char, { time, kills, infinite }) {
  const now = heroStats(save, char);
  save.hero[char] = {
    runs: now.runs + (time >= MIN_RUN ? 1 : 0),
    kills: now.kills + kills,
    inf: infinite ? Math.max(now.inf, Math.floor(time)) : now.inf,
  };
}
