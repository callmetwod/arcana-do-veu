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
  demanda: { hp: 36, sp: 1.6, dmg: 12, r: 0.65, xp: 3, g: MODEL.demanda, brain: 'demanda' },
  inveja: { hp: 40, sp: 1.8, dmg: 11, r: 0.6, xp: 3, g: MODEL.inveja, envies: true },
  reflexo: { hp: 30, sp: 2.2, dmg: 9, r: 0.6, xp: 1, g: MODEL.lua, size: 0.45 },

  // Ruínas: a brasa explode nos vizinhos e o escombro se parte em dois.
  brasa: { hp: 12, sp: 2.5, dmg: 8, r: 0.42, xp: 1, g: MODEL.brasa, explodes: 1.9 },
  escombro: { hp: 60, sp: 1.2, dmg: 14, r: 0.7, xp: 3, g: MODEL.escombro, splits: 'pedrisco' },
  pedrisco: { hp: 9, sp: 2.7, dmg: 5, r: 0.35, xp: 1, g: MODEL.pedrisco },

  // Espelhos: o caco estoura e congela quem está perto; a máscara vira dois cacos.
  caco: { hp: 11, sp: 2.8, dmg: 7, r: 0.4, xp: 1, g: MODEL.caco, explodes: 1.6, chills: 0.7 },
  mascara: { hp: 55, sp: 1.5, dmg: 12, r: 0.6, xp: 3, g: MODEL.mascara, splits: 'caco' },
  espelhinho: { hp: 30, sp: 1.3, dmg: 7, r: 0.5, xp: 2, g: MODEL.espelhinho, shoot: 2.8, range: 8 },

  // Deserto: enxame de escaravelhos, cactos que atiram e centelhas que estouram.
  escaravelho: { hp: 10, sp: 3, dmg: 6, r: 0.35, xp: 1, g: MODEL.escaravelho },
  centelha: { hp: 13, sp: 2.4, dmg: 8, r: 0.42, xp: 1, g: MODEL.centelha, explodes: 2.2 },
  cacto: { hp: 60, sp: 0.9, dmg: 14, r: 0.65, xp: 3, g: MODEL.cacto, shoot: 3, range: 9 },

  // Mata
  toco: { hp: 85, sp: 1.1, dmg: 18, r: 0.8, xp: 4, g: MODEL.toco },
  cogumelo: { hp: 22, sp: 1.5, dmg: 8, r: 0.45, xp: 2, g: MODEL.cogumelo, explodes: 1.5 },
  // Cemitério
  caveira: { hp: 20, sp: 1.7, dmg: 9, r: 0.55, xp: 1, g: MODEL.caveira },
  morcego: { hp: 12, sp: 3, dmg: 7, r: 0.4, xp: 1, g: MODEL.morcego },
  vela: { hp: 28, sp: 1.2, dmg: 7, r: 0.5, xp: 2, g: MODEL.vela, shoot: 2.8, range: 8 },
  lapide: { hp: 100, sp: 0.95, dmg: 18, r: 0.8, xp: 4, g: MODEL.lapide },
  // Acampamento
  no: { hp: 18, sp: 1.7, dmg: 8, r: 0.5, xp: 1, g: MODEL.no },
  moeda: { hp: 11, sp: 2.9, dmg: 7, r: 0.4, xp: 1, g: MODEL.moeda },
  bau: { hp: 95, sp: 1.15, dmg: 18, r: 0.8, xp: 5, g: MODEL.bau },
  // Ruínas
  guarda: { hp: 24, sp: 1.6, dmg: 10, r: 0.55, xp: 1, g: MODEL.guarda },
  gargula: { hp: 14, sp: 3, dmg: 8, r: 0.45, xp: 1, g: MODEL.gargula },
  sino: { hp: 100, sp: 1, dmg: 18, r: 0.85, xp: 4, g: MODEL.sino },
  // Espelhos
  vulto: { hp: 20, sp: 1.9, dmg: 9, r: 0.5, xp: 1, g: MODEL.vulto },
  lustre: { hp: 90, sp: 1.15, dmg: 17, r: 0.75, xp: 4, g: MODEL.lustre },
  // Deserto
  ossada: { hp: 20, sp: 1.8, dmg: 9, r: 0.5, xp: 1, g: MODEL.ossada },
  escorpiao: { hp: 30, sp: 2.1, dmg: 11, r: 0.55, xp: 2, g: MODEL.escorpiao },
  carcaca: { hp: 100, sp: 1.2, dmg: 19, r: 0.85, xp: 4, g: MODEL.carcaca },
  // Fim da jornada: a carta e os naipes
  carta: { hp: 22, sp: 1.8, dmg: 10, r: 0.5, xp: 1, g: MODEL.carta },
  bastao: { hp: 14, sp: 2.7, dmg: 9, r: 0.4, xp: 1, g: MODEL.bastao, explodes: 1.8 },
  espada: { hp: 12, sp: 2.8, dmg: 8, r: 0.35, xp: 1, g: MODEL.espada },
  taca: { hp: 45, sp: 1.4, dmg: 9, r: 0.55, xp: 3, g: MODEL.taca, shoot: 2.8, range: 8 },
  naipe: { hp: 55, sp: 1.6, dmg: 13, r: 0.6, xp: 3, g: MODEL.naipe, splits: 'espada' },
  valete: { hp: 110, sp: 1.15, dmg: 20, r: 0.85, xp: 5, g: MODEL.valete },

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
  vaidade: { boss: 'A Vaidade', short: 'Vaidade', sp: 1.25, g: MODEL.vaidade, size: 1.15 },
  ciume: { boss: 'O Ciúme', short: 'Ciúme', sp: 1.45, g: MODEL.ciume, size: 1.15 },
  excesso: { boss: 'O Excesso', short: 'Excesso', sp: 1, g: MODEL.excesso, size: 1.15, tough: 1.2 },
  miragem: { boss: 'A Miragem', short: 'Miragem', sp: 1.35, g: MODEL.miragem, size: 1.15 },
  balanca: { boss: 'A Balança Torta', short: 'Balança', sp: 1.15, g: MODEL.balanca, size: 1.15 },
  solNegro: {
    boss: 'O Sol Negro',
    short: 'Sol Negro',
    sp: 1.1,
    g: MODEL.solNegro,
    size: 1.15,
    tough: 1.25,
  },
  guirlanda: {
    boss: 'A Guirlanda',
    short: 'Guirlanda',
    sp: 1.9,
    g: MODEL.guirlanda,
    size: 1.2,
    move: 'slither',
  },
  dancarina: {
    boss: 'A Dançarina',
    short: 'Dançarina',
    sp: 1.3,
    g: MODEL.dancarina,
    size: 1.25,
  },
  mundo: {
    boss: 'O Mundo Invertido',
    short: 'Mundo Invertido',
    sp: 0.9,
    g: MODEL.mundo,
    size: 1.6,
    tough: 2.2,
  },
  imperador: {
    boss: 'O Imperador Invertido',
    short: 'Imperador Invertido',
    sp: 1.1,
    g: MODEL.imperador,
    size: 1.15,
  },
  eremita: {
    boss: 'O Eremita Perdido',
    short: 'Eremita Perdido',
    sp: 1.3,
    g: MODEL.eremita,
    size: 1.2,
  },
  torre: {
    boss: 'A Torre em Ruína',
    short: 'Torre',
    sp: 0.95,
    g: MODEL.torre,
    size: 1.1,
    tough: 1.2,
  },
};

export function createFoes({ shot, summon, hazard, ring, beep, player, quake, pull, cast }) {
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
    // O Imperador manda: um muro de pedras fecha em volta, com uma saída só.
    imperador(e) {
      const p = player();
      if (e.n % 3 === 0) {
        around(e.m.position, 'escombro', 2, 3);
        return 2.4;
      }
      if (e.n % 3 === 1) {
        const gap = rand(0, 6.283);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * 6.283;
          if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.6) continue;
          hazard({
            x: p.x + Math.sin(a) * 3.2,
            z: p.z + Math.cos(a) * 3.2,
            r: 0.85,
            warn: 1.2,
            dmg: 18,
            fall: 'imperador',
            color: '#d9b98a',
          });
        }
        hazard({ x: p.x, z: p.z, r: 1.7, warn: 1.9, dmg: 16, fall: 'imperador', color: '#d9b98a' });
        return 3.4;
      }
      charge(e, '#d9b98a');
      return 2.4;
    },
    // O Eremita varre o chão com a lanterna e some no escuro.
    eremita(e, aim) {
      const q = e.m.position;
      if (e.n % 3 === 0) {
        const p = player();
        const a = rand(0, 6.283);
        e.blink = { t: 0.9, x: p.x + Math.sin(a) * 5, z: p.z + Math.cos(a) * 5 };
        ring('#ffe9a0', q.x, q.z, 2.5, 0.3, 0.4);
        ring('#ffe9a0', e.blink.x, e.blink.z, 4, 0.5, 0.9);
        e.m.visible = false;
        around(q, 'brasa', 4);
        return 2.2;
      }
      const side = e.n % 2 ? 1 : -1;
      for (let k = 0; k < 6; k++) {
        const angle = aim + side * (k - 2.5) * 0.36;
        for (let i = 1; i <= 6; i++)
          hazard({
            x: q.x + Math.sin(angle) * i * 1.25,
            z: q.z + Math.cos(angle) * i * 1.25,
            r: 0.7,
            warn: 0.6 + k * 0.2,
            dmg: 13,
            color: '#ffe9a0',
          });
      }
      beep(520, 0.5, 'sine', 0.05, 180);
      return 3.2;
    },
    // A Torre desaba: ondas que se abrem, tijolos do alto e pedaços que andam.
    torre(e) {
      const q = e.m.position;
      if (e.n % 3 === 0) {
        around(q, 'escombro', 3, 3);
        return 2.4;
      }
      if (e.n % 3 === 1) {
        [2.4, 5, 7.6].forEach((radius, wave) => {
          const n = Math.round(radius * 3.4);
          for (let i = 0; i < n; i++)
            hazard({
              x: q.x + Math.sin((i / n) * 6.283) * radius,
              z: q.z + Math.cos((i / n) * 6.283) * radius,
              r: 0.8,
              warn: 0.9 + wave * 0.45,
              dmg: 18,
              color: '#ff7a3d',
            });
        });
        return 3.6;
      }
      traps(8, 4.5, {
        r: 1.2,
        warn: 1.1,
        dmg: 20,
        linger: 3,
        tick: 8,
        fall: 'torre',
        color: '#ff7a3d',
      });
      return e.hp < e.max / 2 ? 2 : 2.8;
    },
    // A Vaidade se multiplica: o que cai em você cai também no reflexo, do outro lado dela.
    vaidade(e) {
      const q = e.m.position;
      const p = player();
      if (e.n % 3 === 0) {
        around(q, 'mascara', 2, 3);
        circle(e, 10, e.n * 0.5, 3.6, 11);
        return 2.6;
      }
      for (let i = 0; i < 4; i++) {
        const x = p.x + (i ? rand(-3, 3) : 0),
          z = p.z + (i ? rand(-3, 3) : 0);
        const warn = 1 + i * 0.15;
        hazard({ x, z, r: 1.2, warn, dmg: 15, color: '#c9d4ff' });
        hazard({ x: 2 * q.x - x, z: 2 * q.z - z, r: 1.2, warn, dmg: 15, color: '#c9d4ff' });
      }
      return 2.6;
    },
    // O Ciúme puxa, abre espinhos até você e avança.
    ciume(e, aim, d) {
      const q = e.m.position;
      if (e.n % 3 === 0) {
        pull(q, 1.2, 2.4);
        return 1.8;
      }
      if (e.n % 3 === 1) {
        for (const turn of [-0.3, 0.3])
          for (let i = 1; i <= Math.min(9, Math.ceil(d) + 2); i++)
            hazard({
              x: q.x + Math.sin(aim + turn) * i * 1.15,
              z: q.z + Math.cos(aim + turn) * i * 1.15,
              r: 0.75,
              warn: 0.55 + i * 0.07,
              dmg: 15,
              spikes: '#8a1f4a',
              color: '#ff4f86',
            });
        return 2.4;
      }
      charge(e, '#ff4f86', 0.75, 0.8);
      return 2.2;
    },
    // O Excesso transborda: poças que seguram e ondas que se abrem.
    excesso(e) {
      const q = e.m.position;
      if (e.n % 3 === 0) {
        around(q, 'caco', 6, 3);
        return 2.4;
      }
      if (e.n % 3 === 1) {
        traps(5, 4, { r: 1.7, warn: 1.1, dmg: 8, slow: 2, linger: 6, color: '#c04bd9' });
        return 3;
      }
      [3, 5.8].forEach((radius, wave) => {
        const n = Math.round(radius * 3.2);
        for (let i = 0; i < n; i++)
          hazard({
            x: q.x + Math.sin((i / n) * 6.283 + wave) * radius,
            z: q.z + Math.cos((i / n) * 6.283 + wave) * radius,
            r: 0.8,
            warn: 0.9 + wave * 0.5,
            dmg: 18,
            fall: 'excesso',
            color: '#c04bd9',
          });
      });
      return e.hp < e.max / 2 ? 2.2 : 3.2;
    },
    // A Miragem some, reaparece e deixa falsas imagens estourando.
    miragem(e) {
      const q = e.m.position;
      const p = player();
      if (e.n % 3 === 0) {
        const a = rand(0, 6.283);
        traps(1, 0, { r: 2, warn: 1, dmg: 16, color: '#ffd9a0' });
        hazard({ x: q.x, z: q.z, r: 2.4, warn: 0.9, dmg: 18, color: '#ffd9a0' });
        e.blink = { t: 0.8, x: p.x + Math.sin(a) * 4.5, z: p.z + Math.cos(a) * 4.5 };
        ring('#ffd9a0', e.blink.x, e.blink.z, 4, 0.5, 0.8);
        e.m.visible = false;
        return 2.2;
      }
      if (e.n % 3 === 1) {
        circle(e, 18, e.n * 0.35, 3.4, 12);
        return 2.4;
      }
      around(p, 'centelha', 4, 5);
      return 2.6;
    },
    // A Balança pesa um lado e depois o outro: metade do chão de cada vez.
    balanca(e, aim) {
      const p = player();
      if (e.n % 3 === 0) {
        charge(e, '#ffe45c', 0.75, 0.8);
        return 2.2;
      }
      if (e.n % 3 === 1) {
        const across = rand(0, 6.283);
        [-1, 1].forEach((side, turn) => {
          for (let i = -2; i <= 2; i++)
            for (let j = 0; j < 2; j++) {
              const u = i * 1.7,
                v = side * (1 + j * 1.7);
              hazard({
                x: p.x + Math.cos(across) * u - Math.sin(across) * v,
                z: p.z + Math.sin(across) * u + Math.cos(across) * v,
                r: 0.95,
                warn: 1 + turn * 1.1,
                dmg: 17,
                fall: 'balanca',
                color: turn ? '#ff7a3d' : '#ffe45c',
              });
            }
        });
        return 3.6;
      }
      fan(e, aim, 7, 4.4, 13);
      around(e.m.position, 'cacto', 2, 3);
      return 2.6;
    },
    // O Sol Negro solta raios que giram e chama o enxame.
    solNegro(e) {
      const q = e.m.position;
      if (e.n % 3 === 0) {
        around(q, 'escaravelho', 8, 3);
        return 2;
      }
      if (e.n % 3 === 1) {
        const start = rand(0, 6.283);
        for (let ray = 0; ray < 6; ray++)
          for (let i = 1; i <= 7; i++) {
            const a = start + (ray / 6) * 6.283 + i * 0.09;
            hazard({
              x: q.x + Math.sin(a) * i * 1.3,
              z: q.z + Math.cos(a) * i * 1.3,
              r: 0.75,
              warn: 0.7 + i * 0.12,
              dmg: 18,
              color: '#ffb13d',
            });
          }
        circle(e, 12, start, 3, 13);
        return 3;
      }
      traps(5, 4, {
        r: 1.5,
        warn: 1,
        dmg: 18,
        linger: 4,
        tick: 9,
        fall: 'solNegro',
        color: '#ff5a1f',
      });
      return e.hp < e.max / 2 ? 1.8 : 2.6;
    },
    // A Guirlanda serpenteia arrastando o corpo, e fecha anéis de louro em você.
    guirlanda(e, aim) {
      const p = player();
      if (!e.tail) e.tail = cast('tail', {});
      if (e.n % 3 === 0) charge(e, '#6aa85a', 0.7, 0.8);
      else if (e.n % 3 === 1) {
        cast('noose', { x: p.x, z: p.z, color: '#6aa85a' });
        return e.hp < e.max / 2 ? 3.2 : 4.4;
      } else fan(e, aim, 5, 4.4, 12);
      return e.hp < e.max / 2 ? 1.8 : 2.6;
    },
    // A Dançarina gira as varinhas e marca o compasso no chão.
    dancarina(e) {
      const p = player();
      const hurtful = e.hp < e.max / 2;
      if (e.n % 3 === 1) {
        cast('beams', { count: hurtful ? 4 : 2, speed: e.n % 2 ? 0.8 : -0.8, color: '#e07af0' });
        return 5;
      }
      if (e.n % 3 === 2) {
        cast('floor', { x: p.x, z: p.z, beats: hurtful ? 5 : 4 });
        return 5.2;
      }
      charge(e, '#e07af0', 0.6, 0.6);
      return 1.6;
    },
    // O Mundo junta as duas metades e soma as quatro feras dos cantos da carta.
    mundo(e, aim) {
      const q = e.m.position;
      const p = player();
      const hurtful = e.hp < e.max / 2;
      // Leão e touro atravessam a arena.
      const stampede = (key, color, across) => {
        for (let i = -1; i <= 1; i += hurtful ? 1 : 2) {
          const side = Math.random() < 0.5 ? 1 : -1;
          cast('beast', {
            key,
            color,
            x: across ? p.x : p.x + i * 3.2,
            z: across ? p.z + i * 3.2 : p.z,
            angle: across ? side * 1.5708 : side > 0 ? 0 : 3.1416,
            warn: 1.1 + (i + 1) * 0.3,
          });
        }
      };
      const moves = [
        () => stampede('lion', '#ff7a1f', true),
        () => cast('noose', { x: p.x, z: p.z, color: '#6aa85a', time: hurtful ? 2.8 : 3.4 }),
        // A águia mergulha onde você está.
        () => {
          for (let i = 0; i < 6; i++)
            hazard({
              x: p.x + (i ? rand(-3, 3) : 0),
              z: p.z + (i ? rand(-3, 3) : 0),
              r: 1.3,
              warn: 0.8 + i * 0.28,
              dmg: 20,
              fall: 'eagle',
              color: '#ffd23f',
            });
        },
        () => stampede('bull', '#d9364f', false),
        () => cast('beams', { count: hurtful ? 4 : 3, speed: 0.6, time: 3.2, color: '#ffe9a0' }),
        () => cast('floor', { x: p.x, z: p.z, beats: 4, color: '#4ab8ff' }),
      ];
      e.act = ((e.act ?? -1) + 1) % moves.length;
      moves[e.act]();
      // Ferido, o Mundo vira: chama as feras enquanto faz o resto.
      if (hurtful && e.act % 2) stampede(e.act === 1 ? 'bull' : 'lion', '#ff3d6e', e.act !== 1);
      ring('#e0b23c', q.x, q.z, 0.5, 5, 0.5);
      fan(e, aim, hurtful ? 7 : 3, 4.2, 12);
      return hurtful ? 3.4 : 4.2;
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
    // Serpente: vai ondulando na sua direção, sem parar.
    slither(e, dt, aim, d, sp) {
      e.age = (e.age || 0) + dt;
      step(e, aim + Math.sin(e.age * 2.6) * (d < 3 ? 0.5 : 1.4), sp * 1.3 * dt);
      e.running = true;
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
    if (e.d.move && !stunned && !(e.dash > 0) && !(e.wind > 0)) {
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
