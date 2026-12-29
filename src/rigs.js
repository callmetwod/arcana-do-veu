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
        v.c(12, 5, 10, 8, '#6e2028');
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
    // Pernas soltas, presas no quadril, com casco claro para aparecer no chão escuro.
    const legs = [-1, 1].map((s) =>
      at(
        part(
          'diabo-leg',
          0.15,
          (v) => v.c(4, -4, 4, 4, '#8a2a32').c(4, -5, 1, 5, '#e6ddc8', 0, 1),
          mat,
        ),
        s * 0.45,
        0.75,
      ),
    );
    const upper = group(body, at(head, 0, 1.95), ...arms);
    const root = group(upper, ...legs);
    root.arms = arms;
    let walk = 0;
    root.tick = (dt, time, { angry, moving }) => {
      if (moving) walk += dt * (angry ? 11 : 6);
      const step = moving ? sin(walk) : 0;
      legs.forEach((leg, i) => {
        const s = (i ? 1 : -1) * step;
        leg.rotation.x = s * 0.7;
        leg.position.y = 0.75 + Math.max(0, -s) * 0.22;
      });
      upper.position.y = moving ? abs(sin(walk)) * 0.14 : 0;
      upper.rotation.z = step * 0.08;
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
    const core = group(
      part('praga-core', 0.15, (v) => v.c(8, 0, 8, 8, '#26351c').c(12, 3, 3, 4, '#33471f'), mat),
    );
    const gaze = eyes('praga', 0.15, '#f4ffb0', 0.3, 2, 2, glow);
    core.add(at(gaze, 0, 0.9, 0.62));
    core.position.y = 0.8;
    const swarms = [0, 1, 2].map((n) =>
      orbit(8, (i) =>
        part(
          `praga-fly${(i + n) % 2}`,
          0.15,
          (v) => v.box(-1, 0, 0, 2, 1, 1, (i + n) % 2 ? '#9fe06a' : '#5e8a3a'),
          mat,
        ),
      ),
    );
    const root = group(core, ...swarms);
    root.tick = (dt, time, { angry }) => {
      core.position.y = 0.8 + sin(time * 2) * 0.15;
      const s = angry ? 1.12 + sin(time * 18) * 0.05 : 1;
      core.scale.setScalar(s);
      swarms.forEach((swarm, n) => {
        const speed = (n % 2 ? -1 : 1) * (angry ? 5 : 1.6 + n * 0.3);
        swarm.spin(time + n, speed, (angry ? 1.5 : 1) + n * 0.18, 0.6 + n * 0.75, 0.35);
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

  imperador(mat, glow) {
    const stone = '#6f697c',
      pale = '#948da0',
      gold = '#e0b23c',
      red = '#9c2b37';
    const throne = part(
      'imp-throne',
      0.14,
      (v) => {
        v.c(18, 0, 3, 14, '#4a4556').c(14, 3, 3, 10, stone);
        v.c(14, 6, 18, 3, stone, 0, -4).c(16, 23, 2, 4, pale, 0, -4);
        v.pair(6, 6, -3, 3, 6, 8, stone).pair(5, 25, -5, 3, 4, 3, pale);
        // Cabeças de carneiro nos braços e no encosto, com os chifres enrolados.
        v.pair(6, 12, 3, 3, 4, 3, '#cfc6b4').pair(9, 13, 3, 2, 4, 2, gold);
        v.pair(8, 12, 3, 1, 1, 2, gold).pair(8, 24, -4, 2, 4, 2, gold);
      },
      mat,
    );
    const robe = part(
      'imp-robe',
      0.14,
      (v) => {
        v.c(9, 0, 8, 7, red).c(3, 0, 8, 1, gold, 0, 4).c(11, 8, 3, 8, '#b63946');
        v.pair(2, -5, 2, 3, 5, 4, pale).pair(2, -6, 2, 3, 1, 6, '#3f3a4a');
      },
      mat,
    );
    const head = group(
      part(
        'imp-head',
        0.14,
        (v) => {
          v.c(7, 0, 6, 6, '#c9ab8e');
          v.c(7, -3, 5, 2, '#efe9dc', 0, 3).c(5, -6, 3, 2, '#efe9dc', 0, 3);
          v.c(9, 6, 2, 8, gold).pair(3, 8, -2, 2, 3, 2, gold).c(2, 8, 4, 2, gold, 0, 3);
          v.c(2, 6, 2, 1, red, 0, 4);
        },
        mat,
      ),
    );
    const gaze = eyes('imp', 0.14, '#ff6a3d', 0.26, 1, 1, glow);
    head.add(at(gaze, 0, 0.48, 0.47));
    const scepter = group(
      part(
        'imp-scepter',
        0.14,
        (v) => {
          v.c(1, -10, 20, 1, gold).c(7, 10, 1, 1, gold);
          v.pair(1, 11, 0, 1, 4, 1, gold).c(3, 15, 1, 1, gold);
        },
        mat,
      ),
      at(
        part('imp-gem', 0.14, (v) => v.c(2, 0, 2, 2, '#ff6a3d'), glow),
        0,
        1.75,
      ),
    );
    const orb = group(
      part(
        'imp-orb',
        0.14,
        (v) => v.c(4, 0, 4, 4, gold).c(1, 4, 3, 1, gold).c(3, 5, 1, 1, gold),
        mat,
      ),
    );
    const guards = orbit(4, () =>
      part('imp-guard', 0.12, (v) => v.c(4, 0, 5, 2, red).c(2, 2, 2, 1, gold, 0, 1), mat),
    );
    const root = group(
      throne,
      at(robe, 0, 1.25),
      at(head, 0, 2.65),
      at(scepter, 1.15, 1.9, 0.5),
      at(orb, -1.05, 1.85, 0.6),
      guards,
    );
    root.tick = (dt, time, { angry }) => {
      head.position.y = 2.65 + abs(sin(time * 1.6)) * 0.06;
      head.rotation.y = sin(time * 0.8) * 0.25;
      // Bravo, ele bate o cetro no chão.
      scepter.position.y = 1.9 + (angry ? abs(sin(time * 8)) * 0.7 : sin(time * 1.6) * 0.05);
      scepter.rotation.z = angry ? -0.2 : -0.06;
      orb.position.y = 1.85 + sin(time * 2.2) * 0.1 + (angry ? 0.3 : 0);
      guards.spin(time, angry ? 2.4 : 0.6, 2.1, angry ? 1.2 : 0.4, 0.1);
      gaze.look(time, angry, 3.6);
    };
    return root;
  },

  eremita(mat, glow) {
    const robe = part(
      'erm-robe',
      0.14,
      (v) => {
        v.c(13, 0, 2, 11, '#565a70').c(11, 2, 5, 10, '#6b7088').c(9, 7, 6, 8, '#7c819a');
        v.c(7, 13, 4, 7, '#8b90a8');
        v.c(9, 8, 1, 9, '#8a6a4a');
      },
      mat,
    );
    const hood = group(
      part(
        'erm-hood',
        0.14,
        (v) => {
          v.c(9, 0, 8, 8, '#8b90a8').c(7, 8, 2, 7, '#8b90a8').c(5, 10, 2, 4, '#7c819a', 0, -2);
          v.c(5, 1, 5, 1, '#14121f', 0, 4);
          // Barba branca, comprida: é o que se vê de longe.
          v.c(5, -2, 3, 1, '#efe9dc', 0, 5).c(3, -6, 4, 1, '#efe9dc', 0, 5);
          v.c(1, -8, 2, 1, '#efe9dc', 0, 5);
        },
        mat,
      ),
    );
    const gaze = eyes('erm', 0.14, '#ffe9a0', 0.18, 1, 1, glow);
    hood.add(at(gaze, 0, 0.55, 0.75));
    // Os braços que seguram o cajado e a lanterna.
    const arms = [-1, 1].map((side) =>
      at(
        part(
          `erm-arm${side}`,
          0.14,
          (v) => v.c(5, -1, 3, 3, '#7c819a').c(2, -1, 2, 2, '#c9ab8e', side * 3),
          mat,
        ),
        side * 0.7,
        1.85,
        0.3,
      ),
    );
    const staff = part(
      'erm-staff',
      0.14,
      (v) => v.c(1, -14, 29, 1, '#d9b45a').c(3, 15, 1, 1, '#d9b45a').c(1, 16, 2, 1, '#d9b45a'),
      mat,
    );
    // A lanterna com a estrela de seis pontas, o que faz dele o Eremita.
    const tri = (up) =>
      part(
        `erm-tri${up}`,
        0.09,
        (v) => {
          for (let i = 0; i < 4; i++) v.c(7 - i * 2, up ? i : 1 - i, 1, 1, '#fff3c4');
        },
        glow,
      );
    const star = group(tri(true), tri(false));
    const lamp = group(
      part(
        'erm-cage',
        0.12,
        (v) => {
          v.c(7, -4, 1, 7, '#3a3048').c(7, 5, 1, 7, '#3a3048').c(3, 6, 2, 3, '#3a3048');
          v.pair(3, -3, 3, 1, 8, 1, '#3a3048').pair(3, -3, -4, 1, 8, 1, '#3a3048');
        },
        mat,
      ),
      star,
    );
    const sparks = orbit(9, () => part('erm-spark', 0.09, (v) => v.c(1, 0, 1, 1, '#ffe9a0'), glow));
    const root = group(
      robe,
      at(hood, 0, 2.3),
      at(staff, -1.15, 2),
      at(lamp, 1.2, 2.25, 0.5),
      ...arms,
      sparks,
    );
    root.tick = (dt, time, { angry }) => {
      hood.rotation.z = sin(time * 0.9) * 0.08;
      hood.position.y = 2.3 + sin(time * 1.8) * 0.07;
      lamp.position.y = 2.25 + (angry ? 0.9 : 0) + sin(time * 1.6) * 0.1;
      lamp.rotation.z = sin(time * (angry ? 7 : 1.4)) * (angry ? 0.35 : 0.1);
      star.scale.setScalar(1 + sin(time * 5) * 0.08 + (angry ? 0.35 : 0));
      sparks.spin(time, angry ? 4 : 1, angry ? 2.3 : 1.5, 1.6, 0.6);
      gaze.look(time, angry, 3.9);
    };
    return root;
  },

  // Uma torre que anda, com janelas que são olhos e o alto em chamas.
  torre(mat, glow) {
    const stone = '#736a7e',
      pale = '#8d8499',
      dk = '#1b120c';
    const crag = part(
      'tor-crag',
      0.14,
      (v) => {
        v.c(16, 0, 3, 16, '#4a3f4c').c(13, 3, 3, 12, '#5a4e5c', 1, 0);
        v.pair(7, 0, 2, 3, 5, 4, '#4a3f4c');
      },
      mat,
    );
    const body = group(
      part(
        'tor-body',
        0.14,
        (v) => {
          v.c(9, 0, 16, 9, stone).c(11, 7, 1, 11, pale).c(11, 15, 1, 11, pale);
          v.pair(2, 2, 4, 1, 3, 1, dk).pair(2, 10, 4, 1, 3, 1, dk).c(3, 0, 4, 1, dk, 0, 5);
          v.c(1, 9, 7, 1, '#ff7a3d', 3, 4).c(1, 5, 4, 1, '#ff7a3d', 4, 4);
        },
        mat,
      ),
    );
    const gaze = eyes('tor', 0.14, '#ffb13d', 0.34, 2, 2, glow);
    body.add(at(gaze, 0, 1.75, 0.68));
    const top = part(
      'tor-top',
      0.14,
      (v) => {
        v.c(12, 0, 2, 12, pale);
        v.pair(3, 2, 4, 3, 3, 2, pale).pair(4, 2, -6, 2, 2, 3, pale).pair(4, 2, -1, 2, 4, 3, pale);
      },
      mat,
    );
    // A coroa arrancada do topo, pendurada no ar.
    const crown = part(
      'tor-crown',
      0.14,
      (v) => {
        v.c(9, 0, 2, 9, '#e0b23c').pair(3, 2, 3, 2, 3, 2, '#e0b23c');
        v.pair(3, 2, -5, 2, 3, 2, '#e0b23c').c(2, 2, 2, 2, '#e0b23c', 0, 4);
      },
      mat,
    );
    const fire = (key) =>
      part(key, 0.12, (v) => v.c(4, 0, 3, 4, '#ff5a1f').c(2, 3, 3, 2, '#ffd23f'), glow);
    const flames = [fire('tor-fa'), fire('tor-fb'), fire('tor-fc')];
    const spots = [
      [0, 3.55, 0],
      [-0.75, 2.14, 0.55],
      [0.8, 1.35, 0.55],
    ];
    flames.forEach((f, i) => at(f, ...spots[i]));
    // Duas pessoinhas caindo de cabeça para baixo, como na carta.
    const falling = orbit(2, (i) =>
      part(
        `tor-faller`,
        0.09,
        (v) => {
          v.c(3, 0, 5, 2, i ? '#3a6ea5' : '#9c2b37').c(3, -3, 3, 3, '#e8c3a0');
          v.pair(0, 5, 0, 1, 4, 2, '#3f3a4a').pair(2, 0, 0, 2, 1, 1, '#e8c3a0');
        },
        mat,
      ),
    );
    const bricks = orbit(10, () => part('tor-brick', 0.12, (v) => v.c(3, 0, 2, 2, stone), mat));
    const root = group(
      crag,
      at(body, 0, 0.8),
      at(top, 0, 3.05),
      at(crown, 0.9, 4.2),
      ...flames,
      falling,
      bricks,
    );
    root.tick = (dt, time, { angry }) => {
      body.rotation.z = sin(time * 1.2) * (angry ? 0.05 : 0.015);
      crown.position.y = 4.2 + sin(time * 2) * 0.15 + (angry ? 0.4 : 0);
      crown.rotation.z = 0.45 + sin(time * 1.3) * 0.12;
      crown.rotation.y = time * (angry ? 3 : 0.5);
      flames.forEach((f, i) =>
        f.scale.set(1, (angry ? 1.7 : 1) + sin(time * 13 + i * 2) * 0.22, 1),
      );
      falling.spin(time, 1.1, 1.9, 2.2, 0.9);
      falling.children.forEach((c, i) => (c.rotation.z = sin(time * 3 + i) * 0.6));
      bricks.spin(time, angry ? 3.5 : 0.8, angry ? 2.3 : 1.6, 0.9, 0.6);
      gaze.look(time, angry, 3.1);
    };
    return root;
  },

  // A Vaidade: máscara, leque dourado e espelhos girando para se olhar.
  vaidade(mat, glow) {
    const gold = '#e0b23c',
      skin = '#f2e9dc';
    const gown = part(
      'vai-gown',
      0.14,
      (v) => {
        v.c(16, 0, 2, 14, gold).c(14, 2, 4, 12, '#5a237a').c(11, 6, 3, 9, '#7a32a0');
        v.c(8, 9, 3, 7, '#8a3fb0').c(5, 12, 5, 4, '#9c4cc4').c(7, 16, 1, 6, gold);
        v.c(1, 2, 7, 1, gold, 0, 6);
      },
      mat,
    );
    const head = group(
      part(
        'vai-head',
        0.14,
        (v) => {
          v.c(7, 0, 7, 6, skin).c(3, 1, 1, 1, '#b0285a', 0, 3);
          v.pair(4, -3, -2, 2, 10, 4, '#d9a83c').c(9, 6, 2, 8, '#d9a83c', 0, -1);
          v.c(8, 8, 1, 6, gold, 0, -1).pair(2, 9, 0, 1, 2, 1, gold).c(1, 9, 3, 1, gold);
          v.c(1, 12, 1, 1, '#ff4f86');
        },
        mat,
      ),
    );
    const gaze = eyes('vai', 0.14, '#8fd8ff', 0.22, 1, 1, glow);
    head.add(at(gaze, 0, 0.56, 0.47));
    // O leque de penas de pavão, cada pena com o seu olho.
    const feathers = Array.from({ length: 9 }, (_, i) => {
      const feather = part(
        `vai-feather${i}`,
        0.11,
        (v) => {
          v.c(1, 0, 16, 1, '#2f7a6a').c(5, 16, 7, 1, '#2f8a5a').c(3, 18, 4, 2, gold);
          v.c(1, 19, 2, 3, '#3a6ea5');
        },
        mat,
      );
      feather.position.set(0, 1.5, -0.93 - (i % 2) * 0.14 - i * 0.004);
      return feather;
    });
    const fan = group(...feathers);
    const glass = group(
      part(
        'vai-glass',
        0.11,
        (v) => {
          v.c(1, -6, 6, 1, gold).c(7, 0, 8, 1, gold).c(5, 1, 6, 2, '#bcd8ff', 0, 0);
        },
        mat,
      ),
    );
    const arm = part(
      'vai-arm',
      0.14,
      (v) => v.c(5, -1, 2, 2, '#9c4cc4').c(2, -1, 2, 2, skin, 3),
      mat,
    );
    const mirrors = orbit(4, () =>
      part('vai-mirror', 0.09, (v) => v.c(5, 0, 8, 1, gold).c(3, 1, 6, 1, '#bcd8ff', 0, 1), mat),
    );
    const root = group(
      gown,
      fan,
      at(head, 0, 2.45),
      at(arm, 0.65, 2.05, 0.2),
      at(glass, 1.15, 2.15, 0.35),
      mirrors,
    );
    root.tick = (dt, time, { angry }) => {
      const open = angry ? 0.31 : 0.24 + sin(time * 1.5) * 0.012;
      feathers.forEach((f, i) => (f.rotation.z = (i - 4) * open));
      head.rotation.y = sin(time * 0.9) * 0.3;
      head.position.y = 2.45 + sin(time * 2) * 0.05;
      glass.position.y = 2.15 + sin(time * 1.7) * 0.08 + (angry ? 0.45 : 0);
      glass.rotation.y = angry ? time * 9 : sin(time * 0.8) * 0.5;
      mirrors.spin(time, angry ? 3.6 : 0.8, angry ? 2.4 : 1.8, 0.5, 0.25);
      gaze.look(time, angry, 3.4);
    };
    return root;
  },

  // O Ciúme: braços compridos e dois corações que não se largam.
  ciume(mat, glow) {
    const red = '#a01f4a',
      green = '#3f8a52';
    const skirt = part(
      'ciu-skirt',
      0.14,
      (v) => v.c(12, 0, 3, 10, '#3a0f24').c(10, 3, 4, 8, '#5c1434').c(7, 7, 3, 6, red),
      mat,
    );
    const chest = part(
      'ciu-chest',
      0.14,
      (v) => v.c(9, 0, 7, 7, red).c(11, 5, 3, 8, '#7a1438').c(1, 0, 5, 1, '#ff4f86', 0, 4),
      mat,
    );
    const head = group(
      part(
        'ciu-head',
        0.14,
        (v) => {
          v.c(7, 0, 7, 7, green).pair(4, -4, -3, 2, 12, 5, '#1c1018').c(9, 7, 2, 9, '#1c1018');
          v.c(3, 1, 1, 1, '#2a0814', 0, 4);
        },
        mat,
      ),
    );
    const gaze = eyes('ciu', 0.14, '#ffd23f', 0.24, 2, 1, glow);
    head.add(at(gaze, 0, 0.6, 0.53));
    const arms = [-1, 1].map((s) =>
      at(
        part(
          `ciu-arm${s}`,
          0.14,
          (v) => {
            v.c(2, -11, 11, 3, '#7a1438').c(3, -14, 3, 3, green);
            v.pair(1, -16, 0, 1, 2, 1, '#1c1018');
          },
          mat,
        ),
        s * 0.9,
        2.1,
      ),
    );
    // A serpente verde que se enrola nela: o ciúme que aperta.
    const snake = Array.from({ length: 22 }, () =>
      part('ciu-snake', 0.13, (v) => v.c(3, 0, 2, 3, '#4fae5e').c(1, 2, 1, 1, '#d8e86a'), mat),
    );
    const fang = group(
      part(
        'ciu-fang',
        0.13,
        (v) =>
          v
            .c(4, 0, 3, 5, '#4fae5e')
            .pair(1, 3, 2, 1, 1, 1, '#ffd23f')
            .c(1, -1, 1, 3, '#ff4f86', 0, 3),
        mat,
      ),
    );
    // O coração partido em duas metades, ligadas pelo fio.
    const half = (s) =>
      part(
        `ciu-half${s}`,
        0.13,
        (v) => {
          v.box(s > 0 ? 0 : -3, 0, 0, 3, 3, 2, '#ff4f86');
          v.box(s > 0 ? 0 : -2, -2, 0, 2, 2, 2, '#ff4f86');
          v.box(s > 0 ? 1 : -3, 3, 0, 2, 1, 2, '#ff4f86');
        },
        glow,
      );
    const left = half(-1),
      right = half(1);
    const cord = part('ciu-cord', 0.14, (v) => v.c(7, 0, 1, 1, '#ff2a55'), glow);
    const root = group(
      skirt,
      at(chest, 0, 1.4),
      at(head, 0, 2.45),
      ...arms,
      ...snake,
      fang,
      at(left, -0.55, 3.85),
      at(right, 0.55, 3.85),
      at(cord, 0, 3.93, 0.13),
    );
    root.tick = (dt, time, { angry }) => {
      head.rotation.z = sin(time * 1.1) * 0.14;
      head.position.y = 2.45 + sin(time * 2.3) * 0.05;
      arms.forEach((a, i) => {
        a.rotation.z = (i ? 1 : -1) * (angry ? 1.6 : 0.3 + sin(time * 2 + i * 2) * 0.12);
        a.rotation.x = angry ? -0.8 : sin(time * 1.4 + i * 3) * 0.25;
      });
      const turn = time * (angry ? 3.2 : 1.1);
      snake.forEach((s, i) => {
        const a = turn - i * 0.55;
        const r = 1.15 - i * 0.016;
        s.position.set(Math.cos(a) * r, 1.9 - i * 0.078, sin(a) * r);
        s.rotation.y = -a;
      });
      fang.position.set(
        Math.cos(turn + 0.6) * 1.2,
        2.05 + sin(time * 4) * 0.1,
        sin(turn + 0.6) * 1.2,
      );
      fang.rotation.y = -turn - 0.6;
      const apart = angry ? 0.85 : 0.5 + sin(time * 2.6) * 0.1;
      left.position.x = -apart;
      right.position.x = apart;
      cord.scale.x = apart * 1.9;
      gaze.look(time, angry, 2.6);
    };
    return root;
  },

  // O Excesso: uma taça enorme que transborda sem parar.
  excesso(mat, glow) {
    const white = '#e8e0f0',
      gold = '#d9b25a',
      wineC = '#c04bd9';
    const pool = part(
      'exc-pool',
      0.14,
      (v) => v.c(18, 0, 1, 16, '#8a2fa8').c(12, 1, 1, 11, wineC).c(5, 1, 3, 4, '#857c90', -5, 3),
      glow,
    );
    const robe = part(
      'exc-robe',
      0.14,
      (v) =>
        v.c(10, 0, 5, 8, white).c(8, 5, 5, 7, '#cfc0e0').c(7, 10, 6, 5, white).c(9, 9, 1, 8, gold),
      mat,
    );
    const head = group(
      part(
        'exc-head',
        0.14,
        (v) => {
          v.c(6, 0, 6, 6, '#c9ab8e')
            .c(8, 4, 3, 8, '#b4475f', 0, -1)
            .pair(3, -1, -2, 2, 5, 4, '#b4475f');
          v.c(2, 7, 2, 1, gold, 0, 3);
        },
        mat,
      ),
    );
    const gaze = eyes('exc', 0.14, '#ff5ad0', 0.2, 1, 1, glow);
    head.add(at(gaze, 0, 0.45, 0.47));
    const wings = [-1, 1].map((s) =>
      at(
        part(
          `exc-wing${s}`,
          0.14,
          (v) => {
            for (let i = 0; i < 6; i++) {
              const x = s > 0 ? i * 3 : -i * 3 - 3;
              v.box(x, -5 + i * 2, -(i % 2), 3, 13 - i, 1, i % 2 ? '#a86fd0' : '#d9a0f0');
              v.box(x, -8 + i * 2, -(i % 2), 2, 3, 1, '#7a4aa8');
            }
          },
          mat,
        ),
        s * 0.45,
        2.2,
        -0.65,
      ),
    );
    const cup = (s) => {
      const c = group(
        part(
          `exc-cup${s}`,
          0.13,
          (v) => v.c(4, -4, 1, 4, gold).c(2, -3, 3, 2, gold).c(6, 0, 4, 6, gold),
          mat,
        ),
        at(
          part(`exc-brim${s}`, 0.13, (v) => v.c(4, 0, 1, 4, wineC), glow),
          0,
          0.53,
        ),
      );
      return c;
    };
    const high = cup(1),
      low = cup(-1);
    const stream = Array.from({ length: 16 }, () =>
      part('exc-flow', 0.11, (v) => v.c(2, 0, 2, 2, '#f08aff'), glow),
    );
    const spill = orbit(10, () => part('exc-drop', 0.1, (v) => v.c(2, 0, 2, 2, '#e07af0'), glow));
    const root = group(
      pool,
      at(robe, 0, 0.3),
      at(head, 0, 2.45),
      ...wings,
      high,
      low,
      ...stream,
      spill,
    );
    root.tick = (dt, time, { angry }) => {
      const sway = sin(time * 1.1);
      high.position.set(-1.7, 4.3 + sway * 0.2 + (angry ? 0.4 : 0), 0.4);
      low.position.set(1.7, 2 - sway * 0.2, 0.5);
      high.rotation.z = -(angry ? 1.5 : 0.95);
      low.rotation.z = angry ? 0.35 : 0.15;
      wings.forEach(
        (w, i) => (w.rotation.y = (i ? -1 : 1) * (0.15 + sin(time * (angry ? 9 : 2)) * 0.22)),
      );
      // O jorro faz um arco da taça de cima até a de baixo, e passa do limite.
      stream.forEach((d, i) => {
        const k = (i / stream.length + time * (angry ? 1.6 : 0.8)) % 1;
        d.position.set(
          -1.3 + k * 3,
          high.position.y + (low.position.y + 0.55 - high.position.y) * k * k,
          0.45 + k * 0.05,
        );
        d.scale.setScalar(angry ? 1.6 : 1);
      });
      head.rotation.z = sway * 0.12;
      spill.spin(time, angry ? 4 : 1.2, angry ? 2.3 : 1.7, 0.5, 0.35);
      gaze.look(time, angry, 3.8);
    };
    return root;
  },

  // A Miragem não tem pés: flutua em faixas de calor que não param no lugar.
  miragem(mat, glow) {
    const skin = '#f2c08a',
      teal = '#2f9aa8',
      gold = '#e0b23c';
    // Ela não pisa no chão: é feita de véus de calor, um flutuando sobre o outro.
    const veils = [13, 11, 9, 7].map((w, i) =>
      part(
        `mir-wave-${i}`,
        0.14,
        (v) => {
          v.c(w, 0, 2, w - 3, ['#b9764a', '#d9925a', '#e8a870', '#f2c08a'][i]);
          v.c(w - 2, 2, 1, w - 5, i % 2 ? teal : '#f8dcae');
        },
        mat,
      ),
    );
    const chest = part(
      'mir-chest',
      0.14,
      (v) => v.c(7, 0, 6, 5, teal).c(9, 4, 2, 4, gold).c(3, 6, 1, 3, skin),
      mat,
    );
    const head = group(
      part(
        'mir-head',
        0.14,
        (v) => {
          v.c(7, 0, 7, 6, skin).c(7, 0, 3, 1, teal, 0, 3).c(9, 7, 2, 8, teal);
          v.pair(4, -5, -2, 2, 12, 5, '#5a2a3a').c(3, 9, 2, 3, gold).c(1, 11, 2, 1, '#35e0c8');
        },
        mat,
      ),
    );
    const gaze = eyes('mir', 0.14, '#35e0ff', 0.26, 2, 1, glow);
    head.add(at(gaze, 0, 0.62, 0.47));
    const arms = [-1, 1].map((s) =>
      at(
        part(
          `mir-arm${s}`,
          0.14,
          (v) => v.c(7, 0, 2, 2, skin, s * 3).c(1, -5, 6, 1, '#ffd9a0', s * 6),
          mat,
        ),
        s * 0.35,
        2,
      ),
    );
    // A coroa de folhas do oásis que ela promete.
    const palms = Array.from({ length: 6 }, (_, i) => {
      const leaf = group(
        part(
          'mir-leaf',
          0.12,
          (v) => v.c(2, 0, 1, 5, '#3fae6a', 0, 2).c(2, -1, 1, 3, '#2f8a52', 0, 6),
          mat,
        ),
      );
      leaf.rotation.y = (i / 6) * 6.283;
      return leaf;
    });
    const crown = group(...palms);
    const sand = orbit(14, () => part('mir-sand', 0.09, (v) => v.c(2, 0, 2, 2, '#ffd9a0'), glow));
    const root = group(...veils, chest, head, ...arms, crown, sand);
    root.tick = (dt, time, { angry }) => {
      const sway = angry ? 0.3 : 0.14;
      veils.forEach((w, i) => {
        w.position.set(sin(time * 3 + i * 1.6) * sway, 0.3 + i * 0.36, 0);
        w.rotation.y = sin(time * 1.2 + i) * 0.3;
      });
      chest.position.set(sin(time * 3 + 4.8) * sway * 0.5, 1.65, 0);
      head.position.set(sin(time * 3 + 6) * sway * 0.4, 2.75 + sin(time * 2) * 0.08, 0);
      crown.position.set(head.position.x, head.position.y + 1.6, 0);
      crown.rotation.y = time * (angry ? 3 : 0.5);
      arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (angry ? 0.9 : sin(time * 2) * 0.3)));
      sand.spin(time, angry ? 4 : 1.4, angry ? 2.2 : 1.6, 1.4, 1);
      gaze.look(time, angry, 2.9);
    };
    return root;
  },

  // A Balança: os pratos sobem e descem, nunca no mesmo nível.
  balanca(mat, glow) {
    const red = '#8a2438',
      gold = '#e0b23c',
      skin = '#d9b394';
    const robe = part(
      'bal-robe',
      0.14,
      (v) => {
        v.c(11, 0, 4, 9, '#5c1426').c(9, 4, 5, 7, red).c(8, 9, 6, 6, '#a83048');
        v.c(2, 0, 15, 1, gold, 0, 5).c(10, 14, 1, 7, gold);
      },
      mat,
    );
    const head = group(
      part(
        'bal-head',
        0.14,
        (v) => {
          v.c(7, 0, 7, 6, skin).c(2, 1, 1, 1, '#7a2a3a', 0, 3);
          // A venda da Justiça, rasgada de um lado só: esta é a torta.
          v.c(9, 4, 2, 8, '#efe9dc').c(1, 0, 4, 1, '#efe9dc', 4, 3);
          v.c(9, 7, 2, 8, gold).pair(3, 9, 0, 2, 3, 2, gold).c(1, 9, 4, 2, gold);
        },
        mat,
      ),
    );
    const gaze = eyes('bal', 0.14, '#ff5a3d', 0.22, 1, 1, glow);
    head.add(at(gaze, 0.22, 0.6, 0.62));
    const sword = group(
      part(
        'bal-sword',
        0.14,
        (v) => {
          v.c(2, -6, 5, 1, '#5a3a2a').c(7, -1, 1, 3, gold);
          v.c(3, 0, 18, 1, '#e8e6f4').c(1, 18, 2, 1, '#e8e6f4');
        },
        mat,
      ),
    );
    const beam = group(
      part('bal-beam', 0.14, (v) => v.c(26, 0, 2, 2, gold).c(2, -3, 6, 2, '#b8924a'), mat),
    );
    const pans = [-1, 1].map((s) =>
      group(
        part(
          `bal-pan${s}`,
          0.14,
          (v) => {
            v.c(8, 0, 1, 8, '#b8924a').c(10, 1, 1, 10, gold);
            v.pair(4, 2, 0, 1, 7, 1, '#8a6a2a').c(1, 9, 1, 1, '#8a6a2a');
            v.c(3, 2, s > 0 ? 4 : 2, 3, s > 0 ? '#2a1a3a' : '#f4f0ff');
          },
          mat,
        ),
      ),
    );
    const root = group(robe, at(head, 0, 2.1), at(sword, 1.1, 1.7, 0.6), beam, ...pans);
    root.tick = (dt, time, { angry }) => {
      const tilt = 0.18 + sin(time * (angry ? 6 : 1.3)) * (angry ? 0.3 : 0.1);
      beam.position.set(0, 3.75, -0.5);
      beam.rotation.z = tilt;
      pans.forEach((pan, i) => {
        const side = i ? 1 : -1;
        pan.position.set(side * 1.9 * Math.cos(tilt), 3.75 + side * 1.9 * sin(tilt) - 1.4, -0.5);
      });
      head.position.y = 2.1 + abs(sin(time * 2)) * 0.05;
      sword.rotation.z = angry ? -0.5 + sin(time * 10) * 0.5 : -0.12;
      sword.position.y = 1.7 + (angry ? 0.4 : 0);
      gaze.look(time, angry, 3.3);
    };
    return root;
  },

  // O Sol Negro: um disco escuro com a coroa em brasa girando em volta.
  solNegro(mat, glow) {
    const disc = group(
      part(
        'sol-disc',
        0.14,
        (v) => {
          v.c(14, 2, 14, 6, '#14060e').c(18, 5, 8, 4, '#1c0a14').c(8, -1, 20, 4, '#14060e');
          v.c(10, 0, 18, 5, '#200c18');
        },
        mat,
      ),
    );
    const gaze = eyes('sol', 0.14, '#ffb13d', 0.01, 1, 1, glow);
    // Um olho só, grande.
    const eye = group(
      part('sol-white', 0.14, (v) => v.c(9, 0, 5, 1, '#fff3c4').c(7, -1, 7, 1, '#ffd23f'), glow),
      at(
        part('sol-iris', 0.14, (v) => v.c(3, 0, 3, 1, '#ff3a1f').c(1, 0, 3, 2, '#14060e'), glow),
        0,
        0.14,
        0.14,
      ),
    );
    const lid = part('sol-lid', 0.14, (v) => v.c(11, 0, 3, 1, '#14060e'), mat);
    // O olho fechado: a linha da pálpebra e os cílios.
    const closed = part(
      'sol-closed',
      0.14,
      (v) => {
        v.c(9, 0, 1, 1, '#ffb13d');
        for (const x of [-3, -1, 1, 3]) v.c(1, -2, 2, 1, '#ffb13d', x);
      },
      glow,
    );
    closed.visible = false;
    disc.add(at(eye, 0, 1.15, 0.6), at(closed, 0, 1.4, 0.6), at(lid, 0, 1.9, 0.74), gaze);
    const ring = (key, n, r, color, size) =>
      group(
        ...Array.from({ length: n }, (_, i) => {
          const ray = part(
            key,
            0.14,
            (v) => v.c(3, 0, size, 2, color).c(1, size, 2, 1, color),
            glow,
          );
          const a = (i / n) * 6.283;
          ray.position.set(Math.sin(a) * r, Math.cos(a) * r, 0);
          ray.rotation.z = -a;
          return ray;
        }),
      );
    const inner = ring('sol-ray', 12, 1.55, '#ff7a1f', 4);
    const outer = ring('sol-ray2', 8, 2.15, '#ffb13d', 3);
    const embers = orbit(10, () => part('sol-ember', 0.1, (v) => v.c(2, 0, 2, 2, '#ff5a1f'), glow));
    const root = group(inner, outer, disc, embers);
    let turn = 0;
    root.tick = (dt, time, { angry }) => {
      turn += dt * (angry ? 3 : 0.5);
      const y = 2.7 + sin(time * 1.6) * 0.14;
      disc.position.y = y - 1.4;
      inner.position.set(0, y, -0.45);
      outer.position.set(0, y, -0.75);
      inner.rotation.z = turn;
      outer.rotation.z = -turn * 0.7;
      outer.scale.setScalar(angry ? 1.15 + sin(time * 16) * 0.05 : 1);
      lid.position.y = angry ? 2.1 : 1.85 + (sin(time * 0.9) > 0.96 ? -0.6 : 0);
      // Durante o golpe do olhar, quem manda no olho é o golpe (root.shut).
      const shut = root.shut === true;
      closed.visible = shut;
      eye.visible = !shut;
      lid.visible = root.shut === undefined;
      eye.scale.setScalar(root.shut === false ? 1.45 : angry ? 1.2 : 1);
      embers.spin(time, angry ? 3 : 0.8, angry ? 2.8 : 2.3, 0.6, 0.5);
      gaze.look(time, angry, 4.4);
    };
    return root;
  },

  // A serpente de louros: cabeça coroada, mandíbula que abre antes do bote.
  guirlanda(mat, glow) {
    const skull = part(
      'gui-head',
      0.17,
      (v) => {
        v.c(9, 3, 5, 9, '#3f7a4a').c(7, 8, 2, 8, '#2f5a32').c(5, 4, 1, 3, '#e0b23c', 0, 5);
        v.pair(4, 8, -1, 2, 3, 3, '#6aa85a').pair(2, 0, 4, 1, 3, 1, '#f4ecd8');
      },
      mat,
    );
    const jaw = part(
      'gui-jaw',
      0.17,
      (v) => v.c(7, 0, 2, 8, '#6aa85a').pair(1, 2, 3, 1, 1, 1, '#f4ecd8').c(3, 2, 1, 5, '#d9364f'),
      mat,
    );
    const gaze = eyes('gui', 0.17, '#ffd23f', 0.5, 2, 2, glow);
    const crown = group(
      ...Array.from({ length: 9 }, (_, i) => {
        const leaf = part(
          'gui-leaf',
          0.15,
          (v) => v.c(3, -1, 4, 1, '#6aa85a').c(1, 3, 2, 1, '#ffd23f'),
          mat,
        );
        const a = (i / 8) * 4.4 - 2.2;
        leaf.position.set(Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0);
        leaf.rotation.z = -a;
        return leaf;
      }),
    );
    const head = group(
      at(crown, 0, 0.75, -0.4),
      skull,
      at(gaze, 0, 1.1, 0.84),
      at(jaw, 0, 0, 0.15),
    );
    const root = group(at(head, 0, 0.55));
    root.tick = (dt, time, { angry }) => {
      head.position.y = 0.55 + sin(time * 3) * 0.14;
      head.rotation.z = sin(time * 2.2) * 0.12;
      head.rotation.x = angry ? -0.35 : 0;
      jaw.position.y = angry ? -0.4 : -0.08 - abs(sin(time * 2)) * 0.1;
      crown.scale.setScalar(angry ? 1.25 + sin(time * 18) * 0.05 : 1);
      gaze.look(time, angry, 3);
    };
    return root;
  },

  // A Dançarina: suspensa numa perna, rodopia com uma varinha em cada mão.
  dancarina(mat, glow) {
    const body = part(
      'dan-body',
      0.15,
      (v) => v.c(5, 0, 7, 3, '#efe6d8').c(6, 0, 3, 4, '#6a2f8a').c(3, 7, 1, 3, '#efe6d8'),
      mat,
    );
    const hair = part(
      'dan-head',
      0.15,
      (v) => v.c(6, 0, 5, 5, '#efe6d8').c(8, 4, 2, 6, '#e0b23c').c(8, 0, 6, 1, '#c9952c', 0, -3),
      mat,
    );
    const gaze = eyes('dan', 0.15, '#ff3d6e', 0.27, 1, 1, glow);
    const head = group(hair, at(gaze, 0, 0.42, 0.4));
    const leg = () =>
      part('dan-leg', 0.15, (v) => v.c(2, 0, 9, 2, '#efe6d8').c(3, 0, 1, 4, '#e0b23c'), mat);
    const standing = leg();
    const folded = leg();
    folded.rotation.z = 1.9;
    const arms = [-1, 1].map((side) => {
      const arm = group(
        at(
          part('dan-arm', 0.15, (v) => v.c(8, -1, 2, 2, '#efe6d8'), mat),
          side * 0.55,
          0,
        ),
        at(
          part(
            'dan-wand',
            0.15,
            (v) => v.c(1, -7, 15, 1, '#ffd23f').c(3, 8, 3, 3, '#f0b0ff').c(3, -10, 3, 3, '#f0b0ff'),
            mat,
          ),
          side * 1.25,
          0,
        ),
      );
      arm.position.set(side * 0.3, 2.2, 0);
      return arm;
    });
    const sash = orbit(14, (i) =>
      part(`dan-sash`, 0.15, (v) => v.c(3, -1, 2, 2, i % 2 ? '#c04bd9' : '#6a2f8a'), mat),
    );
    const figure = group(
      at(standing, 0.14, 0),
      at(folded, -0.1, 1.15),
      at(body, 0, 1.3),
      at(head, 0, 2.45),
      ...arms,
    );
    const root = group(figure, sash);
    let spin = 0;
    root.tick = (dt, time, { angry }) => {
      if (angry) spin += dt * 9;
      else spin *= Math.max(0, 1 - dt * 6);
      figure.rotation.y = spin;
      figure.position.y = 0.25 + abs(sin(time * 2.4)) * 0.3;
      arms.forEach((arm, i) => {
        const side = i ? 1 : -1;
        arm.rotation.z = side * (angry ? 0.05 : 0.45 + sin(time * 2.4) * 0.35);
      });
      sash.spin(time, angry ? 5 : 1.4, 1.25, 1.5, 0.55);
      gaze.look(time, angry, 3.2);
    };
    return root;
  },

  // O Mundo Invertido: a serpente fecha a coroa mordendo o próprio rabo, a dançarina pende
  // de ponta-cabeça no meio, e anjo, águia, leão e touro guardam os quatro cantos.
  mundo(mat, glow) {
    const wreath = group(
      ...Array.from({ length: 26 }, (_, i) => {
        const leaf = part(
          'mun-leaf',
          0.15,
          (v) =>
            v.c(3, -2, 4, 3, '#3f7a4a').c(1, 2, 1, 3, '#6aa85a').c(1, -1, 2, 1, '#e0b23c', 0, 2),
          mat,
        );
        const a = ((i + 1) / 28) * 6.283;
        leaf.position.set(Math.sin(a) * 1.7, Math.cos(a) * 2.1, 0);
        leaf.rotation.z = -a + 1.57;
        return leaf;
      }),
    );
    const snake = part(
      'mun-snake',
      0.15,
      (v) => {
        v.c(5, -2, 4, 5, '#2f5a32')
          .c(3, -3, 1, 4, '#d9364f', 0, 1)
          .pair(1, 0, 2, 1, 1, 1, '#ffd23f');
        v.pair(2, 2, -1, 1, 2, 2, '#e0b23c');
      },
      mat,
    );
    const biter = group(snake);
    biter.position.set(0, 2.1, 0);
    biter.rotation.z = -1.57;
    wreath.add(biter);
    const dancer = group(
      part('mun-body', 0.16, (v) => v.c(6, 0, 9, 4, '#6a2f8a').c(8, 3, 2, 5, '#e0b23c'), mat),
      at(
        part('mun-legs', 0.16, (v) => v.pair(1, 0, -1, 2, 7, 2, '#efe6d8'), mat),
        0,
        1.45,
      ),
    );
    const head = group(
      part('mun-head', 0.16, (v) => v.c(7, 0, 6, 5, '#efe6d8').c(9, -2, 2, 6, '#e0b23c'), mat),
    );
    const gaze = eyes('mun', 0.16, '#ff3d6e', 0.32, 2, 2, glow);
    head.add(at(gaze, 0, 0.5, 0.48));
    dancer.add(at(head, 0, -1));
    const wands = [-1, 1].map((side) => {
      const wand = part(
        'mun-wand',
        0.15,
        (v) => v.c(1, -6, 13, 1, '#ffd23f').c(3, 7, 3, 3, '#ff3d6e').c(3, -9, 3, 3, '#ff3d6e'),
        mat,
      );
      wand.position.set(side * 0.95, 0.6, 0.2);
      dancer.add(wand);
      return wand;
    });
    // anjo, águia, leão e touro
    const draws = [
      (v) => {
        v.c(5, 0, 5, 4, '#f4ecd8').c(5, 6, 1, 5, '#ffd23f').pair(3, 0, -1, 3, 6, 1, '#cfd6ee');
        v.pair(1, 2, 2, 1, 1, 1, '#1a1030');
      },
      (v) => {
        v.c(5, 0, 5, 4, '#8a5a34').c(5, 3, 2, 5, '#f4ecd8').c(1, 2, 1, 2, '#ffd23f', 0, 3);
        v.pair(3, 1, -1, 4, 2, 1, '#6a3a1a').pair(1, 3, 2, 1, 1, 1, '#1a1030');
      },
      (v) => {
        v.c(9, -1, 7, 2, '#a8501f').c(5, 0, 5, 4, '#d9a83c', 0, 1).c(3, 0, 2, 1, '#e8c060', 0, 3);
        v.pair(1, 3, 3, 1, 1, 1, '#1a1030');
      },
      (v) => {
        v.c(5, 0, 5, 4, '#6a3a2a').c(3, 0, 2, 1, '#8a4a34', 0, 2);
        v.pair(3, 4, 0, 2, 1, 1, '#f4ecd8').pair(4, 4, 0, 1, 3, 1, '#f4ecd8');
        v.pair(1, 3, 2, 1, 1, 1, '#ff3d6e');
      },
    ];
    const corners = [
      [-2, 4.5],
      [2, 4.5],
      [2, 0.45],
      [-2, 0.45],
    ];
    const four = draws.map((draw, i) => {
      const beast = group(part(`mun-four-${i}`, 0.15, draw, mat));
      beast.position.set(corners[i][0], corners[i][1], 0.1);
      return beast;
    });
    const stand = group(at(wreath, 0, 2.6), at(dancer, 0, 2.35), ...four);
    const root = group(stand);
    let turn = 0;
    root.tick = (dt, time, { angry }) => {
      turn += dt * (angry ? 2.2 : 0.35);
      wreath.rotation.z = turn;
      // sempre de frente: de lado a coroa some
      stand.rotation.y = -root.rotation.y;
      dancer.rotation.z = sin(time * 1.4) * (angry ? 0.3 : 0.14);
      dancer.position.y = 2.35 + sin(time * 2) * 0.1;
      wands.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (turn * 1.5 + 0.5)));
      four.forEach((beast, i) => {
        beast.position.y = corners[i][1] + sin(time * 2 + i * 1.6) * 0.14;
        beast.scale.setScalar(angry ? 1.3 + sin(time * 14 + i) * 0.08 : 1);
      });
      gaze.look(time, angry, 3.5);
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
