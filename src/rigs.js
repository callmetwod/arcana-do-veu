// Chefes com peças próprias. Por serem um só na tela, podem ter micro animações.
import * as THREE from 'three';
import { MODEL, Vox, nudge } from './models.js';

const cache = new Map();

// Quantas peças o boneco em montagem já tem.
let serial = 0;

// Uma peça: desenhada uma vez e reaproveitada.
function part(key, size, draw, material, model) {
  const id = `${key}:${(serial += 1)}`;
  if (!cache.has(id)) {
    const v = Vox();
    if (draw) draw(v);
    cache.set(id, nudge(model ? MODEL[model]() : v.geo(size), serial));
  }
  const m = new THREE.Mesh(cache.get(id), material);
  if (material.isMeshBasicMaterial) m.userData.noInk = true;
  return m;
}
const at = (mesh, x, y, z = 0) => {
  mesh.position.set(x, y, z);
  return mesh;
};
const group = (...children) => {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
};
const sin = Math.sin;
const abs = Math.abs;

// Dois olhos que piscam e, bravos, se franzem.
function eyes(key, size, color, gap, width, height, glow) {
  const list = [-1, 1].map((side) => {
    const eye = part(
      `${key}-eye`,
      size,
      (v) => v.box(-width / 2, -height / 2, 0, width, height, 1, color),
      glow,
    );
    eye.position.x = side * gap;
    eye.userData.face = 'eye';
    return eye;
  });
  const holder = group(...list);
  holder.look = (time, angry, every = 3.3) => {
    const blink = time % every < 0.13;
    list.forEach((eye, i) => {
      eye.scale.set(angry ? 1.2 : 1, blink ? 0.12 : angry ? 0.6 : 1, 1);
      eye.rotation.z = angry ? (i ? 0.45 : -0.45) : 0;
    });
  };
  return holder;
}

// Coisas que rodam em volta do chefe.
function orbit(count, make) {
  const items = Array.from({ length: count }, (_, i) => make(i));
  const ring = group(...items);
  ring.spin = (time, speed, radius, height, wobble = 0.15) => {
    items.forEach((item, i) => {
      const a = time * speed + (i / count) * 6.283;
      item.position.set(Math.cos(a) * radius, height + sin(time * 3 + i) * wobble, sin(a) * radius);
      item.rotation.y = -a;
    });
  };
  return ring;
}

const BOSSES = {
  widow(mat, glow) {
    const d = '#2a1238',
      veil = '#5c2a78';
    const dress = part(
      'widow-dress',
      0.14,
      (v) => {
        v.c(16, 0, 3, 12, d).c(12, 3, 6, 10, d).c(8, 9, 6, 8, d).c(10, 2, 1, 14, '#c04b94');
      },
      mat,
    );
    const head = group(
      part(
        'widow-head',
        0.14,
        (v) => {
          v.c(10, 0, 8, 8, '#d9d3ee').c(14, 3, 6, 4, veil, 0, -4).c(12, 8, 2, 10, veil);
          v.c(2, 10, 4, 2, '#e8b85c')
            .pair(2, 10, -1, 1, 3, 2, '#e8b85c')
            .pair(5, 10, -1, 1, 2, 2, '#e8b85c');
        },
        mat,
      ),
    );
    const gaze = eyes('widow', 0.14, '#ff3d6e', 0.28, 2, 2, glow);
    head.add(at(gaze, 0, 0.56, 0.62));
    const tails = [-1, 1].map((s) =>
      at(
        part('widow-tail', 0.14, (v) => v.c(3, -12, 12, 2, veil), mat),
        s * 0.62,
        2.2,
        -0.6,
      ),
    );
    const arms = [-1, 1].map((s) =>
      at(
        part('widow-arm', 0.14, (v) => v.c(2, -7, 7, 2, veil), mat),
        s * 0.7,
        2.05,
      ),
    );
    const root = group(dress, at(head, 0, 2.1), ...tails, ...arms);
    root.tick = (dt, time, { angry }) => {
      tails.forEach((t, i) => {
        t.rotation.z = (i ? 1 : -1) * (0.18 + sin(time * 2 + i) * 0.14 + (angry ? 0.5 : 0));
        t.rotation.x = sin(time * 1.6 + i * 2) * 0.12;
      });
      arms.forEach(
        (a, i) => (a.rotation.z = (i ? 1 : -1) * (angry ? 2.2 : 0.2 + sin(time * 2) * 0.1)),
      );
      head.rotation.z = sin(time * 1.3) * 0.09;
      head.position.y = 2.1 + sin(time * 2) * 0.05;
      gaze.look(time, angry);
    };
    return root;
  },

  quebranto(mat, glow) {
    const bark = '#4a3a30';
    const trunk = part('queb-trunk', 0.15, (v) => v.c(8, 0, 12, 8, bark), mat);
    const jaw = part(
      'queb-jaw',
      0.15,
      (v) => {
        v.c(6, 0, 2, 2, '#1b120c').pair(1, 2, 0, 1, 1, 1, '#e6ddc8');
      },
      mat,
    );
    const top = part(
      'queb-top',
      0.15,
      (v) => {
        v.c(12, 0, 7, 10, '#5b6a2e').c(16, 3, 3, 6, '#47531f').pair(2, 7, -2, 3, 2, 4, '#5b6a2e');
      },
      mat,
    );
    const gaze = eyes('queb', 0.15, '#e8ff70', 0.3, 2, 2, glow);
    const arms = [-1, 1].map((s) =>
      at(
        part('queb-arm', 0.15, (v) => v.c(3, -8, 8, 3, bark).c(5, -10, 2, 3, bark), mat),
        s * 0.78,
        1.35,
      ),
    );
    const root = group(
      trunk,
      at(jaw, 0, 0.45, 0.6),
      at(top, 0, 1.8),
      at(gaze, 0, 1.4, 0.62),
      ...arms,
    );
    root.tick = (dt, time, { angry }) => {
      top.rotation.z = sin(time * 1.5) * (angry ? 0.14 : 0.06);
      top.position.y = 1.8 + abs(sin(time * 2.5)) * 0.06;
      jaw.scale.y = angry ? 1.8 + sin(time * 16) * 0.4 : 1 + abs(sin(time * 1.2)) * 0.3;
      // Abre para baixo: o topo da boca não sai do lugar, longe dos olhos.
      jaw.position.y = 1.05 - 0.45 * jaw.scale.y;
      jaw.userData.face = 'mouth';
      arms.forEach((a, i) => {
        a.rotation.x = angry ? -1.8 + sin(time * 12) * 0.3 : sin(time * 2 + i * 3) * 0.3;
        a.rotation.z = (i ? 1 : -1) * 0.25;
      });
      gaze.look(time, angry, 4.1);
    };
    return root;
  },

  lua(mat) {
    const light = part(
      'lua-light',
      0.15,
      (v) => {
        v.box(-6, -6, -3, 6, 12, 6, '#dfe6ff')
          .box(-4, -8, -2, 4, 2, 4, '#c3cfff')
          .box(-4, 6, -2, 4, 2, 4, '#c3cfff');
      },
      mat,
    );
    const dark = part(
      'lua-dark',
      0.15,
      (v) => {
        v.box(0, -6, -3, 6, 12, 6, '#2b3170')
          .box(0, -8, -2, 4, 2, 4, '#3a428a')
          .box(0, 6, -2, 4, 2, 4, '#3a428a');
      },
      mat,
    );
    const eye = part('lua-eye', 0.15, (v) => v.box(-1, -1, 0, 2, 2, 1, '#20204a'), mat);
    const hidden = part('lua-hidden', 0.15, (v) => v.box(-1, -1, 0, 2, 2, 1, '#ff5d7a'), mat);
    const mouth = part('lua-mouth', 0.15, (v) => v.box(-2, 0, 0, 3, 1, 1, '#20204a'), mat);
    mouth.userData.face = 'mouth';
    eye.userData.face = 'eye';
    light.add(at(eye, -0.45, 0.2, 0.47), at(mouth, -0.38, -0.56, 0.47));
    dark.add(at(hidden, 0.45, 0.2, 0.47));
    const face = group(light, dark);
    face.position.y = 1.8;
    const stars = orbit(6, () =>
      part('lua-star', 0.1, (v) => v.box(-1, -1, -1, 2, 2, 2, '#fff1a8'), mat),
    );
    const root = group(face, stars);
    root.tick = (dt, time, { angry }) => {
      // Brava, a lua se parte ao meio e o olho escondido se abre.
      const gap = angry ? 0.28 : 0.02;
      light.position.x += (-gap - light.position.x) * Math.min(1, dt * 8);
      dark.position.x = -light.position.x;
      face.rotation.z = sin(time * 1.2) * 0.15;
      face.position.y = 1.8 + sin(time * 2) * 0.12;
      eye.scale.y = time % 3.7 < 0.14 ? 0.12 : 1;
      hidden.scale.setScalar(angry ? 1.1 : 0.01);
      mouth.scale.y = angry ? 3 : 1;
      stars.spin(time, angry ? 3.5 : 0.9, 1.55, 1.8, 0.3);
    };
    return root;
  },

  collector(mat, glow) {
    const d = '#12101f';
    const body = part(
      'col-body',
      0.15,
      (v) => {
        v.pair(1, 0, -2, 4, 5, 5, d).c(14, 5, 10, 8, '#231d3d').c(2, 6, 2, 1, '#35e0c8', 0, 4);
        v.pair(3, 9, 4, 2, 2, 1, '#35e0c8');
      },
      mat,
    );
    const skull = group(
      part(
        'col-skull',
        0.15,
        (v) => {
          v.c(10, 0, 7, 8, '#e6ddc8').c(4, 0, 1, 1, d, 0, 4);
          v.pair(5, 6, -1, 2, 4, 2, '#e6ddc8').pair(7, 10, -1, 2, 3, 2, '#e6ddc8');
        },
        mat,
      ),
    );
    const gaze = eyes('col', 0.15, '#35e0c8', 0.37, 3, 2, glow);
    skull.add(at(gaze, 0, 0.6, 0.62));
    const arms = [-1, 1].map((s) =>
      at(
        part('col-arm', 0.15, (v) => v.c(4, -10, 10, 5, d), mat),
        s * 1.35,
        2.2,
      ),
    );
    // As sombras que ele colecionou.
    const shades = orbit(4, () =>
      part(
        'col-shade',
        0.1,
        (v) =>
          v.c(4, 0, 4, 4, '#2a1a4a').c(2, -2, 2, 2, '#2a1a4a').pair(0, 2, 2, 1, 1, 1, '#35e0c8'),
        mat,
      ),
    );
    const root = group(body, at(skull, 0, 2.25), ...arms, shades);
    root.tick = (dt, time, { angry }) => {
      skull.rotation.z = sin(time * 0.9) * 0.18;
      skull.position.y = 2.25 + sin(time * 2.2) * 0.07;
      arms.forEach((a, i) => {
        a.rotation.z = (i ? 1 : -1) * (angry ? 1.5 : 0.18 + sin(time * 1.8 + i) * 0.12);
      });
      shades.spin(time, angry ? 4 : 1.1, angry ? 2.4 : 1.8, 1.6);
      gaze.look(time, angry, 2.8);
    };
    return root;
  },

  encostoMor(mat, glow) {
    const base = part(
      'enc-base',
      0.1,
      (v) => v.c(10, 0, 3, 8, '#2c2740').c(8, 3, 5, 6, '#3b3456'),
      mat,
    );
    const head = group(part('enc-head', 0.1, (v) => v.c(6, 0, 4, 6, '#4a416c'), mat));
    const gaze = eyes('enc', 0.1, '#c8f26a', 0.15, 1, 2, glow);
    head.add(at(gaze, 0, 0.2, 0.31));
    const hands = [-1, 1].map((s) =>
      at(
        part(
          'enc-hand',
          0.1,
          (v) => v.c(3, -1, 3, 4, '#2c2740').pair(0, -2, 1, 1, 1, 1, '#4a416c'),
          mat,
        ),
        s * 0.6,
        0.45,
      ),
    );
    const clingers = orbit(3, () =>
      part(
        'enc-mini',
        0.06,
        (v) => v.c(6, 0, 4, 6, '#4a416c').pair(1, 1, 3, 1, 2, 1, '#c8f26a'),
        mat,
      ),
    );
    const root = group(base, at(head, 0, 0.8), ...hands, clingers);
    root.tick = (dt, time, { angry }) => {
      head.position.y = 0.8 + abs(sin(time * 2.4)) * 0.08;
      head.rotation.z = sin(time * 1.7) * 0.2;
      base.scale.set(
        1 + sin(time * 4.8) * 0.04,
        1 - sin(time * 4.8) * 0.05,
        1 + sin(time * 4.8) * 0.04,
      );
      hands.forEach((h, i) => {
        h.position.z = angry ? 0.55 + sin(time * 10 + i * 3) * 0.2 : sin(time * 3 + i * 3) * 0.18;
      });
      clingers.spin(time, angry ? 3 : 1.4, 0.95, 0.35, 0.12);
      gaze.look(time, angry);
    };
    return root;
  },

  diabo(mat, glow) {
    const skin = '#a5343a',
      chain = '#8b8fa3';
    const body = part(
      'diabo-body',
      0.15,
      (v) => {
        v.pair(1, 0, -2, 4, 5, 4, '#3a1418').c(12, 5, 10, 8, '#6e2028');
      },
      mat,
    );
    const head = group(
      part(
        'diabo-head',
        0.15,
        (v) => {
          v.c(10, 0, 8, 8, skin).c(4, 1, 1, 1, '#2a0a0e', 0, 3);
          v.pair(4, 8, -1, 2, 3, 2, '#e6ddc8').pair(5, 11, -1, 2, 2, 2, '#e6ddc8');
        },
        mat,
      ),
    );
    const gaze = eyes('diabo', 0.15, '#ffd23f', 0.45, 2, 2, glow);
    head.add(at(gaze, 0, 0.6, 0.62));
    const arms = [-1, 1].map((s) => {
      const arm = part(
        'diabo-arm',
        0.15,
        (v) => v.c(3, -8, 8, 4, '#6e2028').c(3, -10, 2, 4, chain),
        mat,
      );
      const links = [0, 1, 2].map((i) => {
        const link = part('diabo-link', 0.15, (v) => v.c(1, -2, 2, 1, chain), mat);
        link.position.y = i ? -0.28 : -1.5;
        return link;
      });
      arm.add(links[0]);
      links[0].add(links[1]);
      links[1].add(links[2]);
      arm.links = links;
      return at(arm, s * 1.12, 1.95);
    });
    const tail = [];
    let parent = body;
    for (let i = 0; i < 4; i++) {
      const seg = part('diabo-tail', 0.15, (v) => v.c(2, 0, 3, 2, skin), mat);
      seg.position.set(0, i ? 0.4 : 0.9, i ? 0 : -0.65);
      parent.add(seg);
      tail.push(seg);
      parent = seg;
    }
    const root = group(body, at(head, 0, 1.95), ...arms);
    root.tick = (dt, time, { angry }) => {
      head.position.y = 1.95 + sin(time * 2.4) * 0.05;
      head.rotation.x = angry ? 0.2 : 0;
      arms.forEach((arm, i) => {
        const side = i ? 1 : -1;
        arm.rotation.z = side * (angry ? 1.7 : 0.15 + sin(time * 2) * 0.08);
        arm.links.forEach(
          (link, k) => (link.rotation.z = sin(time * (angry ? 11 : 3) - k + i) * 0.35),
        );
      });
      tail.forEach((seg, i) => {
        seg.rotation.z = sin(time * 3 - i) * 0.4;
        seg.rotation.x = i ? 0.15 : -1.1;
      });
      gaze.look(time, angry, 4.5);
    };
    return root;
  },

  praga(mat, glow) {
    const thorn = '#9fe06a';
    const mound = part(
      'praga-mound',
      0.15,
      (v) => v.c(14, 0, 2, 12, '#1a2613').c(10, 2, 2, 10, '#26351c'),
      mat,
    );
    const core = group(
      part(
        'praga-core',
        0.15,
        (v) => {
          v.c(10, 0, 9, 8, '#33471f').c(12, 2, 4, 6, '#2b3d1a');
          v.pair(2, 9, -2, 2, 3, 3, '#26351c').pair(4, 11, -2, 2, 2, 2, thorn);
          v.c(2, 9, 2, 2, thorn, 0, -2);
        },
        mat,
      ),
    );
    const gaze = eyes('praga', 0.15, '#f4ffb0', 0.36, 2, 2, glow);
    core.add(at(gaze, 0, 1, 0.62));
    const mouth = part(
      'praga-mouth',
      0.15,
      (v) => v.c(6, -1, 1, 1, '#0c1207').pair(1, 0, 0, 1, 1, 1, '#f4ffb0'),
      mat,
    );
    mouth.userData.face = 'mouth';
    core.add(at(mouth, 0, 0.42, 0.62));
    const arms = [-1, 1].map((s) =>
      at(
        part('praga-arm', 0.15, (v) => v.c(3, -7, 7, 3, '#26351c').c(4, -9, 2, 4, thorn), mat),
        s * 1.05,
        1.5,
      ),
    );
    const swarms = [0, 1, 2].map((n) =>
      orbit(8, (i) =>
        part(
          `praga-fly${(i + n) % 2}`,
          0.15,
          (v) => v.box(-1, 0, 0, 2, 1, 1, (i + n) % 2 ? thorn : '#5e8a3a'),
          mat,
        ),
      ),
    );
    const root = group(mound, core, ...arms, ...swarms);
    root.tick = (dt, time, { angry }) => {
      core.position.y = 0.5 + sin(time * 2) * 0.1;
      core.scale.setScalar(angry ? 1.08 + sin(time * 18) * 0.04 : 1);
      mouth.scale.y = angry ? 2 : 1;
      mound.scale.x = mound.scale.z = 1 + sin(time * 3) * 0.04;
      arms.forEach((arm, i) => {
        const side = i ? 1 : -1;
        arm.position.y = 1.5 + sin(time * 2) * 0.1;
        arm.rotation.z = side * (angry ? 2 + sin(time * 14) * 0.2 : 0.3 + sin(time * 2 + i) * 0.15);
      });
      swarms.forEach((swarm, n) => {
        const speed = (n % 2 ? -1 : 1) * (angry ? 5 : 1.6 + n * 0.3);
        swarm.spin(time + n, speed, (angry ? 1.8 : 1.4) + n * 0.18, 0.6 + n * 0.75, 0.35);
      });
      gaze.look(time, angry, 2.2);
    };
    return root;
  },

  ouro(mat, glow) {
    const pile = part(
      'ouro-pile',
      0.15,
      (v) => v.c(16, 0, 3, 14, '#a8781f').c(12, 3, 4, 10, '#c9952c'),
      mat,
    );
    const chest = part(
      'ouro-chest',
      0.15,
      (v) => {
        v.c(10, 0, 7, 8, '#e0b23c').pair(5, 2, -1, 2, 2, 2, '#f2cc5c');
      },
      mat,
    );
    const head = group(part('ouro-head', 0.15, (v) => v.c(8, 0, 6, 6, '#f2cc5c'), mat));
    const gaze = eyes('ouro', 0.15, '#8a1f4a', 0.27, 2, 2, glow);
    const mouth = part('ouro-mouth', 0.15, (v) => v.c(4, 0, 1, 1, '#4a2a10'), mat);
    mouth.userData.face = 'mouth';
    head.add(at(gaze, 0, 0.6, 0.47), at(mouth, 0, 0.03, 0.45));
    const gem = part('ouro-gem', 0.15, (v) => v.c(2, -1, 3, 2, '#ff4f86'), mat);
    const coins = orbit(7, () =>
      part('ouro-coin', 0.12, (v) => v.box(-1, -1, 0, 3, 3, 1, '#ffd23f'), glow),
    );
    const root = group(pile, at(chest, 0, 1.05), at(head, 0, 2.1), at(gem, 0, 3.4), coins);
    root.tick = (dt, time, { angry }) => {
      chest.position.y = 1.05 + abs(sin(time * 2)) * 0.05;
      head.position.y = 2.1 + abs(sin(time * 2)) * 0.12;
      head.rotation.y = sin(time * 1.1) * 0.35;
      mouth.scale.y = angry ? 2.4 : 1;
      gem.rotation.y = time * 2.5;
      gem.position.y = 3.4 + sin(time * 3) * 0.1;
      coins.spin(time, angry ? 4.5 : 1.2, angry ? 2.1 : 1.6, angry ? 1.9 : 1.2, angry ? 0.7 : 0.25);
      gaze.look(time, angry, 3);
    };
    return root;
  },

  // A Roda gira, pisca, segue você com o olhar e se enfurece antes de investir.
  roda(mat, glow) {
    const hub = new THREE.Group();
    hub.position.y = 1.85;
    const wheel = part('roda-wheel', 0.15, null, mat, 'wheel');
    const face = at(part('roda-face', 0.15, null, mat, 'wheelFace'), 0, 0, 0.1);
    const gaze = eyes('roda', 0.15, '#ffd23f', 0.28, 2, 2, glow);
    face.add(at(gaze, 0, 0.12, 0.47));
    hub.add(wheel, face);
    const root = group(hub);
    let turn = 0;
    root.tick = (dt, time, { angry }) => {
      turn += dt * (angry ? 11 : 1.8);
      wheel.rotation.z = -turn;
      face.position.y = sin(time * 3) * 0.08;
      gaze.look(time, angry);
    };
    return root;
  },
};

export const RIGGED = Object.keys(BOSSES);

export function createBoss(type, material, glow) {
  serial = 0;
  const root = BOSSES[type](material, glow);
  root.tick(0.016, 0.5, { angry: false });
  return root;
}
