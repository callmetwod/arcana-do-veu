// Ranking: um quadro por mapa e um do modo infinito.
export const INFINITE = 0;
export const BOARD_SIZE = 10;
// Os quadros 1 a 5 são das antigas Noites; os mapas usam 6, 7 e 8.
export const boardOfMap = (map) => 5 + map;
export const MAX_BOARD = 8;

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

export const boardOf = (scores, board) => scores.filter((s) => s.board === board).sort(compare);

export function addScore(scores, entry) {
  const top = boardOf([...scores, entry], entry.board).slice(0, BOARD_SIZE);
  return {
    scores: [...scores.filter((s) => s.board !== entry.board), ...top],
    place: top.indexOf(entry) + 1,
  };
}

export function sanitizeScores(input) {
  if (!Array.isArray(input)) return [];
  const count = (v) => (Number.isFinite(v) ? Math.min(1e7, Math.max(0, Math.floor(v))) : 0);
  let scores = [];
  for (const raw of input.slice(0, 200)) {
    const name = cleanName(raw?.name);
    const board = count(raw?.board);
    if (!name || board > MAX_BOARD) continue;
    const entry = {
      name,
      board,
      won: raw.won === true,
      time: count(raw.time),
      kills: count(raw.kills),
    };
    scores = addScore(scores, entry).scores;
  }
  return scores;
}
