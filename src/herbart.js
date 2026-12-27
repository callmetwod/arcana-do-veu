// Ícones em blocos das ervas e dos cristais, e o caldeirão do banho.
// Desenhados por código para cada um ter a silhueta da planta ou da pedra de verdade.

const OUTLINE = '#160d2b';

function canvas() {
  const cells = new Map();
  const api = {
    cells,
    px(x, y, c) {
      if (x >= 0 && x < 16 && y >= 0 && y < 16) cells.set(`${x},${y}`, c);
      return api;
    },
    // Retângulo de pontos.
    fill(x, y, w, h, c) {
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) api.px(x + i, y + j, c);
      return api;
    },
    // Lista de pontos "x y" separados por vírgula.
    dots(list, c) {
      for (const point of list.split(',')) api.px(...point.trim().split(' ').map(Number), c);
      return api;
    },
  };
  return api;
}

const ART = {
  // Arruda: moita de folhinhas redondas azuladas, com flores amarelas no alto.
  arruda: (a) => {
    a.dots('7 14,7 13,7 12,7 11,7 10,7 9,7 8,6 9,5 8,8 10,9 9,7 7,7 6', '#3c6b45');
    for (const [x, y] of [
      [3, 7],
      [2, 10],
      [4, 12],
      [10, 8],
      [11, 11],
      [9, 12],
      [6, 4],
    ])
      a.fill(x, y, 2, 2, '#6fb592').px(x, y, '#a5dcb6');
    a.dots('3 4,4 3,4 4,5 4,4 5,10 4,11 3,11 4,12 4,11 5,8 2,7 1,9 2,8 1', '#ffd94a');
    a.dots('4 4,11 4,8 2', '#d98b1f');
  },
  // Alecrim: hastes em pé cheias de folhas em agulha e florzinhas azuladas.
  alecrim: (a) => {
    for (const [x, top] of [
      [4, 4],
      [8, 1],
      [12, 5],
    ]) {
      for (let y = top; y < 15; y++) a.px(x, y, '#8a6a45');
      for (let y = top + 1; y < 12; y += 3)
        a.px(x - 1, y + 1, '#3f9a6e')
          .px(x - 2, y, '#8fd8c0')
          .px(x + 1, y + 1, '#2f7d58')
          .px(x + 2, y, '#6fc3a0');
      a.px(x, top, '#8fd8c0');
    }
    a.dots('6 4,10 7,2 8,14 9,9 1', '#a9c8ff');
  },
  // Lavanda: espigas roxas em hastes finas, folhas estreitas embaixo.
  lavanda: (a) => {
    for (const [x, top] of [
      [3, 3],
      [8, 1],
      [12, 4],
    ]) {
      for (let y = top + 5; y < 14; y++) a.px(x, y, '#6f8f63');
      for (let y = 0; y < 6; y++) {
        a.px(x, top + y, y % 2 ? '#7d52d9' : '#b18cff');
        if (y && y % 2 === 0) a.px(x - 1, top + y, '#9a6ff0');
        if (y % 2) a.px(x + 1, top + y, '#c9adff');
      }
    }
    a.dots('5 14,4 13,6 13,7 14,9 14,10 13,11 14,5 12,11 12', '#9db58c');
  },
  // Manjericão: folhas largas e brilhantes aos pares e um pendão de flores brancas.
  manjericao: (a) => {
    a.fill(7, 5, 2, 10, '#5c8f2f');
    for (const [x, y, side] of [
      [2, 11, 1],
      [9, 9, -1],
      [3, 6, 1],
      [9, 4, -1],
    ]) {
      a.fill(x + 1, y - 1, 3, 3, '#86c23c').fill(x, y, 5, 1, '#86c23c');
      a.px(side > 0 ? x + 1 : x + 3, y - 1, '#d9f57a').px(x + 2, y, '#4f8a2a');
      a.px(side > 0 ? x + 3 : x + 1, y, '#4f8a2a');
    }
    a.dots('7 3,8 2,7 1,8 4', '#fff7e0');
  },
  // Guiné: haste comprida, folhas pontudas alternadas e espigas finas de flor branca.
  guine: (a) => {
    a.dots('7 15,7 14,7 13,7 12,8 11,8 10,8 9,8 8,7 7,7 6,7 5,7 4,7 3,7 2,7 1', '#7a5a34');
    for (const [x, y, dx] of [
      [6, 12, -1],
      [9, 10, 1],
      [6, 7, -1],
      [8, 5, 1],
    ])
      for (let i = 0; i < 5; i++) {
        a.px(x + dx * i, y - Math.floor(i / 2), '#3f8f3a');
        if (i > 0 && i < 4) a.px(x + dx * i, y - Math.floor(i / 2) - 1, '#6fbf52');
      }
    a.dots('7 0,6 1,9 1,10 0,5 3,4 2', '#fff3e2');
    a.dots('8 2', '#ff9a6b');
  },
  // Ametista: pontas roxas saindo da mesma base.
  ametista: (a) => {
    for (const [x, top, w] of [
      [6, 1, 4],
      [2, 6, 3],
      [11, 5, 3],
    ]) {
      a.fill(x, top + 2, w, 13 - top, '#a46bff')
        .fill(x + 1, top, w - 2, 2, '#c9a6ff')
        .fill(x, top + 2, 1, 13 - top, '#c9a6ff')
        .fill(x + w - 1, top + 2, 1, 13 - top, '#6b3fc0');
    }
    a.fill(2, 13, 12, 2, '#5d5678');
  },
  // Quartzo rosa: pedra rolada, cheia de faces.
  quartzo: (a) => {
    for (const [x, y, w] of [
      [5, 3, 6],
      [3, 4, 10],
      [2, 6, 12],
      [2, 8, 12],
      [3, 10, 10],
      [5, 12, 6],
    ])
      a.fill(x, y, w, 2, '#ff9ccb');
    a.fill(4, 5, 4, 3, '#ffc6e0').fill(5, 4, 3, 1, '#ffe3f0').fill(9, 9, 4, 3, '#d96a9e');
    a.dots('8 8,7 9,6 10,9 7,10 6', '#ffc6e0');
  },
  // Citrino: uma ponta amarela de seis faces.
  citrino: (a) => {
    a.dots('7 1,8 1', '#fff3b0').fill(6, 2, 4, 2, '#ffe36e').fill(5, 4, 6, 9, '#ffd23f');
    a.fill(5, 4, 2, 9, '#ffe98a').fill(9, 4, 2, 9, '#d99a1f').fill(6, 13, 4, 1, '#d99a1f');
    a.dots('7 5,7 6,6 3', '#fff8d0');
  },
  // Turmalina negra: prismas compridos e estriados.
  turmalina: (a) => {
    for (const [x, top, w] of [
      [3, 4, 4],
      [8, 1, 4],
      [12, 7, 2],
    ]) {
      a.fill(x, top, w, 15 - top, '#3a3f56')
        .fill(x, top, 1, 15 - top, '#8b93b5')
        .fill(x, top, w, 1, '#aab2d0');
      for (let i = 2; i < w; i += 2) a.fill(x + i, top + 1, 1, 14 - top, '#22263a');
    }
  },
  // Selenita: bastão branco, leitoso, com brilho no meio.
  selenita: (a) => {
    a.fill(6, 2, 5, 12, '#eef6ff').fill(7, 1, 3, 1, '#ffffff').fill(7, 14, 3, 1, '#b8cbe4');
    a.fill(9, 3, 2, 11, '#b8cbe4').fill(7, 3, 1, 11, '#ffffff');
    a.dots('3 3,2 4,3 4,4 4,3 5,13 10,12 11,13 11,14 11,13 12', '#cfe8ff');
  },
};

const rect = (x, y, c, w = 1, h = 1) =>
  `<rect x="${x}" y="${y}" width="${w + 0.02}" height="${h + 0.02}" fill="${c}"/>`;

const cache = {};
function paint(id) {
  const art = canvas();
  ART[id](art);
  const edge = new Set();
  for (const key of art.cells.keys()) {
    const [x, y] = key.split(',').map(Number);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      if (!art.cells.has(`${x + dx},${y + dy}`)) edge.add(`${x + dx},${y + dy}`);
  }
  const at = (key, c) => rect(...key.split(',').map(Number), c);
  return (
    [...edge].map((key) => at(key, OUTLINE)).join('') +
    [...art.cells].map(([key, c]) => at(key, c)).join('')
  );
}

// Serve para erva e cristal: o nome é o mesmo dos dados do jogo.
export const icon = (id, size = 40) =>
  `<svg class="px" width="${size}" height="${size}" viewBox="-1 -1 18 18" shape-rendering="crispEdges" aria-hidden="true">${(cache[id] ||= paint(id))}</svg>`;

const WATER = '#2c4a7a';

// Média das cores das ervas escolhidas: o caldo muda conforme o que entra.
export function brew(colors) {
  if (!colors.length) return WATER;
  const rgb = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const mix = [0, 1, 2].map((i) => Math.round(rgb.reduce((sum, c) => sum + c[i], 0) / rgb.length));
  return `#${mix.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function cauldron(colors) {
  const liquid = brew(colors);
  const iron = '#3d3658',
    light = '#7a6fa3',
    dark = '#1c1730',
    gold = '#c9a04a';
  // [x, y, largura, altura, cor]: boca, gargalo, barriga redonda e pés.
  const pot = [
    // alças
    [2, 15, 6, 2, light],
    [2, 17, 2, 5, light],
    [2, 22, 5, 2, light],
    [40, 15, 6, 2, iron],
    [44, 17, 2, 5, iron],
    [41, 22, 5, 2, iron],
    // barriga
    [9, 12, 30, 2, iron],
    [7, 14, 34, 3, iron],
    [6, 17, 36, 8, iron],
    [7, 25, 34, 2, iron],
    [9, 27, 30, 2, iron],
    [13, 29, 22, 2, dark],
    // luz à esquerda, sombra à direita
    [9, 17, 2, 8, light],
    [11, 15, 3, 2, light],
    [37, 18, 3, 7, dark],
    [34, 25, 4, 2, dark],
    // cinta dourada com uma lua
    [6, 19, 36, 1, gold],
    [22, 21, 4, 1, gold],
    [21, 22, 2, 2, gold],
    [22, 24, 4, 1, gold],
    // boca aberta: a borda desenha uma elipse em volta do caldo
    [13, 5, 22, 2, light],
    [9, 6, 6, 2, light],
    [33, 6, 6, 2, iron],
    [7, 8, 4, 3, light],
    [37, 8, 4, 3, iron],
    [8, 11, 32, 2, iron],
    // pés
    [12, 30, 4, 4, dark],
    [32, 30, 4, 4, dark],
  ];
  const flames = [16, 20, 24, 28]
    .map(
      (x, i) =>
        `<g class="flame" style="animation-delay:-${i * 0.17}s">${rect(x, 31, '#ff7a3d', 4, 4)}${rect(x + 1, 29, '#ffb13d', 2, 4)}${rect(x + 1, 32, '#ffe36e', 2, 2)}</g>`,
    )
    .join('');
  const bubbles = [
    [15, 7, 2],
    [23, 6, 3],
    [31, 7, 2],
    [19, 5, 1],
    [28, 4, 1],
  ]
    .map(
      ([x, y, s], i) =>
        `<g class="bubble" style="animation-delay:-${i * 0.43}s">${rect(x, y, liquid, s, s)}${rect(x, y, '#ffffff99')}</g>`,
    )
    .join('');
  const surface = [
    [15, 7, 18, 1],
    [11, 8, 26, 3],
    [15, 11, 18, 1],
  ]
    .map(([x, y, w, h]) => rect(x, y, liquid, w, h))
    .join('');
  return `<svg class="cauldron${colors.length ? ' lit' : ''}" viewBox="0 0 48 36" shape-rendering="crispEdges" aria-hidden="true">${pot
    .map(([x, y, w, h, c]) => rect(x, y, c, w, h))
    .join(
      '',
    )}${surface}${rect(15, 8, '#ffffff55', 7, 1)}${rect(8, 11, light, 32, 1)}${bubbles}${flames}</svg>`;
}
