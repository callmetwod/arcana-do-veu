// Textos do Grimório e das cartas: o que combina com o quê.
import { BATHS, CARDS, COMBOS, CRYSTALS, HERBS, WEAPONS } from './data.js';
import { icon } from './herbart.js';
import { ARCANA_SLOTS, bathFor } from './rules.js';

export const cardArt = (id) => `assets/arcanos/${id}.webp`;

export const combosOf = (id) => COMBOS.filter((combo) => combo.need.includes(id));

export const partnerOf = (combo, id) => combo.need.find((other) => other !== id);

// Linha mostrada ao escolher um arcano, com a carta que faz par.
export function comboHint(cards, id, slots = ARCANA_SLOTS) {
  // Vagas que sobram depois de aceitar esta carta.
  const free = slots - Object.keys(cards).length - (cards[id] ? 0 : 1);
  return combosOf(id)
    .map((combo) => {
      const partner = partnerOf(combo, id);
      const name = CARDS[partner].n;
      let state = 'missing';
      if (cards[partner]) state = cards[id] ? 'active' : 'ready';
      const need =
        free > 0 ? 'que você <b>ainda não tem</b>' : 'que <b>não cabe mais</b> nesta partida';
      const text = {
        missing: `Combina com <b>${name}</b>, ${need}<br><small>${combo.n}: ${combo.d}</small>`,
        ready: `<b>Combo disponível!</b> Você já tem <b>${name}</b><br><small>Aceite para despertar ${combo.n}: ${combo.d}</small>`,
        active: `Combo já ativo: <b>${combo.n}</b>, com <b>${name}</b>`,
      }[state];
      return `<div class="hint ${state}"><img src="${cardArt(partner)}" alt="${name}"><p>${text}</p></div>`;
    })
    .join('');
}

const percent = (v) => `${v < 0 ? '-' : '+'}${Math.abs(Math.round(v * 100))}%`;
const number = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
const plus = (v) => `+${number(v)}`;

// O que cada arcano muda, calculado com os mesmos valores usados na partida.
const CHANGES = {
  louco: [['Atravessa inimigos', (l) => plus(l)]],
  mago: [
    ['Velocidade de ataque', (l) => percent(l * 0.14)],
    ['Alcance', (l) => plus(l * 0.8)],
  ],
  sacerdotisa: [
    ['Experiência', (l) => percent(l * 0.12)],
    ['Chance de escapar', (l) => percent(l * 0.04)],
    ['Trocas de cartas ganhas', (l) => number(l)],
  ],
  imperador: [
    ['Dano', (l) => percent(l * 0.08)],
    ['Dano recebido', (l) => percent(-l * 0.08)],
  ],
  hierofante: [
    ['Dano', (l) => percent(l * 0.12)],
    ['Duração do banho', (l) => percent(l * 0.25)],
    ['Ervas que aparecem', (l) => percent(l * 0.15)],
  ],
  julgamento: [['Vida ao voltar', (l) => `${l * 25}%`]],
  imperatriz: [
    ['Vida máxima', (l) => plus(l * 25)],
    ['Alcance de coleta', (l) => percent(l * 0.25)],
  ],
  amantes: [['Chance de curar', (l) => percent(l * 0.08)]],
  carro: [['Velocidade', (l) => percent(l * 0.1)]],
  forca: [['Dano', (l) => percent(l * 0.22)]],
  eremita: [
    ['Dano da aura', (l) => number(l * 4)],
    ['Raio', (l) => number(1.5 + l * 0.25)],
  ],
  roda: [
    ['Chance de escapar', (l) => percent(l * 0.05)],
    ['Moedas', (l) => percent(l * 0.12)],
    ['Ervas que aparecem', (l) => percent(l * 0.2)],
  ],
  justica: [['Chance de golpe forte', (l) => percent(l * 0.1)]],
  enforcado: [
    ['Congela a cada', (l) => `${9 - l} s`],
    ['Tempo congelado', (l) => `${number(1 + l * 0.4)} s`],
  ],
  morte: [['Derruba quem tem menos de', (l) => `${l * 10}% de vida`]],
  temperanca: [['Escudos', (l) => number(l)]],
  diabo: [
    ['Dano', (l) => percent(l * 0.4)],
    ['Vida máxima', (l) => `-${l * 15}`],
  ],
  torre: [['Raios que caem', (l) => number(l)]],
  estrela: [['Vida por segundo', (l) => plus(l * 0.7)]],
  lua: [
    ['Raio do luar', (l) => number(4 + l * 0.7)],
    ['Chance de confundir', (l) => `${35 + l * 15}%`],
  ],
  sol: [
    ['Dano da explosão', (l) => number(16 * (1 + l * 0.35))],
    ['Raio', (l) => number(2.6 + l * 0.45)],
  ],
  mundo: [['Cartas jogadas', (l) => number(l + 1)]],
  paus: [
    ['Dano', (l) => percent(l * 0.07)],
    ['Velocidade de ataque', (l) => percent(l * 0.07)],
  ],
  copas: [['Vida por segundo', (l) => plus(l * 0.4)]],
  espadas: [
    ['Chance de golpe forte', (l) => percent(l * 0.06)],
    ['Alcance', (l) => plus(l * 0.4)],
  ],
  ouros: [
    ['Moedas', (l) => percent(l * 0.15)],
    ['Experiência', (l) => percent(l * 0.06)],
    ['Dano recebido', (l) => percent(-l * 0.03)],
  ],
};

// O Louco, O Mago e O Mundo mudam coisas diferentes em cada ataque.
const BY_WEAPON = {
  defumacao: {
    louco: [['Duração da fumaça', (l) => `${number(2.8 + l * 0.6)} s`]],
    mago: [
      ['Velocidade de ataque', (l) => percent(l * 0.14)],
      ['Raio da nuvem', (l) => number(1.5 + l * 0.16)],
    ],
    mundo: [['Nuvens criadas', (l) => number(l + 1)]],
  },
  dados: {
    louco: [['Ricochetes', (l) => number(l + 1)]],
    mago: [
      ['Velocidade de ataque', (l) => percent(l * 0.14)],
      ['Alcance', (l) => plus(l * 0.8)],
    ],
    mundo: [['Dados jogados', (l) => number(l + 1)]],
  },
  orbita: {
    louco: [['Área de corte', (l) => percent(l * 0.3)]],
    mago: [
      ['Velocidade de ataque', (l) => percent(l * 0.14)],
      ['Raio da órbita', (l) => number(2 + l * 0.16)],
    ],
    mundo: [['Cartas girando', (l) => number(l + 3)]],
  },
  prece: {
    louco: [['Raio da luz', (l) => number(1.25 + l * 0.2)]],
    mago: [
      ['Velocidade de ataque', (l) => percent(l * 0.14)],
      ['Alcance', (l) => plus(l * 0.4)],
    ],
    mundo: [['Feixes de luz', (l) => number(l + 1)]],
  },
  arruda: {
    louco: [['Abertura do golpe', (l) => `${Math.round(((1.2 + l * 0.25) * 360) / Math.PI)}°`]],
    mago: [
      ['Velocidade de ataque', (l) => percent(l * 0.14)],
      ['Alcance do golpe', (l) => number(3.1 + l * 0.24)],
    ],
    mundo: [['Golpes dados', (l) => number(l + 1)]],
  },
};

export const cardText = (id, weapon) => WEAPONS[weapon].extra[id] || CARDS[id].d;

// level é o nível que a carta tem agora; 0 quer dizer arcano novo.
export const levelChanges = (id, level, weapon = 'cartas') =>
  (BY_WEAPON[weapon]?.[id] || CHANGES[id]).map(([label, value]) => ({
    label,
    from: level ? value(level) : null,
    to: value(level + 1),
  }));

// Como cada atributo de erva aparece para o jogador.
const BUFFS = {
  armor: (v) => `${percent(-v)} de dano recebido`,
  shield: (v) => `${Math.round(v)} escudo${Math.round(v) > 1 ? 's' : ''} contra golpes`,
  rate: (v) => `${percent(v)} de velocidade de ataque`,
  speed: (v) => `${percent(v)} de velocidade ao andar`,
  heal: (v) => `Cura ${Math.round(v * 100)}% da vida`,
  regen: (v) => `${plus(v)} de vida por segundo`,
  xp: (v) => `${percent(v)} de experiência`,
  coin: (v) => `${percent(v)} de moedas`,
  magnet: (v) => `${percent(v)} de alcance de coleta`,
  dmg: (v) => `${percent(v)} de dano`,
};
const EXTRAS = {
  nova: { now: 'Explosão que fere todos os espíritos próximos' },
  heal: { now: 'Cura mais 25% da vida' },
  pull: { now: 'Puxa os itens por perto' },
  fury: { during: '+1 carta, dado, nuvem ou golpe' },
};
const INSTANT = ['heal', 'shield'];

// Separa o que o banho faz na hora do que vale enquanto ele dura.
export function bathEffects({ fx, mul = 1, extra }) {
  const now = [];
  const during = [];
  for (const [stat, value] of Object.entries(fx))
    (INSTANT.includes(stat) ? now : during).push(BUFFS[stat](value * mul));
  if (EXTRAS[extra]?.now) now.push(EXTRAS[extra].now);
  if (EXTRAS[extra]?.during) during.push(EXTRAS[extra].during);
  return { now, during };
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
      return `<div class="entry"><img src="${cardArt(id)}" alt="" loading="lazy"><div><b>${card.num} · ${card.n}</b><small>${card.d}<br><i>No tarô: ${card.tarot}.</i><br>Combina com: ${partners}</small></div></div>`;
    })
    .join('');

const tags = (list) => `<span class="tags">${list.map((x) => `<i>${x}</i>`).join('')}</span>`;
const effects = (bath) => {
  const { now, during } = bathEffects(bath);
  return tags([...now, ...during]);
};
const card = (art, body) =>
  `<div class="entry"><span class="badge">${art}</span><div>${body}</div></div>`;

const baths = () => {
  const herbs = Object.entries(HERBS)
    .map(([id, h]) => card(icon(id, 48), `<b>${h.n}</b><small>${h.d}</small>${effects(h)}`))
    .join('');
  const special = Object.entries(BATHS)
    .map(([key, bath]) => {
      const [a, b] = key.split('+');
      return `<div class="mix"><div class="recipe"><span class="badge">${icon(a, 40)}</span><span class="plus">+</span><span class="badge">${icon(b, 40)}</span></div><b>${bath.n}</b><small>${HERBS[a].n} + ${HERBS[b].n}</small>${effects(bathFor(a, b))}</div>`;
    })
    .join('');
  return `<p>Junte duas ervas. Iguais reforçam o efeito.</p>${herbs}<h3>Misturas especiais</h3>${special}`;
};

const crystals = () =>
  `<p>Caem de inimigos grandes. Você carrega até 3 tipos.</p>${Object.entries(CRYSTALS)
    .map(([id, c]) => card(icon(id, 48), `<b>${c.n}</b>${tags([c.d])}`))
    .join('')}`;

export const PAGES = {
  combos: ['Combos', combos],
  arcanos: ['Arcanos', arcana],
  banhos: ['Banhos', baths],
  cristais: ['Cristais', crystals],
};

export const HOW_TO = `<ul class="howto">
  <li><b>Andar:</b> arraste o dedo na tela, ou use WASD e setas.</li>
  <li><b>Lutar:</b> o ataque é automático, e cada personagem tem o seu.</li>
  <li><b>Nível:</b> pegue os pontos de experiência azuis e escolha um arcano.</li>
  <li><b>Banho:</b> com duas ervas, toque em "Preparar banho". Há recarga depois do efeito.</li>
  <li><b>Almas:</b> com a erva pedida, fique 4 segundos dentro do círculo.</li>
  <li><b>Combos:</b> pares de arcanos que despertam um poder extra.</li>
  <li><b>Modo infinito:</b> os chefes voltam cada vez mais fortes. Vale o tempo que você resistir.</li>
  <li><b>Mapas:</b> cada um tem três fases, com chefe aos 1:50, 3:50 e 6:00. Vencer um mapa abre o próximo.</li>
  <li><b>Vitória:</b> derrote os três chefes e purifique o local acabando com os espíritos que sobrarem.</li>
</ul>`;

export const CREDITS = `<ul class="howto">
  <li><b>Música:</b> "Bittersweet", "Dark Walk", "Lost Frontier", "Magic Forest", "Midnight Tale", "Darkest Child", "Volatile Reaction", "The Descent" e "Tabuk", de Kevin MacLeod (incompetech.com). Licença Creative Commons BY 4.0.</li>
  <li><b>Arcanos:</b> ilustrações de Pamela Colman Smith para o tarô Rider-Waite-Smith (1909), em domínio público.</li>
  <li><b>Fontes:</b> Marcellus, Jost e IM Fell English SC (SIL Open Font License).</li>
  <li><b>3D:</b> Three.js (licença MIT).</li>
</ul>`;
