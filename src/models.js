// Modelos voxel gerados por código (um draw call por modelo).
import * as THREE from 'three';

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
function Vox() {
  const m = new Map();
  const api = {
    // caixa centrada em x/z; y cresce para cima
    box(x, y, z, w, h, d, c) {
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++)
          for (let k = 0; k < d; k++) m.set([x + i, y + j, z + k] + '', c);
      return api;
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

export const MODEL = {
  hero(ch) {
    const v = Vox(),
      gold = '#e8b85c';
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
    v.c(14, 16, 1, 12, ch.hat)
      .c(8, 17, 1, 8, gold)
      .c(6, 18, 2, 6, ch.hat)
      .c(4, 20, 2, 4, ch.hat)
      .c(2, 22, 2, 2, ch.hat, 0, -1)
      .c(2, 24, 2, 2, ch.hat, 1, -2);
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
    const v = Vox();
    v.c(4, 3, 4, 4, '#4a2a6e')
      .c(2, 7, 2, 2, '#4a2a6e')
      .c(2, 9, 1, 2, '#6b3f96', 1)
      .c(2, 1, 2, 2, '#2f1a4a');
    v.box(-2, 5, 2, 1, 1, 1, '#ff5d7a').box(1, 5, 2, 1, 1, 1, '#ff5d7a');
    return v.geo();
  },
  brute() {
    const v = Vox(),
      c = '#667089';
    v.c(3, 0, 3, 3, '#3d445a', -3)
      .c(3, 0, 3, 3, '#3d445a', 3)
      .c(10, 3, 8, 7, c)
      .c(3, 3, 7, 4, '#4f5870', -6)
      .c(3, 3, 7, 4, '#4f5870', 6);
    v.c(7, 11, 5, 6, '#8a93ad')
      .box(-3, 13, 3, 2, 1, 1, '#ffd23f')
      .box(1, 13, 3, 2, 1, 1, '#ffd23f')
      .c(2, 16, 3, 2, '#d8d2c0', -3)
      .c(2, 16, 3, 2, '#d8d2c0', 3);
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
    v.c(16, 0, 3, 12, d).c(12, 3, 6, 9, d).c(8, 9, 6, 7, d).c(10, 2, 1, 13, '#c04b94');
    v.c(2, 9, 7, 3, veil, -6)
      .c(2, 9, 7, 3, veil, 6)
      .c(10, 15, 8, 8, '#d9d3ee')
      .c(14, 18, 6, 4, veil, 0, -4)
      .c(12, 23, 2, 10, veil);
    v.box(-3, 18, 4, 2, 2, 1, '#ff3d6e').box(1, 18, 4, 2, 2, 1, '#ff3d6e');
    for (const x of [-6, -3, 0, 3, 6]) v.c(1, 25, x ? 2 : 4, 1, '#e8b85c', x);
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
  soul() {
    const v = Vox();
    v.c(6, 1, 6, 4, '#fff3c4')
      .c(5, 7, 4, 4, '#ffe9a0')
      .box(-2, 8, 2, 1, 1, 1, '#4a3a10')
      .box(1, 8, 2, 1, 1, 1, '#4a3a10')
      .c(6, 13, 1, 6, '#e8b85c');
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
  herb(c) {
    const v = Vox();
    v.box(0, 0, 0, 1, 6, 1, '#3f7a3a')
      .box(-2, 2, 0, 2, 1, 1, '#4f9a47')
      .box(1, 3, 0, 2, 1, 1, '#4f9a47')
      .box(-1, 6, -1, 3, 2, 3, c)
      .box(-3, 3, 0, 1, 2, 1, c)
      .box(3, 4, 0, 1, 2, 1, c);
    return v.geo(0.11);
  },
  crystal(c) {
    const v = Vox();
    v.c(2, 0, 2, 2, c).c(4, 2, 4, 4, c).c(2, 6, 3, 2, c);
    return v.geo(0.11);
  },
  orb() {
    return Vox().box(0, 0, 0, 2, 2, 2, '#7ff0ff').geo(0.1);
  },
  bullet() {
    return Vox()
      .c(3, 0, 3, 3, '#ff4f86')
      .c(5, 1, 1, 1, '#ffb0c8')
      .c(1, 1, 1, 5, '#ffb0c8')
      .geo(0.1);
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
  candle() {
    return Vox()
      .c(5, 0, 1, 5, '#3a3048')
      .c(2, 1, 5, 2, '#efe6d0')
      .c(1, 6, 2, 1, '#ffb13d')
      .geo(0.12);
  },
};
