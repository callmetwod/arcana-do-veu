// A carta por trás de cada chefe. Aparece depois da chegada dele, uma vez só.
// Por enquanto só o último chefe tem a sua: é o teste do formato.
export const LORE = {
  mundo: {
    card: 'mundo',
    pages: [
      {
        title: 'O Mundo',
        text: 'A última carta da jornada. Em pé, é conclusão: um ciclo que se fecha e alguém que se sente inteiro.',
      },
      {
        title: 'O que há na carta',
        parts: [
          ['A guirlanda', 'O ciclo completo. Você já enfrentou essa metade.'],
          ['A dançarina', 'A alma em harmonia no centro. A outra metade.'],
          ['Anjo, águia, leão e touro', 'Os quatro elementos, sustentando o equilíbrio.'],
        ],
      },
      {
        title: 'O Mundo Invertido',
        reversed: true,
        text: 'Carta de cabeça para baixo tem o sentido virado. A guirlanda vira prisão, a dança perde o compasso e as feras atacam: um ciclo que não se fecha.',
      },
    ],
  },
};

export const wantsLore = (save, type, always = false) =>
  Boolean(LORE[type]) && !save.loreOff && (always || !save.lore.includes(type));
