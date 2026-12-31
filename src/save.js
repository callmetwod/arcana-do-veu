// Progresso: localStorage + código de save para trocar de aparelho.
import { ALTAR, CHARS, COMBOS, ENTITIES } from './data.js';
import { PETS, PET_MAX } from './pets.js';
import { GOALS } from './goals.js';
import { SKINS } from './skins.js';
import { sanitizeDailyRows, validDay } from './daily.js';
import { cleanName, sanitizeScores } from './ranking.js';
import { LORE } from './lore.js';

export const SAVE_KEY = 'arcana-veu-v1';
const PREFIX = 'AV1';
const MAX_MAP = 7;
// O Infinito abre com os três primeiros mapas; os novos não o fecham de volta.
const INFINITE_AT = 3;
// Economia 2 (v1.8): Altar mais caro e mascotes. Saves de antes são convertidos uma vez.
const ECONOMY = 2;
const OLD_ALTAR = { vigor: 30, poder: 40, sorte: 60, ima: 35 };
const CONVERTED_CAP = 1200;

// O que foi gasto no Altar antigo volta junto com as moedas guardadas, e tudo vale um terço.
export function convertCoins(coins, altar = {}) {
  let total = coins;
  for (const [id, cost] of Object.entries(OLD_ALTAR)) {
    const level = Math.max(0, Math.min(5, Math.floor(altar?.[id]) || 0));
    total += (cost * level * (level + 1)) / 2;
  }
  return Math.min(CONVERTED_CAP, Math.floor(total / 3));
}

// Cada mapa só abre ao vencer o anterior; o Infinito, ao vencer todos.
export const openMaps = (save) => Math.min(save.cleared + 1, MAX_MAP);
export const infiniteOpen = (save) => save.cleared >= INFINITE_AT;

export const freshSave = () => ({
  coins: 0,
  eco: ECONOMY,
  pets: {},
  pet: '',
  kills: 0,
  helped: 0,
  baths: 0,
  boss1: 0,
  wins: 0,
  best: 0,
  map: 1,
  cleared: 0,
  altar: {},
  mute: false,
  music: true,
  musicVol: 100,
  sfxVol: 100,
  shake: true,
  buzz: true,
  quality: 'auto',
  name: '',
  seen: '',
  infinite: false,
  scores: [],
  slow: false,
  tutorial: false,
  lore: [],
  loreOff: false,
  cloudTip: false,
  combos: [],
  goals: [],
  heroes: [],
  daily: { day: '', best: null, days: 0, wins: 0, shown: '' },
  hero: {},
  skin: {},
  char: 'celeste',
  ent: 'mare',
});

// Nunca confie no que vem do armazenamento ou de um código colado.
export function sanitize(input) {
  const save = freshSave();
  if (!input || typeof input !== 'object') return save;

  const count = (value, max = 1e9) =>
    Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;

  for (const key of ['coins', 'kills', 'helped', 'baths', 'boss1', 'wins', 'best']) {
    save[key] = count(input[key]);
  }
  // Só conta o que foi vencido desde a v1.6: os mapas abertos de antes recomeçam.
  save.cleared = count(input.cleared, MAX_MAP);
  save.map = Math.max(1, count(input.map, openMaps(save)));
  if (input.eco !== ECONOMY) save.coins = convertCoins(save.coins, input.altar);
  else
    for (const upgrade of ALTAR) {
      const level = count(input.altar?.[upgrade.id], upgrade.max);
      if (level) save.altar[upgrade.id] = level;
    }
  for (const pet of PETS) {
    const level = count(input.pets?.[pet.id], PET_MAX);
    if (level) save.pets[pet.id] = level;
  }
  if (save.pets[input.pet]) save.pet = input.pet;
  save.mute = input.mute === true;
  save.cloudTip = input.cloudTip === true;
  save.music = input.music !== false;
  for (const key of ['musicVol', 'sfxVol'])
    if (Number.isFinite(input[key])) save[key] = Math.round(Math.min(200, Math.max(0, input[key])));
  save.shake = input.shake !== false;
  save.buzz = input.buzz !== false;
  save.tutorial = input.tutorial === true;
  if (Array.isArray(input.lore))
    save.lore = Object.keys(LORE).filter((k) => input.lore.includes(k));
  save.loreOff = input.loreOff === true;
  if (['auto', 'alta', 'leve'].includes(input.quality)) save.quality = input.quality;
  for (const look of ['outline', 'night'])
    if (typeof input[look] === 'boolean') save[look] = input[look];
  save.slow = input.slow === true;
  // Sem resposta ainda, fica de fora: o jogo pergunta antes da Viúva.
  if (typeof input.calm === 'boolean') save.calm = input.calm;
  save.name = cleanName(input.name);
  if (/^\d{1,3}\.\d{1,3}$/.test(input.seen)) save.seen = input.seen;
  save.infinite = input.infinite === true && infiniteOpen(save);
  save.scores = sanitizeScores(input.scores);
  if (Array.isArray(input.combos)) {
    save.combos = COMBOS.map((c) => c.n).filter((name) => input.combos.includes(name));
  }
  if (Array.isArray(input.goals))
    save.goals = GOALS.map((g) => g.id).filter((id) => input.goals.includes(id));
  if (Array.isArray(input.heroes))
    save.heroes = CHARS.map((c) => c.id).filter((id) => input.heroes.includes(id));
  const daily = input.daily;
  if (daily && validDay(daily.day)) {
    save.daily.day = daily.day;
    save.daily.best = sanitizeDailyRows([{ ...daily.best, name: 'eu' }])[0] ?? null;
    if (!daily.best) save.daily.best = null;
  }
  if (daily && validDay(daily.shown)) save.daily.shown = daily.shown;
  save.daily.days = count(daily?.days, 1e5);
  save.daily.wins = count(daily?.wins, 1e5);
  for (const { id } of CHARS) {
    const stats = input.hero?.[id];
    if (stats)
      save.hero[id] = {
        runs: count(stats.runs),
        kills: count(stats.kills),
        inf: count(stats.inf),
      };
    if (SKINS.some((s) => s.id === input.skin?.[id])) save.skin[id] = input.skin[id];
  }
  if (CHARS.some((c) => c.id === input.char)) save.char = input.char;
  if (ENTITIES.some((e) => e.id === input.ent)) save.ent = input.ent;
  return save;
}

export function loadSave(storage) {
  try {
    return sanitize(JSON.parse(storage.getItem(SAVE_KEY)));
  } catch {
    return freshSave();
  }
}

export function storeSave(storage, save) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

// Detecta erro de cópia. Não é proteção contra trapaça.
function checksum(text) {
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
}

export function exportCode(save) {
  const json = JSON.stringify(sanitize(save));
  const body = btoa(String.fromCharCode(...new TextEncoder().encode(json)));
  return `${PREFIX}.${body}.${checksum(body)}`;
}

export function importCode(code) {
  const [prefix, body, sum] = String(code).replace(/\s/g, '').split('.');
  if (prefix !== PREFIX || !body || checksum(body) !== sum) return null;
  try {
    const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
    return sanitize(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
