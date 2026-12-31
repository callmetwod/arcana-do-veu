// Regras do save na nuvem, sem tela e sem rede: o que é progresso, quem vale e como juntar.
import { sanitize } from './save.js';

// Ajustes de som e imagem são de cada aparelho e nunca viajam.
const LOCAL = [
  'mute',
  'music',
  'musicVol',
  'sfxVol',
  'shake',
  'buzz',
  'quality',
  'slow',
  'outline',
  'night',
  'calm',
  'loreOff',
  'seen',
  'cloudTip',
];
// O que se compra com moedas: tem que vir inteiro de um lado só, senão a compra duplica.
const SPENT = ['coins', 'altar', 'pets', 'pet'];

export function progress(save) {
  const clean = sanitize(save);
  for (const key of LOCAL) delete clean[key];
  return clean;
}

// Chaves em ordem, para dois saves iguais virarem o mesmo texto.
const stable = (value) =>
  Array.isArray(value)
    ? value.map(stable)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, stable(value[key])]),
        )
      : value;
export const print = (save) => JSON.stringify(stable(progress(save)));

const spent = (save) => JSON.stringify(stable(SPENT.map((key) => progress(save)[key])));
const untouched = (save) =>
  !save.coins &&
  !save.kills &&
  !save.wins &&
  !Object.keys(save.altar ?? {}).length &&
  !Object.keys(save.pets ?? {}).length;

// `base` é o progresso na última sincronização deste aparelho, se houve uma.
export function decide(local, cloud, base) {
  if (!cloud) return 'push';
  const mine = print(local);
  const theirs = print(cloud);
  if (mine === theirs) return 'same';
  if (base && mine === base) return 'pull';
  if (base && theirs === base) return 'push';
  if (untouched(local)) return 'pull';
  if (untouched(cloud) || spent(local) === spent(cloud)) return 'merge';
  return 'ask';
}

const max = (a, b) => Math.max(a || 0, b || 0);
const both = (a = [], b = []) => [...new Set([...a, ...b])];
const maxEach = (a = {}, b = {}) =>
  Object.fromEntries(both(Object.keys(a), Object.keys(b)).map((k) => [k, max(a[k], b[k])]));

// Junta dois progressos. Desbloqueios e recordes somam; moedas e compras vêm de `keep`.
export function combine(local, cloud, keep = 'cloud') {
  const [main, other] = keep === 'local' ? [local, cloud] : [cloud, local];
  const out = { ...local, ...progress(main) };
  for (const key of ['kills', 'helped', 'baths', 'boss1', 'wins', 'best', 'cleared'])
    out[key] = max(local[key], cloud[key]);
  for (const key of ['lore', 'combos', 'goals', 'heroes']) out[key] = both(local[key], cloud[key]);
  out.tutorial = !!(local.tutorial || cloud.tutorial);
  out.scores = [...(main.scores ?? []), ...(other.scores ?? [])];
  out.hero = { ...other.hero, ...main.hero };
  for (const id of Object.keys(out.hero))
    out.hero[id] = maxEach(local.hero?.[id], cloud.hero?.[id]);
  out.daily = {
    ...((main.daily?.day ?? '') >= (other.daily?.day ?? '') ? main.daily : other.daily),
    days: max(local.daily?.days, cloud.daily?.days),
    wins: max(local.daily?.wins, cloud.daily?.wins),
  };
  out.name = main.name || other.name;
  return sanitize(out);
}

// Aplica o progresso da nuvem sem mexer nos ajustes deste aparelho.
export function adopt(local, cloud) {
  const out = { ...progress(cloud) };
  for (const key of LOCAL) if (key in local) out[key] = local[key];
  return sanitize(out);
}
