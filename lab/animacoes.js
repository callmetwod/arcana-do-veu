// Laboratório: variações de animação para escolher antes de levar para o jogo.
import * as THREE from 'three';
import { MODEL, Vox } from '../src/models.js';
import { CHARS } from '../src/data.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1d2a33');
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const sky = new THREE.HemisphereLight('#e5dcff', '#3a2a55', 2.3);
const sun = new THREE.DirectionalLight('#ffe2bd', 1.5);
sun.position.set(-6, 12, 7);
scene.add(sky, sun);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: '#35584a' }),
);
scene.add(floor);
const shadowGeo = new THREE.CircleGeometry(0.6, 16).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({
  color: 0,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});
const mesh = (geo, m = mat) => new THREE.Mesh(geo, m);
const shadow = (scale) => {
  const s = mesh(shadowGeo, shadowMat);
  s.position.y = 0.02;
  s.scale.setScalar(scale);
  return s;
};
let stage = new THREE.Group();
scene.add(stage);
const add = (x, ...children) => {
  const g = new THREE.Group();
  g.position.x = x;
  g.add(...children);
  stage.add(g);
  return g;
};

/* ---------- personagem em peças ---------- */
const ch = CHARS[0];
const gold = '#e8b85c';
const S = 0.1;
const part = (build) => {
  const v = Vox();
  build(v);
  return mesh(v.geo(S));
};
// Cada peça gira a partir da própria base (pivô), por isso as alturas são relativas.
function puppet() {
  const root = new THREE.Group();
  const torso = new THREE.Group();
  const body = part((v) => {
    v.c(10, 2, 1, 8, gold).c(8, 3, 4, 6, ch.robe).c(6, 7, 3, 5, ch.robe);
    v.c(2, 7, 3, 1, gold, 0, 3);
  });
  const hem = part((v) => v.c(10, 0, 2, 8, ch.robe));
  hem.position.y = 0.2;
  const head = new THREE.Group();
  head.position.y = 1;
  head.add(
    part((v) => {
      v.c(8, 0, 6, 7, ch.skin);
      v.c(8, 1, 6, 1, ch.hair, 0, -4)
        .box(-5, 1, -3, 1, 5, 6, ch.hair)
        .box(4, 1, -3, 1, 5, 6, ch.hair)
        .c(8, 5, 1, 7, ch.hair);
      v.box(-2, 2, 3, 1, 2, 1, '#20101c')
        .box(1, 2, 3, 1, 2, 1, '#20101c')
        .box(-3, 1, 3, 1, 1, 1, '#e98a86')
        .box(2, 1, 3, 1, 1, 1, '#e98a86');
    }),
  );
  // Chapéu em quatro andares: cada um atrasa um pouco em relação ao de baixo.
  const hat = [
    part((v) => v.c(14, 0, 1, 12, ch.hat).c(8, 1, 1, 8, gold).c(6, 2, 2, 6, ch.hat)),
    part((v) => v.c(4, 0, 2, 4, ch.hat)),
    part((v) => v.c(2, 0, 2, 2, ch.hat)),
    part((v) => v.c(2, 0, 2, 2, ch.hat)),
  ];
  hat[0].position.y = 0.6;
  hat[1].position.y = 0.4;
  hat[2].position.set(0, 0.2, -0.05);
  hat[3].position.set(0.08, 0.2, -0.08);
  head.add(hat[0]);
  hat.slice(1).forEach((h, i) => hat[i].add(h));
  const arm = (side) => {
    const a = part((v) =>
      v
        .box(-1, -3, -1, 2, 4, 2, ch.robe)
        .box(-1, -3, -1, 2, 1, 2, gold)
        .box(-1, -4, -1, 1, 1, 2, ch.skin),
    );
    a.position.set(side * 0.4, 0.9, 0);
    return a;
  };
  const leg = (side) => {
    const l = part((v) => v.box(-1, -2, -1, 2, 2, 2, '#2a1a2e'));
    l.position.set(side * 0.2, 0.2, 0);
    return l;
  };
  const arms = [arm(-1), arm(1)];
  const legs = [leg(-1), leg(1)];
  torso.add(body, hem, head, ...arms);
  root.add(torso, ...legs, shadow(1));
  return { root, torso, head, hem, hat, arms, legs, lean: 0, spring: [0, 0], speed: [0, 0] };
}

// Vai, para, volta, para: a parada é onde a física aparece.
function stroll(t) {
  const cycle = t % 4;
  const dir = Math.floor(t / 4) % 2 ? -1 : 1;
  const k = Math.min(1, Math.max(0, cycle / 2.4));
  const z = dir * (k * k * (3 - 2 * k) * 3 - 1.5);
  return { z, moving: cycle < 2.4, angle: dir > 0 ? 0 : Math.PI };
}

/* ---------- mascotes ---------- */
function cat() {
  const root = new THREE.Group();
  const fur = '#2b2233';
  const body = part((v) => v.c(4, 2, 4, 7, fur));
  const head = part((v) => {
    v.c(6, 0, 5, 4, fur).box(-3, 5, -1, 2, 2, 2, fur).box(1, 5, -1, 2, 2, 2, fur);
    v.box(-2, 2, 2, 1, 1, 1, '#ffd23f').box(1, 2, 2, 1, 1, 1, '#ffd23f');
  });
  head.position.set(0, 0.4, 0.45);
  const legs = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => {
      const l = part((v) => v.box(0, -2, 0, 1, 2, 1, fur));
      l.position.set(x * 0.15 - 0.05, 0.2, z * 0.25 - 0.05);
      return l;
    }),
  );
  const tail = [];
  let parent = body;
  for (let i = 0; i < 6; i++) {
    const seg = part((v) => v.box(0, 0, 0, 1, 2, 1, i === 5 ? '#e6ddc8' : fur));
    seg.position.set(i ? 0 : -0.05, i ? 0.18 : 0.45, i ? 0 : -0.45);
    parent.add(seg);
    tail.push(seg);
    parent = seg;
  }
  root.add(body, head, ...legs, shadow(0.8));
  return { root, body, head, legs, tail };
}
function owl() {
  const root = new THREE.Group();
  const brown = '#8a6a4a';
  const body = part((v) => {
    v.c(6, 1, 7, 5, brown).c(4, 1, 5, 1, '#d9c7a0', 0, 3);
    v.box(-3, 8, -2, 1, 2, 2, brown).box(2, 8, -2, 1, 2, 2, brown);
  });
  const eyes = part((v) => v.box(-3, 0, 0, 2, 2, 1, '#ffd23f').box(1, 0, 0, 2, 2, 1, '#ffd23f'));
  eyes.position.set(0, 0.5, 0.3);
  const beak = part((v) => v.box(-1, 0, 0, 2, 1, 1, '#ff9a3d'));
  beak.position.set(0, 0.42, 0.34);
  const wings = [-1, 1].map((side) => {
    const w = part((v) => v.box(side < 0 ? -1 : 0, -5, -2, 1, 5, 4, '#6a4f38'));
    w.position.set(side * 0.3, 0.6, 0);
    body.add(w);
    return w;
  });
  body.add(eyes, beak);
  root.add(body, shadow(0.6));
  return { root, body, eyes, wings };
}
function snake() {
  const root = new THREE.Group();
  const segments = Array.from({ length: 16 }, (_, i) => {
    const width = i === 0 ? 4 : i < 10 ? 3 : i < 13 ? 2 : 1;
    const color = i % 3 === 2 ? '#e8b85c' : '#4f9a55';
    const seg = part((v) => {
      v.c(width, 0, i === 0 ? 3 : 2, 2, color);
      if (i === 0) v.box(-2, 2, 0, 1, 1, 1, '#ffd23f').box(1, 2, 0, 1, 1, 1, '#ffd23f');
    });
    root.add(seg);
    return seg;
  });
  const tongue = part((v) => v.box(0, 0, 0, 1, 1, 3, '#ff4f86'));
  root.add(tongue);
  return { root, segments, tongue };
}
// A cobra anda no chão: cada gomo passa por onde a cabeça passou.
const snakePath = (s) => new THREE.Vector3(Math.sin(s * 3.2) * 0.35, 0, s);

/* ---------- cubinhos ---------- */
function cubes(geometry) {
  const pos = geometry.getAttribute('position');
  const col = geometry.getAttribute('color');
  const list = [];
  const step = Math.max(4, Math.floor(pos.count / 4 / 90)) * 4;
  for (let i = 0; i < pos.count; i += step) {
    const c = mesh(
      new THREE.BoxGeometry(0.13, 0.13, 0.13),
      new THREE.MeshLambertMaterial({ color: new THREE.Color().fromBufferAttribute(col, i) }),
    );
    c.userData.home = new THREE.Vector3().fromBufferAttribute(pos, i);
    list.push(c);
  }
  return list;
}
function shatter(list) {
  for (const c of list) {
    c.position.copy(c.userData.home);
    c.userData.v = new THREE.Vector3(
      c.userData.home.x * 2 + (Math.random() - 0.5),
      1.5 + Math.random() * 3,
      c.userData.home.z * 2 + (Math.random() - 0.5),
    );
    c.scale.setScalar(1);
  }
}

/* ---------- contorno ---------- */
function outline(source) {
  const g = source.geometry.clone();
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const key = (i) => [pos.getX(i), pos.getY(i), pos.getZ(i)].map((n) => n.toFixed(3)).join();
  const sum = new Map();
  for (let i = 0; i < pos.count; i++) {
    const n = sum.get(key(i)) || new THREE.Vector3();
    sum.set(key(i), n.add(new THREE.Vector3().fromBufferAttribute(nor, i)));
  }
  const moved = [];
  for (let i = 0; i < pos.count; i++) {
    const n = sum.get(key(i)).clone().normalize();
    moved.push(n.multiplyScalar(0.035).add(new THREE.Vector3().fromBufferAttribute(pos, i)));
  }
  moved.forEach((p, i) => pos.setXYZ(i, p.x, p.y, p.z));
  return mesh(g, new THREE.MeshBasicMaterial({ color: '#100a1c', side: THREE.BackSide }));
}
const glowTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,190,90,0.9)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
function glow(size) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  );
  s.scale.setScalar(size);
  return s;
}

/* ---------- cenas ---------- */
const SCENES = {
  'Chapéu e passos': {
    note: 'Peças separadas: o chapéu e a barra do manto têm mola, braços e pernas andam, o corpo inclina e amassa. Custo quase zero.',
    labels: ['Hoje', 'Novo'],
    view: [2.4, 0.62, 1.1],
    build() {
      const old = mesh(MODEL.hero(ch));
      const a = add(-1.3, old, shadow(1));
      const p = puppet();
      add(1.3, p.root);
      return (t, dt) => {
        const s = stroll(t);
        a.position.z = p.root.position.z = s.z;
        old.rotation.y = s.angle;
        p.root.rotation.y = s.angle;
        old.position.y = s.moving ? Math.abs(Math.sin(t * 12)) * 0.14 : Math.sin(t * 2) * 0.03;
        const step = s.moving ? Math.sin(t * 12) : 0;
        p.legs[0].rotation.x = step * 0.8;
        p.legs[1].rotation.x = -step * 0.8;
        p.arms[0].rotation.x = -step * 0.7;
        p.arms[1].rotation.x = step * 0.7;
        const bob = s.moving ? Math.abs(Math.sin(t * 12)) * 0.09 : Math.sin(t * 2) * 0.02;
        p.torso.position.y = bob;
        p.torso.scale.y = 1 + (s.moving ? Math.abs(Math.sin(t * 12)) * 0.06 - 0.03 : 0);
        p.lean += ((s.moving ? 0.16 : 0) - p.lean) * Math.min(1, dt * 8);
        p.torso.rotation.x = p.lean;
        // Mola: puxa para o alvo, passa do ponto e volta.
        const target = [s.moving ? -0.3 : 0, s.moving ? Math.sin(t * 12) * 0.12 : 0];
        for (let i = 0; i < 2; i++) {
          p.speed[i] += ((target[i] - p.spring[i]) * 90 - p.speed[i] * 6) * dt;
          p.spring[i] += p.speed[i] * dt;
        }
        p.hat.forEach((h, i) => {
          h.rotation.x = p.spring[0] * (0.35 + i * 0.4);
          h.rotation.z = p.spring[1] * i * 0.5;
        });
        p.hem.rotation.x = -p.spring[0] * 0.6;
      };
    },
  },
  Mascotes: {
    note: 'Gato anda e balança o rabo, coruja pousa e pisca, cobra rasteja no chão sem flutuar. Só ideia, nada decidido.',
    labels: ['Gato', 'Coruja', 'Cobra'],
    view: [2.9, 0.62, 0.5],
    build() {
      const c = cat();
      add(-1.7, c.root);
      c.root.rotation.y = 0.7;
      const o = owl();
      add(0, o.root);
      const s = snake();
      add(1.7, s.root);
      return (t) => {
        c.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 8 + (i % 3 ? Math.PI : 0)) * 0.6));
        c.body.position.y = Math.abs(Math.sin(t * 8)) * 0.04;
        c.head.rotation.z = Math.sin(t * 1.3) * 0.15;
        c.tail.forEach((seg, i) => {
          seg.rotation.z = Math.sin(t * 3 - i * 0.6) * 0.25;
          seg.rotation.x = i ? 0.12 : -0.7;
        });
        const hop = Math.max(0, Math.sin(t * 2.2));
        o.body.position.y = hop ** 3 * 0.7;
        o.wings.forEach(
          (w, i) =>
            (w.rotation.z = (i ? 1 : -1) * (hop > 0.3 ? Math.abs(Math.sin(t * 18)) * 1.4 : 0)),
        );
        o.body.scale.y = 1 - (Math.sin(t * 2.2) < 0 ? Math.max(0, -Math.cos(t * 2.2)) * 0.12 : 0);
        o.eyes.scale.y = t % 3 < 0.14 ? 0.15 : 1;
        o.body.rotation.y = Math.sin(t * 0.9) * 0.5;
        const head = 0.9 + Math.sin(t * 0.8) * 0.5;
        const travel = t * 0.9;
        s.segments.forEach((seg, i) => {
          const here = travel - i * 0.14;
          const p = snakePath(here);
          const next = snakePath(here + 0.05);
          seg.position.set(p.x, 0, p.z - travel + head);
          seg.rotation.y = Math.atan2(next.x - p.x, next.z - p.z);
        });
        const first = s.segments[0];
        s.tongue.position.set(first.position.x, 0.08, first.position.z + 0.1);
        s.tongue.rotation.y = first.rotation.y;
        s.tongue.visible = t % 1.4 < 0.3;
      };
    },
  },
  'Roda Invertida': {
    note: 'A roda gira de verdade, com os raios e os cubos presos nela, e o rosto fica de pé no meio. Antes de investir, ela acelera e solta faíscas.',
    labels: ['Hoje', 'Novo'],
    view: [4.3, 0.5, 1.8],
    build() {
      const old = mesh(MODEL.roda());
      const a = add(-2.2, old, shadow(2.4));
      const wheel = Vox();
      for (let i = 0; i < 40; i++) {
        const k = (i / 40) * 6.283;
        wheel.box(
          Math.round(Math.cos(k) * 11) - 1,
          Math.round(Math.sin(k) * 11) - 1,
          -1,
          2,
          2,
          3,
          i % 5 ? '#c9952c' : '#b0408a',
        );
      }
      wheel.box(-10, 0, 0, 21, 1, 1, '#8a4a2c').box(0, -10, 0, 1, 21, 1, '#8a4a2c');
      const spin = mesh(wheel.geo(0.15));
      const face = Vox()
        .box(-3, -3, -1, 7, 7, 3, '#4a2a6e')
        .box(-2, 1, 2, 2, 2, 1, '#ffd23f')
        .box(1, 1, 2, 2, 2, 1, '#ffd23f');
      const core = mesh(face.geo(0.15));
      core.position.z = 0.1;
      const hub = new THREE.Group();
      hub.position.y = 1.85;
      hub.add(spin, core);
      const sparks = Array.from({ length: 14 }, () => glow(0.35));
      const b = add(2.2, hub, shadow(2.4), ...sparks);
      return (t) => {
        a.position.y = Math.sin(t * 2.5) * 0.08;
        const charge = t % 5 > 3.4;
        const turn = Math.floor(t / 5) * 17 + t * 1.6 + (charge ? ((t % 5) - 3.4) ** 2 * 9 : 0);
        spin.rotation.z = -turn;
        core.position.y = Math.sin(t * 3) * 0.08;
        b.rotation.z = charge ? Math.sin(t * 40) * 0.02 : 0;
        sparks.forEach((s, i) => {
          const life = (t * 2.2 + i / sparks.length) % 1;
          s.visible = charge;
          s.position.set((i % 2 ? 1 : -1) * life * 1.8, 0.1 + Math.sin(life * 3.14) * 0.8, 0.2);
        });
      };
    },
  },
  'Morte em cubinhos': {
    note: 'O que só o voxel faz: o espírito se desmancha nos próprios cubos, que caem, quicam e somem. No jogo teria um limite de cubos na tela.',
    labels: ['Hoje', 'Novo'],
    view: [2.6, 0.62, 0.8],
    build() {
      const geo = MODEL.brute();
      const left = mesh(geo);
      add(-1.4, left, shadow(1.2));
      const puff = Array.from({ length: 10 }, () => glow(0.4));
      add(-1.4, ...puff);
      const body = mesh(geo);
      const parts = cubes(geo);
      add(1.4, body, shadow(1.2), ...parts);
      let dead = false;
      return (t, dt) => {
        const cycle = t % 3.2;
        const now = cycle > 1.2;
        if (now && !dead) shatter(parts);
        dead = now;
        left.visible = body.visible = !now;
        // Leva o golpe: amassa antes de quebrar.
        const hit = cycle > 1 && cycle <= 1.2 ? Math.sin(((cycle - 1) / 0.2) * Math.PI) : 0;
        body.scale.set(1 + hit * 0.25, 1 - hit * 0.25, 1 + hit * 0.25);
        puff.forEach((s, i) => {
          const life = (cycle - 1.2) / 0.5;
          s.visible = life > 0 && life < 1;
          s.position.set(
            Math.cos(i) * life * 1.4,
            0.7 + Math.sin(i * 2) * life,
            Math.sin(i) * life,
          );
        });
        for (const c of parts) {
          c.visible = now;
          if (!now) continue;
          c.userData.v.y -= 14 * dt;
          c.position.addScaledVector(c.userData.v, dt);
          if (c.position.y < 0.07) {
            c.position.y = 0.07;
            c.userData.v.multiplyScalar(0.55);
            c.userData.v.y = Math.abs(c.userData.v.y);
          }
          c.scale.setScalar(Math.min(1, Math.max(0, (3.1 - cycle) * 2)));
        }
      };
    },
  },
  Contorno: {
    note: 'Um traço escuro em volta de personagem e inimigos: destaca do chão e dá cara de boneco. Custa um desenho a mais por boneco.',
    labels: ['Hoje', 'Com contorno'],
    view: [2.4, 0.62, 1.0],
    build() {
      const turn = [];
      for (const [x, lined] of [
        [-1.3, false],
        [1.3, true],
      ]) {
        const hero = mesh(MODEL.hero(ch));
        const foe = mesh(MODEL.ghost('#9fead9'));
        foe.position.set(0, 0, 1.8);
        for (const m of [hero, foe]) if (lined) m.add(outline(m));
        add(x, hero, foe, shadow(1));
        turn.push(hero, foe);
      }
      return (t) => turn.forEach((m) => (m.rotation.y = Math.sin(t * 0.8) * 0.8));
    },
  },
  'Luz da noite': {
    note: 'Toque em cima para trocar. Noite mais escura, luz quente nas velas e brilho nos olhos e cartas. Sem sombra pesada: é só um brilho desenhado.',
    labels: ['Toque na tela: hoje ou noite com velas'],
    view: [2.9, 0.62, 0.7],
    build() {
      const hero = mesh(MODEL.hero(ch));
      add(0, hero, shadow(1));
      const foe = mesh(MODEL.ghost('#9fead9'));
      add(1.9, foe, shadow(1)).position.z = -1;
      const halos = [];
      for (const [x, z] of [
        [-2, -0.5],
        [-1.2, 1.6],
        [1.6, 1.3],
      ]) {
        const candle = mesh(MODEL.candle());
        const halo = glow(2.4);
        halo.position.y = 0.8;
        add(x, candle, halo).position.z = z;
        halos.push(halo);
      }
      const soul = glow(2);
      soul.position.set(1.9, 0.8, -1);
      stage.add(soul);
      let night = true;
      const set = () => {
        sky.intensity = night ? 1.1 : 2.3;
        sun.intensity = night ? 0.5 : 1.5;
        scene.background.set(night ? '#0b0a1f' : '#1d2a33');
        halos.forEach((h) => (h.visible = night));
        soul.visible = night;
      };
      set();
      canvas.onclick = () => {
        night = !night;
        set();
      };
      return (t) => {
        halos.forEach((h, i) => h.scale.setScalar(2.4 + Math.sin(t * 9 + i * 2) * 0.15));
        foe.position.y = 0.1 + Math.sin(t * 2) * 0.08;
      };
    },
  },
};

let tick;
let labels = [];
let time = 0;
const tabs = document.getElementById('tabs');
function open(name) {
  const data = SCENES[name];
  scene.remove(stage);
  stage = new THREE.Group();
  scene.add(stage);
  canvas.onclick = null;
  sky.intensity = 2.3;
  sun.intensity = 1.5;
  scene.background.set('#1d2a33');
  time = 0;
  tick = data.build();
  labels = data.view;
  document.getElementById('note').textContent = data.note;
  document
    .getElementById('labels')
    .replaceChildren(
      ...data.labels.map((text) =>
        Object.assign(document.createElement('span'), { textContent: text }),
      ),
    );
  for (const b of tabs.children) b.setAttribute('aria-pressed', b.textContent === name);
}
for (const name of Object.keys(SCENES)) {
  const b = Object.assign(document.createElement('button'), { textContent: name });
  b.onclick = () => open(name);
  tabs.append(b);
}
open(Object.keys(SCENES)[0]);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const [half, tilt, look] = labels;
  // A distância sai da largura da cena, para nada ficar cortado em tela estreita.
  const distance = Math.max(8, half / (Math.tan((15 * Math.PI) / 180) * camera.aspect));
  camera.position.set(0, look + distance * tilt * 0.8, distance * (1 - tilt * 0.3));
  camera.lookAt(0, look, 0);
  tick(time, dt);
  renderer.render(scene, camera);
});
