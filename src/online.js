// Ranking geral. Sem endereço configurado, o jogo usa só o ranking do aparelho.
import { sanitizeScores } from './ranking.js';

// Preencher com o endereço do Worker publicado (ver server/README.md).
const API = '';

export const apiUrl = () => (typeof window !== 'undefined' && window.ARCANA_API) || API;

async function call(options) {
  const response = await fetch(`${apiUrl()}/scores`, {
    ...options,
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`ranking: ${response.status}`);
  return response.json();
}

export const fetchScores = async () => sanitizeScores((await call()).scores);

export async function sendScore(entry) {
  const result = await call({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  return Number.isInteger(result.place) ? result.place : 0;
}
