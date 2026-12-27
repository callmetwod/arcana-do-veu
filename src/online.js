// Ranking geral. Sem endereço configurado, o jogo usa só o ranking do aparelho.
import { TESTING } from './env.js';
import { sanitizeScores } from './ranking.js';

const API = 'https://arcana-ranking.d4vidmenezes.workers.dev';

// No computador de desenvolvimento e nos testes, nada vai para o ranking de verdade.
export function apiUrl() {
  if (typeof window === 'undefined' || TESTING) return '';
  if (window.ARCANA_API !== undefined) return window.ARCANA_API;
  return ['localhost', '127.0.0.1'].includes(window.location.hostname) ? '' : API;
}

async function call(options, path = 'scores') {
  const response = await fetch(`${apiUrl()}/${path}`, {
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

// O histórico é só para equilibrar o jogo: se não der para enviar, segue a partida.
export const sendRun = (run) =>
  call(
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(run) },
    'runs',
  ).catch(() => {});
