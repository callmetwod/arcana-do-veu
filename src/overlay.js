// Avisos sobre a cena (números de dano, barras e setas), feitos com elementos da página.
// Uma segunda camada canvas deixava rastros em alguns celulares.
import { $ } from './utils.js';

const layer = $('fx');
const pool = [];
let used = 0;

export function beginMarks() {
  used = 0;
}

export function mark(kind, x, y, text = '') {
  let el = pool[used];
  if (!el) {
    el = pool[used] = document.createElement('span');
    layer.appendChild(el);
  }
  used++;
  el.hidden = false;
  el.className = kind;
  if (el.textContent !== text) el.textContent = text;
  el.style.cssText = `transform:translate(${x}px,${y}px) translate(-50%,-50%)`;
  return el;
}

export function endMarks() {
  for (let i = used; i < pool.length; i++) pool[i].hidden = true;
}
