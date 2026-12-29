// Cada espírito atira uma coisa que combina com ele. A frente do desenho é +z.
import { Vox } from './models.js';

const flat = (v, rows, color) => {
  const half = Math.floor(rows[0].length / 2);
  rows.forEach((row, z) =>
    [...row].forEach((c, x) => {
      if (c !== '.') v.box(x - half, 0, half - z, 1, 1, 1, color[c]);
    }),
  );
};

export const SHOTS = {
  // Ondas de um grito.
  crier: {
    draw: (v) =>
      flat(v, ['..aaa..', '.a...a.', '..bbb..', '.b...b.', '..ccc..', '.......', '.......'], {
        a: '#e6fbff',
        b: '#9fd8ff',
        c: '#5f9fd8',
      }),
    turn: (m, t) => m.scale.setScalar(1 + Math.sin(t * 14) * 0.15),
  },
  // Um olho gordo que vem rolando.
  olho: {
    draw: (v) => {
      v.c(5, -1, 3, 3, '#f4efe4').c(3, -1, 3, 5, '#f4efe4');
      v.c(3, 2, 1, 3, '#d9364f').c(1, 3, 1, 1, '#1a0b10');
    },
    turn: (m, t) => (m.rotation.z = Math.sin(t * 9) * 0.3),
  },
  // A chama da vela.
  vela: {
    draw: (v) => v.c(3, -1, 3, 3, '#5affc8').c(1, 0, 1, 5, '#d8fff2'),
    turn: (m, t) => m.scale.setScalar(1 + Math.sin(t * 20) * 0.2),
  },
  // Vinho derramado da taça.
  taca: {
    draw: (v) => v.c(3, -1, 3, 3, '#c02a52').c(1, 2, 1, 1, '#ff6a8a').c(1, -2, 1, 1, '#ff6a8a'),
    turn: (m, t, dt) => (m.rotation.z += dt * 6),
  },
  // Aranhas da viúva.
  widow: {
    draw: (v) =>
      flat(v, ['a.....a', '.a.b.a.', '..bbb..', 'aabrbaa', '..bbb..', '.a.b.a.', 'a.....a'], {
        a: '#8a3fa8',
        b: '#1a0a22',
        r: '#ff3d6e',
      }),
    turn: (m, t) => (m.rotation.y += Math.sin(t * 22) * 0.05),
  },
  // Folhas secas do mau-olhado.
  quebranto: {
    draw: (v) =>
      flat(v, ['...a...', '..aba..', '.aabaa.', '.aabaa.', '..aba..', '...b...', '...c...'], {
        a: '#8fbf3a',
        b: '#d9f06a',
        c: '#6b4a2a',
      }),
    turn: (m, t, dt) => (m.rotation.y += dt * 9),
  },
  // Meias-luas.
  lua: {
    draw: (v) =>
      flat(v, ['..aaa..', '.aab...', 'aab....', 'aab....', 'aab....', '.aab...', '..aaa..'], {
        a: '#dfe6ff',
        b: '#8f9fe8',
      }),
    turn: (m, t, dt) => (m.rotation.y += dt * 8),
  },
  // Sombras roubadas, com a cauda para trás.
  collector: {
    draw: (v) => {
      v.c(5, -1, 3, 4, '#3a2468').c(3, -1, 3, 2, '#2a1a4a', 0, -3).c(1, 0, 1, 2, '#1c1030', 0, -5);
      v.pair(1, 2, 0, 1, 1, 1, '#35e0c8');
    },
    turn: (m, t) => (m.position.y = 0.65 + Math.sin(t * 10) * 0.08),
  },
  // Bolas de fogo.
  diabo: {
    draw: (v) => {
      v.c(3, -1, 3, 5, '#ff8a1f').c(5, -1, 3, 3, '#ff5a1f').c(1, 2, 1, 3, '#ffe45c');
      v.c(3, 0, 1, 2, '#d9301f', 0, -3).c(1, 0, 1, 2, '#8a1a12', 0, -5);
    },
    turn: (m, t) => m.scale.set(1 + Math.sin(t * 25) * 0.12, 1, 1 + Math.cos(t * 19) * 0.2),
  },
  // Moscas da praga.
  praga: {
    draw: (v) => {
      v.c(3, -1, 2, 5, '#26351c').c(1, 1, 1, 3, '#9fe06a').pair(0, 0, 2, 1, 1, 1, '#ff5d5d');
      v.pair(2, 1, -1, 3, 1, 3, '#d8f5e8');
    },
    turn: (m, t) => (m.rotation.z = Math.sin(t * 40) * 0.35),
  },
  // Moedas amaldiçoadas, rodopiando no ar.
  ouro: {
    draw: (v) =>
      flat(v, ['..aaa..', '.abbba.', 'abbcbba', 'abcccba', 'abbcbba', '.abbba.', '..aaa..'], {
        a: '#b8862a',
        b: '#ffd23f',
        c: '#8a1f4a',
      }),
    turn: (m, t, dt) => (m.rotation.x += dt * 9),
  },
  // Cacos do espelhinho.
  espelhinho: {
    draw: (v) => v.c(1, -2, 5, 1, '#e8f4ff').c(3, -1, 3, 1, '#8fb8ff').c(5, 0, 1, 1, '#bcd8ff'),
    turn: (m, t, dt) => (m.rotation.y += dt * 9),
  },
  vaidade: {
    draw: (v) => v.c(3, -1, 3, 1, '#d0a85a').c(1, 0, 1, 3, '#c9d4ff').c(1, -2, 5, 1, '#c9d4ff'),
    turn: (m, t, dt) => (m.rotation.y += dt * 7),
  },
  // Taças que caem.
  excesso: {
    draw: (v) => v.c(1, -2, 2, 1, '#d0a85a').c(3, 0, 2, 3, '#d9b25a').c(3, 2, 1, 3, '#c04bd9'),
    turn: (m, t, dt) => (m.rotation.z += dt * 5),
  },
  // Espinhos do cacto.
  cacto: {
    draw: (v) => v.c(1, 0, 1, 5, '#d8f08a').c(3, -1, 3, 1, '#3f7a4a', 0, -2),
    turn: (m, t, dt) => (m.rotation.z += dt * 10),
  },
  miragem: {
    draw: (v) => v.c(3, -1, 3, 3, '#ffd9a0').c(1, -2, 5, 1, '#ffe4c0').c(5, 0, 1, 1, '#e8a870'),
    turn: (m, t) => m.scale.setScalar(1 + Math.sin(t * 18) * 0.22),
  },
  // Pratos de ouro que caem.
  balanca: {
    draw: (v) => v.c(5, -1, 1, 5, '#d9a83c').c(3, 0, 1, 3, '#b8924a').c(1, 1, 3, 1, '#ffe45c'),
    turn: (m, t, dt) => (m.rotation.y += dt * 6),
  },
  solNegro: {
    draw: (v) => v.c(3, -1, 3, 3, '#14060e').c(5, 0, 1, 1, '#ff7a1f').c(1, -2, 5, 1, '#ffb13d'),
    turn: (m, t, dt) => (m.rotation.z += dt * 8),
  },
  // Folhas de louro arremessadas.
  guirlanda: {
    draw: (v) => v.c(3, -1, 3, 1, '#6aa85a').c(1, 0, 1, 5, '#ffd23f'),
    turn: (m, t, dt) => (m.rotation.y += dt * 11),
  },
  // A águia que mergulha.
  eagle: {
    draw: (v) => {
      v.c(3, -1, 3, 4, '#8a5a34').c(3, 1, 2, 2, '#f4ecd8', 0, 3).c(1, 1, 1, 1, '#ffd23f', 0, 5);
      v.pair(2, 0, -1, 4, 1, 3, '#6a3a1a').pair(5, 1, -1, 2, 1, 2, '#8a5a34');
    },
    turn: () => {},
  },
  mundo: {
    draw: (v) => v.c(3, -1, 3, 3, '#e0b23c').c(5, 0, 1, 1, '#3f7a4a').c(1, -2, 5, 1, '#3f7a4a'),
    turn: (m, t, dt) => (m.rotation.y += dt * 9),
  },
  // Blocos de pedra do Imperador.
  imperador: {
    draw: (v) => v.c(5, -1, 4, 5, '#948da0').c(3, 3, 1, 3, '#d9a83c'),
    turn: (m, t, dt) => (m.rotation.y += dt * 3),
  },
  // Luz da lanterna.
  eremita: {
    draw: (v) => v.c(3, -1, 3, 3, '#ffd23f').c(1, -2, 5, 1, '#ffe9a0').c(5, 0, 1, 1, '#ffe9a0'),
    turn: (m, t, dt) => (m.rotation.y += dt * 6),
  },
  // Tijolos em chamas.
  torre: {
    draw: (v) => v.c(6, -1, 3, 4, '#857c90').c(4, 2, 1, 2, '#ff5a1f').c(2, 3, 1, 1, '#ffd23f'),
    turn: (m, t, dt) => (m.rotation.x += dt * 6),
  },
  // Pequenas rodas da fortuna.
  roda: {
    draw: (v) =>
      flat(v, ['..aaa..', '.a.b.a.', 'a..b..a', 'abbcbba', 'a..b..a', '.a.b.a.', '..aaa..'], {
        a: '#e8a83c',
        b: '#a8501f',
        c: '#c04bd9',
      }),
    turn: (m, t, dt) => (m.rotation.y += dt * 12),
  },
};

const cache = {};
export function shotGeo(kind) {
  if (!cache[kind]) {
    const v = Vox();
    SHOTS[kind].draw(v);
    cache[kind] = v.geo(0.1);
  }
  return cache[kind];
}
