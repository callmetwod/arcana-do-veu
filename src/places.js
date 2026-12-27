// Altares e encruzilhadas que surgem no mapa. Quem quiser, fica no círculo.
export const PLACE_STAY = 3; // segundos dentro do círculo
export const PLACE_LIFE = 30; // segundos até sumir
export const ALTAR_FIRST = 70;
export const ALTAR_EVERY = 80;
export const BLESSING_TIME = 25;
export const CROSS_TIMES = [140, 265];
export const SURGE_LEAD = 30; // o Véu se rasga antes do último chefe

export const CANDLES = [
  { n: 'Vela Vermelha', c: '#ff6a5b', d: '+30% de dano', fx: { dmg: 0.3 } },
  { n: 'Vela Azul', c: '#6bb6ff', d: 'mais passo e coleta', fx: { speed: 0.25, magnet: 1 } },
  { n: 'Vela Branca', c: '#fff2c4', d: '+25% de defesa', fx: { armor: 0.25 } },
];

// Verdadeiro nos segundos antes do último chefe.
export const surging = (time, bossN, bossTimes) =>
  bossN === bossTimes.length - 1 && time >= bossTimes[bossN] - SURGE_LEAD;
