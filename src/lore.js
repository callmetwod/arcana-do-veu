// A carta por trás de cada chefe. Aparece depois da chegada dele, uma vez só: uma tela por
// chefe, e três no último. As maldições que não são cartas (Viúva, Quebranto, Colecionador,
// Encosto, Praga e Ouro) e as duas metades do Mundo não têm tela própria.
export const LORE = {
  lua: {
    card: 'lua',
    pages: [
      {
        title: 'A Lua Invertida',
        text: 'Em pé, a Lua é intuição, sonho e o que ainda não se vê. Invertida, vira confusão e medo vindo à tona.',
        reversed: true,
      },
    ],
  },
  diabo: {
    card: 'diabo',
    pages: [
      {
        title: 'O Diabo Invertido',
        text: 'Em pé, o Diabo é o que prende: vício e tentação. Invertido, é a hora de se soltar, e as correntes lutam para não largar você.',
        reversed: true,
      },
    ],
  },
  roda: {
    card: 'roda',
    pages: [
      {
        title: 'A Roda Invertida',
        text: 'Em pé, a Roda é a sorte que gira e os ciclos da vida. Invertida, vira azar e resistência a mudar.',
        reversed: true,
      },
    ],
  },
  torre: {
    card: 'torre',
    pages: [
      {
        title: 'A Torre em Ruína',
        text: 'A Torre é a queda repentina, que derruba o que estava mal construído. Aqui ela aparece em pé, desabando sobre você.',
      },
    ],
  },
  eremita: {
    card: 'eremita',
    pages: [
      {
        title: 'O Eremita Perdido',
        text: 'Em pé, o Eremita se recolhe para achar a própria luz. Invertido, o recolhimento vira isolamento e solidão.',
        reversed: true,
      },
    ],
  },
  imperador: {
    card: 'imperador',
    pages: [
      {
        title: 'O Imperador Invertido',
        text: 'Em pé, o Imperador é ordem e proteção. Invertido, vira tirania, rigidez e controle demais.',
        reversed: true,
      },
    ],
  },
  vaidade: {
    card: 'imperatriz',
    pages: [
      {
        title: 'A Vaidade',
        text: 'Em pé, a Imperatriz é beleza, cuidado e fartura. Invertida, a beleza se fecha em si mesma e só quer se ver.',
        reversed: true,
      },
    ],
  },
  ciume: {
    card: 'amantes',
    pages: [
      {
        title: 'O Ciúme',
        text: 'Em pé, os Enamorados são união e escolha de coração. Invertidos, vira desarmonia: o laço que aperta.',
        reversed: true,
      },
    ],
  },
  excesso: {
    card: 'temperanca',
    pages: [
      {
        title: 'O Excesso',
        text: 'Em pé, a Temperança é a medida certa. Invertida, é desequilíbrio e exagero: ele não sabe parar.',
        reversed: true,
      },
    ],
  },
  miragem: {
    card: 'estrela',
    pages: [
      {
        title: 'A Miragem',
        text: 'Em pé, a Estrela é esperança e renovação. Invertida, é a fé perdida: a água que você vê não está lá.',
        reversed: true,
      },
    ],
  },
  balanca: {
    card: 'justica',
    pages: [
      {
        title: 'A Balança Torta',
        text: 'Em pé, a Justiça é verdade e equilíbrio. Invertida, é injustiça: os pratos pesam para um lado só.',
        reversed: true,
      },
    ],
  },
  solNegro: {
    card: 'sol',
    pages: [
      {
        title: 'O Sol Negro',
        text: 'Em pé, o Sol é alegria e clareza. Invertido, a luz se apaga por dentro e o que sobra é o peso.',
        reversed: true,
      },
    ],
  },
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
