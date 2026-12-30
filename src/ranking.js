// Ranking: um quadro por mapa e um do modo infinito.
import { PREVIOUS, VERSION } from './version.js';

export const INFINITE = 0;
export const BOARD_SIZE = 10;
// Os quadros 1 a 5 são das antigas Noites; os mapas usam do 6 em diante.
export const boardOfMap = (map) => 5 + map;
export const MAX_BOARD = 12;
// Pontuações enviadas antes de a versão ser gravada contam como 1.4.
const UNTAGGED = '1.4';
export const versionOf = (score) => score.v ?? UNTAGGED;
// Só a versão atual e a anterior aparecem no ranking.
export const isRanked = (v) => Boolean(v) && (v === VERSION || v === PREVIOUS);

// Só letras, números e espaço: o nome é desenhado na tela e viaja no código de save.
export const cleanName = (value) =>
  String(value ?? '')
    .replace(/[^\p{L}\p{N} _.-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12)
    .trim();

// Nos mapas, vencer vale mais e o mais rápido lidera. Perdendo, lidera quem durou mais.
function compare(a, b) {
  if (a.board === INFINITE) return b.time - a.time || b.kills - a.kills;
  if (a.won !== b.won) return a.won ? -1 : 1;
  return (a.won ? a.time - b.time : b.time - a.time) || b.kills - a.kills;
}

export const boardOf = (scores, board, v = VERSION) =>
  scores.filter((s) => s.board === board && versionOf(s) === v).sort(compare);

export function addScore(scores, entry) {
  const v = versionOf(entry);
  const top = boardOf([...scores, entry], entry.board, v).slice(0, BOARD_SIZE);
  return {
    scores: [...scores.filter((s) => s.board !== entry.board || versionOf(s) !== v), ...top],
    place: top.indexOf(entry) + 1,
  };
}

// O 1º lugar de cada quadro na versão anterior.
export const champions = (scores, previous = PREVIOUS) =>
  previous
    ? [...Array.from({ length: MAX_BOARD }, (_, i) => i + 1), INFINITE]
        .map((board) => boardOf(scores, board, previous)[0])
        .filter(Boolean)
    : [];

export function sanitizeScores(input) {
  if (!Array.isArray(input)) return [];
  const count = (v) => (Number.isFinite(v) ? Math.min(1e7, Math.max(0, Math.floor(v))) : 0);
  let scores = [];
  for (const raw of input.slice(0, 200)) {
    const name = cleanName(raw?.name);
    const board = count(raw?.board);
    const v = typeof raw?.v === 'string' ? raw.v : UNTAGGED;
    if (!name || board > MAX_BOARD || !isRanked(v)) continue;
    const entry = {
      name,
      board,
      won: raw.won === true,
      time: count(raw.time),
      kills: count(raw.kills),
      v,
    };
    // Selo de quem enviou logado. Quem marca é o servidor.
    if (raw.g === true) entry.g = true;
    scores = addScore(scores, entry).scores;
  }
  return scores;
}
