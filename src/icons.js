// O arco de lua do título.
export const moonArc = `<svg class="moonarc" viewBox="0 0 300 70" aria-hidden="true"><path d="M10 68a140 62 0 0 1 280 0"/><circle cx="150" cy="10" r="8" fill="currentColor"/><circle cx="62" cy="30" r="3"/><circle cx="238" cy="30" r="3"/></svg>`;

// Bandeirinhas desenhadas: emoji de bandeira não aparece em todo aparelho.
const FLAGS = {
  pt: '<path fill="#1f9d55" d="M0 0h30v20H0z"/><path fill="#ffd530" d="M15 2.5 27 10 15 17.5 3 10z"/><circle cx="15" cy="10" r="4.2" fill="#1d3f94"/>',
  en: '<path fill="#f4f4f4" d="M0 0h30v20H0z"/><path stroke="#c8313f" stroke-width="2.9" d="M0 1.5h30M0 7.2h30M0 12.9h30M0 18.5h30"/><path fill="#27407f" d="M0 0h14v10H0z"/><path stroke="#fff" stroke-width="1.6" stroke-linecap="round" d="M2.5 2.5h0M7 2.5h0M11.5 2.5h0M4.8 5h0M9.2 5h0M2.5 7.5h0M7 7.5h0M11.5 7.5h0"/>',
  es: '<path fill="#c8313f" d="M0 0h30v20H0z"/><path fill="#ffd530" d="M0 5h30v10H0z"/><circle cx="9" cy="10" r="2.6" fill="#a4242f"/>',
};
export const flag = (lang) =>
  `<svg class="flagicon" viewBox="0 0 30 20" aria-hidden="true">${FLAGS[lang]}</svg>`;
