// Tutorial guiado da primeira partida. Cada passo espera o jogador fazer a ação.
export const STEPS = [
  {
    title: 'Ande',
    text: 'Arraste o dedo em qualquer lugar da tela (ou use WASD) para andar.',
    done: (s) => s.moved >= 5,
  },
  {
    title: 'Seu ataque age sozinho',
    text: 'Você só precisa se posicionar. Liberte 3 espíritos sem deixar que encostem em você.',
    done: (s) => s.kills >= 3,
  },
  {
    title: 'Suba de nível',
    text: 'Pegue os pontos de experiência azuis que eles deixam. Ao encher a barra, escolha um arcano.',
    done: (s) => s.level >= 2,
  },
  {
    title: 'Colha ervas',
    text: 'Passe por cima das plantas no chão até juntar duas.',
    done: (s) => s.herbs >= 2 || s.baths >= 1,
    herbs: true,
  },
  {
    title: 'Prepare um banho',
    text: 'Toque em "Preparar banho" e junte duas ervas. Depois do efeito, há uma recarga.',
    done: (s) => s.baths >= 1,
    herbs: true,
  },
  {
    title: 'Cristais, almas e combos',
    text: 'Inimigos grandes deixam cristais. Para banhar uma alma, fique no círculo dela com a erva pedida. Certos pares de arcanos despertam combos: veja no Grimório.',
  },
  {
    title: 'Os chefes',
    text: 'A Viúva do Véu chega aos 2:00 e o Colecionador aos 4:30. Vença os dois e purifique o local. Boa leitura!',
  },
];

// Passos sem "done" são só de leitura e avançam pelo botão.
export const isReading = (index) => !STEPS[index]?.done;

export function nextStep(index, progress) {
  const step = STEPS[index];
  if (!step?.done || !step.done(progress)) return index;
  return index + 1;
}
