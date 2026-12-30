// Idiomas. O jogo é escrito em português; nos outros idiomas, o texto que entra na tela
// é trocado pela frase da tabela, sem que o resto do código precise saber disso.
import PHRASES from './lang/phrases.js';

export const LANGS = { pt: 'Português', en: 'English', es: 'Español' };
const KEY = 'arcana-lang';
const COLUMN = { en: 1, es: 2 };
const LETTERS = /\p{L}{2}/u;

export function pickLang(stored, browser = '') {
  if (Object.hasOwn(LANGS, stored)) return stored;
  const code = browser.slice(0, 2).toLowerCase();
  return Object.hasOwn(LANGS, code) ? code : 'en';
}

const squash = (text) => text.replace(/\s+/g, ' ').trim();
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function createTranslator(lang, phrases = PHRASES) {
  const column = COLUMN[lang];
  if (!column) return (text) => text;
  const exact = new Map(),
    patterns = [],
    cache = new Map();
  for (const phrase of phrases) {
    const [pt] = phrase;
    if (!pt.includes('{0}')) {
      exact.set(pt, phrase[column]);
      continue;
    }
    const order = [];
    const source = escape(pt).replace(
      /\\\{(\d)\\\}/g,
      (_, i) => (order.push(+i), '((?:(?! · ).)+?)'),
    );
    patterns.push({
      re: new RegExp(`^${source}$`),
      order,
      out: phrase[column],
      weight: pt.replace(/\{\d\}/g, '').length,
    });
  }
  // As frases mais específicas têm a vez primeiro.
  patterns.sort((a, b) => b.weight - a.weight);

  const look = (text) => {
    if (exact.has(text)) return exact.get(text);
    for (const { re, order, out } of patterns) {
      const match = text.match(re);
      if (!match) continue;
      const parts = [];
      order.forEach((index, i) => (parts[index] = look(match[i + 1])));
      return out.replace(/\{(\d)\}/g, (_, i) => parts[i]);
    }
    // Listas e pares: cada pedaço é traduzido sozinho.
    for (const mark of [' · ', ', ', ' + ', ': ']) {
      if (text.includes(mark)) return text.split(mark).map(look).join(mark);
    }
    const sentences = text.split(/(?<=\.) (?=\p{Lu})/u);
    // Frases coladas: procura primeiro o maior começo que já está na tabela.
    for (let i = sentences.length - 1; i > 0; i--) {
      const head = sentences.slice(0, i).join(' ');
      if (exact.has(head) || i === 1) return `${look(head)} ${look(sentences.slice(i).join(' '))}`;
    }
    const tail = text.match(/^(.*?\D)(:|\.| \d+%?s?| \(\d+\/\d+\))$/);
    return tail ? look(tail[1].trim()) + tail[2] : text;
  };

  return (text) => {
    let out = cache.get(text);
    if (out === undefined) {
      const clean = squash(text);
      const found = clean ? look(clean) : clean;
      // Os espaços das pontas ficam como estavam.
      out = found === clean ? text : text.match(/^\s*/)[0] + found + text.match(/\s*$/)[0];
      // O relógio e os contadores geram frases novas sem parar.
      if (cache.size > 2000) cache.clear();
      cache.set(text, out);
    }
    return out;
  };
}

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

// O site abre em português e os pacotes de portal em inglês (ARCANA_LANG). A escolha de
// quem joga vale mais que os dois.
export const lang = pickLang(read(), globalThis.ARCANA_LANG ?? 'pt');

export function setLang(code) {
  if (!Object.hasOwn(LANGS, code)) return;
  try {
    localStorage.setItem(KEY, code);
  } catch {
    return;
  }
  location.reload();
}

const ATTRIBUTES = ['aria-label', 'placeholder', 'alt'];

// Traduz o que já está na página e tudo o que aparecer depois.
export function translatePage(root = document.body) {
  document.documentElement.lang = lang;
  if (lang === 'pt') return;
  const translate = createTranslator(lang);
  const written = new WeakMap();
  const text = (node) => {
    const value = node.nodeValue;
    if (written.get(node) === value || !LETTERS.test(value)) return;
    if (node.parentElement?.closest('script, style, textarea')) return;
    const out = translate(value);
    written.set(node, out);
    if (out !== value) node.nodeValue = out;
  };
  const attributes = (el) => {
    for (const name of ATTRIBUTES) {
      const value = el.getAttribute(name);
      const out = value && translate(value);
      if (out && out !== value) el.setAttribute(name, out);
    }
  };
  const visit = (node) => {
    if (node.nodeType === 3) return text(node);
    if (node.nodeType !== 1) return;
    attributes(node);
    node.childNodes.forEach(visit);
  };
  visit(root);
  document.title = translate(document.title);
  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === 'characterData') text(change.target);
      else if (change.type === 'attributes') attributes(change.target);
      else change.addedNodes.forEach(visit);
    }
  }).observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ATTRIBUTES,
  });
}
