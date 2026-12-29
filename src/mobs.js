// Os espíritos de cada mapa: nenhum se repete de um lugar para o outro.
// Cada um é um molde de cubos; a frente fica em +z.

const INK = '#1a1030';

export const mobModels = (Vox) => ({
  // Mata: toco apodrecido que anda nas raízes, e cogumelo que estoura em esporos.
  toco() {
    const v = Vox().c(8, 2, 9, 8, '#6b4a2e').c(6, 11, 1, 6, '#c9a06a').c(2, 12, 1, 2, '#8a6a45');
    v.pair(3, 0, 1, 3, 2, 3, '#543822').pair(3, 0, -4, 3, 2, 3, '#543822');
    v.pair(4, 6, -1, 3, 2, 2, '#6b4a2e').pair(6, 8, -1, 2, 3, 2, '#5e8a3a');
    v.pair(1, 7, 4, 2, 2, 1, '#d6ff6a').c(4, 4, 1, 1, INK, 0, 5);
    return v.geo(0.12);
  },
  cogumelo() {
    const v = Vox().c(4, 0, 5, 4, '#e8dcc4').c(10, 5, 2, 10, '#a8323a').c(8, 7, 2, 8, '#c4464a');
    v.c(4, 9, 1, 4, '#d9605c');
    v.pair(2, 7, 4, 2, 1, 1, '#f4ecd8').pair(3, 9, -1, 1, 1, 2, '#f4ecd8');
    v.pair(1, 2, 2, 1, 2, 1, INK);
    return v.geo(0.11);
  },

  // Cemitério: caveira, morcego, vela derretida e lápide.
  caveira() {
    const bone = '#e6e0cc';
    const v = Vox().c(8, 5, 6, 7, bone).c(6, 11, 1, 5, bone).c(6, 3, 2, 5, '#cfc7ae');
    v.pair(1, 7, 3, 2, 3, 1, INK).c(2, 5, 1, 1, INK, 0, 3).pair(0, 3, 2, 1, 1, 1, INK);
    v.pair(2, 8, 4, 1, 1, 1, '#7affd0');
    return v.geo(0.11);
  },
  morcego() {
    const v = Vox().c(4, 3, 5, 4, '#4a3560').pair(1, 8, -1, 1, 3, 2, '#4a3560');
    v.pair(2, 5, -1, 4, 3, 1, '#6a4a88').pair(6, 6, -1, 3, 3, 1, '#59407a');
    v.pair(9, 8, -1, 2, 2, 1, '#6a4a88').pair(3, 4, -1, 2, 1, 1, '#59407a');
    v.pair(1, 6, 2, 1, 1, 1, '#ff5a6a');
    return v.geo(0.11);
  },
  vela() {
    const v = Vox().c(6, 0, 2, 6, '#8a6a4a').c(4, 2, 8, 4, '#efe2bc').c(5, 9, 1, 5, '#fff3d0');
    v.box(2, 6, 0, 1, 3, 1, '#fff3d0').box(-3, 7, -1, 1, 2, 1, '#fff3d0');
    v.pair(1, 6, 2, 1, 2, 1, INK).c(2, 3, 2, 1, INK, 0, 2);
    v.c(2, 11, 3, 2, '#5affc8').c(1, 14, 2, 1, '#d8fff2');
    return v.geo(0.11);
  },
  lapide() {
    const s = '#8b90a0';
    const v = Vox().c(12, 2, 10, 4, s).c(10, 12, 2, 4, s).c(6, 14, 1, 4, '#a3a8b8');
    v.pair(2, 0, -2, 3, 2, 4, '#5a5f70').c(2, 9, 5, 1, '#4a4f60', 0, 2);
    v.c(6, 11, 1, 1, '#4a4f60', 0, 2).pair(2, 6, 2, 2, 2, 1, '#7affd0');
    v.pair(5, 3, 2, 1, 2, 1, '#4c6a3a');
    return v.geo(0.12);
  },

  // Acampamento: nó cego, moeda corredora e baú que morde.
  no() {
    const a = '#b0405a';
    const v = Vox().c(8, 3, 4, 8, a).c(6, 2, 6, 4, '#8a2f48').c(4, 1, 8, 6, '#d0607a');
    v.pair(4, 2, -1, 3, 2, 2, '#8a2f48').pair(6, 0, -1, 2, 2, 2, a);
    v.pair(1, 5, 4, 2, 2, 1, '#fff0c0').pair(1, 5, 5, 1, 1, 1, INK);
    return v.geo(0.11);
  },
  moeda() {
    const v = Vox().c(6, 1, 10, 2, '#e0b23c').c(10, 3, 6, 2, '#e0b23c').c(8, 2, 8, 2, '#f2cc5c');
    v.c(4, 4, 4, 1, '#a8781f', 0, 1).pair(1, 7, 2, 1, 2, 1, INK);
    v.pair(2, 0, -1, 2, 1, 2, '#8a5a1a');
    return v.geo(0.11);
  },
  bau() {
    const w = '#8a5230';
    const v = Vox().c(12, 0, 5, 8, w).c(12, 8, 3, 8, '#a8663c').c(10, 11, 1, 6, w);
    v.c(10, 5, 3, 6, '#2a0f1c', 0, 1).pair(1, 5, 4, 1, 1, 1, '#f4ecd8');
    v.pair(3, 7, 4, 1, 1, 1, '#f4ecd8').pair(2, 9, 4, 2, 1, 1, '#ffd23f');
    v.pair(5, 0, -4, 1, 11, 8, '#e0b23c').c(2, 3, 2, 1, '#e0b23c', 0, 4);
    return v.geo(0.12);
  },

  // Ruínas: armadura vazia, gárgula e sino caído.
  guarda() {
    const m = '#7a8296';
    const v = Vox().pair(1, 0, -1, 2, 3, 3, '#4e5466').c(8, 3, 5, 5, m).c(6, 8, 5, 6, '#949cb0');
    v.c(4, 9, 2, 1, INK, 0, 3).pair(0, 9, 3, 1, 1, 1, '#ff7a3a').c(2, 13, 3, 2, '#c0392b');
    v.pair(4, 5, -1, 2, 3, 3, '#949cb0').box(6, 2, 0, 1, 11, 1, '#c8ccd8');
    return v.geo(0.11);
  },
  gargula() {
    const s = '#6f6a7c';
    const v = Vox().c(6, 2, 5, 6, s).c(5, 6, 4, 5, '#85808f', 0, 1);
    v.pair(2, 10, 0, 1, 3, 1, '#b8b2c2').pair(3, 4, -3, 2, 5, 1, '#54505f');
    v.pair(5, 6, -3, 2, 6, 1, '#54505f').pair(7, 8, -3, 2, 3, 1, '#6f6a7c');
    v.pair(1, 8, 3, 1, 1, 1, '#ffb13d').pair(1, 0, 1, 2, 2, 3, s);
    return v.geo(0.11);
  },
  sino() {
    const b = '#b07a34';
    const v = Vox().c(14, 0, 2, 12, '#8a5a22').c(12, 2, 4, 10, b).c(10, 6, 5, 8, '#c8933f');
    v.c(6, 11, 2, 6, '#c8933f').c(4, 13, 2, 2, '#8a5a22').pair(1, 6, 4, 2, 3, 1, INK);
    v.pair(1, 7, 5, 1, 1, 1, '#ff7a3a').c(2, 3, 7, 1, '#3a2410', 2, 5);
    return v.geo(0.12);
  },

  // Espelhos: vulto de rosto prateado e candelabro vivo.
  vulto() {
    const s = '#2c2448';
    const v = Vox().c(4, 0, 3, 4, s).c(6, 3, 4, 5, s).c(8, 7, 4, 6, '#3a2f5e').c(6, 11, 5, 5, s);
    v.c(4, 11, 4, 1, '#cfe4ff', 0, 3).pair(0, 13, 4, 1, 1, 1, INK);
    v.pair(4, 4, 0, 1, 6, 1, '#3a2f5e');
    return v.geo(0.11);
  },
  lustre() {
    const g = '#d0a85a';
    const v = Vox().c(8, 0, 2, 8, '#a8791f').c(3, 2, 10, 3, g).c(12, 7, 2, 3, g);
    v.pair(5, 8, -1, 2, 3, 3, g).pair(5, 11, -1, 2, 2, 2, '#fff0c0');
    v.c(2, 12, 3, 2, '#fff0c0').c(2, 15, 2, 1, '#ff9ad0');
    v.pair(0, 9, 1, 1, 1, 1, '#7a2a9a').c(6, 3, 1, 5, '#bcd8ff');
    return v.geo(0.13);
  },

  // Deserto: ossada, escorpião e carcaça de chifres.
  ossada() {
    const bone = '#f4ecd8';
    const v = Vox().pair(1, 0, -1, 1, 4, 2, bone).c(2, 4, 6, 2, '#d8ccb0').c(8, 5, 1, 4, bone);
    v.c(8, 7, 1, 4, bone).c(6, 9, 1, 4, bone).c(6, 10, 5, 5, bone);
    v.pair(1, 12, 2, 1, 2, 1, INK).pair(4, 4, -1, 1, 6, 1, bone);
    return v.geo(0.11);
  },
  escorpiao() {
    const r = '#a83a24';
    const v = Vox().c(6, 1, 3, 6, r).pair(3, 0, -2, 3, 1, 1, '#6a2216');
    v.pair(3, 0, 1, 3, 1, 1, '#6a2216').pair(3, 1, 3, 2, 2, 4, r).pair(3, 1, 7, 1, 2, 2, '#d0603c');
    v.c(2, 3, 4, 2, r, 0, -4).c(2, 7, 2, 4, r, 0, -2).c(2, 7, 1, 2, '#ffd23f', 0, 1);
    v.pair(1, 3, 3, 1, 1, 1, '#ffe9a0');
    return v.geo(0.11);
  },
  carcaca() {
    const bone = '#e6d8b8';
    const v = Vox().c(8, 2, 8, 7, '#5a2c22').c(8, 9, 6, 6, bone, 0, 1).c(4, 7, 3, 4, bone, 0, 3);
    v.pair(1, 11, 4, 2, 2, 1, INK).pair(1, 12, 5, 1, 1, 1, '#ff6a3d');
    v.pair(4, 13, 0, 4, 2, 2, '#c8b890').pair(7, 15, 0, 2, 3, 2, bone);
    v.pair(2, 0, -2, 3, 2, 4, '#3a1c16');
    return v.geo(0.13);
  },

  // Fim da jornada: a carta viva e os quatro naipes virados contra você.
  carta() {
    const v = Vox().c(10, 2, 14, 2, '#e0b23c').c(8, 3, 12, 3, '#f4ecd8');
    v.c(4, 6, 6, 1, '#6a2f8a', 0, 2).pair(0, 9, 3, 1, 1, 1, '#ffd23f');
    v.pair(1, 13, 1, 2, 1, 1, INK).pair(2, 0, -1, 1, 2, 2, INK);
    return v.geo(0.11);
  },
  bastao() {
    const w = '#8a5a34';
    const v = Vox().c(3, 0, 15, 3, w).c(5, 13, 3, 3, '#a8703f');
    v.pair(2, 6, -1, 3, 2, 2, '#5e8a3a').pair(2, 11, -1, 2, 2, 2, '#7fb050');
    v.c(3, 16, 2, 2, '#ff7a1f').pair(0, 10, 2, 1, 2, 1, '#ffe9a0');
    return v.geo(0.11);
  },
  espada() {
    const v = Vox().c(2, 0, 9, 2, '#d8e0f0').c(4, 3, 6, 2, '#b8c4dc').c(10, 9, 2, 3, '#e0b23c');
    v.c(2, 11, 4, 2, '#6a2f8a').c(4, 15, 2, 3, '#e0b23c');
    v.pair(0, 6, 1, 1, 2, 1, '#ff3d6e');
    return v.geo(0.11);
  },
  taca() {
    const g = '#d9a83c';
    const v = Vox().c(8, 0, 1, 8, g).c(2, 1, 5, 2, g).c(8, 6, 3, 6, g).c(10, 9, 4, 8, g);
    v.c(8, 13, 1, 6, '#c02a52').box(4, 8, 0, 1, 5, 1, '#c02a52');
    v.pair(1, 10, 4, 2, 2, 1, INK);
    return v.geo(0.11);
  },
  naipe() {
    const v = Vox().c(6, 1, 12, 3, '#c9952c').c(12, 4, 6, 3, '#c9952c').c(10, 2, 10, 3, '#f2cc5c');
    for (const [x, y] of [
      [0, 10],
      [-3, 8],
      [2, 8],
      [-2, 4],
      [1, 4],
    ])
      v.box(x, y, 2, 1, 1, 1, '#6a2f8a');
    v.c(2, 6, 3, 1, '#ff3d6e', 0, 2);
    return v.geo(0.11);
  },
  valete() {
    const v = Vox().c(14, 2, 19, 3, '#6a2f8a').c(12, 3, 17, 4, '#f4ecd8');
    v.c(8, 5, 6, 1, '#c02a52', 0, 2).c(6, 12, 5, 1, '#e8c8a0', 0, 2).pair(1, 14, 3, 1, 2, 1, INK);
    v.c(8, 17, 2, 2, '#e0b23c', 0, 2)
      .pair(3, 19, 1, 1, 2, 2, '#e0b23c')
      .c(2, 19, 2, 2, '#e0b23c', 0, 2);
    v.pair(3, 0, -1, 2, 2, 3, INK).box(8, 0, 0, 1, 20, 1, '#c8ccd8');
    return v.geo(0.12);
  },
});
