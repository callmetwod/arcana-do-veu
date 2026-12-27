// Espíritos, maldições e chefes: números e comportamento de cada um.
import { MODEL } from './models.js';
import { rand } from './utils.js';

export const TYPES = {
  ghost: { hp: 20, sp: 1.7, dmg: 9, r: 0.55, xp: 1, g: () => MODEL.ghost('#9fead9') },
  wisp: { hp: 12, sp: 3.1, dmg: 7, r: 0.4, xp: 1, g: MODEL.wisp },
  brute: { hp: 85, sp: 1.1, dmg: 18, r: 0.8, xp: 4, g: MODEL.brute },
  crier: { hp: 35, sp: 1.4, dmg: 8, r: 0.55, xp: 2, g: MODEL.crier, shoot: 3.2 },
  olho: { hp: 26, sp: 1.3, dmg: 7, r: 0.5, xp: 2, g: MODEL.olho, shoot: 2.6, range: 8 },
  encosto: { hp: 45, sp: 2, dmg: 6, r: 0.55, xp: 2, g: MODEL.encosto, clings: true },
  demanda: { hp: 40, sp: 1.6, dmg: 14, r: 0.65, xp: 3, g: MODEL.demanda, brain: 'demanda' },
  inveja: { hp: 40, sp: 1.8, dmg: 11, r: 0.6, xp: 3, g: MODEL.inveja, envies: true },
  reflexo: { hp: 30, sp: 2.2, dmg: 9, r: 0.6, xp: 1, g: MODEL.lua, size: 0.45 },

  widow: { boss: 'A Viúva do Véu', short: 'Viúva', sp: 1.2, g: MODEL.widow },
  quebranto: { boss: 'O Quebranto', short: 'Quebranto', sp: 1.1, g: MODEL.quebranto, size: 1.15 },
  lua: { boss: 'A Lua Invertida', short: 'Lua Invertida', sp: 1.3, g: MODEL.lua, size: 1.25 },
  collector: {
    boss: 'O Colecionador de Sombras',
    short: 'Colecionador',
    sp: 1.5,
    g: MODEL.collector,
  },
  encostoMor: {
    boss: 'O Grande Encosto',
    short: 'Grande Encosto',
    sp: 1.4,
    g: MODEL.encosto,
    size: 2.4,
    clings: true,
  },
  diabo: { boss: 'O Diabo Invertido', short: 'Diabo Invertido', sp: 1.5, g: MODEL.diabo },
  praga: {
    boss: 'A Praga Rogada',
    short: 'Praga',
    sp: 1.7,
    g: MODEL.praga,
    size: 1.8,
    // Mais vida que os outros chefes da mesma hora.
    tough: 1.8,
  },
  ouro: { boss: 'O Ouro Amaldiçoado', short: 'Ouro Amaldiçoado', sp: 1.4, g: MODEL.ouro },
  roda: { boss: 'A Roda Invertida', short: 'Roda Invertida', sp: 1.5, g: MODEL.roda },
};

export function createFoes({ shot, summon, hazard, ring, beep, player, quake }) {
  const circle = (e, n, turn, speed, dmg) => {
    const q = e.m.position;
    for (let i = 0; i < n; i++) shot(q.x, q.z, (i / n) * 6.283 + turn, speed, dmg, e.type);
    quake(e.type, q.x, q.z, 2);
  };
  const fan = (e, aim, n, speed, dmg) => {
    for (let i = 0; i < n; i++)
      shot(e.m.position.x, e.m.position.z, aim + (i - (n - 1) / 2) * 0.22, speed, dmg, e.type);
  };
  // Parado um instante, avisando, e depois investe em linha reta.
  const charge = (e, color, warn = 0.8) => {
    e.wind = warn;
    const q = e.m.position;
    ring(color, q.x, q.z, e.r * 2.5, 0.8, warn);
    beep(110, 0.5, 'sawtooth', 0.05, 120);
  };
  const around = (q, type, n, spread = 2) => {
    for (let i = 0; i < n; i++)
      summon(type, [q.x + rand(-spread, spread), q.z + rand(-spread, spread)]);
  };
  const traps = (n, spread, options) => {
    const p = player();
    for (let i = 0; i < n; i++)
      hazard({
        x: p.x + (i ? rand(-spread, spread) : 0),
        z: p.z + (i ? rand(-spread, spread) : 0),
        ...options,
      });
  };

  // Cada ataque devolve em quantos segundos vem o próximo.
  const BRAINS = {
    demanda(e, aim, d) {
      if (d > 8) return 0.3;
      charge(e, '#b9a5ff', 0.7);
      return 3.4;
    },
    widow(e) {
      const q = e.m.position;
      if (e.n % 3 === 0) around(q, 'ghost', 4);
      else {
        circle(e, 14, e.n * 0.22, 3.6, 11);
        ring('#ff4f86', q.x, q.z, 1, 3, 0.4);
        beep(220, 0.3, 'sine', 0.07, 200);
      }
      return 3.4;
    },
    quebranto(e, aim) {
      if (e.n % 3 === 0) around(e.m.position, 'olho', 2, 3);
      else fan(e, aim, 5, 4.2, 12);
      return 2.6;
    },
    lua(e) {
      const q = e.m.position;
      const p = player();
      if (e.n % 3 === 0) around(p, 'reflexo', 3, 5);
      else if (e.n % 3 === 1) {
        // Some e reaparece perto, como um reflexo na água.
        const a = rand(0, 6.283);
        ring('#c3cfff', q.x, q.z, 2.5, 0.3, 0.4);
        q.x = p.x + Math.sin(a) * 6;
        q.z = p.z + Math.cos(a) * 6;
        ring('#c3cfff', q.x, q.z, 0.3, 2.5, 0.4);
      } else {
        circle(e, 16, e.n * 0.4, 3.4, 13);
        circle(e, 8, e.n * -0.4, 5, 13);
      }
      return 2.4;
    },
    collector(e) {
      if (e.n % 2) {
        charge(e, '#35e0c8');
        return 2.6;
      }
      const q = e.m.position;
      for (let i = 0; i < 22; i++)
        shot(q.x, q.z, (i / 22) * 6.283 + e.n * 0.4, i % 2 ? 3 : 4.4, 13, e.type);
      return 2.8;
    },
    encostoMor(e) {
      if (e.n % 2) traps(3, 3, { r: 1.7, warn: 1.1, dmg: 12, slow: 2.5, color: '#9b8cff' });
      else around(e.m.position, 'encosto', 3);
      return 3;
    },
    diabo(e, aim) {
      if (e.n % 3 === 0) charge(e, '#ff5a3d');
      else {
        // Correntes: quem fica no círculo é preso.
        traps(1, 0, { r: 1.8, warn: 1, dmg: 18, slow: 1.6, hold: true, color: '#ff5a3d' });
        fan(e, aim, 3, 4.6, 14);
      }
      return 2.4;
    },
    praga(e) {
      const q = e.m.position;
      const pools = (n) => traps(n, 4, { r: 1.6, warn: 1, dmg: 14, slow: 1.5, color: '#9fe06a' });
      if (e.n % 3 === 0) {
        around(q, 'wisp', 6);
        circle(e, 10, e.n * 0.3, 3.2, 12);
      } else if (e.n % 3 === 1) pools(5);
      else {
        circle(e, 16, e.n * 0.3, 3.8, 12);
        pools(2);
      }
      // Ferida, ela se desespera e ataca mais depressa.
      return e.hp < e.max / 2 ? 1.9 : 2.6;
    },
    ouro(e, aim) {
      if (e.n % 2) fan(e, aim, 7, 4.4, 14);
      else charge(e, '#ffd23f');
      return 2.3;
    },
    roda(e) {
      const q = e.m.position;
      // A sorte vira a cada giro.
      if (e.n % 3 === 0) {
        circle(e, 18, e.n * 0.3, 3.2, 14);
        circle(e, 12, e.n * -0.3, 4.8, 14);
      } else if (e.n % 3 === 1) charge(e, '#ffd23f', 0.7);
      else {
        traps(3, 3.5, { r: 1.6, warn: 1, dmg: 16, color: '#d9a5ff' });
        around(q, 'demanda', 2, 3);
      }
      return 2.3;
    },
  };

  // Devolve a velocidade do espírito neste quadro (0 quando ele está preso a um ataque).
  return function think(e, type, { dt, dx, dz, d, speed, stunned }) {
    let sp = speed;
    const q = e.m.position;
    if (e.dash > 0) {
      e.dash -= dt;
      q.x += e.dx * 11 * dt;
      q.z += e.dz * 11 * dt;
      sp = 0;
      // A investida rasga o chão por onde passa e racha tudo onde para.
      if (e.d.boss) {
        e.trail = (e.trail || 0) - dt;
        if (e.dash <= 0) quake(type, q.x, q.z, 3);
        else if (e.trail <= 0) {
          e.trail = 0.14;
          quake(type, q.x, q.z, 1.1);
        }
      }
    } else if (e.wind > 0) {
      e.wind -= dt;
      sp = 0;
      if (e.wind <= 0) {
        e.dash = 0.7;
        e.dx = dx / d;
        e.dz = dz / d;
      }
    }
    if (e.cool > 0 || stunned) return sp;
    const aim = Math.atan2(dx, dz);
    if (e.d.shoot && d < (e.d.range || 9)) {
      e.cool = e.d.shoot;
      shot(q.x, q.z, aim, undefined, undefined, type);
    }
    const brain = BRAINS[e.d.brain || type];
    if (brain) {
      e.n = (e.n || 0) + 1;
      e.cool = brain(e, aim, d);
      // Todo golpe de chefe bate no chão.
      if (e.d.boss && !e.wind) quake(type, q.x, q.z, 2.2);
    }
    return sp;
  };
}
