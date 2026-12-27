// Resumo de cada partida, para equilibrar o jogo com dados de verdade.
import { CARDS, CHARS, ENTITIES } from './data.js';
import { cleanName } from './ranking.js';

export const HISTORY_SIZE = 500;
// Folga acima do maior nível de hoje, para o servidor não recusar versões de teste.
const MAX_CARD_LEVEL = 6;

// Só passam os campos conhecidos e dentro do possível.
export function cleanRun(input) {
  const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const known = (list, id) => list.some((item) => item.id === id);
  const list = (value, ok) => (Array.isArray(value) ? value.slice(0, 60).filter(ok) : []);
  const limits = {
    map: [0, 3],
    time: [1, 6 * 3600],
    level: [1, 500],
    bosses: [0, 500],
    kills: [0, 1e6],
    baths: [0, 999],
    souls: [0, 999],
    revived: [0, 1],
    crystals: [0, 9],
  };
  if (!input || !/^\d{1,3}\.\d{1,3}$/.test(input.v) || typeof input.won !== 'boolean') return null;
  if (!known(CHARS, input.char) || !known(ENTITIES, input.ent)) return null;
  const run = {
    v: input.v,
    name: cleanName(input.name),
    won: input.won,
    char: input.char,
    ent: input.ent,
    cards: {},
    curve: list(input.curve, (n) => whole(n, 1, 500)),
    bathLog: list(input.bathLog, (key) => /^[a-z]{1,12}\+[a-z]{1,12}$/.test(key)),
  };
  for (const [key, [min, max]] of Object.entries(limits)) {
    if (!whole(input[key], min, max)) return null;
    run[key] = input[key];
  }
  for (const [id, level] of Object.entries(input.cards ?? {})) {
    if (!Object.hasOwn(CARDS, id) || !whole(level, 1, MAX_CARD_LEVEL)) return null;
    run.cards[id] = level;
  }
  return run;
}
