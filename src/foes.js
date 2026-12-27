// Espíritos, maldições e chefes: números e comportamento de cada um.
import { MODEL } from './models.js';
import { shotGeo } from './shots.js';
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

  // Os bichos que a Viúva e a Praga criam.
  aranha: {
    hp: 6,
    sp: 2.4,
    dmg: 4,
    r: 0.35,
    xp: 1,
    move: 'scuttle',
    g: () => shotGeo('widow'),
    size: 1.7,
  },
  mosca: {
    hp: 7,
    sp: 3.6,
    dmg: 5,
    r: 0.3,
    xp: 1,
    move: 'flutter',
    g: () => shotGeo('praga'),
    size: 1.6,
  },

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

export function createFoes({ shot, summon, hazard, ring, beep, player, quake, pull }) {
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
  const charge = (e, color, warn = 0.8, time = 0.7) => {
    e.wind = warn;
    e.dashTime = time;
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
    // Cria aranhas e prende com teias. Não atira.
    widow(e) {
      const q = e.m.position;
      if (e.n % 2) {
        around(q, 'aranha', 3);
        ring('#d38ae8', q.x, q.z, 0.5, 3, 0.5);
      } else traps(2, 3.5, { r: 1.6, warn: 1.1, dmg: 4, slow: 1.4, linger: 4, color: '#d38ae8' });
      return 3.8;
    },
    // Raízes rasgam o chão na sua direção.
    quebranto(e, aim) {
      const q = e.m.position;
      if (e.n % 3 === 0) {
        around(q, 'olho', 2, 3);
        return 2.8;
      }
      const lines = e.n % 3 === 2 ? [-0.55, 0, 0.55] : [0];
      for (const turn of lines)
        for (let i = 1; i <= 8; i++)
          hazard({
            x: q.x + Math.sin(aim + turn) * i * 1.2,
            z: q.z + Math.cos(aim + turn) * i * 1.2,
            r: 0.9,
            warn: 0.55 + i * 0.08,
            dmg: 14,
            spikes: '#6b4a2a',
            color: '#8fbf3a',
          });
      beep(90, 0.4, 'sawtooth', 0.05, 60);
      return 3;
    },
    // Some e reaparece perto, quebrando tudo na volta.
    lua(e) {
      const q = e.m.position;
      const p = player();
      if (e.n % 3 === 0) around(p, 'reflexo', 3, 5);
      else if (e.n % 3 === 1) {
        const a = rand(0, 6.283);
        e.blink = { t: 0.8, x: p.x + Math.sin(a) * 4, z: p.z + Math.cos(a) * 4 };
        ring('#c3cfff', q.x, q.z, 2.5, 0.3, 0.4);
        ring('#c3cfff', e.blink.x, e.blink.z, 4, 0.5, 0.8);
        e.m.visible = false;
      } else {
        circle(e, 16, e.n * 0.4, 3.4, 13);
        circle(e, 8, e.n * -0.4, 5, 13);
      }
      return 2.4;
    },
    // Puxa você para perto e depois avança.
    collector(e) {
      const q = e.m.position;
      if (e.n % 3 === 1) {
        pull(q, 1.3, 2.6);
        return 2;
      }
      if (e.n % 3 === 2) charge(e, '#35e0c8');
      else circle(e, 14, e.n * 0.4, 3.3, 11);
      return 2.6;
    },
    // O Encosto pesa: poças que deixam lento e encostos grudentos.
    encostoMor(e) {
      if (e.n % 2)
        traps(3, 3, { r: 1.8, warn: 1.1, dmg: 10, slow: 2.5, linger: 6, color: '#7a5cd0' });
      else around(e.m.position, 'encosto', 3);
      return 3;
    },
    // Fogo: o chão fica queimando.
    diabo(e, aim) {
      if (e.n % 3 === 0) charge(e, '#ff5a3d', 0.8, 0.9);
      else {
        traps(3, 3, { r: 1.5, warn: 1, dmg: 14, linger: 5, tick: 9, color: '#ff6a1f' });
        fan(e, aim, 3, 4.6, 14);
      }
      return 2.6;
    },
    // Veneno e bichos. Ferida, ela se desespera e ataca mais depressa.
    praga(e) {
      if (e.n % 3 === 0) around(e.m.position, 'mosca', 7);
      else traps(4, 3.8, { r: 1.6, warn: 1, dmg: 10, linger: 7, tick: 9, color: '#7fbf3a' });
      return e.hp < e.max / 2 ? 1.8 : 2.5;
    },
    // Chove ouro amaldiçoado.
    ouro(e) {
      if (e.n % 2) {
        const p = player();
        for (let i = 0; i < 9; i++)
          hazard({
            x: p.x + (i ? rand(-4.5, 4.5) : 0),
            z: p.z + (i ? rand(-4.5, 4.5) : 0),
            r: 1.35,
            warn: 0.9 + i * 0.12,
            dmg: 20,
            fall: 'ouro',
            color: '#ffd23f',
          });
        return 3;
      }
      charge(e, '#ffd23f');
      return 2.3;
    },
    // A Roda atropela: investidas longas, uma atrás da outra.
    roda(e) {
      if (e.n % 4 === 0) {
        around(e.m.position, 'demanda', 2, 3);
        return 2;
      }
      charge(e, '#ffd23f', 0.7, 1.15);
      return e.n % 4 === 3 ? 3.2 : 2;
    },
  };

  // Jeitos de andar de bicho, que não vão em linha reta.
  const step = (e, angle, v) => {
    e.m.position.x += Math.sin(angle) * v;
    e.m.position.z += Math.cos(angle) * v;
  };
  const MOVES = {
    // Aranha: para, dispara de lado e, perto, pula em cima.
    scuttle(e, dt, aim, d, sp) {
      e.beat = (e.beat || 0) - dt;
      if (e.beat <= 0) {
        e.running = !e.running;
        e.beat = e.running ? rand(0.25, 0.5) : rand(0.15, 0.4);
        e.leap = e.running && d < 3 ? 0.35 : 0;
        e.heading = d < 3 ? rand(-0.2, 0.2) : rand(-0.9, 0.9);
      }
      e.leap = Math.max(0, (e.leap || 0) - dt);
      if (e.running) step(e, aim + e.heading, sp * (e.leap ? 2.6 : 2.1) * dt);
    },
    // Mosca: voa em zigue-zague e fecha o cerco quando chega perto.
    flutter(e, dt, aim, d, sp) {
      e.age = (e.age || 0) + dt;
      const sway = Math.sin(e.age * 6 + e.ph) * (d < 2 ? 0.4 : 1.35);
      step(e, aim + sway, sp * 1.45 * dt);
      e.running = true;
    },
  };

  // Devolve a velocidade do espírito neste quadro (0 quando ele está preso a um ataque).
  return function think(e, type, { dt, dx, dz, d, speed, stunned }) {
    let sp = speed;
    const q = e.m.position;
    if (e.blink) {
      e.blink.t -= dt;
      if (e.blink.t <= 0) {
        q.x = e.blink.x;
        q.z = e.blink.z;
        e.blink = null;
        e.m.visible = true;
        quake(type, q.x, q.z, 4);
        ring('#c3cfff', q.x, q.z, 0.3, 3, 0.4);
      }
      return 0;
    }
    if (e.dash > 0) {
      e.dash -= dt;
      q.x += e.dx * 11 * dt;
      q.z += e.dz * 11 * dt;
      sp = 0;
      // A investida arranca o chão por onde passa e racha tudo onde para.
      if (e.d.boss) {
        e.trail = (e.trail || 0) - dt;
        const dir = { x: e.dx, z: e.dz };
        if (e.dash <= 0) quake(type, q.x, q.z, 3.2);
        else if (e.trail <= 0) {
          e.trail = 0.08;
          quake(type, q.x, q.z, 1.8, dir);
          if (type === 'diabo')
            hazard({
              x: q.x,
              z: q.z,
              r: 1,
              warn: 0.3,
              dmg: 0,
              linger: 3.5,
              tick: 9,
              color: '#ff6a1f',
            });
        }
      }
    } else if (e.wind > 0) {
      e.wind -= dt;
      sp = 0;
      if (e.wind <= 0) {
        e.dash = e.dashTime || 0.7;
        e.dx = dx / d;
        e.dz = dz / d;
      }
    }
    if (e.d.move && !stunned) {
      MOVES[e.d.move](e, dt, Math.atan2(dx, dz), d, sp);
      sp = 0;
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
