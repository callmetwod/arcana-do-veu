// Regras puras: sem DOM e sem Three.js, por isso são fáceis de testar.
import { HERBS, BATHS, CARDS, COMBOS, CRYSTALS, ALTAR } from './data.js';

export const isUnlocked = (save, char) => !char.need || save[char.need[0]] >= char.need[1];

// Como em Vampire Survivors: começa em 5 e cada nível pede um tanto fixo a mais.
export const xpForLevel = (level) => 5 + (level - 1) * 8;

const STAT_KEYS = [
  'speed',
  'dmg',
  'rate',
  'count',
  'pierce',
  'armor',
  'regen',
  'magnet',
  'xp',
  'coin',
  'range',
  'homing',
  'leech',
  'execute',
  'ward',
  'bolt',
  'boltMul',
  'nova',
  'novaArea',
  'aura',
  'auraArea',
  'moon',
  'freeze',
  'burn',
  'slow',
  'dodge',
  'herbRate',
  'thorns',
  'chain',
  'bathTime',
  'shield',
  'revive',
  'reviveHp',
];

export function computeStats({
  char,
  entity,
  altar = {},
  cards = {},
  combos = [],
  crystals = {},
  bath = null,
  blessing = null,
}) {
  const stats = Object.fromEntries(STAT_KEYS.map((key) => [key, 0]));
  stats.crit = 0.05;
  stats.hp = char.base.hp;

  const add = (effects, times = 1) => {
    for (const [key, value] of Object.entries(effects)) {
      if (key !== 'hp' && key !== 'heal') stats[key] += value * times;
    }
  };

  add({ ...char.base, hp: 0 });
  add(entity.fx);
  stats.hp += entity.fx.hp || 0;

  for (const upgrade of ALTAR) {
    const level = altar[upgrade.id] || 0;
    add(upgrade.fx, level);
    stats.hp += (upgrade.fx.hp || 0) * level;
  }
  for (const [id, level] of Object.entries(cards)) {
    const effects = CARDS[id].fx(level);
    add(effects);
    stats.hp += effects.hp || 0;
  }
  for (const combo of combos) add(combo.fx);
  for (const [id, level] of Object.entries(crystals)) add(CRYSTALS[id].fx, level);

  if (bath) {
    const { shield, heal, ...timed } = bath.fx;
    add(timed, bath.mul);
    stats.count += bath.count || 0;
  }

  if (blessing) add(blessing.fx);

  stats.hp = Math.max(30, stats.hp);
  stats.armor = Math.min(0.5, stats.armor);
  stats.dodge = Math.min(0.35, stats.dodge);
  stats.regen = softRegen(stats.regen);
  return stats;
}

export function bathFor(a, b) {
  const key = [a, b].sort().join('+');
  const special = BATHS[key];
  const fx = {};
  for (const herb of a === b ? [a] : [a, b]) {
    for (const [stat, value] of Object.entries(HERBS[herb].fx)) fx[stat] = (fx[stat] || 0) + value;
  }

  let name = `Banho de ${HERBS[a].n} e ${HERBS[b].n}`;
  if (a === b) name = `Banho forte de ${HERBS[a].n}`;
  if (special) name = special.n;

  let description =
    a === b ? `Efeito reforçado de ${HERBS[a].d}` : `Une ${HERBS[a].d} e ${HERBS[b].d}`;
  if (special) description += ` ${special.d}`;

  return { key, fx, mul: a === b ? 1.7 : 1, extra: special?.extra, n: name, d: description };
}

export const completesCombo = (cards, combo, id) =>
  combo.need.includes(id) && combo.need.some((other) => other !== id && cards[other]);

export const newCombos = (cards, active) =>
  COMBOS.filter((combo) => !active.includes(combo) && combo.need.every((id) => cards[id]));

// Números de cada ataque, já com os bônus da partida.
export function weaponSpec(id, s) {
  const haste = 1 + s.rate;
  const power = 1 + s.dmg;
  const specs = {
    cartas: {
      cooldown: 0.62 / haste,
      damage: 13,
      amount: 1 + s.count,
      pierce: s.pierce,
      life: 0.75 + s.range * 0.09,
    },
    defumacao: {
      cooldown: 1.9 / haste,
      damage: 9,
      amount: 1 + s.count,
      radius: 1.5 + s.range * 0.2,
      duration: 2.8 + s.pierce * 0.6,
      drift: s.homing * 0.25,
    },
    dados: {
      cooldown: 1.05 / haste,
      damage: 13,
      amount: 1 + s.count,
      bounces: 1 + s.pierce,
      reach: 7 + s.range,
    },
    orbita: {
      cooldown: 0.4 / haste,
      damage: 21,
      amount: 3 + s.count,
      radius: 2 + s.range * 0.2,
      size: 0.5 + s.pierce * 0.12,
      spin: 3.4 * (1 + s.rate * 0.5),
    },
    prece: {
      cooldown: 1.5 / haste,
      damage: 30,
      amount: 1 + s.count,
      radius: 1.25 + s.pierce * 0.2,
      reach: 8 + s.range * 0.5,
      delay: 0.3,
      follow: s.homing,
    },
    arruda: {
      cooldown: 1.1 / haste,
      damage: 22,
      amount: 1 + s.count,
      reach: 3.1 + s.range * 0.3,
      arc: Math.min(Math.PI, 1.2 + s.pierce * 0.25),
    },
  };
  return { ...specs[id], damage: specs[id].damage * power };
}

// Cada partida comporta poucos arcanos diferentes: é preciso escolher uma build.
export const ARCANA_SLOTS = 9;

// A cura contínua rende cada vez menos: acima de 2 de vida/s, só um terço conta.
export const softRegen = (value) => (value <= 2 ? value : 2 + (value - 2) / 3);
// Curar ao libertar espíritos tem intervalo, para a multidão não virar vida infinita.
export const LEECH_REST = 1;
// Cercada, cada espírito encostado a mais aumenta o golpe, até dobrar.
export const swarmDamage = (touching) => 1 + 0.2 * Math.min(5, Math.max(0, touching - 1));

// Depois de 5 min o modo infinito aperta sem teto, até ninguém aguentar.
export function infinitePressure(seconds) {
  const minutes = Math.max(0, seconds - 300) / 60;
  return {
    hp: 1.22 ** minutes,
    damage: 1 + 0.3 * minutes,
    speed: Math.min(1.45, 1 + 0.045 * minutes),
    healing: Math.max(0, 1 - 0.14 * minutes),
  };
}

export const maxLevel = (id, soul) => (soul && CARDS[id].bonus) || CARDS[id].max;

// Sorteia até 3 arcanos. Os que você já tem, ou que fecham um combo, pesam mais.
// Na carta da alma, o nível bônus que estiver pronto sempre aparece.
export function drawArcana(cards, random = Math.random, soul = false, slots = ARCANA_SLOTS) {
  const full = Object.keys(cards).length >= slots;
  const pool = Object.keys(CARDS).filter(
    (id) => (cards[id] || 0) < maxLevel(id, soul) && (!full || cards[id]),
  );
  const ready = soul ? pool.filter((id) => (cards[id] || 0) >= CARDS[id].max) : [];
  for (const id of ready) pool.splice(pool.indexOf(id), 1);
  const choices = ready.slice(0, 3);
  while (choices.length < 3 && pool.length) {
    const weights = pool.map(
      (id) => (cards[id] ? 2 : 1) + (COMBOS.some((c) => completesCombo(cards, c, id)) ? 1.5 : 0),
    );
    let roll = random() * weights.reduce((sum, w) => sum + w, 0);
    let index = 0;
    while (index < pool.length - 1 && (roll -= weights[index]) > 0) index++;
    choices.push(...pool.splice(index, 1));
  }
  return choices;
}

export function runReward({ coins, time, won, coinBonus, random, map }) {
  const base = coins + time / 6 + (won ? 100 : 0);
  return Math.round(base * (1 + coinBonus) * (random ? 1.25 : 1) * (1 + 0.3 * (map - 1)));
}
