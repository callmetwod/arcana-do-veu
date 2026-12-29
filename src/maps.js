// Mapas: cada um tem três fases, inimigos próprios e três chefes.

const ring = (x, z) => Math.abs(Math.hypot(x, z) - 5) < 0.7;
const cross = (x, z) => Math.abs(x) < 1.6 || Math.abs(z) < 1.6;
const lanes = (x, z) => Math.abs(x) < 1.5 || (Math.abs(z) % 8 < 0.6 && Math.abs(x) < 12);
const river = (x, z) => Math.abs(x - 3.5 * Math.sin(z / 4)) < 1.8;
const road = (x, z) => Math.abs(x + z * 0.35) < 2;
const stairs = (x, z) => Math.abs(x) < 4 && ((z % 3) + 3) % 3 < 1.5;
const checker = (x, z) => (Math.floor(x / 2) + Math.floor(z / 2)) % 2 === 0;
const plaza = (x, z) => Math.hypot(x, z) < 7;

// Cada entrada de "mobs" é [tipo, a partir de quantos segundos, fatia das ondas]. "base" enche o
// resto, "heavy" é o grandão do mapa; "swarm" multiplica quantos chegam por onda.
export const MAPS = [
  {
    name: 'Mata Sagrada',
    bosses: ['quebranto', 'lua', 'widow'],
    base: 'ghost',
    heavy: 'toco',
    mobs: [
      ['cogumelo', 110, 0.09],
      ['olho', 120, 0.08],
      ['crier', 65, 0.1],
      ['wisp', 30, 0.23],
    ],
    phases: [
      {
        name: 'Clareira',
        sky: '#150f2b',
        light: '#e5dcff',
        ground: ['#2f5c50', '#336355', '#2b564b', '#376a57'],
        path: ['#6b5a7c', '#75648a'],
        outside: ['#1d2b3c', '#223246'],
        onPath: ring,
        border: ['tree'],
        scattered: ['rock', 'mush', 'mush'],
      },
      {
        name: 'Cachoeira',
        sky: '#0c2233',
        light: '#cdefff',
        ground: ['#2a5f63', '#2f686b', '#26575b', '#346f72'],
        path: ['#4fb4d8', '#68c6e4', '#3fa0c8'],
        outside: ['#123246', '#163a50'],
        onPath: river,
        border: ['tree', 'rock'],
        scattered: ['rock', 'rock', 'mush'],
      },
      {
        name: 'Árvore Velha',
        sky: '#1b1024',
        light: '#ffe3c2',
        ground: ['#3f4a2c', '#465231', '#384227', '#4c5835'],
        path: ['#6a4a34', '#76543c'],
        outside: ['#1f1a1c', '#261f22'],
        onPath: plaza,
        border: ['tree', 'deadTree'],
        scattered: ['mush', 'offering', 'rock'],
      },
    ],
  },
  {
    name: 'Cemitério das Almas',
    bosses: ['collector', 'encostoMor', 'diabo'],
    base: 'caveira',
    heavy: 'lapide',
    mobs: [
      ['encosto', 120, 0.08],
      ['vela', 120, 0.06],
      ['morcego', 25, 0.24],
    ],
    phases: [
      {
        name: 'Portão',
        sky: '#111827',
        light: '#c4d6ff',
        ground: ['#3b4a44', '#41524b', '#35433e', '#465750'],
        path: ['#77738a', '#817d94'],
        outside: ['#191c2a', '#1e2232'],
        onPath: road,
        border: ['pillar', 'deadTree'],
        scattered: ['tomb', 'rock', 'cross'],
      },
      {
        name: 'Alamedas',
        sky: '#0f1420',
        light: '#c4d6ff',
        ground: ['#3b4054', '#41465b', '#353a4d', '#464b60'],
        path: ['#77738a', '#817d94'],
        outside: ['#191c2a', '#1e2232'],
        onPath: lanes,
        border: ['deadTree'],
        scattered: ['tomb', 'tomb', 'cross', 'rock'],
      },
      {
        name: 'Cruzeiro',
        sky: '#1a0c18',
        light: '#e8c4e0',
        ground: ['#453244', '#4c374b', '#3e2c3d', '#533d52'],
        path: ['#8c6f7e', '#967887'],
        outside: ['#211320', '#281826'],
        onPath: cross,
        border: ['deadTree', 'pillar'],
        scattered: ['cross', 'cross', 'tomb', 'offering'],
      },
    ],
  },
  {
    name: 'Acampamento',
    bosses: ['praga', 'ouro', 'roda'],
    horde: { crowd: 1, hp: 0.82, pace: 1, bite: 0.82 },
    base: 'no',
    heavy: 'bau',
    mobs: [
      ['inveja', 150, 0.07],
      ['demanda', 80, 0.07],
      ['moeda', 30, 0.2],
    ],
    phases: [
      {
        name: 'Estrada',
        sky: '#241427',
        light: '#ffd9b0',
        ground: ['#6a5136', '#735a3d', '#60482f', '#7b6142'],
        path: ['#a58a5e', '#b09467'],
        outside: ['#2c1f1c', '#332422'],
        onPath: road,
        border: ['deadTree', 'tree'],
        scattered: ['rock', 'rock', 'wagon'],
      },
      {
        name: 'Fogueira',
        sky: '#210f16',
        light: '#ffd6bd',
        ground: ['#5c3a30', '#654034', '#53342c', '#6b4638'],
        path: ['#93714c', '#9d7b54'],
        outside: ['#2a161c', '#311a20'],
        onPath: ring,
        border: ['tent', 'tree'],
        scattered: ['campfire', 'rock', 'wagon'],
      },
      {
        name: 'Feira da Meia-Noite',
        sky: '#0d0b2a',
        light: '#d9c4ff',
        ground: ['#3d2f5e', '#443468', '#372a55', '#4b3a70'],
        path: ['#b0853c', '#bd9147'],
        outside: ['#17123a', '#1c1642'],
        onPath: cross,
        border: ['tent'],
        scattered: ['campfire', 'offering', 'wagon'],
      },
    ],
  },
  {
    name: 'Ruínas da Torre',
    bosses: ['torre', 'eremita', 'imperador'],
    // Horda maior e mais frágil: é aqui que o poder aparece.
    horde: { crowd: 2.3, swarm: 1.8, hp: 0.45, pace: 1.45, bite: 0.6 },
    base: 'guarda',
    heavy: 'sino',
    mobs: [
      ['escombro', 75, 0.12],
      ['brasa', 35, 0.18],
      ['gargula', 15, 0.2],
    ],
    phases: [
      {
        name: 'Escombros',
        sky: '#1a1524',
        light: '#ffdcc2',
        ground: ['#4a4450', '#524b57', '#423d49', '#5a525c'],
        path: ['#8a7768', '#94816f'],
        outside: ['#221d2a', '#292331'],
        onPath: plaza,
        border: ['brokenWall', 'pillar'],
        scattered: ['rubble', 'rubble', 'rock', 'brazier'],
      },
      {
        name: 'Escadaria',
        sky: '#1f1320',
        light: '#ffd0b0',
        ground: ['#574652', '#604d59', '#4e3f4a', '#68525e'],
        path: ['#a58f7c', '#8c7869'],
        outside: ['#281a26', '#2f1f2c'],
        onPath: stairs,
        border: ['brokenWall'],
        scattered: ['rubble', 'brazier', 'rock', 'rubble'],
      },
      {
        name: 'Alto da Torre',
        sky: '#2e1014',
        light: '#ffbe94',
        ground: ['#4a2f34', '#543539', '#42292f', '#5c3a3c'],
        path: ['#c07a46', '#cc854c'],
        outside: ['#38151a', '#41191d'],
        onPath: ring,
        border: ['brokenWall', 'brazier'],
        scattered: ['rubble', 'brazier', 'rubble'],
      },
    ],
  },
  {
    name: 'Salão dos Espelhos',
    bosses: ['vaidade', 'ciume', 'excesso'],
    horde: { crowd: 2.5, swarm: 2.1, hp: 0.65, pace: 1.55, bite: 0.85 },
    base: 'vulto',
    heavy: 'lustre',
    mobs: [
      ['mascara', 60, 0.12],
      ['espelhinho', 90, 0.08],
      ['caco', 25, 0.24],
    ],
    phases: [
      {
        name: 'Galeria',
        sky: '#12162c',
        light: '#d8e2ff',
        ground: ['#39406a', '#404874', '#333960', '#47507e'],
        path: ['#8d93c4', '#979dce'],
        outside: ['#191e3a', '#1f2444'],
        onPath: checker,
        border: ['mirror', 'pillar'],
        scattered: ['glass', 'glass', 'chandelier'],
      },
      {
        name: 'Labirinto',
        sky: '#101c2c',
        light: '#d2f0ff',
        ground: ['#2c4a62', '#32536d', '#274258', '#385b76'],
        path: ['#7fb4c8', '#8abed2'],
        outside: ['#142434', '#182a3c'],
        onPath: lanes,
        border: ['mirror'],
        scattered: ['mirror', 'glass', 'glass'],
      },
      {
        name: 'Sala do Trono',
        sky: '#221030',
        light: '#f2d2ff',
        ground: ['#4c2f62', '#55356d', '#432958', '#5d3b76'],
        path: ['#d0a85a', '#dab264'],
        outside: ['#2a143a', '#311843'],
        onPath: cross,
        border: ['mirror', 'chandelier'],
        scattered: ['glass', 'chandelier', 'glass'],
      },
    ],
  },
  {
    name: 'Deserto do Meio-Dia',
    bosses: ['miragem', 'balanca', 'solNegro'],
    horde: { crowd: 2.7, swarm: 2.4, hp: 0.5, pace: 1.6, bite: 0.65 },
    base: 'ossada',
    heavy: 'carcaca',
    mobs: [
      ['cacto', 80, 0.08],
      ['escorpiao', 60, 0.12],
      ['escaravelho', 25, 0.24],
      ['centelha', 30, 0.16],
    ],
    phases: [
      {
        name: 'Dunas',
        sky: '#3a2030',
        light: '#ffe4b8',
        ground: ['#a8804a', '#b28a52', '#9e7642', '#bc945a'],
        path: ['#d0a868', '#d8b272'],
        outside: ['#5a3a30', '#644234'],
        onPath: river,
        border: ['bones', 'cactus'],
        scattered: ['bones', 'rock', 'cactus'],
      },
      {
        name: 'Oásis Seco',
        sky: '#2c1a34',
        light: '#ffd9c0',
        ground: ['#8a6a50', '#94735a', '#806046', '#9e7c60'],
        path: ['#4a8a88', '#549492'],
        outside: ['#48303a', '#503640'],
        onPath: plaza,
        border: ['cactus'],
        scattered: ['cactus', 'bones', 'rock'],
      },
      {
        name: 'Templo do Sol',
        sky: '#1c0c1c',
        light: '#ffc890',
        ground: ['#6a3c30', '#744436', '#5e342a', '#7e4c3a'],
        path: ['#d9a83c', '#e2b246'],
        outside: ['#2c1420', '#341824'],
        onPath: cross,
        border: ['obelisk', 'bones'],
        scattered: ['obelisk', 'bones', 'brazier'],
      },
    ],
  },
  {
    // O fim da jornada: a Lua e o Diabo voltam, e depois vem o Mundo.
    name: 'O Fim da Jornada',
    bosses: ['guirlanda', 'dancarina', 'mundo'],
    horde: { crowd: 2.8, swarm: 2.3, hp: 0.42, pace: 1.4, bite: 0.38 },
    base: 'carta',
    heavy: 'valete',
    mobs: [
      ['naipe', 100, 0.09],
      ['taca', 80, 0.08],
      ['bastao', 40, 0.14],
      ['espada', 40, 0.16],
    ],
    phases: [
      {
        name: 'Caminho das Cartas',
        sky: '#0e0a24',
        light: '#e2d4ff',
        ground: ['#2a2450', '#302958', '#252048', '#362e62'],
        path: ['#b8924a', '#c29c54'],
        outside: ['#141030', '#19143a'],
        onPath: road,
        border: ['pillar', 'mirror'],
        scattered: ['offering', 'glass', 'rubble'],
      },
      {
        name: 'Quatro Cantos',
        sky: '#0a1420',
        light: '#d4fff0',
        ground: ['#1f3a44', '#24414c', '#1b343c', '#2a4a56'],
        path: ['#d0a85a', '#dab264'],
        outside: ['#0e2028', '#12262e'],
        onPath: cross,
        border: ['obelisk', 'pillar'],
        scattered: ['offering', 'brazier', 'bones'],
      },
      {
        name: 'A Coroa',
        sky: '#05030f',
        light: '#fff0d8',
        ground: ['#1a1430', '#201938', '#161028', '#261e42'],
        path: ['#e0b23c', '#eabc46'],
        outside: ['#0a0718', '#0e0a1e'],
        onPath: ring,
        border: ['obelisk', 'chandelier'],
        scattered: ['offering', 'chandelier', 'glass'],
      },
    ],
  },
];

export const PHASES = MAPS.flatMap((map) => map.phases);
export const BOSS_TIMES = [110, 230, 360];
// Cercos no meio do caminho até o 2º e o 3º chefe.
export const SIEGE_TIMES = [175, 295];
// A força do chefe vem da hora em que ele aparece, não de quem ele é.
export const BOSS_SLOTS = [
  { hp: 460, dmg: 20, xp: 30, r: 1.4 },
  { hp: 1650, dmg: 26, xp: 50, r: 1.6 },
  { hp: 3400, dmg: 31, xp: 80, r: 1.9 },
];

export const mapOfArea = (area) => MAPS[Math.floor(area / 3) % MAPS.length];

// No modo infinito os chefes dos três mapas se revezam.
export const bossFor = (map, count, infinite) => {
  const list = infinite ? [...new Set(MAPS.flatMap((m) => m.bosses))] : MAPS[map - 1].bosses;
  return list[count % list.length];
};

export function pickMob(mobs, time, roll, base = 'ghost') {
  let limit = 0;
  for (const [type, from, share] of mobs) {
    limit += share;
    if (time > from && roll < limit) return type;
  }
  return base;
}
