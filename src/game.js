import * as THREE from 'three';
import { HERBS, CHARS, ENTITIES, CARDS, CRYSTALS, ALTAR, WEAPONS } from './data.js';
import { MODEL } from './models.js';
import * as rules from './rules.js';
import { PICKUP, STEP, sheet } from './sheet.js';
import { exportCode, importCode, loadSave, storeSave, openMaps } from './save.js';
import { beep, chord, initAudio, noise } from './audio.js';
import {
  ARENA,
  M,
  actor,
  camera,
  geo,
  glowMat,
  renderer,
  shadowGeo,
  shadowMat,
  resize,
  scene,
  view,
  vmat,
  setNight,
  setBiome,
  depthAt,
  setDark,
} from './world.js';
import {
  breakGround,
  shatterGround,
  spikes,
  burst,
  clearEffects,
  shatter,
  drawTexts,
  floatText,
  ring,
  ringGeo,
  updateFx,
  zap,
} from './effects.js';
import { endStick, initControls, keys, stick } from './controls.js';
import { PET_PORTRAIT, PORTRAIT } from './portraits.js';
import { comboBanner, clearCombo } from './combo.js';
import { nextAim } from './nudge.js';
import {
  SKINS,
  countRun,
  dressed,
  openSkins,
  skinKey,
  skinOpen,
  skinProgress,
  skinTask,
  wornSkin,
} from './skins.js';
import { $, pickOne, rand } from './utils.js';
import { beginMarks, endMarks, mark } from './overlay.js';
import { createArsenal } from './weapons.js';
import { deal } from './deal.js';
import { createFinals } from './finals.js';
import { INFINITE, addScore, boardOf, boardOfMap, champions, cleanName } from './ranking.js';
import {
  ALTAR_EVERY,
  ALTAR_FIRST,
  BLESSING_TIME,
  CANDLES,
  CROSS_TIMES,
  PLACE_LIFE,
  PLACE_STAY,
  surging,
} from './places.js';
import { mobPose } from './anim.js';
import { createIntro } from './intros.js';
import { BUGS, createBug } from './bugs.js';
import { arenaPanel } from './arena.js';
import { SHOTS, shotGeo } from './shots.js';
import { createHero, createShow } from './puppet.js';
import { createBoss, RIGGED } from './rigs.js';
import { glow, setOutline } from './looks.js';
import { createHerd } from './herd.js';
import { guia, pix } from './pixels.js';
import { coins, head, tile, toggle } from './ui.js';
import { icon } from './herbart.js';
import { impact, throttle } from './impact.js';
import { sfx } from './sfx.js';
import { addHerb, bathScreen } from './bathview.js';
import {
  apiUrl,
  count,
  fetchDaily,
  fetchScores,
  historyUrl,
  sendDaily,
  sendRun,
  sendScore,
  useSession,
} from './online.js';
import {
  cloudOn,
  erase,
  googleButton,
  inApp,
  initCloud,
  session,
  signIn,
  signOut,
  signedIn,
  sync,
  touch,
} from './cloud.js';
import { createMonitor, decideLite, perf } from './perf.js';
import { attempt, report, watchErrors } from './report.js';
import { BUILD, PREVIOUS, VERSION } from './version.js';
import { NEWS } from './news.js';
import { LANGS, lang, setLang, translatePage } from './i18n.js';
import { createFollower } from './follow.js';
import { PETS, createPetModel, petById, petPower, petPrice } from './pets.js';
import { TESTING } from './env.js';
import { destinationList, openedNote } from './destination.js';
import { betterDaily, dailyFor, dayOf, giftCards, omenRules, seeded } from './daily.js';
import { claim, goalList, readyGoals } from './goals.js';
import { TYPES, createFoes } from './foes.js';
import {
  BOSS_SLOTS,
  BOSS_TIMES,
  SIEGE_TIMES,
  MAPS,
  PHASES,
  bossFor,
  mapOfArea,
  pickMob,
} from './maps.js';
import { initMusic, playTrack, refreshMusic } from './music.js';
import { STEPS, isReading, nextStep } from './tutorial.js';
import { LORE, wantsLore } from './lore.js';
import { flag } from './icons.js';
import {
  CREDITS,
  HOW_TO,
  PAGES,
  bathEffects,
  cardArt,
  comboHint,
  levelChanges,
  cardText,
} from './grimoire.js';

const discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);

/* ---------- progresso salvo ---------- */
const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();
let save = loadSave(storage);
const persist = () => {
  storeSave(storage, save);
  touch();
};
const unlocked = (c) => TESTING || rules.isUnlocked(save, c);
// No teste: todos os mapas, personagens e bênçãos, e moedas para o Altar.
if (TESTING) {
  save.cleared = MAPS.length;
  save.coins = Math.max(save.coins, 99999);
  // Todos os mascotes já vêm no nível 1, para experimentar.
  for (const p of PETS) save.pets[p.id] ||= 1;
}
watchErrors();
// No endereço de teste, uma barra mostra qual versão carregou.
if (TESTING) {
  const bar = document.createElement('div');
  bar.id = 'testbar';
  bar.textContent = `TESTE · v${VERSION} · ${BUILD}`;
  document.body.prepend(bar);
  document.body.classList.add('testing');
  dispatchEvent(new Event('resize'));
}
translatePage();
initAudio(
  () => save.mute,
  () => save.sfxVol / 100,
);
initMusic(
  () => save.music,
  () => save.musicVol / 100,
);

/* ---------- estado da partida ---------- */
let G = null,
  state = 'menu';
let enemies = [],
  bullets = [],
  drops = [],
  place = null,
  player = null,
  menuHero = null,
  soul = null;

const arsenal = createArsenal({
  swing: () => player.body.swing?.(),
  player: () => player,
  stats: () => G.s,
  weapon: () => G.ch.weapon,
  color: () => G.ent.c,
  enemies: () => enemies,
  nearest: (...args) => nearest(...args),
  damage: (...args) => damage(...args),
  boss: () => G.boss,
});
// Um clarão esconde a troca de cenário.
function travel() {
  G.area++;
  const biome = setBiome(G.area);
  const veil = $('veil');
  veil.classList.remove('crossing');
  void veil.offsetWidth; // reinicia a animação
  veil.classList.add('crossing');
  return biome.name;
}
const finals = createFinals({
  scene,
  geos: (key) => geo('fin-' + key, MODEL.finals[key]),
  material: vmat,
  player: () => player.position,
  hurt: (amt) => hurt(amt),
  boss: () => G.boss,
  ring,
  quake: (...args) => quake(...args),
  dark: setDark,
  say: (text, ms) => toast(text, ms),
  self: () => player,
});
const think = createFoes({
  cast: (...args) => finals.cast(...args),
  shot: (...args) => enemyShot(...args),
  // Invocações respeitam o limite da luta, para sobrar espaço até o chefe.
  summon: (type, pos) => enemies.length < crowdCap() + BOSS_CALLS && spawn(type, pos),
  hazard: (trap) => hazard(trap),
  ring,
  beep,
  player: () => player.position,
  quake: (...args) => quake(...args),
  pull: (at, time, force) => {
    G.pull = { at, t: time, force };
    ring('#35e0c8', at.x, at.z, 8, 1, 0.9);
    toast('As sombras estão te puxando!', 1500);
  },
});
// O chão da fase quebra de verdade e ganha o desenho de quem bateu.
function quake(kind, x, z, radius, dir) {
  // No rastro da investida fica só a vala; o desenho aparece onde o golpe para.
  if (!dir) breakGround(kind, x, z, radius, PHASES[G.area % PHASES.length].path[0]);
  shatterGround(x, z, Math.max(0.8, radius * (dir ? 0.85 : 0.6)), 7, dir);
  if (radius >= 3 && save.buzz) navigator.vibrate?.(30);
  G.shake = Math.max(G.shake || 0, 0.12 * radius);
}
function clearRun() {
  endIntro();
  clearTraps();
  $('arena').hidden = true;
  setBiome((save.map - 1) * 3);
  $('veil').classList.remove('crossing');
  clearEffects();
  arsenal.clear();
  for (const l of [enemies, bullets, drops]) for (const e of l) scene.remove(e.m || e);
  if (place) scene.remove(place.m);
  place = null;
  enemies = [];
  bullets = [];
  drops = [];
  if (soul) {
    scene.remove(soul.m);
    soul = null;
  }
  if (player) {
    scene.remove(player);
    player = null;
  }
  if (menuHero) {
    scene.remove(menuHero);
    menuHero = null;
  }
  if (pet) scene.remove(pet.m);
  pet = null;
  clearStage();
}

// Contorno e noite vêm ligados; no modo leve ficam de fora para não pesar.
const looks = {
  get outline() {
    return (save.outline ?? true) && !perf.lite;
  },
  get night() {
    return save.night ?? !perf.lite;
  },
};
// Troca o corpo do ator por um boneco de várias peças.
function dress(root, body) {
  root.remove(root.body);
  root.add(body);
  root.body = body;
  return root;
}
// A skin escolhida só muda o desenho; as regras continuam as da cartomante.
const worn = (id) => wornSkin(save, id, TESTING);
const portrait = (id) => PORTRAIT[skinKey(id, worn(id))];
function heroActor(plain) {
  const ch = dressed(plain, worn(plain.id));
  const root = dress(
    actor(
      geo('hero-' + (ch.key ?? ch.id), () => MODEL.hero(ch)),
      0,
      0,
    ),
    createHero(ch, vmat, glowMat),
  );
  // A luz da própria cartomante.
  root.lantern = glow('#8a6cff', 3.2, 0.6);
  root.lantern.visible = looks.night;
  root.add(root.lantern);
  setOutline(root.body, looks.outline);
  return root;
}
function applyLooks() {
  setNight(looks.night);
  for (const a of [player, menuHero]) {
    if (!a) continue;
    setOutline(a.body, looks.outline);
    a.lantern.visible = looks.night;
  }
  for (const e of enemies) setOutline(e.m.body, looks.outline);
}

const baseStats = () =>
  rules.computeStats({
    char: G.ch,
    entity: G.ent,
    // No desafio do dia o Altar fica de fora: todo mundo começa igual.
    altar: G.daily ? {} : save.altar,
    cards: G.cards,
    combos: G.combos,
    crystals: G.crystals,
    bath: G.bath,
    blessing: G.blessing,
  });
function stats() {
  const s = baseStats();
  for (const [key, value] of Object.entries(G.omen.fx)) s[key] += value;
  s.hp = Math.max(30, s.hp + G.omen.hp);
  return s;
}
function refresh() {
  const old = G.s ? G.s.hp : null;
  G.s = stats();
  if (old !== null && G.s.hp > old) G.hp += G.s.hp - old;
  G.hp = Math.min(G.hp, G.s.hp);
  hudSlots();
}

/* ---------- mascote ---------- */
let pet = null;
function setPet() {
  if (pet) scene.remove(pet.m);
  pet = null;
  const level = save.pets[save.pet];
  if (!level) return;
  const m = new THREE.Group(),
    body = createPetModel(save.pet, vmat, glowMat);
  m.add(body);
  setOutline(body, looks.outline);
  scene.add(m);
  pet = { id: save.pet, level, m, body, cool: 3, goal: null, follow: createFollower() };
}
const petHas = (id) => (pet?.id === id ? petPower(id, pet.level) : 0);
// O bote da cobra: dano na hora e veneno por alguns segundos.
function bite(e) {
  const { x, z } = e.m.position;
  e.burn = 3;
  e.burnD = 8 + 4 * pet.level;
  e.venom = true;
  burst(x, 1, z, '#9be05a', 16, 3);
  beep(180, 0.1, 'sawtooth', 0.05, -90);
  damage(e, 10 + 6 * pet.level, '#9be05a');
}
function petTick(dt, time) {
  if (!pet) return;
  const at = pet.m.position,
    p = player.position;
  pet.cool -= dt;
  if (pet.id === 'gato' && !pet.goal && pet.cool <= 0) {
    // O item mais perto entre os que estão fora do alcance.
    const reach = PICKUP * (1 + G.s.magnet);
    const far = drops.filter((d) => !d.pull && d.m.position.distanceTo(p) > reach + 1);
    far.sort((a, b) => a.m.position.distanceTo(p) - b.m.position.distanceTo(p));
    if (far[0]) pet.goal = far[0];
    else pet.cool = 0.5;
  }
  if (pet.id === 'cobra' && !pet.prey && pet.cool <= 0) {
    let near = null,
      best = 6;
    for (const e of enemies) {
      const d = e.hp > 0 ? e.m.position.distanceTo(p) : Infinity;
      if (d < best) [near, best] = [e, d];
    }
    if (near) pet.prey = near;
    else pet.cool = 0.5;
  }
  // Segue com folga; o gato busca o item e a cobra vai até o inimigo dar o bote.
  let moving,
    heading,
    side = 0;
  if (pet.goal && !drops.includes(pet.goal)) pet.goal = null;
  if (pet.prey && (pet.prey.hp <= 0 || !enemies.includes(pet.prey))) pet.prey = null;
  if (pet.prey) {
    const to = pet.prey.m.position,
      dx = to.x - at.x,
      dz = to.z - at.z,
      dist = Math.hypot(dx, dz) || 1,
      step = Math.min(dist, 11 * dt);
    at.x += (dx / dist) * step;
    at.z += (dz / dist) * step;
    moving = true;
    heading = Math.atan2(dx, dz);
    if (dist < 0.7) {
      bite(pet.prey);
      pet.prey = null;
      pet.cool = petHas('cobra');
      pet.follow.reset();
    }
  } else if (pet.goal) {
    const to = pet.goal.m.position,
      dx = to.x - at.x,
      dz = to.z - at.z,
      dist = Math.hypot(dx, dz) || 1,
      step = Math.min(dist, 14 * dt);
    at.x += (dx / dist) * step;
    at.z += (dz / dist) * step;
    moving = true;
    heading = Math.atan2(dx, dz);
    if (dist < 0.4) {
      to.set(p.x, to.y, p.z);
      pet.goal = null;
      pet.cool = petHas('gato');
      pet.follow.reset();
    }
  } else ({ moving, heading, side } = pet.follow.step(at, p, dt));
  if (pet.id === 'coruja') {
    // A coruja mostra sempre o rosto (de perfil ela vira um bloco): só se inclina para o lado.
    const lean = Math.max(-0.45, Math.min(0.45, side * 0.1));
    pet.m.rotation.y += (lean - pet.m.rotation.y) * Math.min(1, dt * 4);
  } else if (heading !== undefined) {
    // Vira aos poucos, sem estalar.
    const turn = Math.atan2(
      Math.sin(heading - pet.m.rotation.y),
      Math.cos(heading - pet.m.rotation.y),
    );
    pet.m.rotation.y += turn * Math.min(1, dt * 8);
  }
  pet.body.tick(time, moving);
}

function makePlayer(ch, ent) {
  const actorOf = heroActor(ch);
  const halo = M(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: ent.c,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  );
  halo.scale.setScalar(0.85);
  halo.position.y = 0.05;
  actorOf.add(halo);
  return actorOf;
}

/* ---------- arena de testes (só no endereço de teste) ---------- */
function startArena() {
  Object.assign(G_pick, { ent: ENTITIES[0].id, random: false });
  startRun();
  Object.assign(G, {
    arena: { boss: null, horde: false, immortal: true },
    tut: null,
    need: Infinity,
    soulT: Infinity,
    altarT: Infinity,
    cross: 99,
    eliteT: Infinity,
    siege: SIEGE_TIMES.length,
    map: 1,
    area: 0,
    booms: [],
  });
  setBiome(0);
  $('coach').hidden = true;
  $('arena').hidden = false;
  openArena();
}
function leaveArena() {
  clearRun();
  state = 'menu';
  $('hud').hidden = true;
  menu();
}
// Tira chefe, espíritos, tiros e estragos do chão.
function wipeArena() {
  endIntro();
  clearTraps();
  clearEffects();
  arsenal.clear();
  for (const list of [enemies, bullets, drops]) for (const e of list) scene.remove(e.m || e);
  enemies = [];
  bullets = [];
  drops = [];
  G.boss = null;
  G.arena.boss = null;
  G.slowT = 0;
  G.hp = G.s.hp;
  $('bosswrap').hidden = true;
}
// Leva para a fase do chefe e o faz aparecer com a força daquela hora.
function arenaBoss(type) {
  wipeArena();
  const map = MAPS.findIndex((m) => m.bosses.includes(type)),
    slot = MAPS[map].bosses.indexOf(type);
  G.map = map + 1;
  G.area = map * 3 + slot;
  G.bossN = slot + 1;
  G.t = BOSS_TIMES[slot];
  setBiome(G.area);
  player.position.set(0, 0, 3);
  spawn(type, [0, -4]);
  G.arena.boss = type;
}
function arenaAction(action, value) {
  if (action === 'go') return resume();
  if (action === 'leave') return leaveArena();
  if (action === 'boss') {
    // Na arena a pergunta aparece sempre, para dar para testar.
    if (value === 'widow') return askSpiders(() => arenaBoss(value));
    arenaBoss(value);
    return resume();
  }
  if (action === 'noboss') wipeArena();
  if (action === 'wipe') wipeArena();
  if (action === 'horde') G.arena.horde = !G.arena.horde;
  if (action === 'immortal') G.arena.immortal = !G.arena.immortal;
  if (action === 'siege') {
    G.siege = 2;
    siege();
    return resume();
  }
  if (action === 'char' || action === 'ent') {
    if (action === 'char') G.ch = CHARS.find((c) => c.id === value);
    else G.ent = ENTITIES.find((e) => e.id === value);
    const at = player.position.clone();
    scene.remove(player);
    player = makePlayer(G.ch, G.ent);
    player.position.copy(at);
    arsenal.clear();
  }
  if (action === 'more') G.cards[value] = Math.min(CARDS[value].max + 1, (G.cards[value] || 0) + 1);
  if (action === 'less') G.cards[value] = Math.max(0, (G.cards[value] || 0) - 1);
  if (action === 'nocards') G.cards = {};
  for (const id in G.cards) if (!G.cards[id]) delete G.cards[id];
  G.combos = rules.newCombos(G.cards, []);
  G.ward = 0;
  refresh();
  G.ward = G.s.ward;
  G.hp = G.s.hp;
  openArena();
}
function openArena() {
  // Ao redesenhar o painel, a rolagem fica onde estava.
  const at = state === 'arena' ? $('screen').scrollTop : 0;
  state = 'arena';
  hideCtx();
  screen(
    arenaPanel({
      ...G.arena,
      char: G.ch.id,
      ent: G.ent.id,
      cards: G.cards,
    }),
  );
  on('[data-a]', (b) => arenaAction(b.dataset.a, b.dataset.v));
  $('screen').scrollTop = at;
}
$('arena').onclick = () => openArena();

function startRun(daily = null) {
  clearCombo();
  clearRun();
  const ch = CHARS.find((c) => c.id === (daily?.char ?? save.char)),
    ent = ENTITIES.find((e) => e.id === (daily?.ent ?? G_pick.ent));
  const omen = omenRules(daily?.omens),
    map = daily?.map ?? save.map,
    inf = !daily && save.infinite;
  G = {
    ch,
    ent,
    random: !daily && G_pick.random,
    daily,
    omen,
    slots: omen.slots ?? rules.ARCANA_SLOTS,
    // O infinito é sempre na dificuldade base, para o ranking ser justo.
    map: inf ? 1 : map,
    inf,
    cycle: 0,
    nextBoss: 0,
    locked: [...CHARS, ...ENTITIES].filter((x) => !unlocked(x)),
    t: 0,
    lvl: 1,
    xp: 0,
    need: rules.xpForLevel(1),
    kills: 0,
    coins: 0,
    helped: 0,
    baths: 0,
    cards: { ...ch.start },
    combos: [],
    crystals: {},
    herbs: {},
    bath: null,
    bathCd: 0,
    shield: 0,
    ward: 0,
    revived: 0,
    soulPicks: 0,
    spawn: 1,
    herbT: 3,
    soulT: 40,
    altarT: ALTAR_FIRST,
    cross: 0,
    blessing: null,
    surged: false,
    leechAt: 0,
    curve: [],
    bathLog: [],
    siege: 0,
    eliteT: 50,
    boltT: 2,
    novaT: 3,
    hurt: 0,
    inv: 0,
    boss: null,
    purify: false,
    bossAge: 0,
    bossN: 0,
    hurry: 0,
    area: inf ? 0 : (map - 1) * 3,
    booms: [],
    hazards: [],
    pools: [],
    pull: null,
    slowT: 0,
    slowF: 1,
    pending: 0,
    rerolls: (ch.reroll || 0) + omen.rerolls + (daily ? 0 : save.altar.sorte || 0),
    draws: 0,
    shake: 0,
    moved: 0,
    tut: save.tutorial ? null : 0,
    tutRead: true,
  };
  for (const k in HERBS) G.herbs[k] = 0;
  for (let i = 0; i < (ch.herbs || 0); i++) G.herbs[pickOne(Object.keys(HERBS))]++;
  for (let i = 0; i < omen.herbs; i++) for (const k in HERBS) G.herbs[k]++;
  if (omen.gifts) for (const id of giftCards(daily.day, omen.gifts, G.cards)) G.cards[id] = 1;
  G.combos = rules.newCombos(G.cards, []);
  G.s = stats();
  G.hp = G.s.hp;
  G.ward = G.s.ward;
  setNight(looks.night);
  player = makePlayer(ch, ent);
  refresh();
  // Mascote também fica de fora do desafio.
  if (daily) {
    if (pet) scene.remove(pet.m);
    pet = null;
  } else setPet();
  pet?.m.position.set(player.position.x - 1.3, 0, player.position.z + 0.5);
  state = 'play';
  $('screen').hidden = true;
  $('hud').hidden = false;
  $('bosswrap').hidden = true;
  toast(G.random ? `Sua herança se revelou: ${ent.n}` : `Filiação: ${ent.n}`, 2600);
  if (daily) toast(`Desafio do dia: ${daily.omens.map((o) => CARDS[o.card].n).join(', ')}`, 3600);
  playTrack('partida');
  showCoach();
  count('start');
}

/* ---------- interface durante o jogo ---------- */
let toastT;
function toast(msg, ms = 2000) {
  const t = $('toast');
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.style.opacity = 0), ms);
}
function hudSlots() {
  let h = '';
  for (const k in G.herbs)
    if (G.herbs[k]) h += `<span class="chip">${icon(k, 18)}${HERBS[k].n} ${G.herbs[k]}</span>`;
  for (const k in G.crystals)
    h += `<span class="chip">${icon(k, 18)}<span style="color:${CRYSTALS[k].c}">${CRYSTALS[k].n}</span>${G.crystals[k] > 1 ? ' ' + G.crystals[k] : ''}</span>`;
  if (G.bath) h += `<span class="chip" id="bathchip"></span>`;
  $('slots').innerHTML = h;
}
const ctxBtns = {};
function ctxButton(id, label, show, fn) {
  let b = ctxBtns[id];
  if (!show) {
    if (b) {
      b.remove();
      delete ctxBtns[id];
    }
    return;
  }
  if (!b) {
    b = ctxBtns[id] = document.createElement('button');
    b.className = 'main';
    $('ctx').appendChild(b);
  }
  if (b.textContent !== label) b.textContent = label;
  b.disabled = false;
  b.onclick = fn;
}
const herbTotal = () => Object.values(G.herbs).reduce((a, b) => a + b, 0);
const clock = (t) => `${(t / 60) | 0}:${String((t % 60) | 0).padStart(2, '0')}`;
const setText = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text;
};
function hud() {
  const hp = Math.max(0, G.hp) / G.s.hp;
  $('hpring').style.strokeDasharray = `${100 * hp} 100`;
  setText('lvl', String(G.lvl));
  setText('clock', clock(G.t));
  setText('kills', `✦ ${G.kills}`);
  const shield = G.shield + G.ward;
  setText('vida', `Vida ${Math.ceil(Math.max(0, G.hp))}${shield ? ` · escudo ${shield}` : ''}`);
  const boss =
    G.bossN < BOSS_TIMES.length
      ? [TYPES[bossFor(G.map, G.bossN, G.inf)].short, G.hurry || BOSS_TIMES[G.bossN]]
      : null;
  setText(
    'next',
    G.purify
      ? `Purifique: faltam ${enemies.length}`
      : boss && !G.boss && G.tut === null
        ? `${boss[0]} em ${clock(Math.max(0, boss[1] - G.t))}`
        : G.nextBoss
          ? `Chefe em ${clock(Math.max(0, G.nextBoss - G.t))}`
          : '',
  );
  $('xp').firstChild.style.width = (100 * G.xp) / G.need + '%';
  const bc = $('bathchip');
  if (bc && G.bath) bc.textContent = `${G.bath.n} ${Math.ceil(G.bath.t)}s`;
  if (G.boss) $('boss').firstChild.style.width = (100 * Math.max(0, G.boss.hp)) / G.boss.max + '%';
  const rest = Math.ceil(G.bathCd);
  ctxButton(
    'bath',
    rest > 0 ? `Novo banho em ${rest}s` : 'Preparar banho',
    herbTotal() >= 2,
    openBath,
  );
  if (ctxBtns.bath) ctxBtns.bath.disabled = rest > 0;
  placeCoach();
}

/* ---------- tutorial ---------- */
function showCoach() {
  const box = $('coach');
  box.hidden = G.tut === null;
  if (G.tut === null) return;
  const step = STEPS[G.tut],
    read = isReading(G.tut),
    last = G.tut === STEPS.length - 1;
  const skipButton = last ? '' : '<button data-skip>Pular tutorial</button>';
  box.classList.toggle('mini', !G.tutRead);
  if (G.tutRead) {
    const label = last ? 'Começar' : read ? 'Próximo' : 'Entendi, vou fazer';
    box.innerHTML = `<header><small>Tutorial ${G.tut + 1}/${STEPS.length} · jogo pausado</small>${skipButton}</header>
      <b>${step.title}</b><p>${step.text}</p><button class="main" data-next>${label}</button>`;
  } else {
    box.innerHTML = `<header><small>Agora faça (${G.tut + 1}/${STEPS.length})</small>${skipButton}</header><b>${step.title}</b>`;
  }
  placeCoach();
  const skip = box.querySelector('[data-skip]'),
    next = box.querySelector('[data-next]');
  if (skip) skip.onclick = endTutorial;
  if (next)
    next.onclick = () => {
      if (last) return endTutorial();
      if (read) return goToStep(G.tut + 1);
      G.tutRead = false;
      showCoach();
    };
}
// Encosta a caixa logo abaixo do painel, que cresce conforme os itens aparecem.
function placeCoach() {
  const slots = $('slots');
  $('coach').style.top = `${slots.offsetTop + slots.offsetHeight + 4}px`;
}
function goToStep(index) {
  G.tut = index;
  G.tutRead = true;
  endStick();
  chord([659, 880], 0.15);
  showCoach();
}
// Terminado o tutorial, o relógio volta a zero e a partida passa a valer.
function endTutorial() {
  G.tut = null;
  G.t = 0;
  G.spawn = 1;
  G.soulT = 40;
  G.eliteT = 50;
  G.leechAt = 0;
  save.tutorial = true;
  persist();
  showCoach();
  askLore();
}
// No fim do tutorial: quer conhecer a carta de cada chefe?
function askLore() {
  state = 'lore';
  hideCtx();
  screen(
    `<div class="spacer"></div>
    <h2>As cartas dos chefes</h2>
    <p>Quando um chefe chegar, quer que o jogo conte qual é a carta dele e o que ela representa?</p>
    <button class="main" data-lore="yes">Quero saber</button>
    <button class="quiet" data-lore="no">Agora não</button>
    <div class="spacer"></div>`,
    'lore',
  );
  on('[data-lore]', (b) => {
    save.loreOff = b.dataset.lore === 'no';
    persist();
    resume();
    toast('Agora é pra valer', 2000);
  });
}
function tutorialTick(dt) {
  // Aprendendo: a dificuldade não sobe e a vida não zera.
  if (G.t > 30) G.t = 12;
  G.soulT = 40;
  G.hp = Math.max(G.hp, G.s.hp * 0.4);
  if (STEPS[G.tut].herbs) {
    G.tutHerbT = (G.tutHerbT || 0) - dt;
    if (G.tutHerbT <= 0 && herbTotal() < 2 && G.baths < 1) {
      G.tutHerbT = 4;
      dropItem('herb', ...spawnPoint(2, 3.5));
    }
  }
  const progress = {
    moved: G.moved,
    kills: G.kills,
    level: G.lvl,
    herbs: herbTotal(),
    baths: G.baths,
  };
  const index = nextStep(G.tut, progress);
  if (index !== G.tut) goToStep(index);
}

/* ---------- combate ---------- */
function spawnPoint(min = 9, max = 12) {
  const wide = camera.aspect > 1,
    sx = wide ? 1.4 : 1,
    sz = wide ? 0.9 : 1.25;
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * 6.283,
      r = rand(min, max),
      x = player.position.x + Math.cos(a) * r * sx,
      z = player.position.z + Math.sin(a) * r * sz;
    if (Math.abs(x) < ARENA && Math.abs(z) < ARENA) return [x, z];
  }
  return [-Math.sign(player.position.x || 1) * 9, -Math.sign(player.position.z || 1) * 9];
}
function spawn(type, pos, elite) {
  const base = TYPES[type],
    slot = G.bossN - 1,
    // Chefe ganha vida, dano e tamanho conforme a vez em que aparece.
    [x, z] = pos || spawnPoint();
  let d = base.boss ? { ...base, ...BOSS_SLOTS[slot % BOSS_SLOTS.length] } : base;
  const envy = d.envies ? Object.keys(G.cards).length : 0;
  const night = 1 + 0.18 * (Math.min(G.map, 6) - 1),
    // A vida dos espíritos para de crescer em 3x, senão viram muralha no fim.
    // No infinito o teto sobe a cada chefe, e os chefes voltam mais fortes.
    // Depois do 2º chefe o teto volta a subir: a build já está forte.
    cap = 3 + G.cycle + Math.max(0, G.t - 230) / 100,
    scale = d.boss ? 1 + 0.7 * G.cycle : Math.min(cap, 1 + G.t / 150 + (G.t / 270) ** 2),
    crush = pressure();
  // No modo aracnofobia as aranhas voltam a ser bolas roxas, sem patas, que só seguem.
  const simple = type === 'aranha' && save.calm;
  if (simple) d = { ...d, move: undefined };
  // Chefes e bichos articulados são desenhados um a um; o resto vai no lote da horda.
  const boned = (d.boss && RIGGED.includes(type)) || (BUGS.includes(type) && !simple);
  const m = actor(geo(type, d.g), x, z, vmat, d.r * 1.6, !boned);
  const size = d.size || 1;
  m.scale.setScalar(size * (elite ? 1.45 : 1));
  if (d.boss && RIGGED.includes(type)) dress(m, createBoss(type, vmat, glowMat));
  else if (BUGS.includes(type) && !simple) dress(m, createBug(type, vmat, glowMat));
  if (boned) setOutline(m.body, looks.outline);
  const omenHp = d.boss ? 1 : G.omen.foeHp * (mapOfArea(G.area).horde?.hp || 1);
  const hp =
    d.hp * (d.tough || 1) * scale * night * crush.hp * omenHp * (elite ? 5 : 1) * (1 + 0.15 * envy);
  const e = {
    m,
    herd: !boned,
    type,
    d,
    hp,
    max: hp,
    r: d.r * (elite ? 1.4 : 1),
    haste: crush.speed * G.omen.foeSpeed * (1 + 0.03 * envy),
    elite,
    cool: rand(1.5, 3),
    flash: 0,
    slow: 0,
    frozen: 0,
    confused: 0,
    burn: 0,
    burnD: 0,
    orbitCd: 0,
    kx: 0,
    kz: 0,
    ph: Math.random() * 6,
  };
  if (d.boss) G.bossAge = 0;
  enemies.push(e);
  if (d.boss) {
    G.boss = e;
    $('bosswrap').hidden = false;
    $('bossn').textContent = d.boss;
    chord([196, 185, 147], 0.5);
    playTrack('chefe');
    startIntro(e);
  }
  if (elite) toast('Um espírito ancestral carrega um cristal', 2200);
  return e;
}
// Na cena de chegada só ficam as faixas e o nome.
function cine(on) {
  $('cine').hidden = !on;
  $('hud').style.visibility = on ? 'hidden' : '';
  $('arena').style.visibility = on ? 'hidden' : '';
}
// A chegada do chefe: o jogo para e a câmera vai até ele.
function startIntro(e) {
  endIntro();
  const body = e.m.body,
    q = e.m.position,
    p = player.position;
  body.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
  G.intro = createIntro(e.type, {
    scene,
    root: e.m,
    body,
    shadow: e.m.children.find((c) => c !== body),
    dark: setDark,
    fx: {
      ring,
      burst,
      shatter: (x, z, radius, dir) => shatterGround(x, z, radius, 6, dir),
      shake: (v) => (G.shake = Math.max(G.shake, v)),
    },
  });
  G.introBoss = e;
  player.body.visible = true;
  $('cine').querySelector('b').textContent = e.d.boss;
  cine(true);
  $('cine').classList.remove('named');
}
function endIntro() {
  if (!G?.intro) return;
  G.intro.end();
  G.intro = null;
  cine(false);
}
// Um quadro da cena: nada ataca e o relógio não anda.
function playIntro(dt) {
  const e = G.introBoss;
  e.m.body.tick(dt, G.intro.k * 3, { angry: G.intro.k > 0.7, moving: false });
  $('cine').classList.toggle('named', G.intro.k > 0.62);
  if (G.intro.advance(dt)) return;
  G.intro = null;
  cine(false);
  G.inv = Math.max(G.inv, 1);
  e.cool = Math.max(e.cool, 1.2);
  // No endereço de teste a carta aparece sempre, para dar para rever.
  if (wantsLore(save, e.type, TESTING)) showLore(e.type);
}
// A carta do chefe, em páginas curtas, com o jogo parado.
function showLore(type, index = 0) {
  state = 'lore';
  hideCtx();
  const { card, pages } = LORE[type],
    page = pages[index],
    last = index === pages.length - 1;
  const body = page.parts
    ? `<ul>${page.parts.map(([n, d]) => `<li><b>${n}</b><span>${d}</span></li>`).join('')}</ul>`
    : `<p>${page.text}</p>`;
  screen(
    `<div class="spacer"></div>
    <div class="card${page.reversed ? ' reversed' : ''}"><img src="${cardArt(card)}" alt=""></div>
    <h2>${page.title}</h2>${page.reversed && pages.length === 1 ? '<small>Carta invertida: o sentido vira.</small>' : ''}${body}
    <button class="main" data-next>${last ? 'Enfrentar' : 'Próximo'}</button>
    <button class="quiet" data-off>Não explicar mais as cartas</button>
    <div class="spacer"></div>`,
    'lore',
  );
  const done = () => {
    if (!save.lore.includes(type)) save.lore.push(type);
    persist();
    resume();
  };
  on('[data-next]', () => (last ? done() : showLore(type, index + 1)));
  on('[data-off]', () => {
    save.loreOff = true;
    done();
  });
}
const HURRY = 20;
// Longe o bastante para a horda entrar andando na tela.
const FAR = 11;
// Uma roda de espíritos se fecha em volta, puxada por um ancestral.
function siege() {
  const { mobs, base, heavy } = mapOfArea(G.area),
    p = player.position,
    size = 8 + 4 * G.siege;
  for (let i = 0; i < size; i++) {
    const a = (i / size) * 6.283,
      x = p.x + Math.cos(a) * FAR,
      z = p.z + Math.sin(a) * FAR * 1.3,
      inside = Math.abs(x) < ARENA && Math.abs(z) < ARENA;
    // Perto da borda do mapa, quem ficaria de fora entra por outro lado, ainda longe.
    spawn(pickMob(mobs, G.t, Math.random(), base), inside ? [x, z] : spawnPoint(FAR, FAR + 2));
  }
  spawn(heavy, null, true);
  toast('Cerco! Os espíritos fecham o círculo', 2600);
}
// Teste: a horda continua quando o chefe chega. Ele ainda pode chamar os dele por cima dela.
const BOSS_CALLS = 10;
function nearest(from, max, skip) {
  let best = null,
    b = max;
  for (const e of enemies) {
    if (skip && skip.has(e)) continue;
    const real = Math.hypot(e.m.position.x - from.x, e.m.position.z - from.z);
    // Ao alcance, o chefe tem preferência sobre os menores.
    const d = real * (e.d.boss ? 0.3 : 1);
    if (real < max && d < b) {
      b = d;
      best = e;
    }
  }
  return best;
}
const canSpark = throttle(60);
// Enquanto apanha, o espírito acende por um instante.
const flashMat = vmat.clone();
flashMat.emissive.set('#8a8a8a');
const drawHerd = createHerd(scene, { flash: flashMat, shadowGeo, shadowMat });
function flashBody(body, on) {
  if (body.material === vmat || body.material === flashMat) body.material = on ? flashMat : vmat;
}
function damage(e, amt, color = '#fff', noNum) {
  if (e.hp <= 0) return;
  // Luta longa enfraquece o chefe: depois de 40 s ele sofre cada vez mais (até o dobro).
  if (e.d.boss) amt *= 1 + Math.min(1, Math.max(0, G.bossAge - 40) / 40);
  e.hp -= amt;
  e.flash = 0.08;
  if (!noNum && canSpark()) {
    const q = e.m.position;
    burst(q.x, 0.9, q.z, color, 3, 2.2);
    sfx.hit();
  }
  if (!noNum) floatText(e.m.position, Math.round(amt), color, color === '#ffd23f' ? 18 : 14);
  if (G.s.execute && !e.d.boss && !e.elite && e.hp > 0 && e.hp < e.max * G.s.execute) {
    e.hp = 0;
    floatText(e.m.position, '☠', '#c79bff', 20);
  }
  if (e.hp <= 0) kill(e);
}
// Vencido o último chefe, a fase só termina quando não sobrar nenhum espírito.
function startPurification(at) {
  G.purify = true;
  const missing = 16 - enemies.filter((e) => e.hp > 0).length;
  for (let i = 0; i < missing; i++)
    spawn(i % 3 ? mapOfArea(G.area).base : mapOfArea(G.area).mobs.at(-1)[0], [
      Math.max(-ARENA, Math.min(ARENA, at.x + rand(-6, 6))),
      Math.max(-ARENA, Math.min(ARENA, at.z + rand(-6, 6))),
    ]);
  toast('Purifique o local: não deixe nenhum espírito', 3200);
}
function crumble(e, n) {
  const geometry = e.m.body.tick ? geo(e.type, e.d.g) : e.m.body.geometry;
  shatter(geometry, e.m.position, e.m.scale.x, n);
}
function kill(e) {
  const p = e.m.position;
  G.kills++;
  if (!G.arena) save.kills++;
  crumble(e, e.d.boss ? 70 : e.elite ? 24 : 12);
  if (e.d.boss) burst(p.x, 0.7, p.z, '#b9fff0', 50, 6);
  sfx.kill();
  if (e.elite && !e.d.boss) {
    impact(G, 'elite', save.buzz);
    sfx.heavy();
    ring('#ffe9a0', p.x, p.z, 0.4, 3, 0.35);
  }
  dropItem('orb', p.x, p.z, e.d.xp * (e.elite ? 5 : 1));
  // A brasa estoura um instante depois: uma acende a outra em corrente.
  if (e.d.explodes)
    G.booms.push({
      x: p.x,
      z: p.z,
      r: e.d.explodes,
      t: 0.14,
      dmg: e.max * 2.5,
      chills: e.d.chills,
    });
  if (e.d.splits) for (const side of [-0.5, 0.5]) spawn(e.d.splits, [p.x + side, p.z - side * 0.4]);
  if (Math.random() < 0.035 * (1 + G.s.herbRate)) dropItem('herb', p.x + 0.5, p.z);
  if (Math.random() < 0.09 || e.d.boss || e.elite) G.coins += e.d.boss ? 40 : e.elite ? 8 : 1;
  if (e.elite) dropItem('crystal', p.x - 0.6, p.z);
  if (e.guard) {
    G.pending++;
    toast('O guardião se desfez: o caminho te dá uma carta', 2600);
  }
  if (G.s.leech && G.t >= G.leechAt && Math.random() < G.s.leech) {
    G.leechAt = G.t + rules.LEECH_REST;
    heal(4);
  }
  if (e.d.boss) {
    G.boss = null;
    $('bosswrap').hidden = true;
    impact(G, 'boss', save.buzz);
    sfx.heavy();
    ring('#fff0b8', p.x, p.z, 0.6, 7, 0.6);
    playTrack('partida');
    chord([392, 494, 587, 784]);
    for (const b of bullets) scene.remove(b.m);
    bullets = [];
    dropItem('crystal', p.x + 1, p.z);
    clearTraps();
    if (G.arena) {
      G.arena.boss = null;
      toast(`${e.d.short} se desfez. Abra a Arena para chamar outro`, 3000);
      scene.remove(e.m);
      return;
    }
    // O primeiro chefe é o que abre personagens e orixás.
    if (e.type === MAPS[0].bosses[0]) {
      G.b1 = 1;
      save.boss1++;
      persist();
    }
    if (G.inf && G.bossN >= BOSS_TIMES.length) {
      G.cycle++;
      G.nextBoss = G.t + 90;
      toast(`O Véu se refaz: ${travel()}. Outro chefe vem aí…`, 2800);
    } else if (G.bossN < BOSS_TIMES.length) {
      toast(`${e.d.short} se desfez. Próxima fase: ${travel()}`, 3200);
    } else startPurification(p);
  }
  scene.remove(e.m);
}
const CALM = rules.infinitePressure(0);
const crowdCap = (surge) =>
  Math.round(
    ((perf.lite ? 45 : 70) + (surge ? 15 : 0)) *
      Math.min(1.2, G.omen.crowd) *
      (mapOfArea(G.area).horde?.crowd || 1),
  );
const pressure = () => (G.inf ? rules.infinitePressure(G.t) : CALM);
const heal = (v) => {
  G.hp = Math.min(G.s.hp, G.hp + v * G.omen.heal * pressure().healing);
};
function hurt(amt) {
  if (G.inv > 0) return;
  if (Math.random() < G.s.dodge) {
    G.inv = 0.4;
    floatText(player.position, 'esquivou', '#c7b8ff');
    return;
  }
  if (G.shield > 0 || G.ward > 0) {
    if (G.shield > 0) G.shield--;
    else G.ward--;
    G.inv = 0.8;
    ring('#8fd8ff', player.position.x, player.position.z, 0.5, 2, 0.35);
    beep(700, 0.15, 'sine', 0.08);
    return;
  }
  const p = player.position,
    touching = enemies.filter(
      (e) => Math.hypot(e.m.position.x - p.x, e.m.position.z - p.z) < e.r + 0.7,
    ).length;
  if (!G.arena?.immortal)
    G.hp -=
      amt *
      rules.swarmDamage(touching) *
      (1 - G.s.armor) *
      (1 + 0.08 * (Math.min(G.map, 6) - 1)) *
      (mapOfArea(G.area).horde?.bite || 1) *
      G.omen.hurt *
      pressure().damage;
  G.inv = 0.55;
  G.hurt = 0.2;
  impact(G, 'hurt', save.buzz);
  burst(p.x, 1, p.z, '#ff6b7d', 7, 2.5);
  sfx.hurt();
}
function areaHit(x, z, r, amt, color) {
  for (const e of [...enemies])
    if (Math.hypot(e.m.position.x - x, e.m.position.z - z) < r + e.r) damage(e, amt, color);
}
function explode(dt) {
  const due = [];
  G.booms = G.booms.filter((b) => ((b.t -= dt) > 0 ? true : (due.push(b), false)));
  for (const b of due) {
    const color = b.chills ? '#bcd8ff' : '#ffb13d';
    ring(color, b.x, b.z, 0.3, b.r, 0.28);
    burst(b.x, 0.6, b.z, color, 9, 4);
    if (b.chills)
      for (const e of enemies)
        if (!e.d.boss && Math.hypot(e.m.position.x - b.x, e.m.position.z - b.z) < b.r + e.r)
          e.frozen = Math.max(e.frozen, b.chills);
    areaHit(b.x, b.z, b.r, b.dmg, color);
  }
}
function enemyShot(x, z, a, sp = 4.5, dmg = 10, kind) {
  const m = M(shotGeo(kind), glowMat);
  m.position.set(x, 0.65, z);
  m.rotation.y = a;
  scene.add(m);
  bullets.push({ m, kind, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, life: 4, dmg });
}

// Encosto: deixa lenta até passar, ou até um banho tirar.
function cling(seconds, strength = 0.6) {
  if (G.slowT <= 0) toast('Um peso grudou em você: um banho tira', 2200);
  G.slowT = Math.max(G.slowT, seconds);
  G.slowF = strength;
}
// Armadilhas dos chefes: o círculo avisa antes de valer.
function hazard(trap) {
  // Com a Coruja, o chão avisa por mais tempo antes de valer.
  const warn = trap.warn * (1 + petHas('coruja'));
  const h = { ...trap, warn, by: G.boss?.type, left: warn };
  if (h.fall) {
    h.m = M(shotGeo(h.fall), glowMat);
    h.m.scale.setScalar(1.8);
    h.m.position.set(h.x, 12, h.z);
    scene.add(h.m);
  }
  G.hazards.push(h);
  ring(trap.color, trap.x, trap.z, 0.3, trap.r, warn, 0.95);
}
const disc = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
// O que sobra no chão: teia, fogo ou veneno.
function addPool(h) {
  const m = new THREE.Mesh(
    disc,
    new THREE.MeshBasicMaterial({ color: h.color, transparent: true, depthWrite: false }),
  );
  m.scale.setScalar(h.r);
  scene.add(m);
  G.pools.push({ ...h, m, t: h.linger });
}
function clearTraps() {
  finals.clear();
  for (const h of G?.hazards || []) if (h.m) scene.remove(h.m);
  for (const q of G?.pools || []) {
    scene.remove(q.m);
    q.m.material.dispose();
  }
  if (G) {
    G.hazards = [];
    G.pools = [];
    G.pull = null;
  }
}
function updateHazards(dt) {
  const p = player.position;
  const inside = (h) => Math.hypot(p.x - h.x, p.z - h.z) < h.r;
  for (const h of G.hazards) {
    h.left -= dt;
    if (h.m) {
      h.m.position.y = 0.3 + 12 * Math.max(0, h.left / h.warn) ** 2;
      h.m.rotation.x += dt * 10;
    }
    if (h.left > 0) continue;
    if (h.m) scene.remove(h.m);
    ring(h.color, h.x, h.z, h.r * 0.6, h.r, 0.3, 0.95);
    burst(h.x, 0.5, h.z, h.color, 10, 2);
    quake(h.by, h.x, h.z, h.r);
    if (h.spikes) spikes(h.x, h.z, h.spikes);
    if (inside(h)) {
      hurt(h.dmg);
      if (h.slow) cling(h.slow, 0.55);
    }
    if (h.linger) {
      // A poça enche o buraco que acabou de abrir.
      shatterGround(h.x, h.z, h.r * 0.9, h.linger);
      addPool(h);
    }
  }
  G.hazards = G.hazards.filter((h) => h.left > 0);
  for (const q of G.pools) {
    q.t -= dt;
    q.m.position.set(q.x, depthAt(q.x, q.z) + 0.08, q.z);
    q.m.material.opacity = Math.min(1, q.t) * (0.6 + Math.sin(G.t * 6 + q.x) * 0.15);
    if (Math.random() < dt * 5)
      burst(q.x + rand(-1, 1) * q.r * 0.6, 0.1, q.z + rand(-1, 1) * q.r * 0.6, q.color, 1, 0.8);
    if (inside(q)) {
      if (q.tick) hurt(q.tick);
      if (q.slow) cling(0.6, 0.5);
    }
  }
  G.pools = G.pools.filter((q) => q.t > 0 || (scene.remove(q.m), q.m.material.dispose(), false));
  if (G.pull) {
    const { at, force } = G.pull;
    const dx = at.x - p.x,
      dz = at.z - p.z,
      d = Math.hypot(dx, dz);
    if (d > 1.8) {
      p.x += (dx / d) * force * dt;
      p.z += (dz / d) * force * dt;
    }
    if (Math.random() < dt * 25) burst(p.x + rand(-1, 1), 0.5, p.z + rand(-1, 1), '#35e0c8', 1, 1);
    G.pull.t -= dt;
    if (G.pull.t <= 0 || !G.boss) G.pull = null;
  }
}

// O Julgamento: cada nível dá uma segunda chance, que afasta quem estiver em volta.
function rise() {
  const p = player.position;
  G.revived++;
  G.hp = G.s.hp * G.s.reviveHp;
  G.inv = 2.5;
  areaHit(p.x, p.z, 6, 80 * (1 + G.s.dmg), '#ffe9a0');
  ring('#ffe9a0', p.x, p.z, 0.5, 6, 0.8);
  burst(p.x, 1, p.z, '#ffe9a0', 30, 3);
  chord([392, 523, 659, 784]);
  toast('O Julgamento te chamou de volta', 2600);
}

/* ---------- itens, almas, banhos ---------- */
const BATH_TIME = 25;
const BATH_REST = 20; // descanso depois que o efeito acaba
const PULL_RADIUS = 9;
const RITUAL = 4; // segundos dentro do círculo para banhar uma alma
const SOUL_CARDS = 2; // ficar parada no meio dos espíritos tem que valer a pena
const RITUAL_R = 1.5;
const halos = {};
const herbHalo = (id) =>
  (halos[id] ||= new THREE.MeshBasicMaterial({
    color: HERBS[id].c,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }));
const HERB_ENOUGH = 10;
function dropItem(kind, x, z, v) {
  x = Math.max(-ARENA, Math.min(ARENA, x));
  z = Math.max(-ARENA, Math.min(ARENA, z));
  let id, m;
  if (kind === 'orb') {
    if (drops.length > (perf.lite ? 70 : 140)) {
      // Junta na gema mais perto de onde caiu, para nenhuma virar um tesouro.
      const far = (d) => Math.hypot(d.m.position.x - x, d.m.position.z - z);
      const o = drops.filter((d) => d.kind === 'orb').sort((a, b) => far(a) - far(b))[0];
      if (o) {
        o.v += v;
        return;
      }
    }
    m = M(geo('orb', MODEL.orb), glowMat);
  } else if (kind === 'herb') {
    // Com o bastante de uma erva na bolsa, ela para de brotar.
    const short = Object.keys(HERBS).filter((k) => G.herbs[k] < HERB_ENOUGH);
    if (!v && !short.length) return;
    id = v || pickOne(short);
    m = M(geo('herb-' + id, () => MODEL.herb(id)));
  } else {
    id = pickOne(Object.keys(CRYSTALS));
    m = M(
      geo('cr-' + id, () => MODEL.crystal(id)),
      glowMat,
    );
  }
  m.position.set(x, 0.15, z);
  // Planta de banho maior e com um aro da própria cor, para achar de longe.
  if (kind === 'herb') {
    m.scale.setScalar(1.35);
    const halo = M(ringGeo, herbHalo(id));
    halo.scale.setScalar(0.55);
    halo.position.y = -0.06;
    m.add(halo);
  }
  scene.add(m);
  drops.push({ m, kind, id, v, pull: 0 });
}
function collect(d) {
  const p = d.m.position;
  if (d.kind === 'orb') {
    G.xp += d.v * (1 + G.s.xp);
    sfx.gem();
    const before = G.lvl;
    while (G.xp >= G.need) {
      G.xp -= G.need;
      G.lvl++;
      G.need = rules.xpForLevel(G.lvl);
      G.pending++;
    }
    if (G.lvl > before) {
      impact(G, 'level', save.buzz);
      ring('#f0c96a', player.position.x, player.position.z, 0.4, 3.2, 0.45);
      burst(player.position.x, 1, player.position.z, '#f0c96a', 18, 3);
    }
  } else if (d.kind === 'herb') {
    G.herbs[d.id]++;
    floatText(p, '+' + HERBS[d.id].n, HERBS[d.id].c, 15);
    beep(520, 0.12, 'triangle', 0.06, 260);
    hudSlots();
  } else {
    const c = CRYSTALS[d.id];
    if (G.crystals[d.id] && G.crystals[d.id] < 3) {
      G.crystals[d.id]++;
      toast(`${c.n} se fortaleceu`);
    } else if (!G.crystals[d.id] && Object.keys(G.crystals).length < 3) {
      G.crystals[d.id] = 1;
      toast(`${c.n}: ${c.d}`, 2600);
    } else {
      G.coins += 10;
      toast('Cristal extra virou 10 moedas');
    }
    chord([659, 880, 1047]);
    refresh();
  }
}
function takeBath(a, b) {
  G.herbs[a]--;
  G.herbs[b]--;
  const r = rules.bathFor(a, b),
    p = player.position;
  G.slowT = 0;
  r.t = BATH_TIME * (1 + G.s.bathTime);
  if (r.extra === 'fury') r.count = 1;
  G.bath = r;
  G.bathLog.push(r.key);
  G.bathCd = r.t + BATH_REST;
  G.shield = 0;
  G.baths++;
  save.baths++;
  persist();
  if (r.fx.heal) heal(G.s.hp * r.fx.heal * r.mul);
  if (r.fx.shield) G.shield = Math.round(r.fx.shield * r.mul);
  if (r.extra === 'heal') heal(G.s.hp * 0.25);
  refresh();
  if (r.extra === 'nova') {
    areaHit(p.x, p.z, 8, 90 * (1 + G.s.dmg), '#b8ffb0');
    ring('#b8ffb0', p.x, p.z, 1, 8, 0.6);
  }
  if (r.extra === 'pull')
    for (const d of drops)
      if (Math.hypot(d.m.position.x - p.x, d.m.position.z - p.z) < PULL_RADIUS) d.pull = 1;
  ring(HERBS[a].c, p.x, p.z, 0.3, 3, 0.7);
  ring(HERBS[b].c, p.x, p.z, 0.3, 2, 0.9);
  burst(p.x, 1, p.z, HERBS[b].c, 24, 3);
  chord([523, 659, 784, 1047]);
}
function spawnSoul() {
  const [x, z] = spawnPoint(5, 7),
    want = pickOne(Object.keys(HERBS));
  const m = actor(geo('soul', MODEL.soul), x, z, glowMat);
  const circle = (opacity) =>
    new THREE.MeshBasicMaterial({
      color: '#ffe9a0',
      transparent: true,
      opacity,
      depthWrite: false,
    });
  const edge = M(ringGeo, circle(0.9)),
    fill = M(discGeo, circle(0.3));
  edge.scale.setScalar(RITUAL_R);
  edge.position.y = 0.09;
  fill.scale.setScalar(0.01);
  fill.position.y = 0.08;
  m.add(edge, fill);
  soul = { m, fill, want, t: 35, progress: 0 };
  toast(`Uma alma pede um banho de ${HERBS[want].n}. Fique no círculo com ela`, 3200);
  dropItem('herb', ...spawnPoint(4, 7), want);
}
// Dentro do círculo o banho avança; fora dele, escorre aos poucos.
function soulRitual(dt) {
  const inside = G.herbs[soul.want] > 0 && soul.m.position.distanceTo(player.position) < RITUAL_R;
  soul.progress = Math.max(0, soul.progress + (inside ? dt : -dt * 0.75));
  if (!inside) soul.t -= dt;
  soul.fill.scale.setScalar(Math.max(0.01, (RITUAL_R * soul.progress) / RITUAL));
  if (soul.progress >= RITUAL) helpSoul();
}
function helpSoul() {
  if (!soul || G.herbs[soul.want] < 1) return;
  G.herbs[soul.want]--;
  const p = soul.m.position,
    mul = G.ch.helpMul || 1;
  G.helped++;
  save.helped++;
  persist();
  G.coins += 12 * mul;
  heal(20 * mul);
  dropItem('crystal', p.x, p.z);
  G.pending += SOUL_CARDS;
  G.soulPicks += SOUL_CARDS - 1;
  burst(p.x, 1, p.z, '#ffe9a0', 30, 3);
  chord([784, 988, 1175]);
  toast(`A alma seguiu em paz. +${12 * mul} moedas e ${SOUL_CARDS} cartas`, 2600);
  scene.remove(soul.m);
  soul = null;
  hudSlots();
}

/* ---------- altares e encruzilhadas ---------- */
function spawnPlace(kind) {
  const [x, z] = spawnPoint(5, 7),
    candle = kind === 'altar' ? pickOne(CANDLES) : null,
    color = candle ? candle.c : '#c79bff';
  const circle = (opacity) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const m = new THREE.Group();
  const edge = M(ringGeo, circle(0.9)),
    fill = M(discGeo, circle(0.3));
  edge.scale.setScalar(RITUAL_R);
  edge.position.y = 0.09;
  fill.scale.setScalar(0.01);
  fill.position.y = 0.08;
  m.add(edge, fill);
  // O altar tem uma vela; a encruzilhada, quatro, uma em cada caminho.
  const spots = candle
    ? [[0, 0]]
    : [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
  for (const [dx, dz] of spots) {
    const v = M(geo('altarCandle', MODEL.altarCandle), glowMat);
    v.position.set(dx * 1.2, 0, dz * 1.2);
    m.add(v);
  }
  m.position.set(x, 0, z);
  scene.add(m);
  place = { kind, candle, color, m, fill, t: PLACE_LIFE, progress: 0 };
  toast(
    candle
      ? `${candle.n} acesa: fique no círculo (${candle.d})`
      : 'Uma encruzilhada se abre: vença o guardião e ganhe uma carta',
    3200,
  );
}
function removePlace() {
  scene.remove(place.m);
  place = null;
}
function takePlace() {
  const { candle, m } = place;
  burst(m.position.x, 1, m.position.z, place.color, 30, 3);
  chord([659, 784, 988]);
  if (candle) {
    G.blessing = { ...candle, t: BLESSING_TIME };
    refresh();
    toast(`${candle.n}: ${candle.d} por ${BLESSING_TIME} s`, 2600);
  } else {
    spawn(mapOfArea(G.area).heavy, null, true).guard = true;
    toast('O guardião da encruzilhada chegou', 2600);
  }
  removePlace();
}
function placesTick(dt) {
  if (G.blessing) {
    G.blessing.t -= dt;
    if (G.blessing.t <= 0) {
      G.blessing = null;
      refresh();
    }
  }
  G.altarT -= dt;
  if (place) {
    const inside = place.m.position.distanceTo(player.position) < RITUAL_R;
    place.progress = Math.max(0, place.progress + (inside ? dt : -dt));
    if (!inside) place.t -= dt;
    place.fill.scale.setScalar(Math.max(0.01, (RITUAL_R * place.progress) / PLACE_STAY));
    if (place.progress >= PLACE_STAY) takePlace();
    else if (place.t <= 0) removePlace();
  } else if (G.tut === null && !G.boss && !G.purify) {
    if (G.cross < CROSS_TIMES.length && G.t >= CROSS_TIMES[G.cross]) {
      G.cross++;
      spawnPlace('cross');
    } else if (G.altarT <= 0) {
      G.altarT = ALTAR_EVERY;
      spawnPlace('altar');
    }
  }
}

/* ---------- atualização ---------- */
function update(dt) {
  if (G.intro) return playIntro(dt);
  G.t += dt;
  // Nível a cada 30 s, para o histórico mostrar onde a subida disparou.
  if (G.tut === null && G.t >= (G.curve.length + 1) * 30 && G.curve.length < 60)
    G.curve.push(G.lvl);
  const s = G.s,
    p = player.position;
  let x = stick.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let z = stick.y + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const l = Math.hypot(x, z);
  if (l > 0.12) {
    const drag = G.slowT > 0 ? G.slowF : 1;
    const v = (STEP * (1 + s.speed) * drag * dt * Math.min(1, l)) / l;
    p.x = Math.max(-ARENA, Math.min(ARENA, p.x + x * v));
    p.z = Math.max(-ARENA, Math.min(ARENA, p.z + z * v));
    G.moved += Math.hypot(x, z) * v;
    const a = Math.atan2(x, z),
      b = player.body.rotation.y;
    player.body.rotation.y =
      b + Math.atan2(Math.sin(a - b), Math.cos(a - b)) * Math.min(1, dt * 14);
  } else player.body.rotation.y *= 1 - Math.min(1, dt * 3);
  player.body.tick(dt, l > 0.12);
  G.inv -= dt;
  heal(s.regen * dt);
  player.body.visible = !(G.inv > 0 && ((G.inv * 16) | 0) % 2);
  if (s.ward) {
    G.wardT = (G.wardT || 0) + dt;
    if (G.ward < s.ward && G.wardT > 11) {
      G.ward++;
      G.wardT = 0;
    }
  }
  G.bathCd -= dt;
  if (G.bath) {
    G.bath.t -= dt;
    if (Math.random() < dt * 8)
      burst(
        p.x + rand(-0.5, 0.5),
        0.3,
        p.z + rand(-0.5, 0.5),
        HERBS[G.bath.key.split('+')[0]].c,
        1,
        0.4,
      );
    if (G.bath.t <= 0) {
      G.bath = null;
      G.shield = 0;
      refresh();
      toast('O banho se desfez');
    }
  }

  if (G.inf && !G.warned && G.t >= 300) {
    G.warned = true;
    toast('O Véu aperta: a cura enfraquece e os espíritos não param de crescer', 3600);
  }

  // ondas
  if (G.boss) G.bossAge += dt;
  if (G.booms.length) explode(dt);
  const surge =
    !G.arena && !G.boss && !G.purify && G.tut === null && surging(G.t, G.bossN, BOSS_TIMES);
  if (surge && !G.surged) {
    G.surged = true;
    G.shake = 0.5;
    toast('O Véu se rasga! Aguente até o último chefe', 3000);
  }
  const crowd = crowdCap(surge);
  G.spawn -= dt;
  if (G.spawn <= 0 && !G.purify && (!G.arena || G.arena.horde)) {
    const n = Math.round((1 + ((G.t / 55) | 0)) * (mapOfArea(G.area).horde?.swarm || 1));
    G.spawn =
      (1.15 * Math.max(0.75, 1.7 - G.t / 300) * (G.boss ? 2.4 : surge ? 0.6 : 1)) /
      (1 + 0.05 * (G.map - 1)) /
      G.omen.crowd /
      (mapOfArea(G.area).horde?.pace || 1);
    for (let i = 0; i < n && enemies.length < crowd; i++) {
      const { mobs, base } = mapOfArea(G.area);
      const mob = pickMob(mobs, G.t, Math.random(), base);
      spawn(mob, surge ? spawnPoint(FAR, FAR + 3) : null);
    }
  }
  if (!G.boss && !G.purify) G.eliteT -= dt;
  if (G.eliteT <= 0) {
    G.eliteT = 55;
    const { base, heavy } = mapOfArea(G.area);
    spawn(G.t > 100 ? heavy : base, null, true);
  }
  // No meio do intervalo entre os chefes vem um cerco, para nada ficar parado.
  if (G.siege < SIEGE_TIMES.length && G.t >= SIEGE_TIMES[G.siege] && !G.boss && !G.purify) {
    G.siege++;
    siege();
  }
  // Os três chefes têm hora marcada; no infinito, depois deles vem um a cada 90 s.
  let due = G.bossN < BOSS_TIMES.length ? BOSS_TIMES[G.bossN] : G.nextBoss;
  // Sem mais nada para evoluir, o próximo chefe não faz esperar.
  if (
    !G.hurry &&
    !G.boss &&
    !G.purify &&
    !G.arena &&
    G.tut === null &&
    due - G.t > HURRY &&
    !rules.drawArcana(G.cards, () => 0, false, G.slots).length
  ) {
    G.hurry = G.t + HURRY;
    toast(`Tudo no máximo! O chefe vem em ${HURRY} s`, 3000);
  }
  if (G.hurry) due = Math.min(G.hurry, due);
  if (due && G.t >= due && !G.boss && !G.purify && !G.arena) {
    // Antes da primeira Viúva, pergunta sobre aracnofobia; ela só chega depois da resposta.
    if (bossFor(G.map, G.bossN, G.inf) === 'widow' && save.calm === undefined) return askSpiders();
    G.nextBoss = 0;
    G.hurry = 0;
    G.bossN++;
    spawn(bossFor(G.map, G.bossN - 1, G.inf));
  }
  G.herbT -= dt * (1 + s.herbRate);
  if (G.herbT <= 0) {
    G.herbT = 6;
    if (drops.filter((d) => d.kind === 'herb').length < 7) dropItem('herb', ...spawnPoint(3, 9));
  }
  if (!soul) {
    G.soulT -= dt;
    if (G.soulT <= 0) {
      G.soulT = 55;
      spawnSoul();
    }
  } else {
    soulRitual(dt);
  }
  if (soul) {
    soul.m.body.position.y = 0.3 + Math.sin(G.t * 2.5) * 0.18;
    if (Math.random() < dt * 6) burst(soul.m.position.x, 0.2, soul.m.position.z, '#ffe9a0', 1, 0.6);
    if (soul.t <= 0) {
      scene.remove(soul.m);
      soul = null;
      toast('A alma se perdeu na névoa');
    }
  }

  placesTick(dt);

  // ataques
  arsenal.update(dt);
  if (s.bolt) {
    G.boltT -= dt;
    if (G.boltT <= 0) {
      G.boltT = 2.6;
      const near = enemies.filter((e) => e.m.position.distanceTo(p) < 9);
      for (let i = 0; i < s.bolt * (1 + s.boltMul) && near.length; i++) {
        const e = near.splice((Math.random() * near.length) | 0, 1)[0],
          q = e.m.position;
        zap({ x: q.x - 0.5, z: q.z - 2.5 }, q, '#bfe4ff');
        ring('#bfe4ff', q.x, q.z, 0.2, 1.4, 0.3);
        areaHit(q.x, q.z, 0.9, 30 * (1 + s.dmg), '#bfe4ff');
      }
      beep(90, 0.2, 'sawtooth', 0.05, -40);
    }
  }
  if (s.nova) {
    G.novaT -= dt;
    if (G.novaT <= 0) {
      G.novaT = 4.2;
      const r = (2.6 + s.nova * 0.45) * (1 + s.novaArea);
      ring('#ffc14d', p.x, p.z, 0.5, r, 0.45, 0.95);
      areaHit(p.x, p.z, r, 16 * (1 + s.nova * 0.35) * (1 + s.dmg), '#ffc14d');
    }
  }
  if (s.aura) {
    G.auraT = (G.auraT || 0) - dt;
    if (G.auraT <= 0) {
      G.auraT = 0.5;
      const r = (1.5 + s.aura * 0.25) * (1 + s.auraArea);
      ring('#ffe9a0', p.x, p.z, r * 0.9, r, 0.5, 0.45);
      areaHit(p.x, p.z, r, 4 * s.aura * (1 + s.dmg), '#ffe9a0');
    }
  }
  if (s.freeze) {
    G.freezeT = (G.freezeT ?? 1) - dt;
    if (G.freezeT <= 0) {
      G.freezeT = 9 - s.freeze;
      const r = 4.5 + s.freeze * 0.6;
      ring('#9fe8ff', p.x, p.z, 0.5, r, 0.6);
      for (const e of enemies)
        if (e.m.position.distanceTo(p) < r) {
          if (e.d.boss) e.slow = 2;
          else {
            e.frozen = 1 + s.freeze * 0.4;
            floatText(e.m.position, '❄', '#bfeeff', 18);
          }
        }
    }
  }
  if (s.moon) {
    G.moonT = (G.moonT || 0) - dt;
    if (G.moonT <= 0) {
      G.moonT = 1.5;
      const r = 4 + s.moon * 0.7;
      ring('#9fb4ff', p.x, p.z, r, r * 1.02, 0.9, 0.3);
      for (const e of enemies)
        if (e.m.position.distanceTo(p) < r) {
          if (e.d.boss) e.slow = 1.2;
          else if (Math.random() < 0.35 + s.moon * 0.15) {
            e.confused = 1.3;
            floatText(e.m.position, '?', '#c3cfff', 18);
          }
        }
    }
  }
  updateHazards(dt);
  finals.update(dt);
  G.slowT -= dt;

  // inimigos
  for (const e of enemies) {
    const q = e.m.position,
      dx = p.x - q.x,
      dz = p.z - q.z,
      d = Math.hypot(dx, dz) || 1;
    e.slow -= dt;
    e.frozen -= dt;
    e.confused -= dt;
    e.orbitCd -= dt;
    e.flash -= dt;
    e.cool -= dt;
    if (e.burn > 0) {
      e.burn -= dt;
      e.tick = (e.tick || 0) + dt;
      if (e.tick > 0.5) {
        e.tick = 0;
        damage(e, e.burnD * 0.5, e.venom ? '#9be05a' : '#ff8a3d');
        burst(q.x, 1, q.z, e.venom ? '#9be05a' : '#ff7a3d', e.venom ? 4 : 2, 1);
        if (e.hp <= 0) continue;
      }
    }
    let sp = e.d.sp * e.haste * (e.slow > 0 ? 0.55 : 1) * (1 + Math.min(0.25, G.t / 1000));
    // Quem ataca de longe para a distância, e recua se chegarem perto.
    if (e.d.shoot && d < 6) sp *= d < 4.5 ? -0.5 : 0;
    const stunned = e.frozen > 0 || e.confused > 0;
    // Congelado para; confuso anda para o lado errado.
    if (e.frozen > 0) sp = 0;
    else if (e.confused > 0) sp *= -0.7;
    sp = think(e, e.type, { dt, dx, dz, d, speed: sp, stunned });
    q.x += ((dx / d) * sp + e.kx) * dt;
    q.z += ((dz / d) * sp + e.kz) * dt;
    e.kx *= 1 - Math.min(1, dt * 9);
    e.kz *= 1 - Math.min(1, dt * 9);
    q.x = Math.max(-ARENA - 1, Math.min(ARENA + 1, q.x));
    q.z = Math.max(-ARENA - 1, Math.min(ARENA + 1, q.z));
    e.m.body.rotation.y = Math.atan2(dx, dz);
    const hit = e.flash > 0 ? 1.18 : 1;
    flashBody(e.m.body, e.flash > 0);
    if (e.m.body.tick) {
      // Franze a cara quando vai atacar, para dar para ver chegando.
      const angry = e.wind > 0 || e.dash > 0 || e.cool < 0.5;
      const moving = e.frozen <= 0 && (e.d.move ? !!e.running : sp !== 0 || e.dash > 0);
      e.m.body.tick(dt, e.frozen > 0 ? 0 : G.t, {
        angry: angry && e.frozen <= 0,
        moving,
        air: e.leap ? Math.sin((e.leap / 0.35) * Math.PI) : 0,
      });
      e.m.body.scale.setScalar(hit);
    } else {
      // Congelado fica parado no lugar, sem balançar.
      const pose = mobPose(e.type, e.frozen > 0 ? 0 : G.t, e.ph);
      e.m.body.position.y = pose.y;
      e.m.body.rotation.z = pose.rz;
      e.m.body.scale.set(pose.sx * hit, pose.sy * hit, pose.sx * hit);
    }
    if (d < e.r + 0.45 && !stunned && !e.blink) {
      if (G.inv <= 0) {
        hurt(e.d.dmg);
        if (e.d.clings) cling(3);
        if (s.thorns) damage(e, s.thorns * (1 + s.dmg), '#7ddc6f');
      }
    }
  }
  enemies = enemies.filter((e) => e.hp > 0);
  for (let i = 0; i < enemies.length; i++)
    for (let j = i + 1; j < enemies.length; j++) {
      const a = enemies[i],
        b = enemies[j],
        A = a.m.position,
        B = b.m.position,
        dx = B.x - A.x,
        dz = B.z - A.z,
        // Os menores não se amontoam em cima do chefe.
        m = (a.r + b.r) * (a.d.boss || b.d.boss ? 1.6 : 0.8),
        d2 = dx * dx + dz * dz;
      if (d2 < m * m && d2 > 1e-4) {
        const d = Math.sqrt(d2),
          push = ((m - d) * 0.25) / d;
        if (!a.d.boss) {
          A.x -= dx * push;
          A.z -= dz * push;
        }
        if (!b.d.boss) {
          B.x += dx * push;
          B.z += dz * push;
        }
      }
    }
  for (const b of bullets) {
    b.m.position.x += b.vx * dt;
    b.m.position.z += b.vz * dt;
    SHOTS[b.kind].turn(b.m, G.t, dt);
    b.life -= dt;
    if (Math.hypot(b.m.position.x - p.x, b.m.position.z - p.z) < 0.55) {
      hurt(b.dmg);
      b.life = 0;
    }
  }
  bullets = bullets.filter((b) => b.life > 0 || (scene.remove(b.m), false));

  petTick(dt, G.t);

  // coleta
  const reach = PICKUP * (1 + s.magnet);
  drops = drops.filter((d) => {
    const q = d.m.position,
      dx = p.x - q.x,
      dz = p.z - q.z,
      dist = Math.hypot(dx, dz);
    d.m.rotation.y += dt * 2;
    if (d.kind === 'herb') {
      d.m.position.y = 0.2 + Math.sin(G.t * 3 + d.m.position.x) * 0.09;
      // Gira devagar para a silhueta da planta aparecer de todos os lados.
      d.m.rotation.y = G.t * 0.9 + d.m.position.x;
    }
    if (dist < (d.kind === 'orb' ? reach : 1)) d.pull = 1;
    if (d.pull) {
      const v = Math.min(dist, (9 + d.pull) * dt);
      d.pull += dt * 25;
      q.x += (dx / (dist || 1)) * v;
      q.z += (dz / (dist || 1)) * v;
    }
    if (dist < 0.5) {
      scene.remove(d.m);
      collect(d);
      return false;
    }
    return true;
  });

  if (G.tut !== null) tutorialTick(dt);
  if (G.hp <= 0 && G.arena) {
    // Na arena ninguém morre de verdade.
    if (!G.arena.immortal) toast('Você caiu. Vida restaurada', 1800);
    G.hp = G.s.hp;
    G.inv = 2;
  }
  if (G.hp <= 0) {
    if (G.revived >= G.s.revive) return endRun(false);
    rise();
  }
  if (G.purify && !enemies.some((e) => e.hp > 0)) G.won = true;
  if (G.won) return endRun(true);
  if (G.pending > 0) openLevel();
}
/* ---------- desenho ---------- */
const V = new THREE.Vector3();
function draw(dt) {
  const t = performance.now() / 1000;
  if (player) {
    const p = player.position;
    G.shake = Math.max(0, G.shake - dt * 1.6);
    G.hurt -= dt;
    const k = save.shake ? G.shake * 0.35 : 0;
    // Na chegada do chefe a câmera vai até ele, chega mais perto e volta.
    let fx = p.x,
      fz = p.z,
      dist = view.camDist;
    if (G.intro) {
      const c = G.intro.k,
        go = Math.min(1, c * 6, (1 - c) * 6),
        q = G.introBoss.m.position,
        w = go * go * (3 - 2 * go);
      fx += (q.x - p.x) * w;
      fz += (q.z - p.z) * w;
      dist *= 1 - 0.22 * w;
    }
    camera.position.set(fx + rand(-k, k), dist * 0.79, fz + dist * 0.61 + rand(-k, k));
    camera.lookAt(fx, 0, fz + 0.4);
    $('vig').classList.toggle('hurt', state === 'play' && G.hurt > 0);
  } else if (stage) {
    // No computador a câmera chega mais perto e o mascote enche a metade esquerda.
    const big = deskView.matches,
      near = big ? 0.54 : 1,
      lookY = STAGE_Y + (big ? 0.75 : 0.15),
      half = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect,
      side = big ? 11.9 * near * half * 0.44 : camera.aspect > 1 ? 2.2 : 0;
    camera.position.set(side, lookY + 4.45 * near, 11 * near);
    camera.lookAt(side, lookY, 0);
    stage.m.rotation.y = Math.sin(t * 0.55) * 0.9;
    // De tempos em tempos ele se mexe, para mostrar o andar e o voo.
    const happy = t - (stage.cheer || -9) < 1.2;
    stage.m.position.y = STAGE_Y + 0.18 + (happy ? Math.abs(Math.sin(t * 9)) * 0.25 : 0);
    stage.m.scale.setScalar(1.55);
    stage.body.tick(t, happy || t % 7 > 4.6);
  } else {
    // Deitado, o menu fica à direita e a personagem vai para a esquerda.
    const side = camera.aspect > 1 ? 4.6 : 0;
    camera.position.set(side + Math.sin(t * 0.15) * 3, 7.5, 13);
    camera.lookAt(side, 1.3, 0);
    if (menuHero) {
      menuHero.show.tick(dt);
      pet?.body.tick(t, false);
      menuHero.body.rotation.y = Math.sin(t * 0.7) * 0.4 + menuHero.body.spin;
    }
  }
  drawHerd(enemies, looks.outline);
  renderer.render(scene, camera);
  beginMarks();
  if (state !== 'end' && state !== 'menu') drawMarks(dt);
  endMarks();
}
function drawMarks(dt) {
  const project = (x, y, z) => {
    V.set(x, y, z).project(camera);
    return [((V.x + 1) * view.W) / 2, ((1 - V.y) * view.H) / 2];
  };
  drawTexts(project, dt);
  if (!player) return;
  for (const e of enemies)
    if (e.elite && e.hp < e.max) {
      const [x, y] = project(e.m.position.x, 2.4, e.m.position.z);
      mark('life', x, y).style.setProperty('--hp', (100 * e.hp) / e.max + '%');
    }
  if (soul) {
    const [x, y] = project(soul.m.position.x, 2.3, soul.m.position.z);
    const want = HERBS[soul.want].n;
    let label = `Banho de ${want}: entre no círculo`;
    if (!G.herbs[soul.want]) label = `Falta ${want}`;
    else if (soul.progress > 0) label = `Banhando… ${Math.floor((100 * soul.progress) / RITUAL)}%`;
    mark('tag', x, y, label);
  }
  // setas para alma, cristal e chefe fora da tela
  const arrow = (q, color, label) => {
    const [x, y] = project(q.x, 0.8, q.z);
    if (x > 0 && x < view.W && y > 0 && y < view.H) return;
    const cx = Math.max(22, Math.min(view.W - 22, x)),
      cy = Math.max(110, Math.min(view.H - 110, y));
    mark('arrow', cx, cy, label).style.background = color;
  };
  if (soul) arrow(soul.m.position, '#ffe9a0', '?');
  if (place) arrow(place.m.position, place.color, place.candle ? '🕯' : '✚');
  if (G.boss) arrow(G.boss.m.position, '#ff4f86', '!');
  // Na purificação, setas apontam os espíritos que faltam.
  if (G.purify) for (const e of enemies) arrow(e.m.position, '#b9fff0', '✦');
  for (const d of drops) if (d.kind === 'crystal') arrow(d.m.position, CRYSTALS[d.id].c, '◆');
}
const slowFrames = createMonitor();
function goLite() {
  perf.lite = true;
  save.slow = true;
  persist();
  resize();
}
// Se o celular não der conta, liga o modo leve sozinho.
function watchSpeed(seconds) {
  if (perf.lite || save.quality !== 'auto' || document.hidden || !slowFrames(seconds)) return;
  goLite();
  toast('Modo leve ligado para o jogo ficar fluido', 2600);
}
// Se o navegador derrubar os gráficos, pausa e volta mais leve.
renderer.domElement.addEventListener('webglcontextlost', () => {
  pauseGame();
  if (save.quality === 'auto') goLite();
});
const reading = () => G.tut !== null && G.tutRead;
let prev = performance.now();
let playing = false;
function loop(now) {
  requestAnimationFrame(loop);
  // Alguns portais querem saber quando há partida rolando.
  if ((state === 'play') !== playing) {
    playing = !playing;
    window.arcanaPlay?.(playing);
  }
  const elapsed = (now - prev) / 1000,
    dt = Math.min(0.05, elapsed);
  prev = now;
  if (state === 'play') {
    watchSpeed(Math.min(1, elapsed));
    // A parada do golpe: o mundo espera um instante; faíscas e câmera continuam.
    if (G.stop > 0) G.stop -= dt;
    else if (!reading()) update(dt);
    if (state === 'play') hud();
  }
  const moving = state === 'menu' || (state === 'play' && !reading());
  if (moving) updateFx(dt);
  draw(moving ? dt : 0);
}

/* ---------- telas ---------- */
const G_pick = { ent: 'mare', random: false };
function screen(html, cls = '') {
  const s = $('screen');
  s.hidden = false;
  s.className = cls;
  s.innerHTML = html;
  s.scrollTop = 0;
  return s;
}
const on = (sel, fn) =>
  $('screen')
    .querySelectorAll(sel)
    .forEach(
      (b) =>
        (b.onclick = () => {
          beep(440, 0.05, 'triangle', 0.05);
          fn(b);
        }),
    );
function hideCtx() {
  for (const k in ctxBtns) {
    ctxBtns[k].remove();
    delete ctxBtns[k];
  }
  endStick();
  $('coach').hidden = true;
  $('vig').className = '';
  $('toast').style.opacity = 0;
}

function news() {
  save.seen = VERSION;
  persist();
  screen(`${head('Novidades')}
    ${NEWS.map(
      (n) =>
        `<section class="release"><h3>${n.title} <small>v${n.version}</small></h3><ul>${n.items.map((item) => `<li>${item}</li>`).join('')}</ul></section>`,
    ).join('')}`);
  on('[data-back]', menu);
}
const bell = pix('bell', 28);
function menu() {
  state = 'menu';
  clearRun();
  G = null;
  // O que mudou na partida sobe para a nuvem ao voltar ao menu.
  touch();
  hideCtx();
  playTrack('menu');
  $('hud').hidden = true;
  // Se os requisitos mudaram e a escolhida voltou a trancar, volta para a primeira.
  if (!unlocked(CHARS.find((c) => c.id === save.char))) save.char = CHARS[0].id;
  const ch = CHARS.find((c) => c.id === save.char);
  setNight(looks.night);
  menuHero = heroActor(ch);
  menuHero.show = createShow(menuHero.body, ch, glowMat);
  menuHero.add(menuHero.show);
  menuHero.scale.setScalar(1.5);
  // O mascote escolhido fica ao lado, no menu.
  setPet();
  if (pet) {
    pet.m.position.set(menuHero.position.x + 1.35, 0, menuHero.position.z + 1.9);
    pet.m.scale.setScalar(1.3);
    pet.m.rotation.y = -0.4;
  }
  screen(
    `<div class="topbar">
      <span class="coins">${save.coins} moedas</span>
      <div class="tools">
        <button class="bell flag" data-a="lang" aria-label="Idioma: ${LANGS[lang]}">${flag(lang)}</button>
        <button class="bell" data-a="news" aria-label="Novidades">${bell}${save.seen === VERSION ? '' : '<i></i>'}</button>
      </div>
    </div>
    <header class="title"><h1>Arcana <span>do Véu</span></h1></header><div class="spacer"></div>
    <button class="main" data-a="play">Atravessar o Véu</button>
    <button class="daily" data-a="daily">Desafio do dia${save.daily.day === dayOf() ? '' : '<i></i>'}</button>
    <button class="quiet" data-a="name">${save.name ? `Jogando como <b>${save.name}</b> · trocar` : 'Escrever meu nome'}</button>
    ${TESTING ? '<button class="quiet" data-a="arena">Arena de testes</button>' : ''}
    <nav>${[
      ['rank', 'Ranking'],
      ['altar', 'Altar'],
      ['pets', 'Mascotes'],
      ['book', 'Grimório'],
      ['gear', 'Ajustes'],
    ]
      .map(([a, label]) => tile(a, a, label, 36))
      .join('')}</nav>`,
    'menu',
  );
  if (readyGoals(save).length)
    $('screen')
      .querySelector('[data-a="book"]')
      .insertAdjacentHTML('beforeend', '<i class="dot"></i>');
  on('[data-a]', (b) => {
    const a = b.dataset.a;
    if (a === 'play') chooseDestination();
    if (a === 'daily') dailyScreen();
    if (a === 'arena') startArena();
    if (a === 'altar') altar();
    if (a === 'pets') petShop();
    if (a === 'rank') ranking(save.infinite ? INFINITE : boardOfMap(save.map));
    if (a === 'name') askName(menu);
    if (a === 'news') news();
    if (a === 'lang') pickLanguage();
    if (a === 'book') book();
    if (a === 'gear') settings();
  });
  // Uma vez só, para quem já jogou e ainda não entrou.
  if (cloudOn() && !signedIn() && !save.cloudTip && save.kills > 0) cloudTip();
}
function cloudTip() {
  $('screen').insertAdjacentHTML(
    'beforeend',
    `<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="Guarde seu progresso"><h3>Guarde seu progresso</h3><p>Entre com o Google e mantenha seu save salvo em qualquer aparelho.</p><button class="main" data-tip="yes">Entrar com Google</button><button class="quiet" data-tip="no">Agora não</button></div></div>`,
  );
  on('[data-tip]', (b) => {
    save.cloudTip = true;
    persist();
    if (b.dataset.tip === 'yes') return accountScreen();
    $('screen').querySelector('.modal').remove();
  });
}
const OMEN_NAMES = ['A favor', 'Contra', 'A virada'];
const dailyRows = (rows) =>
  rows.length
    ? `<ol class="board">${rows
        .map(
          (s, i) =>
            `<li class="place${i + 1}"><b>${i + 1}º</b><span>${s.name}${seal(s)}<small>${s.won ? 'venceu' : 'caiu'} · ${s.kills} espíritos</small></span><em>${clock(s.time)}</em></li>`,
        )
        .join('')}</ol>`
    : '<p>Ninguém jogou o desafio de hoje ainda.</p>';
function dailyScreen() {
  const daily = dailyFor(),
    ch = CHARS.find((c) => c.id === daily.char),
    ent = ENTITIES.find((e) => e.id === daily.ent),
    best = save.daily.day === daily.day ? save.daily.best : null;
  const omens = daily.omens
    .map(
      (o, i) =>
        `<li class="omen${i}"><img src="${cardArt(o.card)}" alt=""><span><small>${OMEN_NAMES[i]}</small><b>${CARDS[o.card].n}</b>${o.d}</span></li>`,
    )
    .join('');
  screen(
    `${head('Desafio do dia')}
    <p>O mesmo desafio para todo mundo, até a meia-noite. Altar e mascotes ficam de fora.</p>
    <ul class="omens">${omens}</ul>
    <div class="pick reading-of-day"><img src="${portrait(ch.id)}" alt=""><span><b>${ch.n} · ${ch.role}</b><small>${ent.n} · ${MAPS[daily.map - 1].name}</small></span></div>
    <button class="main" data-a="go">Aceitar o desafio</button>
    <p>${best ? `Seu melhor hoje: ${clock(best.time)}, ${best.won ? 'venceu' : 'caiu'}` : 'Jogue quantas vezes quiser: vale o melhor resultado.'}</p>
    <h3>Ranking de hoje</h3>
    <p id="scope">${apiUrl() ? 'Buscando o ranking geral…' : 'Só deste aparelho.'}</p>
    <div id="rows" data-shown="daily">${dailyRows(best && save.name ? [{ name: save.name, ...best }] : [])}</div>`,
    'daily',
  );
  if (save.daily.shown !== daily.day) {
    save.daily.shown = daily.day;
    persist();
    deal([
      ...daily.omens.map((o, i) => ({
        label: OMEN_NAMES[i],
        name: CARDS[o.card].n,
        img: cardArt(o.card),
      })),
      { label: 'Cartomante', name: ch.n, img: portrait(ch.id), hero: true },
    ]);
  }
  on('[data-a]', () => playDaily());
  on('[data-back]', menu);
  if (!apiUrl()) return;
  const stillHere = () => $('rows')?.dataset.shown === 'daily';
  fetchDaily(daily.day).then(
    (rows) => {
      if (!stillHere()) return;
      $('scope').textContent = 'Ranking geral.';
      $('rows').innerHTML = dailyRows(rows);
    },
    () => {
      if (stillHere()) $('scope').textContent = 'Sem conexão: mostrando só este aparelho.';
    },
  );
}
// Uma linha só, mesmo com várias metas prontas.
function goalNote(ready) {
  if (!ready.length) return '';
  const what =
    ready.length === 1
      ? `Meta cumprida: <b>${ready[0].n}</b>. Receba no Grimório.`
      : `${ready.length} metas cumpridas. Receba no Grimório.`;
  return `<p class="goaldone">${what}</p>`;
}
function playDaily() {
  const daily = dailyFor();
  if (save.daily.day !== daily.day) {
    save.daily = { ...save.daily, day: daily.day, best: null, days: save.daily.days + 1 };
    persist();
  }
  startRun(daily);
}
// Janela por cima do menu, com os três idiomas.
function pickLanguage() {
  const options = Object.entries(LANGS)
    .map(
      ([code, name]) =>
        `<button data-lang="${code}" aria-pressed="${code === lang}" lang="${code}">${flag(code)}<span>${name}</span></button>`,
    )
    .join('');
  $('screen').insertAdjacentHTML(
    'beforeend',
    `<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-label="Idioma"><h3>Idioma</h3>${options}<button class="quiet" data-close>Fechar</button></div></div>`,
  );
  const modal = $('screen').querySelector('.modal');
  const close = () => modal.remove();
  modal.onclick = (e) => e.target === modal && close();
  on('[data-close]', close);
  on('[data-lang]', (b) => (b.dataset.lang === lang ? close() : setLang(b.dataset.lang)));
}
function chooseDestination() {
  screen(`${head('Para onde vamos?')}${destinationList(save)}`, 'destinations');
  on('[data-map]', (b) => {
    const { map } = b.dataset;
    save.infinite = map === 'inf';
    if (!save.infinite) save.map = Number(map);
    persist();
    chooseChar();
  });
  on('[data-back]', menu);
}
const nameField = () =>
  `<input id="name" maxlength="12" value="${save.name}" placeholder="Seu nome" aria-label="Seu nome" autocomplete="off">`;
function saveName() {
  save.name = cleanName($('name').value);
  persist();
  return save.name;
}
function askName(back) {
  screen(
    `${head('Como te chamam?')}<p>É o nome que aparece no ranking.${apiUrl() ? ' O ranking é público: prefira um apelido.' : ''}</p>${nameField()}
    <button class="main" data-a="ok">Guardar nome</button>`,
    'ask',
  );
  on('[data-a]', () => saveName() && back());
  on('[data-back]', () => back());
}
const boardName = (board) => (board === INFINITE ? 'Infinito' : MAPS[board - 6].name);
const seal = (s) =>
  s.g ? ' <i class="gseal" role="img" aria-label="Entrou com Google">G</i>' : '';
const rankRows = (scores, board) => {
  const rows = boardOf(scores, board)
    .map(
      (s, i) =>
        `<li class="place${i + 1}"><b>${i + 1}º</b><span>${s.name}${seal(s)}<small>${s.won ? 'venceu' : board === INFINITE ? 'resistiu' : 'caiu'} · ${s.kills} espíritos</small></span><em>${clock(s.time)}</em></li>`,
    )
    .join('');
  return rows
    ? `<ol class="board">${rows}</ol>`
    : '<p>Ninguém por aqui ainda. Seja a primeira pessoa!</p>';
};
const championRows = (scores) => {
  const rows = champions(scores)
    .map(
      (s) =>
        `<li><b>1º</b><span>${s.name}${seal(s)}<small>${s.board > 0 && s.board < boardOfMap(1) ? `Noite ${s.board}` : boardName(s.board)}</small></span><em>${clock(s.time)}</em></li>`,
    )
    .join('');
  return rows ? `<h3>Campeões da v${PREVIOUS}</h3><ul class="board">${rows}</ul>` : '';
};
function ranking(board) {
  const tabs = MAPS.map((_, i) => boardOfMap(i + 1)).concat(INFINITE);
  screen(`${head('Ranking')}
    <div class="tabs">${tabs.map((t) => `<button data-board="${t}" aria-pressed="${t === board}">${boardName(t)}</button>`).join('')}</div>
    <p>${board === INFINITE ? 'Quem resiste mais tempo fica na frente.' : 'Quem vence mais rápido fica na frente.'}</p>
    <p id="scope">${apiUrl() ? 'Buscando o ranking geral…' : 'Só deste aparelho.'}</p>
    <div id="rows" data-shown="${board}">${rankRows(save.scores, board)}</div>
    <div id="champions">${championRows(save.scores)}</div>
    <p>${save.wins} vitórias</p>`);
  on('[data-board]', (b) => ranking(Number(b.dataset.board)));
  on('[data-back]', menu);
  if (!apiUrl()) return;
  // A resposta pode chegar depois de a pessoa trocar de aba ou sair da tela.
  const stillHere = () => $('rows')?.dataset.shown === String(board);
  fetchScores().then(
    (scores) => {
      if (!stillHere()) return;
      $('scope').textContent = 'Ranking geral.';
      $('rows').innerHTML = rankRows(scores, board);
      $('champions').innerHTML = championRows(scores);
    },
    () => {
      if (stillHere()) $('scope').textContent = 'Sem conexão: mostrando só este aparelho.';
    },
  );
}
const volume = (key, label, value) =>
  `<label class="volume"><span>${label}</span><input type="range" min="0" max="200" step="10" value="${value}" data-vol="${key}"><output>${value}%</output></label>`;
function bindVolume() {
  for (const input of $('screen').querySelectorAll('[data-vol]')) {
    input.oninput = () => {
      save[input.dataset.vol] = Number(input.value);
      input.nextElementSibling.textContent = `${input.value}%`;
      refreshMusic();
    };
    // Só grava quando o dedo solta, para não salvar a cada passo.
    input.onchange = () => {
      persist();
      if (input.dataset.vol === 'sfxVol') beep(660, 0.12, 'triangle', 0.06);
    };
  }
}
const QUALITY = { auto: 'automático', alta: 'bonito', leve: 'leve' };
function settings(message = '') {
  screen(
    `${head('Ajustes')}
    <section class="group"><h4>Som</h4>
    ${toggle('music', 'music', 'Música', save.music)}
    ${toggle('mute', 'sound', 'Efeitos sonoros', !save.mute)}
    ${volume('musicVol', 'Volume da música', save.musicVol)}
    ${volume('sfxVol', 'Volume dos efeitos', save.sfxVol)}
    </section>
    <section class="group"><h4>Imagem</h4>
    <button class="row" data-a="quality">${pix('gem', 30)}<span>Gráficos</span><b class="val">${QUALITY[save.quality]}</b></button>
    ${toggle('shake', 'shake', 'Tremor de tela', save.shake)}
    ${toggle('buzz', 'phone', 'Vibração', save.buzz)}
    ${toggle('calm', 'web', 'Modo aracnofobia', save.calm)}
    ${toggle('lore', 'scroll', 'Explicar as cartas dos chefes', !save.loreOff)}
    </section>
    <section class="group"><h4>Ajuda e jogo salvo</h4>
    ${cloudOn() ? `<button class="row" data-a="account">${pix('seal', 30)}<span>Conta Google</span><b class="val">${signedIn() ? 'Conectada' : 'Entrar'}</b></button>` : ''}
    <div class="quad">${tile('howto', 'scroll', 'Como jogar')}${tile('tutorial', 'redo', 'Rever tutorial')}${tile('code', 'seal', 'Código de save')}${tile('credits', 'heart', 'Créditos')}</div></section>
    <p aria-live="polite">${message}</p>`,
    'settings',
  );
  bindVolume();
  on('[data-a]', (b) => {
    const a = b.dataset.a;
    if (a === 'music' || a === 'mute') {
      save[a] = !save[a];
      persist();
      refreshMusic();
      settings();
    }
    if (a === 'shake' || a === 'buzz') {
      save[a] = !save[a];
      persist();
      if (a === 'buzz' && save.buzz) impact({}, 'level');
      settings();
    }
    if (a === 'lore') {
      save.loreOff = !save.loreOff;
      // Ligar de novo faz as cartas já vistas voltarem.
      if (!save.loreOff) save.lore = [];
      persist();
      return settings();
    }
    if (a === 'calm') {
      save.calm = !save.calm;
      persist();
      settings();
    }
    if (a === 'quality') {
      const order = Object.keys(QUALITY);
      save.quality = order[(order.indexOf(save.quality) + 1) % order.length];
      save.slow = false;
      persist();
      perf.lite = decideLite(save.quality, navigator.deviceMemory || 8, false);
      resize();
      settings(perf.lite ? 'Modo leve ligado.' : 'Gráficos completos.');
    }
    if (a === 'tutorial') {
      save.tutorial = false;
      persist();
      settings('O tutorial volta na próxima partida.');
    }
    if (a === 'howto') page('Como jogar', HOW_TO, settings);
    if (a === 'credits') page('Créditos', CREDITS, settings);
    if (a === 'code') saveCode();
    if (a === 'account') accountScreen();
  });
  on('[data-back]', menu);
}
const PRIVACY = '<p><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a></p>';
function accountScreen(message = '') {
  const inside = signedIn();
  const body = inside
    ? `<p>Seu progresso vai para a nuvem sozinho. Entre com a mesma conta em outro aparelho para continuar de onde parou.</p>
      <button class="main" data-a="now">Sincronizar agora</button><button data-a="out">Sair da conta</button>
      <button class="quiet" data-a="erase">Apagar meus dados da nuvem</button>`
    : inApp()
      ? '<p>O Google não deixa entrar por dentro deste aplicativo. Abra o jogo no Chrome ou no Safari e entre por lá.</p>'
      : `<p>Entre para guardar o progresso na nuvem e continuar em qualquer aparelho. É opcional.</p>
        <div id="google"></div>`;
  screen(`${head('Conta Google')}${body}<p id="msg" aria-live="polite">${message}</p>${PRIVACY}`);
  on('[data-back]', () => settings());
  on('[data-a]', (b) => {
    const a = b.dataset.a;
    if (a === 'now') sync();
    if (a === 'out') {
      signOut();
      accountScreen('Você saiu. O progresso continua neste aparelho.');
    }
    if (a === 'erase') {
      // Dois toques: apagar não tem volta.
      if (b.dataset.sure)
        return erase().then(
          () => accountScreen('Dados da nuvem apagados.'),
          () => accountScreen('Não deu para apagar. Tente de novo.'),
        );
      b.dataset.sure = '1';
      b.textContent = 'Toque de novo para apagar';
    }
  });
  if (inside || inApp()) return;
  const fail = () => {
    if ($('msg')) $('msg').textContent = 'Não deu para entrar. Confira a internet e tente de novo.';
  };
  googleButton($('google'), (credential) => {
    if ($('msg')) $('msg').textContent = 'Entrando…';
    signIn(credential).then(() => $('msg') && accountScreen(), fail);
  }).catch(fail);
}
// Primeira vez com progresso dos dois lados: quem joga escolhe as moedas e as compras.
function askSide(local, cloud) {
  const line = (s) =>
    `<small>${s.coins} moedas · ${s.wins} vitórias · ${s.kills} espíritos</small>`;
  return new Promise((resolve) => {
    screen(`<div class="spacer"></div><h2>Dois progressos</h2>
      <p>Este aparelho e a nuvem têm moedas e compras diferentes. Escolha quais manter. Desbloqueios e recordes dos dois são somados.</p>
      <button class="pick" data-side="local"><span><b>Deste aparelho</b>${line(local)}</span></button>
      <button class="pick" data-side="cloud"><span><b>Da nuvem</b>${line(cloud)}</span></button>`);
    on('[data-side]', (b) => resolve(b.dataset.side));
  });
}
function page(title, body, back) {
  screen(`${head(title)}${body}`);
  on('[data-back]', () => back());
}
function saveCode() {
  screen(`${head('Código de save')}<p>O progresso fica salvo neste navegador. Para levar a outro aparelho, copie o código e cole lá.</p>
    <textarea id="code" rows="6" aria-label="Código de save" spellcheck="false">${exportCode(save)}</textarea>
    <button class="main" data-a="copy">Copiar meu código</button><button data-a="load">Carregar o código colado</button>
    <p id="msg" aria-live="polite"></p>`);
  on('[data-a]', async (b) => {
    const box = $('code'),
      msg = $('msg');
    if (b.dataset.a === 'copy') {
      box.value = exportCode(save);
      box.select();
      try {
        await navigator.clipboard.writeText(box.value);
        msg.textContent = 'Código copiado.';
      } catch {
        msg.textContent = 'Selecione o texto e copie manualmente.';
      }
      return;
    }
    const loaded = importCode(box.value);
    if (!loaded) {
      msg.textContent = 'Código inválido. Confira se copiou tudo.';
      return;
    }
    save = loaded;
    persist();
    msg.textContent = 'Progresso carregado!';
  });
  on('[data-back]', () => settings());
}
// Um palco só: a cartomante escolhida em destaque, as outras em quadradinhos, os visuais dela
// e um botão para seguir. `look` é uma skin trancada que a pessoa está só espiando.
function chooseChar(picked = save.char, look = null) {
  const c = CHARS.find((x) => x.id === picked) ?? CHARS[0],
    ok = unlocked(c),
    skins = [{ id: '', n: 'Original' }, ...SKINS],
    shown = look ?? worn(c.id),
    skin = SKINS.find((s) => s.id === shown),
    shut = (s) => s.id && !TESTING && !skinOpen(s, save, c.id);
  const roster = CHARS.map(
    (x) =>
      `<button data-id="${x.id}" class="${unlocked(x) ? '' : 'locked'}" aria-pressed="${x === c}" aria-label="${x.n}"><img src="${portrait(x.id)}" alt=""></button>`,
  ).join('');
  const looks = skins
    .map(
      (s) =>
        `<button data-skin="${s.id}" class="${shut(s) ? 'locked' : ''}" aria-pressed="${s.id === shown}" aria-label="${s.n}"><img src="${PORTRAIT[skinKey(c.id, s.id)]}" alt=""></button>`,
    )
    .join('');
  const note =
    skin && shut(skin)
      ? `<b>${skin.n}</b> ${skinTask(skin, c.n)} (${skinProgress(skin, save, c.id)}/${skin.target})`
      : `<b>${skin?.n ?? 'Original'}</b>`;
  // A arma num bloco, o jeito da cartomante em outro: um assunto de cada vez.
  const about = ok
    ? `<p class="weapon-info"><b>${WEAPONS[c.weapon].n}</b><span>${WEAPONS[c.weapon].d}</span></p><p class="trait">${c.d}</p>`
    : `<p class="shut">Bloqueada: ${c.need[2]} (${Math.min(save[c.need[0]], c.need[1])}/${c.need[1]})</p>`;
  const top = $('screen').classList.contains('cast') ? $('screen').scrollTop : 0;
  screen(
    `${head('Quem vai ler as cartas?')}
    <div class="stage ${ok ? '' : 'locked'}"><img src="${PORTRAIT[skinKey(c.id, ok ? shown : '')]}" alt=""><h3>${c.n} · ${c.role}</h3>${about}</div>
    <div class="roster"><h4>Cartomantes</h4>${roster}</div>
    ${ok ? `<div class="wardrobe"><h4>Visuais</h4>${looks}<p>${note}</p></div>` : ''}
    <button class="main" data-a="go" ${ok ? '' : 'disabled'}>Jogar</button>`,
    'cast',
  );
  $('screen').scrollTop = top;
  on('[data-id]', (b) => chooseChar(b.dataset.id));
  on('[data-skin]', (b) => {
    const id = b.dataset.skin,
      next = SKINS.find((s) => s.id === id);
    if (next && shut(next)) return chooseChar(c.id, id);
    save.skin[c.id] = id;
    persist();
    chooseChar(c.id);
  });
  on('[data-a]', () => {
    save.char = c.id;
    persist();
    chooseEnt();
  });
  on('[data-back]', chooseDestination);
}
function chooseEnt() {
  screen(
    head('De quem você é filha ou filho?') +
      `<button class="pick arc" data-id="random">${guia(['#4fc3ff', '#ff7a3d', '#e5483f', '#7ddc6f'], 46)}<span><b>Deixar o destino revelar</b><small>Sorteia o orixá e rende +25% de moedas</small></span></button>` +
      ENTITIES.map((e) => {
        const ok = unlocked(e);
        const text = ok
          ? e.d
          : `Bloqueada: ${e.need[2]} (${Math.min(save[e.need[0]], e.need[1])}/${e.need[1]})`;
        return `<button class="pick" data-id="${e.id}" ${ok ? '' : 'disabled'}>${guia([ok ? e.c : '#4a4470', ok ? '#f6ecd2' : '#5d5678'], 46)}<span><b>${e.n}</b><small>${text}</small></span></button>`;
      }).join(''),
  );
  on('[data-id]', (b) => {
    const r = b.dataset.id === 'random';
    G_pick.random = r;
    G_pick.ent = r ? pickOne(ENTITIES.filter(unlocked)).id : b.dataset.id;
    startRun();
    window.arcanaAd?.('start', 'start-game');
  });
  on('[data-back]', () => chooseChar());
}
const ALTAR_ICON = { vigor: 'heart', poder: 'eye', sorte: 'dice', ima: 'magnet' };
function altar() {
  screen(
    head('Altar', coins(save.coins)) +
      `<p>Melhorias permanentes.</p>` +
      ALTAR.map((a) => {
        const l = save.altar[a.id] || 0,
          cost = a.cost * (l + 1),
          full = l >= a.max;
        const pips = Array.from(
          { length: a.max },
          (_, i) => `<i${i < l ? ' class="on"' : ''}></i>`,
        );
        return `<button class="pick upgrade" data-id="${a.id}" ${full || save.coins < cost ? 'disabled' : ''}><span class="badge">${pix(ALTAR_ICON[a.id], 36)}</span><span><b>${a.n}</b><small>${a.d}</small><span class="pips" aria-label="${l}/${a.max}">${pips.join('')}</span></span><em class="${full ? 'done' : ''}">${full ? 'completo' : cost + ' moedas'}</em></button>`;
      }).join(''),
  );
  on('[data-id]', (b) => {
    const a = ALTAR.find((x) => x.id === b.dataset.id),
      l = save.altar[a.id] || 0,
      cost = a.cost * (l + 1);
    if (save.coins >= cost && l < a.max) {
      save.coins -= cost;
      save.altar[a.id] = l + 1;
      persist();
      chord([523, 784]);
      altar();
    }
  });
  on('[data-back]', menu);
}
// A vitrine: o mascote escolhido em 3D, os quatro embaixo.
let stage = null;
// A vitrine fica bem acima do mapa, para nada do cenário passar na frente.
const STAGE_Y = 40;
const deskView = matchMedia(
  '(orientation: landscape) and (min-width: 900px) and (min-height: 561px)',
);
function setStage(id) {
  clearStage();
  const m = new THREE.Group(),
    body = createPetModel(id, vmat, glowMat),
    base = M(geo('pet-base', () => MODEL.pedestal()));
  m.add(body);
  setOutline(body, looks.outline);
  m.position.set(0, STAGE_Y, 0);
  base.position.set(0, STAGE_Y, 0);
  scene.add(m, base);
  stage = { id, m, body, base };
  if (menuHero) menuHero.visible = false;
  if (pet) pet.m.visible = false;
}
function clearStage() {
  if (!stage) return;
  scene.remove(stage.m, stage.base);
  stage = null;
  if (menuHero) menuHero.visible = true;
  if (pet) pet.m.visible = true;
}
function petShop(id = save.pet || PETS[0].id) {
  const p = petById(id),
    level = save.pets[id] || 0,
    price = petPrice(p, level),
    on_ = save.pet === id;
  const pips = [0, 1, 2].map((i) => `<i${i < level ? ' class="on"' : ''}></i>`).join('');
  const now = level ? `<small>${p.text(p.power[level - 1])}</small>` : `<small>${p.d}</small>`;
  const next =
    price === null
      ? ''
      : `<small class="next"><b>${level ? 'Próximo nível' : 'Ao desbloquear'}</b><span>${p.text(p.power[level])}</span></small>`;
  const use = level
    ? `<button class="${on_ ? '' : 'main'}" data-use="${id}">${on_ ? 'Com você · tirar' : 'Levar comigo'}</button>`
    : '';
  const buy =
    price === null
      ? '<button disabled>Nível máximo</button>'
      : `<button class="${level ? '' : 'main'}" data-buy="${id}" ${save.coins < price ? 'disabled' : ''}>${level ? `Nível ${level + 1}` : 'Desbloquear'} · ${price} moedas</button>`;
  const row = PETS.map((q) => {
    const lv = save.pets[q.id] || 0;
    return `<button data-pet="${q.id}" class="${lv ? '' : 'locked'}" aria-pressed="${q.id === id}" aria-label="${q.n}">
      <img src="${PET_PORTRAIT[q.id]}" alt="">${lv ? '' : pix('lock', 20)}${save.pet === q.id ? '<em>✦</em>' : ''}<span>${lv ? `Nível ${lv}` : `${q.cost} moedas`}</span></button>`;
  }).join('');
  if (stage?.id !== id) setStage(id);
  screen(
    `${head('Mascotes', coins(save.coins))}
    <div class="spacer"></div>
    <section class="petcard"><h3>${p.n}</h3><div class="pips">${pips}</div>${now}${next}</section>
    <div class="petrow">${row}</div>
    <div class="petacts">${use}${buy}</div>`,
    'pets',
  );
  const redraw = () => {
    persist();
    setPet();
    if (pet) pet.m.visible = false;
    petShop(id);
  };
  on('[data-pet]', (b) => petShop(b.dataset.pet));
  on('[data-buy]', () => {
    if (price === null || save.coins < price) return;
    save.coins -= price;
    save.pets[id] = level + 1;
    if (!level) save.pet = id;
    chord([523, 784]);
    stage.cheer = performance.now() / 1000;
    redraw();
  });
  on('[data-use]', () => {
    save.pet = on_ ? '' : id;
    redraw();
  });
  on('[data-back]', () => {
    clearStage();
    menu();
  });
}
function book(tab = readyGoals(save).length ? 'metas' : 'combos') {
  const pages = { ...PAGES, metas: ['Metas', () => goalList(save)] };
  const tabs = Object.entries(pages)
    .map(
      ([id, [label]]) => `<button data-tab="${id}" aria-pressed="${id === tab}">${label}</button>`,
    )
    .join('');
  screen(`${head('Grimório')}<div class="tabs">${tabs}</div>${pages[tab][1](save.combos)}`);
  on('[data-tab]', (b) => book(b.dataset.tab));
  on('[data-goal]', (b) => {
    const at = $('screen').scrollTop;
    if (!claim(save, b.dataset.goal)) return;
    persist();
    chord([659, 880, 1047]);
    book('metas');
    $('screen').scrollTop = at;
  });
  on('[data-back]', menu);
}
function askSpiders(then) {
  state = 'ask';
  stick.x = stick.y = 0;
  hideCtx();
  screen(
    `<h2>Aranhas à frente</h2><p>A próxima batalha tem aranhas que andam como as de verdade. Você tem aracnofobia?</p>
    <button class="main" data-calm="yes">Tenho, deixar as aranhas simples</button>
    <button data-calm="no">Não tenho</button>
    <p>Dá para mudar depois em Ajustes.</p>`,
  );
  on('[data-calm]', (b) => {
    save.calm = b.dataset.calm === 'yes';
    persist();
    resume();
    then?.();
  });
}
function resume() {
  state = 'play';
  $('screen').hidden = true;
  $('coach').hidden = G.tut === null;
  G.inv = Math.max(G.inv, 0.6);
}
function takeCard(id) {
  G.cards[id] = (G.cards[id] || 0) + 1;
  for (const c of rules.newCombos(G.cards, G.combos)) {
    G.combos.push(c);
    if (!G.arena && !save.combos.includes(c.n)) save.combos.push(c.n);
    persist();
    comboBanner(
      c.n,
      c.need.map((x) => ({ n: CARDS[x].n, img: cardArt(x) })),
    );
    ring('#ffe38a', player.position.x, player.position.z, 0.5, 6, 0.7, 0.9);
    burst(player.position.x, 1.2, player.position.z, '#ffd257', 26, 5);
    noise(0.4, 0.12, 700);
    chord([392, 523, 659, 784, 1047, 1319], 0.45);
  }
  if (id === 'imperatriz') heal(30);
  if (id === 'temperanca') G.ward++;
  if (id === 'sacerdotisa') G.rerolls++;
  refresh();
}
function openLevel() {
  const soulPick = G.soulPicks > 0;
  // No desafio do dia o sorteio segue a data: mesmas escolhas, mesmas cartas.
  const random = G.daily ? seeded(`${G.daily.day}:${G.draws++}`) : Math.random;
  const choices = rules.drawArcana(G.cards, random, soulPick, G.slots);
  const done = () => {
    if (soulPick) G.soulPicks--;
    G.pending--;
    G.pending > 0 ? openLevel() : resume();
  };
  // Sem carta para escolher, a partida segue: parar aqui soltaria o direcional.
  if (!choices.length) {
    G.coins += 5;
    if (soulPick) G.soulPicks--;
    G.pending--;
    chord([440, 554, 659], 0.2);
    toast('Todos os arcanos no máximo: +5 moedas');
    if (G.pending > 0) openLevel();
    else if (state === 'level') resume();
    return;
  }
  state = 'level';
  hideCtx();
  chord([440, 554, 659], 0.2);
  screen(
    `<h2>${soulPick ? 'Carta da alma' : 'Escolha um arcano'}</h2><p>Nível ${G.lvl} · arcanos ${Object.keys(G.cards).length}/${G.slots} · toque numa carta para ler</p>
    <div class="fan">${choices
      .map(
        (id) =>
          `<button class="tarot" data-id="${id}" aria-label="${CARDS[id].n}"><img src="${cardArt(id)}" alt=""><span>${CARDS[id].n}</span></button>`,
      )
      .join('')}</div>
    <div class="reading" aria-live="polite"></div>
    <button class="main" data-accept>Aceitar destino</button>
    <button data-reroll ${G.rerolls ? '' : 'disabled'}>Embaralhar (${G.rerolls})</button>`,
    'arcana',
  );
  let chosen;
  const select = (id) => {
    chosen = id;
    const c = CARDS[id],
      l = G.cards[id] || 0;
    for (const card of $('screen').querySelectorAll('.tarot'))
      card.setAttribute('aria-pressed', String(card.dataset.id === id));
    $('screen').querySelector('.reading').innerHTML =
      `<h3>${c.n}</h3><small class="meaning">No tarô: ${c.tarot}</small><em>${l ? (l >= c.max ? `nível bônus da alma: ${l} → ${l + 1}` : `nível ${l} → ${l + 1} (máximo ${c.max})`) : 'arcano novo'}</em><p>${cardText(id, G.ch.weapon)}</p>
      <ul>${levelChanges(id, l, G.ch.weapon)
        .map((x) => `<li>${x.label}<b>${x.from ? `${x.from} → ` : ''}${x.to}</b></li>`)
        .join('')}</ul>${comboHint(G.cards, id, G.slots)}`;
  };
  select(choices[Math.min(1, choices.length - 1)]);
  // Evita escolher sem querer com o dedo que ainda estava andando.
  const shownAt = performance.now(),
    ready = () => performance.now() - shownAt > 350;
  on('[data-id]', (b) => select(b.dataset.id));
  on('[data-accept]', () => {
    if (!ready()) return;
    takeCard(chosen);
    done();
  });
  on('[data-reroll]', () => {
    if (ready() && G.rerolls > 0) {
      G.rerolls--;
      openLevel();
    }
  });
}
function bathPreview(bath) {
  const { now, during } = bathEffects(bath),
    time = Math.round(BATH_TIME * (1 + G.s.bathTime));
  const list = (title, items) =>
    items.length ? `<h4>${title}</h4><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>` : '';
  return `<div class="preview"><b>${bath.n}</b>${list('Na hora', now)}${list(`Por ${time} segundos`, during)}
    <small>Depois, ${BATH_REST} s até o próximo banho</small></div>`;
}
// A partida fica parada enquanto o caldeirão está aberto: só 'play' avança o tempo.
function openBath() {
  state = 'bath';
  hideCtx();
  let sel = [],
    short = null;
  const render = () => {
    const at = $('screen').scrollTop;
    const preview = sel.length === 2 ? bathPreview(rules.bathFor(...sel)) : '';
    screen(bathScreen(G.herbs, sel, preview, short), 'bath');
    $('screen').scrollTop = at;
    const change = (next) => {
      sel = next;
      short = null;
      render();
    };
    on('[data-h]', (b) => {
      const herb = b.dataset.h,
        next = addHerb(sel, herb, G.herbs[herb]);
      if (next !== sel) return change(next);
      short = herb;
      render();
    });
    on('[data-out]', (b) => change(sel.filter((_, i) => i !== Number(b.dataset.out))));
    on('[data-go]', () => {
      if (sel.length === 2) {
        resume();
        takeBath(...sel);
      }
    });
    on('[data-back]', resume);
  };
  $('screen').scrollTop = 0;
  render();
}
function pauseGame() {
  if (state !== 'play') return;
  state = 'pause';
  hideCtx();
  screen(
    `<div class="spacer"></div><div class="pmain"><h2>Pausa</h2><p>${G.ch.n} · ${G.ent.n}<br>${WEAPONS[G.ch.weapon].n}</p>
   <p>${
     Object.entries(G.cards)
       .map(([k, l]) => `${CARDS[k].n} ${l}`)
       .join(' · ') || 'Nenhum arcano ainda'
   }</p>
   ${G.combos.length ? `<p>Combos: ${G.combos.map((c) => c.n).join(', ')}</p>` : ''}
   <button class="main" data-a="go">Continuar</button>
   <section class="group"><h4>Som</h4>${volume('musicVol', 'Música', save.musicVol)}${volume('sfxVol', 'Efeitos sonoros', save.sfxVol)}</section>
   ${toggle('outline', 'gem', 'Contorno', looks.outline)}
   ${toggle('night', 'altar', 'Luz da noite', looks.night)}
   <button data-a="quit">${G.arena ? 'Sair da arena' : 'Encerrar partida'}</button></div>
   <section class="group stats"><h4>Atributos</h4><dl>${sheet(G.s, G.ch.weapon, {
     hp: G.hp,
     healing: G.omen.heal * pressure().healing,
     locale: lang === 'pt' ? 'pt-BR' : lang,
   })
     .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
     .join('')}</dl></section><div class="spacer"></div>`,
    'pause',
  );
  on('[data-a]', (b) => {
    const a = b.dataset.a;
    if (a === 'go') return resume();
    if (a === 'quit') return G.arena ? leaveArena() : endRun(false);
    save[a] = !looks[a];
    persist();
    applyLooks();
    state = 'play';
    pauseGame();
  });
  bindVolume();
}
const unlockCard = (x) => {
  const art = PORTRAIT[x.id]
    ? `<img src="${PORTRAIT[x.id]}" alt="">`
    : `<span class="gem" style="background:${x.c}"></span>`;
  const label = PORTRAIT[x.id] ? 'Personagem liberada' : 'Nova bênção';
  return `<div class="pick">${art}<span><b>${label}: ${x.n}</b><small>${x.d}</small></span></div>`;
};
const skinCard = (key) => {
  const [char, id] = key.split('~');
  const ch = CHARS.find((c) => c.id === char);
  return `<div class="pick"><img src="${PORTRAIT[key]}" alt=""><span><b>Skin nova: ${SKINS.find((s) => s.id === id).n}</b><small>${ch.n}</small></span></div>`;
};
const aimCard = (a) =>
  `<div class="aim"><small>${a.near ? 'Faltou pouco' : 'Próximo objetivo'}</small><b>${a.name}</b><span>${a.task}</span>
   <span class="bar"><i style="width:${Math.round((100 * a.got) / a.target)}%"></i></span><em>${a.left}</em></div>`;
function endRun(won) {
  if (state === 'end') return;
  state = 'end';
  clearCombo();
  // Aconteça o que acontecer, a partida tem que terminar numa tela com saída.
  try {
    showEnd(won);
  } catch (error) {
    report(error);
    $('hud').hidden = true;
    screen(`<div class="spacer"></div><h2>Fim de partida</h2>
      <button class="main" data-a="menu">Menu</button><div class="spacer"></div>`);
    on('[data-a]', menu);
  }
}
// O que vai para o histórico: a build e até onde ela chegou.
const summary = (won) => ({
  v: VERSION,
  name: save.name,
  curve: G.curve,
  bathLog: G.bathLog.slice(0, 60),
  won,
  map: G.inf ? 0 : G.map,
  time: Math.max(1, Math.floor(G.t)),
  level: G.lvl,
  bosses: G.bossN,
  kills: G.kills,
  baths: G.baths,
  souls: G.helped,
  revived: G.revived,
  crystals: Object.values(G.crystals).reduce((a, b) => a + b, 0),
  char: G.ch.id,
  ent: G.ent.id,
  cards: G.cards,
});
function showEnd(won) {
  attempt(hideCtx);
  attempt(() => playTrack('menu'));
  const earned = rules.runReward({
    coins: G.coins,
    time: G.t,
    won,
    coinBonus: G.s.coin + petHas('corvo'),
    random: G.random,
    map: G.map,
  });
  save.coins += earned;
  save.best = Math.max(save.best, G.t);
  const wardrobeBefore = openSkins(save);
  if (G.tut === null) countRun(save, G.ch.id, { time: G.t, kills: G.kills, infinite: G.inf });
  if (historyUrl() && G.tut === null) sendRun(summary(won));
  count('end', { won });
  const daily = G.daily;
  if (won) {
    save.wins++;
    if (!daily && !save.heroes.includes(G.ch.id)) save.heroes.push(G.ch.id);
  }
  // Primeira vitória no mapa: abre o próximo (ou o Infinito) e já o seleciona.
  const opened = !daily && won && G.map > save.cleared;
  if (opened) {
    save.cleared = G.map;
    save.map = openMaps(save);
  }
  const entry = {
    v: VERSION,
    board: G.inf ? INFINITE : boardOfMap(G.map),
    won,
    time: Math.floor(G.t),
    kills: G.kills,
  };
  const publish = async (score) => {
    let text = 'Não deu para enviar ao ranking geral.';
    try {
      const place = await sendScore(score);
      text = place ? `${place}º lugar no ranking geral!` : 'Ainda fora do top 10 geral.';
    } catch {
      // Sem internet o resultado continua salvo no aparelho.
    }
    $('placed')?.insertAdjacentHTML('beforeend', `<p>${text}</p>`);
  };
  // Entra no ranking; sem nome, pergunta na própria tela de fim.
  const record = () => {
    const result = addScore(save.scores, { name: save.name, ...entry });
    save.scores = result.scores;
    persist();
    if (apiUrl()) publish({ name: save.name, ...entry });
    return result.place
      ? `${save.name}: ${result.place}º lugar no ranking ${G.inf ? 'infinito' : `do mapa ${MAPS[G.map - 1].name}`}`
      : `Ainda não foi dessa vez que entrou no ranking.`;
  };
  // O desafio tem quadro próprio e não entra no ranking dos mapas.
  const recordDaily = () => {
    const run = { won, time: entry.time, kills: entry.kills };
    const today = save.daily.day === daily.day;
    if (today && won && !save.daily.best?.won) save.daily.wins++;
    const improved = today && betterDaily(run, save.daily.best);
    if (improved) save.daily.best = run;
    persist();
    const send = async () => {
      let text = 'Não deu para enviar ao ranking geral.';
      try {
        const place = await sendDaily({ name: save.name, day: daily.day, ...run });
        text = place ? `${place}º lugar no desafio de hoje!` : 'Ainda fora do top 10 de hoje.';
      } catch {
        // Sem internet o resultado continua salvo no aparelho.
      }
      $('placed')?.insertAdjacentHTML('beforeend', `<p>${text}</p>`);
    };
    if (apiUrl() && save.name) send();
    return improved
      ? 'Seu melhor resultado no desafio de hoje.'
      : 'Seu melhor de hoje continua valendo.';
  };
  const submit = daily ? recordDaily : record;
  const placed = save.name || daily ? attempt(submit, 'O ranking falhou desta vez.') : '';
  persist();
  // Tudo o que estava trancado no começo da partida e agora abriu.
  const news = attempt(() => G.locked.filter(unlocked), []);
  attempt(() => {
    if (won) {
      chord([523, 659, 784], 0.3);
      setTimeout(() => chord([784, 1047, 1319, 1568], 0.6), 320);
    } else chord([330, 262, 196], 0.4);
  });
  const newSkins = openSkins(save).filter((key) => !wardrobeBefore.includes(key));
  const aim = attempt(() => nextAim(save, G.ch), null);
  $('hud').hidden = true;
  $('vig').className = '';
  const stat = (value, label) => `<li><b>${value}</b>${label}</li>`;
  const sparks = Array.from(
    { length: 24 },
    (_, i) =>
      `<i style="left:${(i * 41) % 100}%;animation-delay:${((i * 7) % 24) / 8}s;animation-duration:${2.6 + (i % 5) * 0.4}s"></i>`,
  ).join('');
  const head = won
    ? `<div class="sparks" aria-hidden="true">${sparks}</div>
      <div class="trophy"><img src="${cardArt('carro')}" alt=""></div>
      <h1>Vitória!</h1><p class="lead">${G.map === MAPS.length ? 'O Mundo se endireitou. A jornada está completa.' : `Você purificou ${MAPS[G.map - 1].name}.`}</p>`
    : G.inf
      ? `<h2>Fim da jornada</h2><p class="lead">Você resistiu ${clock(G.t)} no modo infinito.</p>`
      : `<h2>Você caiu</h2><p class="lead">Sua leitura terminou antes do Véu se fechar.</p>`;
  screen(
    `<div class="spacer"></div>${head}
    <ul class="stats">${stat(clock(G.t), 'tempo')}${stat(G.lvl, 'nível')}${stat(G.kills, 'espíritos')}${stat(G.baths, 'banhos')}${stat(G.helped, 'almas')}${stat('+' + earned, 'moedas')}</ul>
    <div id="placed">${placed ? `<p class="lead">${placed}</p>` : `${nameField()}<button data-a="rank">Entrar no ranking</button>`}</div>
    ${news.map(unlockCard).join('')}
    ${newSkins.map(skinCard).join('')}
    ${goalNote(readyGoals(save))}
    ${aim ? aimCard(aim) : ''}
    ${opened ? `<p>${openedNote(save)}</p>` : ''}
    <div class="spacer"></div>
    <div class="actions"><button class="main" data-a="again">Jogar de novo</button><button data-a="menu">Menu</button></div>`,
    won ? 'end won' : 'end lost',
  );
  on('[data-a]', (b) => {
    if (b.dataset.a === 'rank') {
      if (saveName()) $('placed').innerHTML = `<p class="lead">${submit()}</p>`;
      return;
    }
    // Nos portais, o intervalo entre partidas é onde cabe anúncio, indo jogar ou não.
    if (b.dataset.a !== 'again') menu();
    else if (daily) playDaily();
    else chooseEnt();
    window.arcanaAd?.('next', 'run-end');
  });
}

initControls({ canPlay: () => state === 'play', onPause: pauseGame });
menu();
useSession(session);
initCloud({
  read: () => save,
  write: (next) => {
    save = next;
    storeSave(storage, save);
  },
  // Só mexe no save fora da partida.
  idle: () => state === 'menu',
  ask: askSide,
  done: (ok) => {
    // No menu (ou depois de escolher o lado), redesenha com o progresso que chegou.
    if ($('screen').querySelector('[data-side], [data-a=lang]')) return menu();
    const msg = $('screen').querySelector('#msg');
    if (msg) msg.textContent = ok ? 'Sincronizado.' : 'Sem conexão com a nuvem.';
  },
});
count('visit');
requestAnimationFrame(loop);
window.arcanaReady?.();

// Acesso para os testes de navegador: só existe com ?test na URL.
if (new URLSearchParams(location.search).has('test')) {
  window.arcana = {
    resume,
    ranking,
    get run() {
      return G;
    },
    get state() {
      return state;
    },
    get save() {
      return save;
    },
    get enemies() {
      return enemies;
    },
    get drops() {
      return drops;
    },
    get bullets() {
      return bullets;
    },
    get player() {
      return player;
    },
    stick,
    update,
    damage,
    hud,
    updateFx,
    openLevel,
    takeCard,
    openBath,
    takeBath,
    spawnSoul,
    endRun,
    get place() {
      return place;
    },
    get soul() {
      return soul;
    },
  };
}
