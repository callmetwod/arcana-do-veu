// Ranking geral: recebe pontuações do jogo e devolve os melhores de cada quadro.
import {
  BOARD_SIZE,
  INFINITE,
  MAX_BOARD,
  boardOf,
  cleanName,
  isRanked,
  versionOf,
} from '../src/ranking.js';
import { HISTORY_SIZE, cleanRun } from '../src/history.js';
import { betterDaily, dayOf, validDay } from '../src/daily.js';
import { GOOGLE_CLIENT_ID } from '../src/config.js';
import { digest, googleKeys, hex, verifyGoogle } from './auth.js';

const SITE = 'https://callmetwod.github.io';
const TEST_SITE = 'https://raw.githack.com';
// O endereço de teste lê o ranking e entra no histórico, mas não envia pontos.
const ORIGINS = [SITE, TEST_SITE];
// Uma partida dura minutos: envios mais seguidos que isto são abuso.
const WAIT_MS = 10_000;
const RESET = 'infinito-regras-2';
// Menos que isto não dá nem para os três chefes chegarem.
const MIN_WIN = 150;
// Contagem anônima por dia: nada de IP, nome ou identificador fica guardado.
const KINDS = ['visit', 'start', 'end'];
const STATS_DAYS = 400;
const HIT_WAIT_MS = 2000;
const SAVE_LIMIT = 20_000;
const SESSIONS = 10;
const LOGIN_WAIT_MS = 3000;
const emptyDay = () => ({ visits: 0, people: 0, starts: 0, ends: 0, wins: 0 });
// O dia vira à meia-noite de Brasília.
const today = (now = Date.now()) =>
  new Date(now).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

export function tally(stats, hit, day, where) {
  const counts = structuredClone(stats[day] ?? {});
  const c = (counts[where] ??= emptyDay());
  if (hit.kind === 'visit') {
    c.visits++;
    if (hit.first) c.people++;
  } else if (hit.kind === 'start') c.starts++;
  else {
    c.ends++;
    if (hit.won) c.wins++;
  }
  const all = { ...stats, [day]: counts };
  return Object.fromEntries(Object.entries(all).sort().slice(-STATS_DAYS));
}
// Registros criados durante os testes, apagados uma única vez.
const CLEANUP = 'sem-tst';

// Barra o que o jogo não teria como produzir. Não impede quem quiser trapacear de verdade.
export function validate(input) {
  const name = cleanName(input?.name);
  const { board, time, kills, won } = input ?? {};
  const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  if (!name || !whole(board, INFINITE, MAX_BOARD) || !whole(time, 1, 6 * 3600)) return null;
  // Nos mapas cheios, um baralho no máximo passa fácil de dez espíritos por segundo.
  if (!whole(kills, 0, time * 30 + 200) || typeof won !== 'boolean') return null;
  // Com tudo no máximo os chefes se adiantam, então a vitória pode vir antes dos 6:00.
  if (won && (board === INFINITE || time < MIN_WIN)) return null;
  const v = versionOf(input);
  if (!isRanked(v)) return null;
  return { name, board, time, kills, won, v };
}

// No ranking geral cada nome aparece uma vez por quadro, com o seu melhor resultado.
export function merge(scores, entry) {
  const v = versionOf(entry);
  const here = (s) => s.board === entry.board && versionOf(s) === v;
  const same = (s) => here(s) && s.name.toLowerCase() === entry.name.toLowerCase();
  const rivals = scores.filter((s) => here(s) && !same(s));
  const best = boardOf([...scores.filter(same), entry], entry.board, v)[0];
  const top = boardOf([...rivals, best], entry.board, v).slice(0, BOARD_SIZE);
  return {
    scores: [...scores.filter((s) => !here(s)), ...top],
    place: top.indexOf(best) + 1,
  };
}

const DAYS_KEPT = 7;

// Tiragem do dia: só aceita a data de hoje ou a de ontem (partida que virou a meia-noite).
export function validateDaily(input, now = Date.now()) {
  const name = cleanName(input?.name);
  const { day, time, kills, won } = input ?? {};
  const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  if (!name || ![dayOf(now), dayOf(now - 864e5)].includes(day)) return null;
  if (!whole(time, 1, 3600) || !whole(kills, 0, time * 30 + 200) || typeof won !== 'boolean')
    return null;
  if (won && time < MIN_WIN) return null;
  return { name, day, time, kills, won };
}

export function mergeDaily(rows, { name, time, kills, won, g }) {
  const same = (r) => r.name.toLowerCase() === name.toLowerCase();
  let best = { name, time, kills, won, ...(g && { g }) };
  const old = rows.find(same);
  if (old && !betterDaily(best, old)) best = old;
  const top = [...rows.filter((r) => !same(r)), best]
    .sort((a, b) => (betterDaily(a, b) ? -1 : 1))
    .slice(0, BOARD_SIZE);
  return { rows: top, place: top.indexOf(best) + 1 };
}

// Versões antigas continuam guardadas, só deixam de ser enviadas ao jogo.
const visible = (scores) => scores.filter((s) => isRanked(versionOf(s)));

export class Ranking {
  constructor(ctx, env, keys = googleKeys) {
    this.ctx = ctx;
    this.keys = keys;
    this.recent = new Map();
  }

  // Quem está logado neste pedido: { key: resumo da sessão, uid } ou null.
  async who(request) {
    const token = request.headers.get('Authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
    if (!token) return null;
    const key = `session:${await digest(token)}`;
    const session = await this.ctx.storage.get(key);
    return session ? { key, ...session } : null;
  }

  async login(request) {
    const who = 'login:' + (request.headers.get('CF-Connecting-IP') ?? 'local');
    if (Date.now() - (this.recent.get(who) ?? 0) < LOGIN_WAIT_MS)
      return Response.json({ error: 'muitos envios' }, { status: 429 });
    this.recent.set(who, Date.now());
    const text = await request.text();
    let credential;
    try {
      credential = text.length < 5000 ? JSON.parse(text).credential : '';
    } catch {
      credential = '';
    }
    const sub = await verifyGoogle(credential, GOOGLE_CLIENT_ID, this.keys);
    if (!sub) return Response.json({ error: 'login inválido' }, { status: 401 });
    const uid = await digest(`google:${sub}`);
    const session = hex(crypto.getRandomValues(new Uint8Array(32)));
    const key = `session:${await digest(session)}`;
    const open = [...((await this.ctx.storage.get(`sessions:${uid}`)) ?? []), key];
    // Os aparelhos mais antigos saem quando passa do limite.
    for (const old of open.slice(0, -SESSIONS)) await this.ctx.storage.delete(old);
    await this.ctx.storage.put(`sessions:${uid}`, open.slice(-SESSIONS));
    // A sessão carrega onde nasceu: uma aberta no endereço de teste nunca toca o save de verdade.
    const test = request.headers.get('Origin') !== SITE;
    await this.ctx.storage.put(key, { uid, test });
    return Response.json({ session });
  }

  // O save na nuvem. O endereço de teste tem o seu, para não misturar com o de verdade.
  async cloud(request, path) {
    const user = await this.who(request);
    if (!user) return Response.json({ error: 'entre de novo' }, { status: 401 });
    const slot = user.test ? 'save-test' : 'save';
    const key = `${slot}:${user.uid}`;
    if (path === '/logout') {
      await this.ctx.storage.delete(user.key);
      return Response.json({ ok: true });
    }
    if (request.method === 'DELETE') {
      if (user.test) {
        await this.ctx.storage.delete(key);
        await this.ctx.storage.delete(user.key);
        return Response.json({ ok: true });
      }
      for (const s of (await this.ctx.storage.get(`sessions:${user.uid}`)) ?? [])
        await this.ctx.storage.delete(s);
      for (const name of [`sessions:`, `save:`, `save-test:`])
        await this.ctx.storage.delete(name + user.uid);
      return Response.json({ ok: true });
    }
    const stored = (await this.ctx.storage.get(key)) ?? { data: null, rev: 0 };
    if (request.method === 'GET') return Response.json(stored);
    const text = await request.text();
    let body;
    try {
      body = text.length < SAVE_LIMIT ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    const { data, rev } = body ?? {};
    if (!data || typeof data !== 'object' || Array.isArray(data) || !Number.isInteger(rev))
      return Response.json({ error: 'save inválido' }, { status: 400 });
    // Gravar por cima de uma versão que o aparelho não viu apagaria progresso.
    if (rev !== stored.rev) return Response.json(stored, { status: 409 });
    await this.ctx.storage.put(key, { data, rev: rev + 1 });
    return Response.json({ rev: rev + 1 });
  }

  // Guarda as últimas partidas, só com a data por conta do servidor.
  async runs(request) {
    const runs = (await this.ctx.storage.get('runs')) ?? [];
    if (request.method === 'GET') return Response.json({ runs });
    const who = 'runs:' + (request.headers.get('CF-Connecting-IP') ?? 'local');
    if (Date.now() - (this.recent.get(who) ?? 0) < WAIT_MS)
      return Response.json({ error: 'muitos envios' }, { status: 429 });
    const text = await request.text();
    let run;
    try {
      run = text.length < 3000 ? cleanRun(JSON.parse(text)) : null;
    } catch {
      run = null;
    }
    if (!run) return Response.json({ error: 'partida inválida' }, { status: 400 });
    this.recent.set(who, Date.now());
    const test = request.headers.get('Origin') !== SITE;
    runs.push({ at: new Date().toISOString(), test, ...run });
    await this.ctx.storage.put('runs', runs.slice(-HISTORY_SIZE));
    return Response.json({ ok: true });
  }

  async count(request) {
    const stats = (await this.ctx.storage.get('stats')) ?? {};
    if (request.method === 'GET') return Response.json({ days: stats });
    const text = await request.text();
    let hit;
    try {
      hit = text.length < 100 ? JSON.parse(text) : null;
    } catch {
      hit = null;
    }
    if (!KINDS.includes(hit?.kind)) return Response.json({ error: 'inválido' }, { status: 400 });
    // O IP só fica na memória por instantes, para barrar repetição em rajada.
    const who = `${hit.kind}:${request.headers.get('CF-Connecting-IP') ?? 'local'}`;
    if (Date.now() - (this.recent.get(who) ?? 0) < HIT_WAIT_MS)
      return Response.json({ error: 'muitos envios' }, { status: 429 });
    this.recent.set(who, Date.now());
    const where = request.headers.get('Origin') === SITE ? 'site' : 'test';
    await this.ctx.storage.put('stats', tally(stats, hit, today(), where));
    return Response.json({ ok: true });
  }

  async daily(request) {
    const days = (await this.ctx.storage.get('daily')) ?? {};
    if (request.method === 'GET') {
      const day = new URL(request.url).searchParams.get('day');
      return Response.json({ rows: validDay(day) ? (days[day] ?? []) : [] });
    }
    const who = 'daily:' + (request.headers.get('CF-Connecting-IP') ?? 'local');
    if (Date.now() - (this.recent.get(who) ?? 0) < WAIT_MS)
      return Response.json({ error: 'muitos envios' }, { status: 429 });
    const text = await request.text();
    let entry;
    try {
      entry = text.length < 500 ? validateDaily(JSON.parse(text)) : null;
    } catch {
      entry = null;
    }
    if (!entry) return Response.json({ error: 'pontuação inválida' }, { status: 400 });
    this.recent.set(who, Date.now());
    if (await this.who(request)) entry.g = true;
    const result = mergeDaily(days[entry.day] ?? [], entry);
    const kept = Object.entries({ ...days, [entry.day]: result.rows })
      .sort()
      .slice(-DAYS_KEPT);
    await this.ctx.storage.put('daily', Object.fromEntries(kept));
    return Response.json(result);
  }

  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === '/login') return this.login(request);
    if (path === '/save' || path === '/logout') return this.cloud(request, path);
    if (path === '/runs') return this.runs(request);
    if (path === '/daily') return this.daily(request);
    if (path === '/hit' || path === '/stats') return this.count(request);
    let scores = (await this.ctx.storage.get('scores')) ?? [];
    // O modo infinito mudou de regras: as marcas antigas saem uma única vez.
    if (!(await this.ctx.storage.get(RESET))) {
      scores = scores.filter((s) => s.board !== INFINITE);
      await this.ctx.storage.put('scores', scores);
      await this.ctx.storage.put(RESET, true);
    }
    if (!(await this.ctx.storage.get(CLEANUP))) {
      scores = scores.filter((s) => s.name.toLowerCase() !== 'tst');
      await this.ctx.storage.put('scores', scores);
      await this.ctx.storage.put(CLEANUP, true);
    }
    if (request.method === 'GET') return Response.json({ scores: visible(scores) });

    const who = request.headers.get('CF-Connecting-IP') ?? 'local';
    if (Date.now() - (this.recent.get(who) ?? 0) < WAIT_MS)
      return Response.json({ error: 'muitos envios' }, { status: 429 });
    const text = await request.text();
    let entry;
    try {
      entry = text.length < 500 ? validate(JSON.parse(text)) : null;
    } catch {
      entry = null;
    }
    if (!entry) return Response.json({ error: 'pontuação inválida' }, { status: 400 });

    this.recent.set(who, Date.now());
    if (await this.who(request)) entry.g = true;
    const result = merge(scores, entry);
    await this.ctx.storage.put('scores', result.scores);
    return Response.json({ scores: visible(result.scores), place: result.place });
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const { pathname } = new URL(request.url);
    const methods = {
      '/scores': ['GET', 'POST'],
      '/runs': ['GET', 'POST'],
      '/daily': ['GET', 'POST'],
      '/hit': ['POST'],
      '/stats': ['GET'],
      '/login': ['POST'],
      '/logout': ['POST'],
      '/save': ['GET', 'PUT', 'DELETE'],
    };
    if (!methods[pathname]?.includes(request.method))
      return new Response('Não encontrado', { status: 404, headers: cors });
    const allowed = ['/scores', '/daily'].includes(pathname) ? [SITE] : ORIGINS;
    const account = ['/login', '/logout', '/save'].includes(pathname);
    // A conta só atende o jogo: nem leitura vinda de outro endereço.
    if ((request.method !== 'GET' || account) && !allowed.includes(origin))
      return new Response('Origem não permitida', { status: 403, headers: cors });

    const stub = env.RANKING.get(env.RANKING.idFromName('geral'));
    const response = await stub.fetch(request);
    return new Response(response.body, {
      status: response.status,
      headers: { ...Object.fromEntries(response.headers), ...cors },
    });
  },
};
