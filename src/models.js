// Modelos voxel gerados por código (um draw call por modelo).
import * as THREE from 'three';
import { mobModels } from './mobs.js';

export const VOX = 0.12;
const FACES = [
  [
    [1, 0, 0],
    [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
    0.78,
  ],
  [
    [-1, 0, 0],
    [
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
      [0, 0, 0],
    ],
    0.7,
  ],
  [
    [0, 1, 0],
    [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    1.12,
  ],
  [
    [0, -1, 0],
    [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    0.5,
  ],
  [
    [0, 0, 1],
    [
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
      [0, 0, 1],
    ],
    0.94,
  ],
  [
    [0, 0, -1],
    [
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
    0.7,
  ],
];
// Desloca um fio de cabelo cada peça de um boneco: faces no mesmo plano não piscam.
export function nudge(geometry, n) {
  return geometry.clone().translate(n * 0.0019, n * 0.0023, n * 0.0017);
}
export function Vox() {
  const m = new Map();
  const api = {
    // caixa centrada em x/z; y cresce para cima
    box(x, y, z, w, h, d, c) {
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++)
          for (let k = 0; k < d; k++) m.set([x + i, y + j, z + k] + '', c);
      return api;
    },
    // A mesma caixa dos dois lados: x é a distância do meio, para nada sair torto.
    pair(x, y, z, w, h, d, c) {
      return api.box(x, y, z, w, h, d, c).box(-x - w, y, z, w, h, d, c);
    },
    c(w, y, h, d, c, ox = 0, oz = 0) {
      return api.box(Math.round(-w / 2) + ox, y, Math.round(-d / 2) + oz, w, h, d, c);
    },
    geo(scale = VOX) {
      const pos = [],
        col = [],
        idx = [],
        nor = [],
        color = new THREE.Color();
      for (const [key, c] of m) {
        const [x, y, z] = key.split(',').map(Number);
        const tint = 0.94 + ((((x * 7 + y * 13 + z * 5) % 5) + 5) % 5) * 0.03;
        for (const [n, vs, shade] of FACES) {
          if (m.has([x + n[0], y + n[1], z + n[2]] + '')) continue;
          const b = pos.length / 3;
          color.set(c).multiplyScalar(shade * tint);
          for (const v of vs) {
            pos.push((x + v[0]) * scale, (y + v[1]) * scale, (z + v[2]) * scale);
            col.push(color.r, color.g, color.b);
            nor.push(...n);
          }
          idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      return g;
    },
  };
  return api;
}

const dot = (v, x, y, z, c) => v.box(x, y, z, 1, 1, 1, c);
const points = (v, list, c) => {
  for (const [x, y, z] of list) dot(v, x, y, z, c);
  return v;
};

const HERB_SHAPES = {
  // Arruda: moita baixa e redonda de folhinhas azuladas, coroada de flores amarelas.
  arruda(v) {
    v.box(0, 0, 0, 1, 5, 1, '#3c6b45');
    for (const [x, y, z] of [
      [-4, 2, -1],
      [2, 2, 0],
      [-1, 3, 2],
      [0, 3, -4],
      [-3, 5, 1],
      [1, 5, -2],
      [-1, 6, -1],
    ])
      v.box(x, y, z, 2, 2, 2, (x + z) % 2 ? '#6fb592' : '#8fcfa8');
    v.box(-3, 1, 0, 3, 1, 1, '#3c6b45').box(1, 1, 0, 2, 1, 1, '#3c6b45');
    return points(
      v,
      [
        [-3, 7, 1],
        [-4, 7, 1],
        [2, 7, -2],
        [2, 8, -1],
        [-1, 8, -1],
        [0, 9, 0],
        [-1, 8, 2],
      ],
      '#ffd94a',
    );
  },
  // Alecrim: hastes retas e lenhosas, cobertas de agulhas.
  alecrim(v) {
    for (const [x, z, h] of [
      [0, 0, 13],
      [-3, 1, 9],
      [3, -1, 10],
    ]) {
      v.box(x, 0, z, 1, h, 1, '#8a6a45');
      for (let y = 2; y < h; y += 2) {
        const side = y % 4 ? 1 : 0;
        points(
          v,
          [
            [x + (side ? 1 : 0), y, z + (side ? 0 : 1)],
            [x - (side ? 1 : 0), y, z - (side ? 0 : 1)],
          ],
          '#2f8a62',
        );
        points(
          v,
          [
            [x + (side ? 2 : 0), y + 1, z + (side ? 0 : 2)],
            [x - (side ? 2 : 0), y + 1, z - (side ? 0 : 2)],
          ],
          '#8fd8c0',
        );
      }
      dot(v, x, h, z, '#8fd8c0');
      dot(v, x + 1, h - 2, z + 1, '#a9c8ff');
    }
    return v;
  },
  // Lavanda: tufo de folhas finas e espigas roxas lá no alto.
  lavanda(v) {
    for (const [x, z, h] of [
      [0, 0, 9],
      [-3, 1, 7],
      [3, -1, 8],
      [1, 3, 6],
      [-1, -3, 6],
    ]) {
      v.box(x, 0, z, 1, h, 1, '#7d9a6c');
      for (let y = 0; y < 5; y++) {
        dot(v, x, h + y, z, y % 2 ? '#7d52d9' : '#b18cff');
        if (y < 4) dot(v, x + (y % 2 ? 1 : -1), h + y, z, '#9a6ff0');
        if (y < 3) dot(v, x, h + y, z + (y % 2 ? -1 : 1), '#c9adff');
      }
    }
    return points(
      v,
      [
        [-2, 0, 0],
        [-2, 1, -1],
        [2, 0, 1],
        [2, 1, 2],
        [0, 1, -2],
        [-1, 0, 2],
      ],
      '#9db58c',
    );
  },
  // Manjericão: folhas largas aos pares, uma sobre a outra, e o pendão branco.
  manjericao(v) {
    v.box(0, 0, 0, 1, 10, 1, '#5c8f2f');
    for (const [y, turn, size] of [
      [2, 0, 4],
      [5, 1, 3],
      [8, 0, 2],
    ])
      for (const dir of [-1, 1]) {
        const from = dir > 0 ? 1 : -size;
        if (turn) {
          v.box(-1, y, from, 3, 1, size, '#86c23c').box(0, y + 1, from, 1, 1, size, '#b5e05a');
        } else {
          v.box(from, y, -1, size, 1, 3, '#86c23c').box(from, y + 1, 0, size, 1, 1, '#b5e05a');
        }
      }
    return points(
      v,
      [
        [0, 10, 0],
        [1, 11, 0],
        [0, 12, 0],
        [-1, 11, 0],
        [0, 13, 0],
      ],
      '#fff7e0',
    );
  },
  // Guiné: comprida e esguia, folhas pontudas alternadas e espigas finas de flor.
  guine(v) {
    v.box(0, 0, 0, 1, 12, 1, '#7a5a34');
    for (const [y, dx, dz] of [
      [2, 1, 0],
      [4, -1, 0],
      [6, 0, 1],
      [8, 0, -1],
    ])
      for (let i = 1; i <= 5; i++) {
        const up = y + Math.floor(i / 2);
        const c = i % 2 ? '#3f8f3a' : '#6fbf52';
        dot(v, dx * i, up, dz * i, c);
        if (i > 1 && i < 5) {
          dot(v, dx * i + Math.abs(dz), up, dz * i + Math.abs(dx), c);
          dot(v, dx * i - Math.abs(dz), up, dz * i - Math.abs(dx), c);
        }
      }
    for (const [x, z] of [
      [2, 1],
      [-2, -1],
      [0, 0],
    ]) {
      for (let y = 11; y < 16; y++)
        dot(v, Math.round((x * (y - 10)) / 4), y, Math.round((z * (y - 10)) / 4), '#fff3e2');
    }
    return dot(v, 0, 12, 1, '#ff9a6b');
  },
};

const CRYSTAL_SHAPES = {
  ametista(v) {
    v.c(7, 0, 2, 5, '#5d5678');
    for (const [x, z, h, w] of [
      [-1, -1, 9, 3],
      [-4, 0, 5, 2],
      [2, -1, 6, 2],
      [0, 1, 4, 2],
    ])
      v.box(x, 2, z, w, h, w, '#a46bff').box(x, h + 2, z, 1, 2, 1, '#d3b6ff');
    return v;
  },
  quartzo(v) {
    v.c(4, 0, 1, 4, '#d96a9e').c(6, 1, 2, 5, '#ff9ccb').c(7, 3, 2, 6, '#ff9ccb');
    return v.c(5, 5, 2, 5, '#ffc6e0').c(3, 7, 1, 3, '#ffe3f0');
  },
  citrino(v) {
    v.c(3, 0, 1, 3, '#d99a1f').c(5, 1, 7, 3, '#ffd23f').c(3, 1, 7, 5, '#ffe36e');
    return v.c(3, 8, 2, 3, '#ffe98a').c(1, 10, 2, 1, '#fff8d0');
  },
  turmalina(v) {
    for (const [x, z, h] of [
      [-2, -1, 8],
      [1, 0, 11],
      [-1, 2, 5],
    ])
      v.box(x, 0, z, 2, h, 2, '#3a3f56')
        .box(x, 0, z, 1, h, 1, '#22263a')
        .box(x, h, z, 2, 1, 2, '#aab2d0');
    return v;
  },
  selenita(v) {
    v.c(3, 0, 12, 3, '#eef6ff').c(1, 12, 2, 1, '#ffffff');
    v.box(1, 1, -1, 1, 10, 1, '#b8cbe4');
    return points(
      v,
      [
        [-3, 3, 0],
        [3, 8, 0],
        [0, 6, 3],
      ],
      '#cfe8ff',
    );
  },
};

// O véu: um capuz liso de peças inteiras, aberto no rosto, com a barra dourada.
// `y` é o topo da cabeça.
export const veil = (v, cloth, gold, y) =>
  v
    .box(-4, y + 1, -5, 8, 1, 8, cloth)
    .box(-5, y, -5, 10, 1, 8, cloth)
    .box(-5, y, 3, 10, 1, 1, gold)
    .box(-6, y - 6, -5, 1, 7, 7, cloth)
    .box(5, y - 6, -5, 1, 7, 7, cloth)
    .box(-6, y - 7, -5, 1, 1, 7, gold)
    .box(5, y - 7, -5, 1, 1, 7, gold)
    .box(-5, y - 7, -5, 10, 7, 1, cloth)
    .box(-4, y - 9, -5, 8, 2, 1, cloth)
    .box(-4, y - 10, -5, 8, 1, 1, gold);

const FLOWERS = ['#ff8fb3', '#ffe27a', '#f6f1ff', '#ff6f61'];
// Enfeite das skins no chapéu (ou no véu). `y` é a altura da aba.
export function hatDeco(v, ch, y) {
  const at = (x, dy, z, c) => v.box(x, y + dy, z, 1, 1, 1, c);
  if (ch.deco === 'lua') {
    // Lua crescente na frente; no véu ela encosta na barra dourada.
    for (const [x, dy] of [
      [0, 2],
      [-1, 2],
      [-2, 3],
      [-2, 4],
      [-1, 5],
      [0, 5],
    ])
      at(x, dy - (ch.veil ? 1 : 0), 3, '#f4f0c8');
  }
  if (ch.deco === 'jardim') {
    // Coroa de flores em volta.
    const ring = ch.veil
      ? [
          [-4, 2, 1],
          [-2, 2, 2],
          [0, 2, 2],
          [2, 2, 2],
          [3, 2, 1],
          [-5, 1, -1],
          [4, 1, -1],
        ]
      : [
          [-6, 1, 0],
          [-5, 1, 3],
          [-3, 1, 4],
          [-1, 1, 5],
          [1, 1, 4],
          [3, 1, 4],
          [4, 1, 2],
          [5, 1, -1],
          [3, 1, -5],
          [-2, 1, -6],
          [-5, 1, -4],
        ];
    ring.forEach(([x, dy, z], i) => {
      at(x, dy, z, FLOWERS[i % FLOWERS.length]);
      if (i % 2) at(x, dy + 1, z, '#7ddc6f');
    });
  }
  if (ch.deco === 'ouro') {
    // Coroa de pontas douradas.
    const z = ch.veil ? 3 : 4;
    for (let x = -4; x <= 3; x++) at(x, 1, z - (ch.veil ? 0 : 1), '#ffd257');
    for (const x of [-4, -1, 0, 3]) at(x, 2, z - (ch.veil ? 0 : 1), '#ffd257');
    for (const x of [-1, 0]) at(x, 3, z - (ch.veil ? 0 : 1), '#fff3b0');
    at(-1, ch.veil ? 2 : 2, z - (ch.veil ? -1 : 0), '#ff6f9c');
  }
}
// Enfeite no manto: `y` é a altura da faixa da barra.
export function hemDeco(v, ch, y) {
  const front = (x, dy, z, c) => v.box(x, y + dy, z, 1, 1, 1, c);
  if (ch.deco === 'lua') {
    front(-3, 1, 4, '#f4f0c8');
    front(2, 1, 4, '#cfd8ff');
    front(0, 0, 4, '#f4f0c8');
  }
  if (ch.deco === 'jardim') [-5, -2, 1, 4].forEach((x, i) => front(x, 0, 4, FLOWERS[i]));
  if (ch.deco === 'ouro') for (let x = -4; x <= 3; x += 1) front(x, x % 2 ? 1 : 0, 4, '#ffd257');
}

export const MODEL = {
  ...mobModels(Vox),
  // Pedra redonda da vitrine dos mascotes.
  pedestal() {
    const v = Vox();
    v.c(8, 0, 1, 12, '#3a3166').c(12, 0, 1, 8, '#3a3166').c(10, 0, 1, 10, '#3a3166');
    v.c(6, 1, 1, 8, '#54468c').c(8, 1, 1, 6, '#54468c');
    return v.geo(0.14);
  },
  hero(ch) {
    const v = Vox(),
      gold = ch.trim ?? '#e8b85c';
    v.c(2, 0, 2, 2, '#2a1a2e', -2).c(2, 0, 2, 2, '#2a1a2e', 2);
    v.c(10, 2, 2, 8, ch.robe).c(10, 2, 1, 8, gold).c(8, 4, 3, 6, ch.robe).c(6, 7, 3, 5, ch.robe);
    v.c(2, 7, 3, 1, gold, 0, 3);
    // Braços e cabelo usam coordenadas exatas: peças de 1 voxel centradas saem tortas.
    for (const [arm, hand] of [
      [-5, -5],
      [3, 4],
    ])
      v.box(arm, 6, -1, 2, 4, 2, ch.robe)
        .box(arm, 6, -1, 2, 1, 2, gold)
        .box(hand, 5, -1, 1, 1, 2, ch.skin);
    v.c(8, 10, 6, 7, ch.skin);
    v.c(8, 11, 6, 1, ch.hair, 0, -4)
      .box(-5, 11, -3, 1, 5, 6, ch.hair)
      .box(4, 11, -3, 1, 5, 6, ch.hair)
      .c(8, 15, 1, 7, ch.hair);
    v.box(-2, 12, 3, 1, 2, 1, '#20101c')
      .box(1, 12, 3, 1, 2, 1, '#20101c')
      .box(-3, 11, 3, 1, 1, 1, '#e98a86')
      .box(2, 11, 3, 1, 1, 1, '#e98a86');
    if (ch.veil) {
      veil(v, ch.hat, gold, 16);
      hatDeco(v, ch, 16);
      hemDeco(v, ch, 2);
      return v.geo(0.1);
    }
    v.c(14, 16, 1, 12, ch.hat)
      .c(8, 17, 1, 8, gold)
      .c(6, 18, 2, 6, ch.hat)
      .c(4, 20, 2, 4, ch.hat)
      .c(2, 22, 2, 2, ch.hat, 0, -1)
      .c(2, 24, 2, 2, ch.hat, 1, -2);
    hatDeco(v, ch, 16);
    hemDeco(v, ch, 2);
    return v.geo(0.1);
  },
  ghost(c, eye = '#122b33') {
    const v = Vox();
    v.c(8, 3, 6, 6, c).c(6, 9, 2, 4, c).c(10, 5, 3, 4, c);
    for (const x of [-4, -1, 2]) v.box(x, 1, -2, 2, 2, 4, c);
    v.box(-3, 6, 3, 2, 2, 1, eye).box(1, 6, 3, 2, 2, 1, eye).box(-1, 4, 3, 2, 1, 1, eye);
    return v.geo();
  },
  wisp() {
    const v = Vox(),
      c = '#4a2a6e';
    v.c(2, 0, 2, 2, '#2f1a4a').c(4, 2, 1, 4, c).c(6, 3, 4, 6, c).c(4, 7, 2, 4, c);
    v.c(2, 9, 2, 2, '#6b3f96').c(2, 11, 1, 2, '#6b3f96', 0, -1);
    v.pair(1, 4, 2, 1, 2, 1, '#ff5d7a');
    return v.geo();
  },
  brute() {
    const v = Vox(),
      c = '#667089';
    v.pair(1, 0, -2, 3, 3, 4, '#3d445a').c(10, 3, 8, 6, c).pair(5, 2, -2, 3, 7, 4, '#4f5870');
    v.c(8, 11, 5, 6, '#8a93ad');
    v.pair(1, 13, 2, 2, 1, 1, '#ffd23f').pair(2, 16, -1, 2, 2, 2, '#d8d2c0');
    v.pair(3, 18, -1, 1, 1, 2, '#d8d2c0').c(4, 11, 1, 1, '#2b2f3d', 0, 3);
    return v.geo(0.13);
  },
  crier() {
    const v = Vox();
    v.c(8, 0, 3, 6, '#7a2f48')
      .c(6, 3, 5, 5, '#a13f5c')
      .c(6, 8, 5, 5, '#e9d9e6')
      .c(8, 9, 6, 3, '#7a2f48', 0, -2)
      .c(8, 13, 1, 7, '#7a2f48');
    v.box(-2, 10, 2, 1, 2, 1, '#200a14')
      .box(1, 10, 2, 1, 2, 1, '#200a14')
      .box(-1, 8, 2, 2, 1, 1, '#200a14');
    return v.geo();
  },
  widow() {
    const v = Vox(),
      d = '#2a1238',
      veil = '#5c2a78';
    v.c(16, 0, 3, 12, d).c(12, 3, 6, 10, d).c(8, 9, 6, 8, d).c(10, 2, 1, 14, '#c04b94');
    v.pair(4, 8, -1, 2, 7, 2, veil).c(10, 15, 8, 8, '#d9d3ee').c(14, 18, 6, 4, veil, 0, -4);
    v.c(12, 23, 2, 10, veil).pair(1, 18, 3, 2, 2, 1, '#ff3d6e');
    for (const x of [1, 4]) v.pair(x, 25, -1, 1, 2, 2, '#e8b85c');
    v.c(2, 25, 4, 2, '#e8b85c');
    return v.geo(0.14);
  },
  collector() {
    const v = Vox(),
      d = '#12101f';
    v.c(6, 0, 5, 5, d, -4)
      .c(6, 0, 5, 5, d, 4)
      .c(14, 5, 10, 9, '#231d3d')
      .c(4, 4, 11, 5, d, -9)
      .c(4, 4, 11, 5, d, 9);
    v.c(10, 15, 7, 8, '#e6ddc8')
      .box(-4, 18, 4, 3, 2, 1, '#35e0c8')
      .box(1, 18, 4, 3, 2, 1, '#35e0c8')
      .box(-2, 15, 4, 4, 1, 1, d);
    v.c(2, 21, 5, 2, '#e6ddc8', -6)
      .c(2, 25, 3, 2, '#e6ddc8', -8)
      .c(2, 21, 5, 2, '#e6ddc8', 6)
      .c(2, 25, 3, 2, '#e6ddc8', 8);
    for (const x of [-5, 0, 5]) v.box(x - 1, 9, 5, 2, 2, 1, '#35e0c8');
    return v.geo(0.15);
  },
  altarCandle() {
    const v = Vox();
    v.c(7, 0, 1, 7, '#6b5a4a')
      .c(3, 1, 6, 3, '#efe6d0')
      .c(1, 7, 2, 1, '#ffb13d')
      .c(1, 9, 1, 1, '#ffe9a0');
    return v.geo(0.13);
  },
  soul() {
    const v = Vox();
    v.c(6, 1, 6, 4, '#fff3c4').c(4, 7, 4, 4, '#ffe9a0').pair(1, 8, 1, 1, 1, 1, '#4a3a10');
    v.c(6, 13, 1, 6, '#e8b85c');
    return v.geo();
  },
  card() {
    const v = Vox();
    v.c(5, 0, 7, 1, '#fff1d0').box(-3, 0, -1, 1, 7, 1, '#e8b85c').box(2, 0, -1, 1, 7, 1, '#e8b85c');
    v.box(-1, 2, 0, 1, 3, 1, '#b0408a').box(-2, 3, 0, 3, 1, 1, '#b0408a');
    return v.geo(0.09);
  },
  die() {
    const v = Vox();
    v.c(4, 0, 4, 4, '#fff1d0');
    v.box(-1, 3, -1, 2, 1, 2, '#c2553a')
      .box(-1, 1, 1, 1, 1, 1, '#2a1a2e')
      .box(0, 2, 1, 1, 1, 1, '#2a1a2e');
    return v.geo(0.14);
  },
  // Cada erva de banho com o jeito da planta de verdade.
  herb(id) {
    return HERB_SHAPES[id](Vox()).geo(0.085);
  },
  crystal(id) {
    return CRYSTAL_SHAPES[id](Vox()).geo(0.09);
  },
  orb() {
    return Vox().box(0, 0, 0, 2, 2, 2, '#7ff0ff').geo(0.1);
  },
  tree(i) {
    const v = Vox(),
      leaf = ['#2f6b58', '#4a3f86', '#356a3f'][i % 3],
      l2 = ['#3d8a70', '#6555ab', '#48864f'][i % 3];
    v.c(3, 0, 9, 3, '#4a2f24')
      .c(11, 8, 4, 11, leaf)
      .c(9, 12, 3, 9, l2)
      .c(5, 15, 3, 5, leaf)
      .c(2, 18, 2, 2, l2);
    return v.geo(0.19);
  },
  rock() {
    return Vox()
      .c(7, 0, 3, 5, '#59607a')
      .c(4, 3, 2, 3, '#6d7591')
      .c(3, 0, 2, 3, '#4a5068', 4)
      .geo(0.13);
  },
  mush() {
    return Vox()
      .c(1, 0, 3, 1, '#e9e2cf')
      .c(5, 3, 1, 5, '#d4506e')
      .c(3, 4, 1, 3, '#d4506e')
      .box(-1, 4, 0, 1, 1, 1, '#fff')
      .geo(0.12);
  },
  deadTree(i) {
    const wood = ['#4b3a4f', '#5a4038', '#3f3a52'][i % 3];
    return Vox()
      .c(2, 0, 12, 2, wood)
      .box(1, 6, 0, 4, 1, 1, wood)
      .box(4, 7, 0, 1, 3, 1, wood)
      .box(-5, 9, -1, 4, 1, 1, wood)
      .box(-5, 10, -1, 1, 3, 1, wood)
      .box(0, 12, -3, 1, 1, 3, wood)
      .box(0, 13, -3, 1, 2, 1, wood)
      .geo(0.19);
  },
  tomb() {
    return Vox()
      .c(7, 0, 1, 4, '#4a4860')
      .c(5, 1, 6, 2, '#8a88a0')
      .c(3, 7, 1, 2, '#8a88a0')
      .c(1, 3, 3, 1, '#55536c', 0, 1)
      .c(3, 4, 1, 1, '#55536c', 0, 1)
      .geo(0.13);
  },
  cross() {
    return Vox()
      .c(4, 0, 1, 4, '#4a4860')
      .c(1, 1, 9, 1, '#b7a98c')
      .c(5, 7, 1, 1, '#b7a98c')
      .geo(0.14);
  },
  offering() {
    return Vox()
      .c(5, 0, 1, 5, '#8a4a2c')
      .c(7, 1, 1, 7, '#a65a34')
      .c(3, 2, 1, 3, '#e0b23c')
      .c(1, 3, 2, 1, '#efe6d0', 2)
      .c(1, 5, 1, 1, '#ffb13d', 2)
      .geo(0.12);
  },
  pillar() {
    return Vox()
      .c(6, 0, 2, 6, '#55536c')
      .c(4, 2, 14, 4, '#8a88a0')
      .c(6, 16, 2, 6, '#6d6b85')
      .geo(0.17);
  },
  wagon() {
    return Vox()
      .c(12, 3, 4, 8, '#8a4a2c')
      .c(10, 7, 5, 8, '#b0408a')
      .c(8, 12, 2, 8, '#e0b23c')
      .c(3, 0, 4, 1, '#3a2a24', -4, 4)
      .c(3, 0, 4, 1, '#3a2a24', 4, 4)
      .geo(0.15);
  },
  tent() {
    return Vox()
      .c(14, 0, 3, 14, '#7a2f6a')
      .c(11, 3, 3, 11, '#c2553a')
      .c(8, 6, 3, 8, '#e0b23c')
      .c(5, 9, 3, 5, '#7a2f6a')
      .c(1, 12, 4, 1, '#efe6d0')
      .geo(0.17);
  },
  campfire() {
    return Vox()
      .c(7, 0, 1, 2, '#4a2f24')
      .c(2, 0, 1, 7, '#4a2f24')
      .c(4, 1, 2, 4, '#ff5a1f')
      .c(2, 3, 3, 2, '#ffb13d')
      .c(1, 6, 2, 1, '#ffe9a0')
      .geo(0.14);
  },
  olho() {
    const v = Vox(),
      c = '#ead9d4';
    v.c(6, 2, 1, 6, c).c(8, 3, 6, 8, c).c(6, 9, 1, 6, c);
    v.c(4, 4, 4, 1, '#2f8a5a', 0, 4).c(2, 5, 2, 1, '#10081a', 0, 4);
    v.pair(1, 7, 4, 1, 1, 1, '#ffffff');
    return v.geo();
  },
  encosto() {
    const v = Vox();
    v.c(10, 0, 3, 8, '#2c2740').c(8, 3, 5, 6, '#3b3456').c(6, 8, 4, 6, '#4a416c');
    v.pair(1, 9, 2, 1, 2, 1, '#c8f26a').pair(4, 3, -1, 2, 2, 4, '#2c2740');
    return v.geo(0.1);
  },
  demanda() {
    const v = Vox();
    v.c(8, 3, 6, 10, '#4b4d72').c(6, 5, 5, 4, '#5f628c', 0, 6);
    v.pair(1, 0, 2, 2, 3, 2, '#33354f').pair(1, 0, -4, 2, 3, 2, '#33354f');
    v.pair(1, 8, 7, 1, 1, 1, '#ffffff').pair(3, 5, 7, 1, 3, 1, '#d8d2c0');
    v.pair(3, 5, 8, 1, 1, 1, '#d8d2c0').c(2, 7, 2, 1, '#33354f', 0, -6);
    return v.geo(0.11);
  },
  inveja() {
    const v = Vox(),
      scale = '#e0c35a';
    v.c(10, 0, 2, 10, '#1f5c3a').c(8, 2, 2, 8, '#2a7a4a').c(6, 4, 2, 6, '#35985a');
    v.c(2, 1, 1, 1, scale, 0, 5).c(2, 3, 1, 1, scale, 0, 4).c(2, 5, 1, 1, scale, 0, 3);
    v.c(4, 6, 5, 4, '#35985a').c(2, 6, 5, 1, scale, 0, 2);
    v.c(6, 11, 4, 6, '#43b06a', 0, 1);
    v.pair(1, 13, 3, 1, 1, 1, '#ffd23f').c(2, 11, 1, 2, '#e5483f', 0, 5);
    return v.geo(0.1);
  },
  quebranto() {
    const v = Vox(),
      c = '#4a3a30';
    v.c(8, 0, 14, 8, c).c(12, 12, 7, 10, '#5b6a2e').c(16, 15, 3, 6, '#47531f');
    v.pair(4, 5, -1, 2, 4, 2, c).pair(6, 4, -1, 2, 3, 2, c);
    v.pair(1, 8, 3, 2, 2, 1, '#e8ff70').c(4, 4, 1, 1, '#1b120c', 0, 3);
    return v.geo(0.15);
  },
  lua() {
    const v = Vox().c(12, 6, 12, 5, '#dfe6ff').c(8, 4, 2, 4, '#c3cfff').c(8, 18, 2, 4, '#c3cfff');
    return v
      .box(0, 6, -3, 6, 12, 6, '#2b3170')
      .box(-4, 13, 2, 2, 2, 1, '#20204a')
      .box(-4, 9, 2, 3, 1, 1, '#20204a')
      .c(2, 0, 4, 2, '#8f9be0', -3)
      .c(2, 0, 4, 2, '#8f9be0', 3)
      .geo(0.15);
  },
  diabo() {
    const v = Vox();
    v.pair(1, 0, -2, 4, 5, 4, '#3a1418').c(12, 5, 10, 8, '#6e2028').c(10, 15, 8, 8, '#a5343a');
    v.pair(2, 18, 3, 2, 2, 1, '#ffd23f').pair(4, 23, -1, 2, 3, 2, '#e6ddc8');
    v.pair(5, 26, -1, 2, 2, 2, '#e6ddc8').c(4, 16, 1, 1, '#2a0a0e', 0, 3);
    // Braços com as correntes presas nos punhos.
    v.pair(6, 8, -2, 3, 6, 4, '#6e2028').pair(6, 6, -2, 3, 2, 4, '#8b8fa3');
    v.pair(7, 3, 0, 1, 3, 1, '#8b8fa3');
    return v.geo(0.15);
  },
  praga() {
    const v = Vox().c(8, 5, 8, 8, '#26351c').c(12, 8, 3, 4, '#33471f');
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const r = 6 + (i % 4);
      v.box(
        Math.round(Math.cos(a) * r),
        2 + ((i * 5) % 17),
        Math.round(Math.sin(a) * r),
        2,
        1,
        1,
        i % 3 ? '#9fe06a' : '#5e8a3a',
      );
    }
    return v.box(-3, 10, 4, 2, 2, 1, '#f4ffb0').box(1, 10, 4, 2, 2, 1, '#f4ffb0').geo(0.15);
  },
  ouro() {
    const v = Vox();
    v.c(16, 0, 3, 14, '#a8781f').c(12, 3, 4, 10, '#c9952c').c(10, 7, 7, 8, '#e0b23c');
    v.c(8, 14, 6, 6, '#f2cc5c').pair(1, 16, 2, 2, 2, 1, '#8a1f4a').c(4, 14, 1, 1, '#4a2a10', 0, 3);
    v.c(2, 20, 3, 2, '#ff4f86').pair(3, 20, -1, 1, 2, 2, '#f2cc5c');
    v.pair(5, 9, -1, 2, 2, 2, '#f2cc5c');
    return v.geo(0.15);
  },
  roda() {
    const v = Vox();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.283;
      v.box(
        Math.round(Math.cos(a) * 11),
        13 + Math.round(Math.sin(a) * 11),
        -1,
        2,
        2,
        3,
        i % 5 ? '#c9952c' : '#b0408a',
      );
    }
    v.box(-10, 13, 0, 21, 1, 1, '#8a4a2c').box(0, 3, 0, 1, 21, 1, '#8a4a2c');
    return v
      .box(-3, 10, -1, 7, 7, 3, '#4a2a6e')
      .box(-2, 14, 2, 2, 2, 1, '#ffd23f')
      .box(1, 14, 2, 2, 2, 1, '#ffd23f')
      .geo(0.15);
  },
  wheel() {
    const v = Vox();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.283;
      v.box(
        Math.round(Math.cos(a) * 11) - 1,
        Math.round(Math.sin(a) * 11) - 1,
        -1,
        2,
        2,
        3,
        i % 5 ? '#c9952c' : '#b0408a',
      );
    }
    return v.box(-10, 0, 0, 21, 1, 1, '#8a4a2c').box(0, -10, 0, 1, 21, 1, '#8a4a2c').geo(0.15);
  },
  wheelFace() {
    return Vox().box(-4, -4, -1, 8, 8, 3, '#4a2a6e').box(-4, -4, 2, 8, 1, 1, '#2f1a4a').geo(0.15);
  },
  brasa() {
    const v = Vox();
    v.c(4, 1, 1, 4, '#8a2418').c(6, 2, 3, 6, '#e5481f').c(4, 5, 2, 4, '#ff8a1f');
    v.c(2, 7, 2, 2, '#ffd23f').pair(1, 9, 0, 1, 2, 1, '#ffe9a0');
    v.pair(1, 3, 3, 1, 1, 1, '#2a0a06');
    return v.geo(0.11);
  },
  escombro() {
    const v = Vox();
    v.pair(1, 0, -1, 2, 2, 3, '#4a4658').c(8, 2, 5, 6, '#6d687c').c(6, 7, 3, 6, '#86819a');
    v.pair(4, 3, -1, 2, 4, 3, '#59556a').pair(1, 5, 3, 1, 1, 1, '#ffb13d');
    v.c(2, 10, 1, 2, '#a29db4');
    return v.geo(0.13);
  },
  pedrisco() {
    const v = Vox();
    v.c(4, 0, 3, 4, '#6d687c').c(2, 3, 1, 2, '#86819a').pair(0, 1, 2, 1, 1, 1, '#ffb13d');
    return v.geo(0.12);
  },
  rubble() {
    return Vox()
      .c(7, 0, 2, 5, '#5f5868')
      .c(3, 2, 2, 3, '#746c7e')
      .c(2, 0, 3, 2, '#4d4756', 4)
      .c(3, 0, 1, 2, '#8a7768', -4, 2)
      .geo(0.13);
  },
  brokenWall() {
    return Vox()
      .c(12, 0, 5, 4, '#514b5c')
      .c(8, 5, 4, 4, '#625b6e', -2)
      .c(4, 9, 3, 4, '#716a7d', -4)
      .c(3, 5, 2, 4, '#625b6e', 4)
      .c(2, 12, 1, 2, '#827b8e', -4)
      .geo(0.19);
  },
  brazier() {
    return Vox()
      .c(2, 0, 5, 2, '#3a3040')
      .c(6, 5, 2, 6, '#57485c')
      .c(4, 7, 2, 4, '#ff5a1f')
      .c(2, 9, 2, 2, '#ffb13d')
      .c(1, 11, 1, 1, '#ffe9a0')
      .geo(0.13);
  },
  imperador() {
    const v = Vox();
    v.pair(1, 0, -2, 4, 4, 5, '#3f3a4a').c(12, 4, 8, 7, '#7d7688').c(14, 12, 4, 9, '#948da0');
    v.c(8, 16, 7, 7, '#b8ab9c').pair(1, 19, 4, 2, 2, 1, '#ff6a3d');
    v.c(10, 23, 2, 9, '#d9a83c').pair(3, 25, -1, 2, 3, 2, '#d9a83c').c(2, 25, 4, 2, '#d9a83c');
    return v.geo(0.14);
  },
  eremita() {
    const v = Vox();
    v.c(12, 0, 6, 10, '#2f3148').c(10, 6, 8, 8, '#3c3f5c').c(10, 14, 8, 8, '#4a4e70');
    v.c(6, 15, 5, 1, '#14121f', 0, 4).pair(1, 17, 5, 1, 1, 1, '#ffe9a0');
    v.c(4, 22, 2, 4, '#4a4e70')
      .box(8, 0, 0, 1, 18, 1, '#8a6a4a')
      .box(7, 18, -1, 3, 3, 3, '#ffd23f');
    return v.geo(0.14);
  },
  torre() {
    const v = Vox();
    v.c(12, 0, 6, 12, '#5a5264').c(10, 6, 14, 10, '#736a7e').c(14, 20, 3, 14, '#857c90');
    v.pair(1, 14, 5, 2, 3, 1, '#ffb13d').c(4, 8, 4, 1, '#1b120c', 0, 5);
    v.pair(4, 23, 4, 3, 3, 3, '#857c90').pair(4, 23, -7, 3, 2, 3, '#857c90');
    v.c(6, 23, 3, 6, '#ff5a1f').c(2, 26, 3, 2, '#ffd23f');
    return v.geo(0.14);
  },
  caco() {
    const v = Vox();
    v.c(2, 1, 1, 2, '#8fb8ff').c(4, 2, 2, 2, '#bcd8ff').c(6, 4, 2, 2, '#e8f4ff');
    v.c(4, 6, 2, 2, '#bcd8ff').c(2, 8, 2, 2, '#8fb8ff').pair(1, 4, 1, 1, 1, 1, '#2a1a5a');
    return v.geo(0.11);
  },
  mascara() {
    const v = Vox(),
      c = '#efe6d8';
    v.c(6, 3, 2, 3, c).c(10, 5, 5, 3, c).c(8, 10, 2, 3, c);
    v.pair(1, 7, 2, 2, 2, 1, '#1a1030').c(4, 5, 1, 1, '#b0285a', 0, 2);
    v.pair(3, 12, -1, 2, 3, 2, '#d0a85a').c(2, 12, 4, 2, '#8a1f6a');
    return v.geo(0.11);
  },
  espelhinho() {
    const v = Vox();
    v.c(8, 2, 10, 3, '#d0a85a').c(6, 3, 8, 1, '#a8d0ff', 0, 2).c(2, 0, 2, 2, '#a8791f');
    v.pair(1, 7, 3, 1, 1, 1, '#1a1030').c(2, 12, 2, 2, '#ff4f86');
    return v.geo(0.11);
  },
  mirror() {
    return Vox()
      .c(8, 0, 2, 4, '#6a4a2a')
      .c(10, 2, 14, 2, '#b8924a')
      .c(6, 4, 10, 1, '#9fc4f0', 0, 1)
      .c(4, 16, 2, 2, '#d0a85a')
      .geo(0.16);
  },
  glass() {
    return Vox()
      .c(2, 0, 3, 2, '#bcd8ff')
      .c(2, 0, 2, 2, '#8fb8ff', 3)
      .c(1, 0, 4, 1, '#e8f4ff', -2, 1)
      .geo(0.12);
  },
  chandelier() {
    return Vox()
      .c(5, 0, 1, 5, '#8a6a2a')
      .c(1, 1, 9, 1, '#d0a85a')
      .box(-4, 8, 0, 9, 1, 1, '#d0a85a')
      .box(-4, 9, 0, 1, 2, 1, '#ffd97a')
      .box(4, 9, 0, 1, 2, 1, '#ffd97a')
      .c(1, 10, 2, 1, '#ffd97a')
      .geo(0.13);
  },
  vaidade() {
    const v = Vox();
    v.c(14, 0, 4, 12, '#6a2f8a').c(10, 4, 8, 8, '#8a3fb0').c(8, 12, 8, 6, '#efe6d8');
    v.pair(1, 16, 3, 2, 2, 1, '#2a1050')
      .c(10, 20, 2, 8, '#d0a85a')
      .c(16, 6, 16, 2, '#d0a85a', 0, -5);
    return v.geo(0.14);
  },
  ciume() {
    const v = Vox();
    v.pair(1, 0, -2, 3, 5, 4, '#3a0f24').c(10, 5, 9, 7, '#a01f4a').c(8, 14, 7, 7, '#2f7a4a');
    v.pair(1, 17, 4, 2, 2, 1, '#ffd23f').pair(6, 8, -1, 3, 8, 3, '#7a1438');
    return v.geo(0.14);
  },
  excesso() {
    const v = Vox();
    v.c(10, 0, 3, 10, '#a8791f').c(4, 3, 5, 4, '#d0a85a').c(14, 8, 8, 14, '#d9b25a');
    v.c(12, 16, 2, 12, '#c04bd9').pair(1, 11, 7, 2, 2, 1, '#2a1050').c(4, 9, 1, 1, '#4a1038', 0, 7);
    v.pair(5, 17, -1, 2, 4, 2, '#e07af0');
    return v.geo(0.14);
  },
  escaravelho() {
    const v = Vox();
    v.c(5, 1, 3, 6, '#1f5c6a').c(3, 4, 1, 4, '#35a0a8').c(3, 1, 2, 2, '#14343c', 0, 4);
    v.pair(3, 0, -2, 1, 2, 1, '#14343c').pair(3, 0, 1, 1, 2, 1, '#14343c');
    v.pair(1, 2, 5, 1, 1, 1, '#ffd23f');
    return v.geo(0.11);
  },
  centelha() {
    const v = Vox();
    v.c(4, 2, 4, 4, '#ffb13d').c(2, 0, 2, 2, '#e5481f').c(2, 6, 2, 2, '#ffe9a0');
    v.pair(2, 3, -1, 2, 2, 2, '#ff7a1f').pair(1, 3, 2, 1, 1, 1, '#4a1a06');
    return v.geo(0.11);
  },
  cacto() {
    const v = Vox(),
      c = '#3f7a4a';
    v.c(5, 0, 13, 5, c).box(-6, 4, -1, 4, 3, 3, c).box(-6, 7, -1, 3, 4, 3, c);
    v.box(2, 6, -1, 4, 3, 3, c).box(3, 9, -1, 3, 4, 3, c);
    v.pair(1, 8, 2, 1, 2, 1, '#ffd23f').c(2, 13, 2, 2, '#ff4f86');
    return v.geo(0.11);
  },
  cactus() {
    const c = '#7d7648';
    return Vox()
      .c(3, 0, 12, 3, c)
      .box(-4, 4, -1, 3, 2, 2, c)
      .box(-4, 6, -1, 2, 3, 2, c)
      .box(1, 6, -1, 3, 2, 2, c)
      .box(2, 8, -1, 2, 3, 2, c)
      .geo(0.17);
  },
  bones() {
    return Vox()
      .c(10, 0, 1, 2, '#e6ddc8')
      .c(2, 0, 3, 1, '#e6ddc8', -3, 2)
      .c(2, 0, 4, 1, '#d8ccb0', 0, 2)
      .c(4, 0, 3, 4, '#e6ddc8', 5, -1)
      .geo(0.12);
  },
  obelisk() {
    return Vox()
      .c(7, 0, 2, 7, '#7a4a32')
      .c(5, 2, 9, 5, '#a86a3a')
      .c(3, 11, 6, 3, '#b87a44')
      .c(1, 17, 3, 1, '#ffd23f')
      .geo(0.16);
  },
  miragem() {
    const v = Vox();
    v.c(10, 4, 4, 8, '#e8a870').c(8, 8, 8, 6, '#f2c08a').c(8, 16, 7, 6, '#ffe4c0');
    v.pair(1, 19, 3, 2, 1, 1, '#3a8a9a').c(12, 0, 2, 10, '#c98a5a');
    return v.geo(0.14);
  },
  balanca() {
    const v = Vox();
    v.c(10, 0, 3, 10, '#6a4a2a').c(3, 3, 18, 3, '#b8924a').box(-13, 19, 0, 26, 2, 2, '#d9a83c');
    v.c(8, 20, 7, 6, '#d9a83c').pair(2, 23, 3, 2, 2, 1, '#ff5a3d');
    v.pair(9, 9, -2, 5, 2, 5, '#b8924a');
    return v.geo(0.14);
  },
  solNegro() {
    const v = Vox();
    v.c(10, 6, 14, 6, '#14060e').c(14, 8, 10, 4, '#1c0a14').c(6, 4, 18, 4, '#14060e');
    v.pair(2, 14, 3, 2, 2, 1, '#ffb13d')
      .pair(9, 12, -1, 3, 2, 2, '#ff7a1f')
      .c(2, 23, 3, 2, '#ff7a1f');
    return v.geo(0.14);
  },
  mundo() {
    const v = Vox().c(6, 0, 12, 5, '#6a2f8a').c(10, 4, 3, 7, '#e0b23c').c(8, 12, 6, 7, '#efe6d8');
    v.pair(1, 14, 3, 2, 2, 1, '#ff3d6e').pair(6, 3, -1, 2, 14, 1, '#3f7a4a');
    v.pair(3, 17, -1, 3, 2, 1, '#3f7a4a').pair(3, 1, -1, 3, 2, 1, '#3f7a4a');
    return v.geo(0.14);
  },
  guirlanda() {
    const v = Vox()
      .c(8, 1, 6, 9, '#3f7a4a')
      .c(6, 7, 2, 7, '#6aa85a')
      .c(6, 0, 2, 7, '#e0b23c', 0, 2);
    v.pair(3, 5, 3, 2, 2, 2, '#ffd23f').pair(4, 8, -2, 2, 4, 3, '#6aa85a');
    v.c(2, 0, 1, 3, '#d9364f', 0, 6);
    return v.geo(0.14);
  },
  dancarina() {
    const v = Vox().pair(1, 0, -1, 2, 7, 2, '#efe6d8').c(6, 7, 8, 4, '#6a2f8a');
    v.c(6, 15, 5, 5, '#efe6d8').c(8, 19, 2, 6, '#e0b23c').pair(1, 17, 2, 1, 1, 1, '#1a1030');
    v.pair(3, 13, -1, 4, 2, 2, '#efe6d8').pair(7, 9, 0, 1, 12, 1, '#ffd23f');
    return v.geo(0.13);
  },
  // As peças que os golpes dos chefes largam na arena.
  finals: {
    stone: () =>
      Vox().c(5, 0, 5, 5, '#7d7688').c(5, 5, 1, 5, '#948da0').c(2, 6, 1, 2, '#d9a83c').geo(0.14),
    spear: () =>
      Vox()
        .c(3, 0, 5, 3, '#8a2f3a')
        .c(3, 5, 2, 3, '#c9c3d4')
        .box(2, 0, 0, 1, 11, 1, '#8a6a4a')
        .box(2, 11, 0, 1, 3, 1, '#e0b23c')
        .geo(0.11),
    floorblock: () =>
      Vox()
        .c(11, -4, 8, 11, '#736a7e')
        .c(13, -4, 2, 13, '#857c90')
        .c(3, -1, 3, 1, '#ff7a3d', 0, 6)
        .geo(0.13),
    drop: () => Vox().c(4, 0, 3, 4, '#c04bd9').c(2, 3, 2, 2, '#f0b0ff').geo(0.14),
    goblet: () =>
      Vox()
        .c(4, 0, 1, 4, '#a8791f')
        .c(2, 1, 3, 2, '#d9b25a')
        .c(5, 4, 3, 5, '#d9b25a')
        .c(3, 7, 1, 3, '#e07af0')
        .geo(0.13),
    grain: () => Vox().c(2, 0, 1, 2, '#f2d08a').geo(0.12),
    thorn: () =>
      Vox().c(5, 0, 2, 5, '#6a5a4a').c(3, 2, 3, 3, '#c9c3d4').c(1, 5, 4, 1, '#f4f0ff').geo(0.13),
    arrow: () =>
      Vox()
        .c(1, 0, 1, 4, '#fff3c4', 0, -1)
        .c(5, 0, 1, 1, '#fff3c4', 0, 2)
        .c(3, 0, 1, 1, '#fff3c4', 0, 3)
        .c(1, 0, 1, 1, '#fff3c4', 0, 4)
        .geo(0.12),
    blade: () =>
      Vox().c(9, -2, 8, 3, '#c9c3d4').c(9, -1, 2, 1, '#f4f0ff').c(3, 2, 4, 2, '#8a8496').geo(0.13),
    pan: () =>
      Vox()
        .c(14, 0, 2, 14, '#b8924a')
        .c(16, 2, 1, 16, '#e0b23c')
        .c(2, 3, 8, 2, '#8a6a2a')
        .geo(0.14),
    boulder: () =>
      Vox().c(7, 0, 5, 7, '#6a5058').c(5, 5, 4, 5, '#7d6068').c(3, 9, 2, 3, '#967a82').geo(0.14),
    sun: () =>
      Vox().c(9, -3, 7, 9, '#14060e').c(11, -1, 3, 11, '#ff7a1f').c(5, 4, 1, 5, '#ffb13d').geo(0.2),
    rubble: () => Vox().c(4, 0, 3, 4, '#736a7e').c(2, 3, 2, 2, '#857c90').geo(0.13),
    leaf: () =>
      Vox().c(5, 0, 3, 5, '#3f7a4a').c(3, 3, 1, 3, '#6aa85a').c(1, 4, 1, 1, '#ffd23f').geo(0.14),
    angel: () =>
      Vox()
        .c(6, 0, 7, 4, '#f4ecd8')
        .c(4, 7, 4, 4, '#e8c0a0')
        .c(6, 12, 1, 6, '#ffd23f')
        .pair(4, 3, -2, 4, 7, 2, '#cfd6ee')
        .pair(8, 5, -2, 2, 4, 2, '#eef1ff')
        .geo(0.13),
    eagle: () =>
      Vox()
        .c(4, 2, 4, 7, '#8a5a34')
        .c(4, 5, 4, 4, '#f4ecd8', 0, 3)
        .c(2, 5, 2, 2, '#ffd23f', 0, 6)
        .pair(5, 4, -1, 6, 1, 4, '#6a3a1a')
        .pair(10, 5, -2, 4, 1, 3, '#a8703f')
        .c(4, 2, 1, 3, '#f4ecd8', 0, -4)
        .geo(0.13),
    lion: () => {
      const v = Vox()
        .c(6, 3, 6, 9, '#d9a83c')
        .c(10, 5, 8, 3, '#a8501f', 0, 4)
        .c(6, 6, 6, 3, '#e8c060', 0, 6);
      v.pair(1, 9, 7, 1, 2, 1, '#1a0b10')
        .pair(1, 0, -4, 2, 3, 2, '#b8822c')
        .pair(1, 0, 2, 2, 3, 2, '#b8822c');
      return v.geo(0.13);
    },
    bull: () => {
      const v = Vox().c(8, 3, 6, 10, '#6a3a2a').c(6, 5, 6, 4, '#8a4a34', 0, 6);
      v.pair(3, 10, 5, 3, 1, 1, '#f4ecd8')
        .pair(5, 10, 5, 1, 3, 1, '#f4ecd8')
        .pair(1, 8, 8, 1, 1, 1, '#ff3d6e');
      v.pair(2, 0, -4, 2, 3, 2, '#3a1c16').pair(2, 0, 3, 2, 3, 2, '#3a1c16');
      return v.geo(0.13);
    },
  },
  candle() {
    return Vox()
      .c(5, 0, 1, 5, '#3a3048')
      .c(2, 1, 5, 2, '#efe6d0')
      .c(1, 6, 2, 1, '#ffb13d')
      .geo(0.12);
  },
};
