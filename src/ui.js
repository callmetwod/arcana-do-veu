// Peças de interface usadas em várias telas.
import { pix } from './pixels.js';

// Cabeçalho das telas: voltar no alto à esquerda, título e, se houver, algo à direita.
export const head = (title, right = '') =>
  `<div class="head"><button class="back" data-back aria-label="Voltar">${pix('back', 26)}</button><h2>${title}</h2>${right}</div>`;

export const coins = (amount) => `<span class="coins">${amount} moedas</span>`;

// Chave de liga e desliga: a posição e a cor contam o estado; o texto fica para leitores de tela.
export const toggle = (action, icon, label, on) =>
  `<button class="row" data-a="${action}" role="switch" aria-checked="${Boolean(on)}">${pix(icon, 30)}<span>${label}</span><i class="sw" aria-hidden="true"></i></button>`;

export const tile = (action, icon, label, size = 34) =>
  `<button class="tile" data-a="${action}">${pix(icon, size)}<span>${label}</span></button>`;
