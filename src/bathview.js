// A tela do caldeirão: o HTML e a regra de pôr e tirar ervas.
import { HERBS } from './data.js';
import { cauldron, icon } from './herbart.js';
import { head } from './ui.js';

export const SLOTS = 2;

// Tocar numa erva põe no caldeirão; tocar de novo tira. Cheio, sai a mais antiga.
export function toggleHerb(sel, herb) {
  if (sel.includes(herb)) return sel.filter((other) => other !== herb);
  return [...sel, herb].slice(-SLOTS);
}

const slot = (herb, i) =>
  herb
    ? `<button class="slot full" data-out="${i}" aria-label="Tirar ${HERBS[herb].n}">${icon(herb, 44)}</button>`
    : '<span class="slot"></span>';

function card(herb, stock, sel) {
  const used = sel.filter((other) => other === herb).length;
  const double = used === 1 && stock >= SLOTS && sel.length < SLOTS;
  return `<div class="herbcard"><button class="herb" data-h="${herb}" aria-pressed="${used > 0}">${icon(herb, 46)}<b>${HERBS[herb].n}</b><small>${HERBS[herb].d}</small><em>×${stock - used}</em></button>${double ? `<button class="more" data-more="${herb}" aria-label="Usar duas de ${HERBS[herb].n}">+1</button>` : ''}</div>`;
}

export function bathScreen(herbs, sel, preview) {
  const owned = Object.keys(HERBS).filter((herb) => herbs[herb]);
  return `${head('Preparar banho')}
    <div class="pot">${slot(sel[0], 0)}${cauldron(sel.map((herb) => HERBS[herb].c))}${slot(sel[1], 1)}</div>
    <p class="tip">Toque numa erva para pôr. Toque de novo para tirar.</p>
    <div class="shelf">${owned.map((herb) => card(herb, herbs[herb], sel)).join('')}</div>
    <div class="effect">${preview || '<p>O efeito aparece aqui.</p>'}</div>
    <button class="main" data-go ${preview ? '' : 'disabled'}>Tomar banho</button>`;
}
