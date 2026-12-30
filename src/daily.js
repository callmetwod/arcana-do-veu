// Desafio do dia: a mesma data dá a mesma personagem, o mesmo mapa e as mesmas três cartas.
import { CARDS, CHARS, ENTITIES } from './data.js';
import { cleanName } from './ranking.js';

// O dia vira à meia-noite de Brasília, para todo mundo jogar a mesmo desafio.
export const dayOf = (now = Date.now()) =>
  new Date(now).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

// Sorteio repetível (mulberry32) a partir de um texto.
export function seeded(text) {
  let a = 2166136261;
  for (const c of String(text)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (list, random) => list[Math.floor(random() * list.length)];

// Uma carta que ajuda, uma que pesa e uma que muda o jeito de jogar.
// "card" é a ilustração; o resto é o que a partida aplica.
export const OMENS = {
  ajuda: [
    { id: 'sol', card: 'sol', d: '+30% de dano', fx: { dmg: 0.3 } },
    { id: 'mago', card: 'mago', d: 'Ataca 25% mais rápido', fx: { rate: 0.25 } },
    { id: 'imperatriz', card: 'imperatriz', d: 'O dobro de ervas pelo chão', fx: { herbRate: 1 } },
    { id: 'sacerdotisa', card: 'sacerdotisa', d: '+4 trocas de cartas', rerolls: 4 },
    { id: 'estrela', card: 'estrela', d: '+1,5 de vida por segundo', fx: { regen: 1.5 } },
    {
      id: 'julgamento',
      card: 'julgamento',
      d: 'Volta à vida uma vez',
      fx: { revive: 1, reviveHp: 0.5 },
    },
  ],
  peso: [
    { id: 'diabo', card: 'diabo', d: '30 a menos de vida máxima', hp: -30 },
    { id: 'torre', card: 'torre', d: 'Os golpes dos espíritos doem 30% mais', hurt: 1.3 },
    { id: 'morte', card: 'morte', d: 'Toda cura vale a metade', heal: 0.5 },
    { id: 'enforcado', card: 'enforcado', d: 'Você anda 12% mais devagar', fx: { speed: -0.12 } },
    { id: 'lua', card: 'lua', d: 'Vêm 35% mais espíritos', crowd: 1.35 },
    { id: 'forca', card: 'forca', d: 'Os espíritos têm 35% mais vida', foeHp: 1.35 },
  ],
  virada: [
    { id: 'louco', card: 'louco', d: 'Começa com dois arcanos sorteados', gifts: 2 },
    {
      id: 'mundo',
      card: 'mundo',
      d: 'Só 6 arcanos cabem, mas +25% de dano',
      slots: 6,
      fx: { dmg: 0.25 },
    },
    {
      id: 'carro',
      card: 'carro',
      d: 'Tudo corre: você e os espíritos 20% mais rápidos',
      foeSpeed: 1.2,
      fx: { speed: 0.2 },
    },
    { id: 'roda', card: 'roda', d: 'Experiência e moedas 40% maiores', fx: { xp: 0.4, coin: 0.4 } },
    {
      id: 'eremita',
      card: 'eremita',
      d: 'Poucos espíritos, mas cada um com o dobro de vida',
      crowd: 0.55,
      foeHp: 2,
    },
    { id: 'temperanca', card: 'temperanca', d: 'Começa com duas ervas de cada', herbs: 2 },
  ],
};

export function dailyFor(day = dayOf()) {
  const random = seeded(`arcana:${day}`);
  const omens = Object.values(OMENS).map((list) => pick(list, random));
  return {
    day,
    char: pick(CHARS, random).id,
    ent: pick(ENTITIES, random).id,
    map: pick([1, 1, 2, 2, 3], random),
    omens,
  };
}

// Junta as três cartas num só conjunto de regras.
export function omenRules(omens = []) {
  const rules = {
    fx: {},
    hp: 0,
    hurt: 1,
    heal: 1,
    crowd: 1,
    foeHp: 1,
    foeSpeed: 1,
    rerolls: 0,
    slots: null,
    gifts: 0,
    herbs: 0,
  };
  for (const omen of omens) {
    for (const [key, value] of Object.entries(omen.fx ?? {}))
      rules.fx[key] = (rules.fx[key] || 0) + value;
    for (const key of ['hurt', 'heal', 'crowd', 'foeHp', 'foeSpeed']) rules[key] *= omen[key] ?? 1;
    for (const key of ['hp', 'rerolls', 'gifts', 'herbs']) rules[key] += omen[key] ?? 0;
    if (omen.slots) rules.slots = omen.slots;
  }
  return rules;
}

// Os arcanos de presente d'O Louco também são iguais para todos.
export function giftCards(day, count, have = {}) {
  const random = seeded(`presente:${day}`);
  const pool = Object.keys(CARDS).filter((id) => !have[id]);
  return Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

export const validDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day);

// Vencer vale mais, e o mais rápido lidera. Perdendo, lidera quem durou mais.
export function betterDaily(a, b) {
  if (!b) return true;
  if (a.won !== b.won) return a.won;
  if (a.time !== b.time) return a.won ? a.time < b.time : a.time > b.time;
  return a.kills > b.kills;
}

export function sanitizeDailyRows(input) {
  if (!Array.isArray(input)) return [];
  const count = (v) => (Number.isFinite(v) ? Math.min(1e7, Math.max(0, Math.floor(v))) : 0);
  return input
    .slice(0, 10)
    .map((raw) => ({
      name: cleanName(raw?.name),
      won: raw?.won === true,
      time: count(raw?.time),
      kills: count(raw?.kills),
      ...(raw?.g === true && { g: true }),
    }))
    .filter((row) => row.name);
}
