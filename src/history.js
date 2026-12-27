// Resumo anônimo de cada partida, para equilibrar o jogo com dados de verdade.
import { CARDS, CHARS, ENTITIES } from './data.js';

export const HISTORY_SIZE = 500;

// Só passam os campos conhecidos e dentro do possível: nada de nome nem de aparelho.
export function cleanRun(input) {
  const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const known = (list, id) => list.some((item) => item.id === id);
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
  const run = { v: input.v, won: input.won, char: input.char, ent: input.ent, cards: {} };
  for (const [key, [min, max]] of Object.entries(limits)) {
    if (!whole(input[key], min, max)) return null;
    run[key] = input[key];
  }
  for (const [id, level] of Object.entries(input.cards ?? {})) {
    if (!Object.hasOwn(CARDS, id) || !whole(level, 1, CARDS[id].bonus ?? CARDS[id].max))
      return null;
    run.cards[id] = level;
  }
  return run;
}
