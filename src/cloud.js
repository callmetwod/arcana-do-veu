// Conta Google e save na nuvem. Só existe no site: os portais usam a conta deles.
import { GOOGLE_CLIENT_ID } from './config.js';
import { historyUrl } from './online.js';
import { adopt, combine, decide, print } from './sync.js';

const KEY = 'arcana-conta';
const PUSH_WAIT_MS = 3000;

const portal = () => typeof window.ARCANA_LANG !== 'undefined';
export const cloudOn = () => !portal() && !!historyUrl();
// Navegadores de dentro de outros apps: o Google não deixa entrar por eles.
export const inApp = (agent = navigator.userAgent) =>
  /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|; wv\)/.test(agent);

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};
let account = {};
let game;
let timer;
let busy = false;

function keep(next) {
  account = next;
  try {
    if (next.session) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento, a conta vale só até fechar.
  }
}

export const signedIn = () => !!account.session;
export const session = () => account.session ?? '';

async function call(path, method = 'GET', body) {
  const response = await fetch(`${historyUrl()}/${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(account.session && { Authorization: `Bearer ${account.session}` }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 401) keep({});
  const data = await response.json().catch(() => ({}));
  if (!response.ok && response.status !== 409)
    throw Object.assign(new Error(`nuvem: ${response.status}`), { status: response.status });
  return { ...data, conflict: response.status === 409 };
}

/*
 * Sincroniza o aparelho com a nuvem. `game` diz como ler e trocar o save, quando dá para
 * mexer nele e como perguntar qual lado manter.
 */
export async function sync() {
  if (!cloudOn() || !signedIn() || busy || !game.idle()) return;
  busy = true;
  try {
    for (let tries = 0; tries < 2; tries++) {
      const { data, rev } = await call('save');
      const local = game.read();
      const action = decide(local, data, account.base);
      let next = local;
      if (action === 'pull') next = adopt(local, data);
      if (action === 'merge') next = combine(local, data);
      if (action === 'ask') next = combine(local, data, await game.ask(local, data));
      if (next !== local) game.write(next);
      if (action !== 'same' && action !== 'pull') {
        const sent = await call('save', 'PUT', { data: game.read(), rev });
        // Outro aparelho gravou no meio do caminho: olha de novo.
        if (sent.conflict) continue;
      }
      keep({ ...account, base: print(game.read()) });
      game.done(true);
      return;
    }
  } catch (error) {
    console.warn(error);
    game.done(false);
  } finally {
    busy = false;
  }
}

// O save mudou: espera a poeira baixar e envia.
export function touch() {
  if (!cloudOn() || !signedIn() || busy) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (print(game.read()) !== account.base) sync();
  }, PUSH_WAIT_MS);
}

export async function signIn(credential) {
  const { session: token } = await call('login', 'POST', { credential });
  keep({ session: token });
  await sync();
}

export function signOut() {
  call('logout', 'POST').catch(() => {});
  keep({});
}

export async function erase() {
  await call('save', 'DELETE');
  keep({});
}

let script;
// O botão é desenhado pelo próprio Google, e o script dele só carrega quando é pedido.
export function googleButton(box, onCredential) {
  script ??= new Promise((resolve, reject) => {
    if (window.google?.accounts) return resolve();
    const tag = document.createElement('script');
    tag.src = 'https://accounts.google.com/gsi/client';
    tag.onload = resolve;
    tag.onerror = () => {
      script = undefined;
      reject(new Error('sem o Google'));
    };
    document.head.appendChild(tag);
  });
  return script.then(() => {
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => onCredential(response.credential),
    });
    window.google.accounts.id.renderButton(box, {
      theme: 'filled_black',
      size: 'large',
      shape: 'rectangular',
      width: 260,
    });
  });
}

export function initCloud(hooks) {
  game = hooks;
  account = read();
  if (!cloudOn()) return;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync();
    else touch();
  });
  sync();
}
