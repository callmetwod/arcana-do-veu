// Textos do Grimório e das cartas: o que combina com o quê.
import { BATHS, CARDS, COMBOS, CRYSTALS, HERBS } from './data.js';

export const cardArt = (id) => `assets/arcanos/${id}.webp`;

export const combosOf = (id) => COMBOS.filter((combo) => combo.need.includes(id));

export const partnerOf = (combo, id) => combo.need.find((other) => other !== id);

// Linha "Combina com…" mostrada ao escolher um arcano.
export function comboHint(cards, id) {
  return combosOf(id)
    .map((combo) => {
      const partner = partnerOf(combo, id);
      const has = Boolean(cards[partner]);
      return `<p class="hint ${has ? 'ready' : ''}">${has ? 'Desperta agora' : 'Combina com'} <b>${has ? combo.n : CARDS[partner].n}</b><br><small>${has ? combo.d : `${combo.n}: ${combo.d}`}</small></p>`;
    })
    .join('');
}

const thumb = (id) =>
  `<figure><img src="${cardArt(id)}" alt="" loading="lazy"><figcaption>${CARDS[id].n}</figcaption></figure>`;

const combos = (found) =>
  COMBOS.map(
    (combo) =>
      `<div class="combo">${thumb(combo.need[0])}<span class="plus">+</span>${thumb(combo.need[1])}<div><b>${combo.n}</b><small>${combo.d}</small>${found.includes(combo.n) ? '<em>✓ já despertado</em>' : ''}</div></div>`,
  ).join('');

const arcana = () =>
  Object.entries(CARDS)
    .map(([id, card]) => {
      const partners = combosOf(id)
        .map((combo) => CARDS[partnerOf(combo, id)].n)
        .join(', ');
      return `<div class="entry"><img src="${cardArt(id)}" alt="" loading="lazy"><div><b>${card.num} · ${card.n}</b><small>${card.d}<br>Combina com: ${partners}</small></div></div>`;
    })
    .join('');

const baths = () => {
  const herbs = Object.values(HERBS)
    .map((h) => `<li><i style="background:${h.c}"></i><b>${h.n}</b> ${h.d}</li>`)
    .join('');
  const special = Object.entries(BATHS)
    .map(([key, bath]) => {
      const names = key
        .split('+')
        .map((herb) => HERBS[herb].n)
        .join(' + ');
      return `<li><b>${bath.n}</b><br>${names}</li>`;
    })
    .join('');
  return `<p>Junte duas ervas. Iguais reforçam o efeito.</p><ul>${herbs}</ul><h3>Misturas especiais</h3><ul>${special}</ul>`;
};

const crystals = () =>
  `<p>Caem de inimigos grandes. Você carrega até 3 tipos.</p><ul>${Object.values(CRYSTALS)
    .map((c) => `<li><i style="background:${c.c}"></i><b>${c.n}</b> ${c.d}</li>`)
    .join('')}</ul>`;

export const PAGES = {
  combos: ['Combos', combos],
  arcanos: ['Arcanos', arcana],
  banhos: ['Banhos', baths],
  cristais: ['Cristais', crystals],
};

export const HOW_TO = `<ul class="howto">
  <li><b>Andar:</b> arraste o dedo na tela, ou use WASD e setas.</li>
  <li><b>Lutar:</b> as cartas atacam o inimigo mais próximo sozinhas.</li>
  <li><b>Nível:</b> pegue essências azuis e escolha um arcano.</li>
  <li><b>Banho:</b> com duas ervas, toque em "Preparar banho".</li>
  <li><b>Almas:</b> chegue perto com a erva pedida e toque em "Dar banho".</li>
  <li><b>Combos:</b> pares de arcanos que despertam um poder extra.</li>
  <li><b>Vitória:</b> derrote a Viúva (2:00) e o Colecionador (4:30).</li>
</ul>`;

export const CREDITS = `<ul class="howto">
  <li><b>Música:</b> "Midnight Tale", "Darkest Child" e "Volatile Reaction", de Kevin MacLeod (incompetech.com). Licença Creative Commons BY 4.0.</li>
  <li><b>Arcanos:</b> ilustrações de Pamela Colman Smith para o tarô Rider-Waite-Smith (1909), em domínio público.</li>
  <li><b>Fontes:</b> Marcellus, Jost e IM Fell English SC (SIL Open Font License).</li>
  <li><b>3D:</b> Three.js (licença MIT).</li>
</ul>`;
