// Ranking geral. Sem endereço configurado, o jogo usa só o ranking do aparelho.
import { TESTING } from './env.js';
import { sanitizeScores } from './ranking.js';
import { sanitizeDailyRows } from './daily.js';

const API = 'https://arcana-ranking.d4vidmenezes.workers.dev';

// Endereço do servidor. No computador de desenvolvimento, nada é enviado.
export function historyUrl() {
  if (typeof window === 'undefined') return '';
  if (window.ARCANA_API !== undefined) return window.ARCANA_API;
  return ['localhost', '127.0.0.1'].includes(window.location.hostname) ? '' : API;
}
// O teste não entra no ranking de verdade, só no histórico (marcado como teste).
export const apiUrl = () => (TESTING ? '' : historyUrl());

// Pontos (mapas e desafio) só saem do site de verdade.
const RANKED = /^(scores|daily)/;

async function call(options, path = 'scores') {
  const response = await fetch(`${RANKED.test(path) ? apiUrl() : historyUrl()}/${path}`, {
    ...options,
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`ranking: ${response.status}`);
  return response.json();
}

export const fetchScores = async () => sanitizeScores((await call()).scores);

// Com a conta aberta, o envio leva a sessão e a linha ganha o selo.
let sessionOf = () => '';
export const useSession = (fn) => (sessionOf = fn);
const sending = () => ({
  'Content-Type': 'application/json',
  ...(sessionOf() && { Authorization: `Bearer ${sessionOf()}` }),
});

export async function sendScore(entry) {
  const result = await call({
    method: 'POST',
    headers: sending(),
    body: JSON.stringify(entry),
  });
  return Number.isInteger(result.place) ? result.place : 0;
}

export const fetchDaily = async (day) =>
  sanitizeDailyRows((await call({}, `daily?day=${day}`)).rows);

export async function sendDaily(entry) {
  const result = await call(
    {
      method: 'POST',
      headers: sending(),
      body: JSON.stringify(entry),
    },
    'daily',
  );
  return Number.isInteger(result.place) ? result.place : 0;
}

// O histórico é só para equilibrar o jogo: se não der para enviar, segue a partida.
export const sendRun = (run) =>
  call(
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(run) },
    'runs',
  ).catch(() => {});

const DAY_KEY = 'arcana-dia';

// Primeira visita do aparelho no dia: serve para contar pessoas sem identificar ninguém.
function firstToday() {
  const today = new Date().toDateString();
  try {
    if (localStorage.getItem(DAY_KEY) === today) return false;
    localStorage.setItem(DAY_KEY, today);
  } catch {
    return false;
  }
  return true;
}

// Contagem de visitas e partidas. Se falhar, o jogo segue igual.
export function count(kind, extra) {
  if (!historyUrl()) return;
  const first = kind === 'visit' ? { first: firstToday() } : {};
  call(
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, ...first, ...extra }),
      keepalive: true,
    },
    'hit',
  ).catch(() => {});
}
