// O momento do combo: o nome grande entre as duas cartas, com brilho, sem parar a partida.
let timer;

export function comboBanner(name, cards, still = false) {
  document.getElementById('combo')?.remove();
  clearTimeout(timer);
  const el = document.createElement('div');
  el.id = 'combo';
  el.className = still ? 'still' : '';
  el.setAttribute('role', 'status');
  const art = cards.map((c, i) => `<img class="c${i}" src="${c.img}" alt="">`).join('');
  el.innerHTML = `<i class="rays" aria-hidden="true"></i><div class="pair">${art}</div>
    <small>Combo desperto</small><b>${name}</b>
    <span>${cards.map((c) => c.n).join(' + ')}</span>`;
  document.body.appendChild(el);
  timer = setTimeout(() => el.remove(), 2600);
}
export const clearCombo = () => document.getElementById('combo')?.remove();
