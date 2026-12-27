// Ícones em SVG usados nos menus.
const PATHS = {
  altar: '<path d="M20 3l4.5 12.5L37 20l-12.5 4.5L20 37l-4.5-12.5L3 20l12.5-4.5z"/>',
  pets: '<circle cx="12" cy="14" r="4"/><circle cx="20" cy="9" r="4"/><circle cx="28" cy="14" r="4"/><path d="M20 19c-6 0-11 8-8 12s6 1 8 1 5 3 8-1-2-12-8-12z"/>',
  book: '<path d="M26 5a16 16 0 1 0 9 24A13 13 0 0 1 26 5z"/>',
  gear: '<circle cx="20" cy="20" r="7"/><path d="M20 3v7M20 30v7M3 20h7M30 20h7M8 8l5 5M27 27l5 5M32 8l-5 5M13 27l-5 5"/>',
  rank: '<path d="M12 8h16v8a8 8 0 0 1-16 0z M12 11H7c0 5 2 7 6 7 M28 11h5c0 5-2 7-6 7 M20 24v6 M13 33h14"/>',
  arc: '<path d="M10 68a140 62 0 0 1 280 0"/><circle cx="150" cy="10" r="8" fill="currentColor"/><circle cx="62" cy="30" r="3"/><circle cx="238" cy="30" r="3"/>',
};

export const icon = (name) =>
  `<svg class="icon" viewBox="0 0 40 40" aria-hidden="true">${PATHS[name]}</svg>`;

export const moonArc = `<svg class="moonarc" viewBox="0 0 300 70" aria-hidden="true">${PATHS.arc}</svg>`;

// Bandeirinhas desenhadas: emoji de bandeira não aparece em todo aparelho.
const FLAGS = {
  pt: '<path fill="#1f9d55" d="M0 0h30v20H0z"/><path fill="#ffd530" d="M15 2.5 27 10 15 17.5 3 10z"/><circle cx="15" cy="10" r="4.2" fill="#1d3f94"/>',
  en: '<path fill="#f4f4f4" d="M0 0h30v20H0z"/><path stroke="#c8313f" stroke-width="2.9" d="M0 1.5h30M0 7.2h30M0 12.9h30M0 18.5h30"/><path fill="#27407f" d="M0 0h14v10H0z"/><path stroke="#fff" stroke-width="1.6" stroke-linecap="round" d="M2.5 2.5h0M7 2.5h0M11.5 2.5h0M4.8 5h0M9.2 5h0M2.5 7.5h0M7 7.5h0M11.5 7.5h0"/>',
  es: '<path fill="#c8313f" d="M0 0h30v20H0z"/><path fill="#ffd530" d="M0 5h30v10H0z"/><circle cx="9" cy="10" r="2.6" fill="#a4242f"/>',
};
export const flag = (lang) =>
  `<svg class="flagicon" viewBox="0 0 30 20" aria-hidden="true">${FLAGS[lang]}</svg>`;
