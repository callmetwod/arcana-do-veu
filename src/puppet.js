// Personagem em peças: passos, braços e um chapéu com mola.
import * as THREE from 'three';
import { MODEL, Vox, nudge, veil, hatDeco, hemDeco } from './models.js';

const SIZE = 0.1;
const GOLD = '#e8b85c';
const cache = new Map();

// Como cada uma segura o seu objeto (braço direito).
const HOLD = {
  defumacao: { x: -0.75, z: 2 },
  arruda: { x: -1.15, z: 0.25 },
  dados: { x: -0.9, z: 0.15 },
  prece: { x: -1.0, z: -0.2 },
};

const voxels = (key, size, draw) => {
  if (!cache.has(key)) {
    const v = Vox();
    draw(v);
    cache.set(key, v.geo(size));
  }
  return cache.get(key);
};
const piece = (key, size, material, draw, y = 0) => {
  const m = new THREE.Mesh(voxels(key, size, draw), material);
  m.position.y = y;
  return m;
};
// Fumaça e folhinhas não levam contorno.
const loose = (mesh) => {
  mesh.userData.noInk = true;
  return mesh;
};
const puffs = (count, material) =>
  Array.from({ length: count }, () =>
    loose(piece('puff', 0.05, material, (v) => v.box(-1, -1, -1, 2, 2, 2, '#cfe9dd'))),
  );

// O objeto na mão: turíbulo, galho de arruda ou dado.
function item(weapon, material, glow) {
  const holder = new THREE.Group();
  if (weapon === 'defumacao') {
    holder.add(
      piece('chain', 0.045, material, (v) => v.box(0, -7, 0, 1, 7, 1, '#c9a86a')),
      piece(
        'censer',
        0.075,
        material,
        (v) => v.c(3, 3, 1, 3, '#f4cd74').c(5, 0, 3, 5, '#d49a3a').c(3, -1, 1, 3, '#f4cd74'),
        -0.55,
      ),
      piece('ember', 0.06, glow, (v) => v.c(3, 0, 1, 3, '#ff7a3d'), -0.33),
    );
    const smoke = puffs(4, material);
    holder.add(...smoke);
    holder.live = (time) =>
      smoke.forEach((s, i) => {
        const k = (time * 0.7 + i / smoke.length) % 1;
        s.position.set(Math.sin(k * 7 + i) * 0.11, -0.24 + k * 0.85, Math.cos(k * 5) * 0.06);
        s.scale.setScalar(Math.sin(k * Math.PI) * 1.8 + 0.01);
      });
  } else if (weapon === 'arruda') {
    const branch = piece('arruda', 0.055, material, (v) => {
      v.box(0, -3, 0, 1, 12, 1, '#6b4a2a');
      for (const [y, side] of [
        [3, -1],
        [5, 1],
        [7, -1],
        [9, 1],
      ])
        v.box(side < 0 ? -3 : 1, y, -1, 3, 2, 3, '#5fae4e').box(
          side < 0 ? -4 : 3,
          y + 1,
          0,
          2,
          2,
          1,
          '#8fd36a',
        );
      v.box(-1, 9, -1, 3, 3, 3, '#7ac25a').box(0, 12, 0, 1, 1, 1, '#ffe45c');
    });
    branch.rotation.set(0.25, 0, -0.45);
    holder.add(branch);
  } else if (weapon === 'dados') {
    const die = piece(
      'hand-die',
      0.055,
      material,
      (v) =>
        v
          .box(-2, -2, -2, 4, 4, 4, '#fff1d0')
          .box(-1, 2, -1, 2, 1, 2, '#c2553a')
          .box(-1, -1, 2, 2, 2, 1, '#c2553a'),
      0.14,
    );
    holder.add(die);
    holder.live = (time) => {
      // De vez em quando joga o dado para cima e pega de volta.
      const k = Math.min(1, (time % 2.4) / 0.6);
      die.position.y = 0.14 + Math.sin(k * Math.PI) * 0.45;
      die.rotation.set(k * 6.283, k * 6.283, 0);
    };
  } else if (weapon === 'prece') {
    // O terço: uma volta de contas, com a cruz pendurada embaixo.
    const beads = piece('rosary', 0.04, material, (v) => {
      for (const [x, y] of [
        [-1, 0],
        [1, 0],
        [-3, -2],
        [3, -2],
        [-4, -4],
        [4, -4],
        [-3, -6],
        [3, -6],
        [-1, -8],
        [1, -8],
      ])
        v.box(x, y, 0, 1, 1, 1, '#f4cd74');
      v.box(0, -13, 0, 1, 4, 1, GOLD).box(-1, -11, 0, 3, 1, 1, GOLD);
    });
    const spark = piece('spark', 0.05, glow, (v) => v.box(-1, -1, -1, 2, 2, 2, '#fff0b8'), 0.2);
    holder.add(beads, spark);
    holder.live = (time) => {
      beads.rotation.y = Math.sin(time * 1.4) * 0.5;
      spark.scale.setScalar(0.7 + Math.sin(time * 4) * 0.35);
      spark.rotation.set(time * 2, time * 2.6, 0);
    };
  } else return null;
  return holder;
}

function build(ch) {
  const trim = ch.trim ?? GOLD;
  const part = (draw) => {
    const v = Vox();
    draw(v);
    return v.geo(SIZE);
  };
  return {
    body: part((v) => v.c(8, 4, 3, 6, ch.robe).c(6, 7, 3, 5, ch.robe).c(2, 7, 3, 1, trim, 0, 3)),
    // A barra do manto: a faixa dourada embaixo e uma volta de tecido em cima, sem sobrepor.
    hem: part((v) => {
      v.c(10, -2, 1, 8, trim).c(10, -1, 1, 8, ch.robe);
      hemDeco(v, ch, -2);
    }),
    head: part((v) => {
      v.c(8, 0, 6, 7, ch.skin);
      v.c(8, 1, 6, 1, ch.hair, 0, -4)
        .box(-5, 1, -3, 1, 5, 6, ch.hair)
        .box(4, 1, -3, 1, 5, 6, ch.hair)
        .c(8, 5, 1, 7, ch.hair);
      v.pair(1, 2, 3, 1, 2, 1, '#20101c').pair(2, 1, 3, 1, 1, 1, '#e98a86');
    }),
    veil:
      ch.veil &&
      part((v) => {
        veil(v, ch.hat, trim, 0);
        hatDeco(v, ch, 0);
      }),
    brim: part((v) => {
      v.c(14, 0, 1, 12, ch.hat).c(8, 1, 1, 8, trim).c(6, 2, 2, 6, ch.hat);
      hatDeco(v, ch, 0);
    }),
    cone: part((v) => v.c(4, 0, 2, 4, ch.hat)),
    tip: part((v) => v.c(2, 0, 2, 2, ch.hat)),
    arm: part((v) =>
      v
        .box(-1, -3, -1, 2, 4, 2, ch.robe)
        .box(-1, -3, -1, 2, 1, 2, trim)
        .box(-1, -4, -1, 1, 1, 2, ch.skin),
    ),
    leg: part((v) => v.box(-1, -2, -1, 2, 2, 2, '#2a1a2e')),
  };
}

export function createHero(ch, material, glow = material) {
  const key = ch.key ?? ch.id;
  if (!cache.has(key)) cache.set(key, build(ch));
  const geo = cache.get(key);
  let serial = 0;
  const mesh = (key, x = 0, y = 0, z = 0) => {
    const id = `${ch.key ?? ch.id}-${key}:${(serial += 1)}`;
    if (!cache.has(id)) cache.set(id, nudge(geo[key], serial));
    const m = new THREE.Mesh(cache.get(id), material);
    m.position.set(x, y, z);
    return m;
  };
  const group = new THREE.Group();
  const torso = new THREE.Group();
  const head = mesh('head', 0, 1, 0);
  const hat = ch.veil
    ? [mesh('veil', 0, 0.63, 0)]
    : [
        mesh('brim', 0, 0.6, 0),
        mesh('cone', 0, 0.4, 0),
        mesh('tip', 0, 0.2, -0.05),
        mesh('tip', 0.08, 0.2, -0.08),
      ];
  head.add(hat[0]);
  hat.slice(1).forEach((h, i) => hat[i].add(h));
  const hem = mesh('hem', 0, 0.4, 0);
  const arms = [mesh('arm', -0.4, 0.9, 0), mesh('arm', 0.4, 0.9, 0)];
  const legs = [mesh('leg', -0.2, 0.2, 0), mesh('leg', 0.2, 0.2, 0)];
  torso.add(mesh('body'), hem, head, ...arms);
  group.add(torso, ...legs);
  const held = item(ch.weapon, material, glow);
  const hold = HOLD[ch.weapon] || { x: 0, z: 0 };
  const hand = arms[1];
  if (held) {
    held.position.set(0.02, -0.36, 0.02);
    hand.add(held);
  }
  const upright = new THREE.Quaternion();
  const sway = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 0, 1);
  let strike = 0;

  const spring = [0, 0];
  const speed = [0, 0];
  let lean = 0;
  let clock = 0;
  group.arms = arms;
  group.held = held;
  group.spin = 0;
  // Mantém o objeto em pé, seja qual for a pose do braço.
  group.settle = (swing = 0) => {
    if (!held) return;
    sway.setFromAxisAngle(axis, swing);
    held.quaternion.copy(upright.copy(hand.quaternion).invert()).multiply(sway);
    held.live?.(clock);
  };
  // O gesto de ataque, chamado quando a arma dispara.
  group.swing = () => {
    strike = 0.3;
  };
  group.tick = (dt, moving) => {
    clock += dt;
    arms[0].rotation.z = arms[1].rotation.z = 0;
    const step = moving ? Math.sin(clock * 12) : 0;
    legs[0].rotation.x = step * 0.8;
    legs[1].rotation.x = -step * 0.8;
    arms[0].rotation.x = -step * 0.7;
    arms[1].rotation.x = step * 0.7;
    strike = Math.max(0, strike - dt);
    const blow = Math.sin((strike / 0.3) * Math.PI);
    if (held) arms[1].rotation.set(hold.x + step * 0.12, 0, hold.z);
    if (ch.weapon === 'arruda') {
      arms[1].rotation.x -= blow * 0.5;
      arms[1].rotation.z += blow * 1.2;
    } else if (ch.weapon === 'prece') {
      arms[1].rotation.x -= blow * 1.1;
      arms[0].rotation.x = -blow * 2.2 - step * 0.2;
    } else if (ch.weapon === 'defumacao') arms[1].rotation.z += blow * 0.5;
    else if (ch.weapon !== 'orbita') arms[1].rotation.x -= blow * 1.4;
    const bounce = Math.abs(step);
    torso.position.y = moving ? bounce * 0.09 : Math.sin(clock * 2) * 0.02;
    torso.scale.y = 1 + (moving ? bounce * 0.06 - 0.03 : 0);
    lean += ((moving ? 0.14 : 0) - lean) * Math.min(1, dt * 8);
    torso.rotation.x = lean;
    // A mola puxa o chapéu para o alvo, passa do ponto e volta.
    const target = [moving ? -0.3 : 0, step * 0.12];
    for (let i = 0; i < 2; i++) {
      speed[i] += ((target[i] - spring[i]) * 90 - speed[i] * 6) * dt;
      spring[i] += speed[i] * dt;
    }
    hat.forEach((h, i) => {
      h.rotation.x = spring[0] * (0.35 + i * 0.4);
      h.rotation.z = spring[1] * i * 0.5;
    });
    hem.rotation.x = Math.max(-0.12, Math.min(0.12, -spring[0] * 0.4));
    group.settle(Math.sin(clock * (moving ? 12 : 2.2)) * 0.18);
  };
  return group;
}

const ease = (k) => {
  const x = Math.max(0, Math.min(1, k));
  return x * x * (3 - 2 * x);
};
// 0 a 1 enquanto o número principal acontece, entre `from` e `to` segundos.
const window01 = (t, from, to) => ease((t - from) / 0.8) * (1 - ease((t - to) / 0.8));

// O número de cada cartomante no menu. Cada um devolve a função que roda a cada quadro.
const SHOWS = {
  // Celeste embaralha: as cartas giram em volta, sobem em leque e ela dá um giro.
  cartas(hero, stage) {
    const card = MODEL.card();
    const cards = Array.from({ length: 5 }, () => new THREE.Mesh(card, stage.material));
    stage.add(...cards);
    return (dt, clock) => {
      const t = clock % 9;
      const magic = window01(t, 3.5, 6.6);
      const jump = t > 6.4 && t < 7.2 ? Math.sin(((t - 6.4) / 0.8) * Math.PI) : 0;
      const [left, right] = hero.arms;
      left.rotation.z = -magic * 2.4;
      right.rotation.z = magic * 2.4 + (1 - magic) * Math.max(0, Math.sin(clock * 1.6)) * 0.5;
      hero.position.y = jump * 0.45;
      hero.spin = ease((t - 6.4) / 0.8) * Math.PI * 2;
      cards.forEach((c, i) => {
        const a = clock * 1.1 + (i / cards.length) * Math.PI * 2;
        const spread = (i - 2) * 0.4;
        // O leque se abre na frente do manto, sem cobrir o título do jogo.
        c.position.set(
          Math.cos(a) * 1.05 * (1 - magic) + spread * magic,
          (0.8 + Math.sin(a * 2) * 0.18) * (1 - magic) + (0.55 - Math.abs(i - 2) * 0.1) * magic,
          Math.sin(a) * 1.05 * (1 - magic) + 0.9 * magic,
        );
        c.rotation.set(-0.2 * magic, (1 - magic) * -a, -spread * 0.45 * magic);
        c.scale.setScalar(0.8);
      });
    };
  },

  // Morgana levita de braços abertos com dois anéis de cartas.
  orbita(hero, stage) {
    const card = MODEL.card();
    const cards = Array.from({ length: 8 }, () => new THREE.Mesh(card, stage.material));
    stage.add(...cards);
    let angle = 0;
    return (dt, clock) => {
      const power = window01(clock % 8, 4, 6.5);
      angle += dt * (1 + power * 4);
      hero.position.y = 0.2 + Math.sin(clock * 1.7) * 0.07 + power * 0.25;
      const [left, right] = hero.arms;
      left.rotation.z = -1.1 - power * 1.1;
      right.rotation.z = 1.1 + power * 1.1;
      cards.forEach((c, i) => {
        const ring = i % 2;
        const a = (ring ? -angle : angle) + (Math.floor(i / 2) / 4) * Math.PI * 2;
        const r = 0.95 + ring * 0.2 + power * 0.15;
        c.position.set(
          Math.cos(a) * r,
          (ring ? 0.45 : 1.05) + Math.sin(a) * (ring ? 0.2 : -0.2),
          Math.sin(a) * r,
        );
        c.rotation.set(0, -a, 0);
        c.scale.setScalar(0.65);
      });
    };
  },

  // Nico faz malabarismo com os dados e de vez em quando joga um bem alto.
  dados(hero, stage) {
    const die = MODEL.die();
    const dice = Array.from({ length: 3 }, () => new THREE.Mesh(die, stage.material));
    stage.add(...dice);
    return (dt, clock) => {
      const t = clock % 8;
      const high = t > 5 && t < 6.6 ? Math.sin(((t - 5) / 1.6) * Math.PI) : 0;
      if (hero.held) hero.held.visible = false;
      const [left, right] = hero.arms;
      left.rotation.set(-1.1 + Math.sin(clock * 8.5) * 0.3 - high, 0, -0.2);
      right.rotation.set(-1.1 - Math.sin(clock * 8.5) * 0.3 - high, 0, 0.2);
      hero.position.y = t > 6.4 && t < 7 ? Math.sin(((t - 6.4) / 0.6) * Math.PI) * 0.35 : 0;
      dice.forEach((d, i) => {
        const k = (clock * 0.9 + i / 3) % 1;
        const up = i === 0 ? high : 0;
        d.position.set(
          (0.55 - k * 1.1) * (1 - up),
          0.4 + Math.sin(k * Math.PI) * 0.55 * (1 - up) + up * 1.7,
          0.62,
        );
        d.rotation.set(clock * 5 + i, clock * 4, i);
        d.scale.setScalar(0.45 + up * 0.35);
      });
    };
  },

  // Vó Zulmira benze: levanta o galho, faz a cruz e caem folhinhas.
  arruda(hero, stage) {
    const leaves = Array.from({ length: 10 }, () =>
      piece('leaf', 0.045, stage.material, (v) => v.box(-1, 0, 0, 3, 1, 2, '#7ac25a')),
    );
    stage.add(...leaves);
    return (dt, clock) => {
      const bless = window01(clock % 7, 2.5, 5.5);
      const right = hero.arms[1];
      right.rotation.x -= bless * 0.7;
      right.rotation.z += bless * (0.7 + Math.sin(clock * 6) * 0.7);
      hero.arms[0].rotation.x = -bless * 1.2;
      hero.spin = Math.sin(clock * 3) * 0.12 * bless;
      hero.settle(Math.sin(clock * 6) * 0.5 * bless);
      leaves.forEach((leaf, i) => {
        const k = (clock * 0.45 + i / leaves.length) % 1;
        leaf.position.set(
          Math.sin(i * 2.4) * 0.9 + Math.sin(k * 9) * 0.1,
          1.6 - k * 1.55,
          Math.cos(i * 2.4) * 0.7,
        );
        leaf.rotation.set(k * 5, i, k * 3);
        leaf.scale.setScalar(bless * (1 - k * 0.5) + 0.001);
      });
    };
  },

  // Luzia reza: junta as mãos, ergue ao céu e a luz desce em volta dela.
  prece(hero, stage) {
    const lights = Array.from({ length: 14 }, () =>
      piece('mote', 0.05, stage.material, (v) => v.box(-1, -1, -1, 2, 2, 2, '#fff0b8')),
    );
    stage.add(...lights);
    return (dt, clock) => {
      const faith = window01(clock % 8, 2.5, 6);
      const [left, right] = hero.arms;
      left.rotation.set(-1.2 - faith * 1.4, 0, 0.35 * faith);
      right.rotation.x = -1.0 - faith * 1.6;
      right.rotation.z = -0.35 * faith;
      hero.position.y = faith * (0.18 + Math.sin(clock * 2.4) * 0.05);
      hero.settle(Math.sin(clock * 2) * 0.25);
      lights.forEach((light, i) => {
        const k = (clock * 0.35 + i / lights.length) % 1;
        const a = i * 2.4 + clock * 0.4;
        const r = 0.55 + (i % 3) * 0.22;
        light.position.set(Math.cos(a) * r, 2.3 - k * 2.2, Math.sin(a) * r);
        light.rotation.set(k * 4, a, 0);
        light.scale.setScalar(Math.sin(k * Math.PI) * faith * 1.4 + 0.001);
      });
    };
  },

  // Benedita levanta o turíbulo, balança e a fumaça sobe em volta dela.
  defumacao(hero, stage) {
    const smoke = puffs(18, stage.material);
    stage.add(...smoke);
    return (dt, clock) => {
      const rite = window01(clock % 8, 2.5, 6);
      hero.arms[1].rotation.z += rite * (0.35 + Math.sin(clock * 4) * 0.25);
      hero.arms[0].rotation.z = -rite * 1.9;
      hero.spin = Math.sin(clock * 1.6) * 0.5 * rite;
      hero.settle(Math.sin(clock * 4) * (0.2 + rite * 0.6));
      smoke.forEach((s, i) => {
        const k = (clock * 0.3 + i / smoke.length) % 1;
        const a = k * 9 + i * 0.35;
        s.position.set(Math.cos(a) * (0.6 + k * 0.4), 0.1 + k * 1.7, Math.sin(a) * (0.6 + k * 0.4));
        s.scale.setScalar(Math.sin(k * Math.PI) * 2 * rite + 0.001);
        s.rotation.set(a, a, 0);
      });
    };
  },
};

export function createShow(hero, ch, material) {
  const stage = new THREE.Group();
  stage.material = material;
  const play = SHOWS[ch.weapon](hero, stage);
  let clock = 0;
  stage.tick = (dt) => {
    clock += dt;
    hero.tick(dt, false);
    play(dt, clock);
  };
  return stage;
}
