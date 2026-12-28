// A tela do caldeirão: o HTML e a regra de pôr e tirar ervas.
import { HERBS } from './data.js';
import { cauldron, icon } from './herbart.js';
import { head } from './ui.js';

export const SLOTS = 2;

// Cada toque põe uma erva: duas iguais fazem o banho forte. Cheio, sai a mais antiga.
// Sem estoque para mais uma, nada muda.
export function addHerb(sel, herb, stock) {
  if (sel.filter((other) => other === herb).length >= stock) return sel;
  return [...sel, herb].slice(-SLOTS);
}

const slot = (herb, i) =>
  herb
    ? `<button class="slot full" data-out="${i}" aria-label="Tirar ${HERBS[herb].n}">${icon(herb, 44)}</button>`
    : '<span class="slot"></span>';

function card(herb, stock, sel) {
  const used = sel.filter((other) => other === herb).length;
  const note = used === SLOTS ? `${used} no caldeirão` : HERBS[herb].d;
  return `<button class="herb" data-h="${herb}" aria-pressed="${used > 0}">${icon(herb, 46)}<b>${HERBS[herb].n}</b><small>${note}</small><em>×${stock - used}</em></button>`;
}

// `short` é a erva que a pessoa tentou pôr de novo sem ter mais.
export function bathScreen(herbs, sel, preview, short) {
  const owned = Object.keys(HERBS).filter((herb) => herbs[herb]);
  const tip = short
    ? `Você só tem ${herbs[short]} de ${HERBS[short].n}.`
    : 'Cada toque põe uma erva. Para tirar, toque nela no caldeirão.';
  return `${head('Preparar banho')}
    <div class="pot">${slot(sel[0], 0)}${cauldron(sel.map((herb) => HERBS[herb].c))}${slot(sel[1], 1)}</div>
    <p class="tip" aria-live="polite">${tip}</p>
    <div class="shelf">${owned.map((herb) => card(herb, herbs[herb], sel)).join('')}</div>
    <div class="effect">${preview || '<p>O efeito aparece aqui.</p>'}</div>
    <button class="main" data-go ${preview ? '' : 'disabled'}>Tomar banho</button>`;
}
