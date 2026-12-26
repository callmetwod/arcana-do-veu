// Progresso: localStorage + código de save para trocar de aparelho.
import { ALTAR, CHARS, COMBOS, ENTITIES } from './data.js';
import { cleanName, sanitizeScores } from './ranking.js';

export const SAVE_KEY = 'arcana-veu-v1';
const PREFIX = 'AV1';
const MAX_NIGHT = 5;

export const freshSave = () => ({
  coins: 0,
  kills: 0,
  helped: 0,
  baths: 0,
  boss1: 0,
  wins: 0,
  best: 0,
  night: 1,
  maxNight: 1,
  altar: {},
  mute: false,
  music: true,
  quality: 'auto',
  name: '',
  seen: '',
  infinite: false,
  scores: [],
  slow: false,
  tutorial: false,
  combos: [],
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
  save.maxNight = Math.max(1, count(input.maxNight, MAX_NIGHT));
  save.night = Math.max(1, count(input.night, save.maxNight));
  for (const upgrade of ALTAR) {
    const level = count(input.altar?.[upgrade.id], upgrade.max);
    if (level) save.altar[upgrade.id] = level;
  }
  save.mute = input.mute === true;
  save.music = input.music !== false;
  save.tutorial = input.tutorial === true;
  if (['auto', 'alta', 'leve'].includes(input.quality)) save.quality = input.quality;
  save.slow = input.slow === true;
  save.name = cleanName(input.name);
  if (/^\d{1,3}\.\d{1,3}$/.test(input.seen)) save.seen = input.seen;
  save.infinite = input.infinite === true;
  save.scores = sanitizeScores(input.scores);
  if (Array.isArray(input.combos)) {
    save.combos = COMBOS.map((c) => c.n).filter((name) => input.combos.includes(name));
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
