// A chegada de cada chefe: uma cena curta, com o resto do jogo parado.
import * as THREE from 'three';

export const INTRO_TIME = 2.9;

const clamp = (v) => Math.max(0, Math.min(1, v));
// Quanto de um trecho da cena já passou, de 0 a 1.
const span = (k, a, b) => clamp((k - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
// Passa um pouco do ponto e volta, para o chefe "brotar".
const pop = (t) => (t <= 0 ? 0 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);

const box = new THREE.BoxGeometry(1, 1, 1);
const mats = new Map();
const mat = (color) => {
  if (!mats.has(color)) mats.set(color, new THREE.MeshBasicMaterial({ color }));
  return mats.get(color);
};
const cube = (color, w, h = w, d = w) => {
  const m = new THREE.Mesh(box, mat(color));
  m.scale.set(w, h, d);
  return m;
};
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
// Dispara uma vez quando a cena passa de um ponto.
function once() {
  const done = new Set();
  return (name, when, fn) => {
    if (when && !done.has(name)) {
      done.add(name);
      fn();
    }
  };
}
// Mão de três dedos que se agarra na borda do buraco.
function hand(color, side) {
  const g = new THREE.Group();
  const arm = cube(color, 0.42, 1.3, 0.42);
  arm.position.y = -0.65;
  const palm = cube(color, 0.72, 0.3, 0.62);
  g.add(arm, palm);
  for (let i = -1; i <= 1; i++) {
    const finger = cube(color, 0.16, 0.18, 0.5);
    finger.position.set(i * 0.25, 0.05, 0.5);
    const claw = cube('#e6ddc8', 0.1, 0.1, 0.22);
    claw.position.set(i * 0.25, 0.02, 0.84);
    g.add(finger, claw);
  }
  g.rotation.y = side * 0.35;
  return g;
}

const SCENES = {
  // Desce pendurada nos fios de teia.
  widow({ body, add, fx, x, z }) {
    const threads = [-0.7, 0, 0.7].map((dx) => {
      const line = add(cube('#e8e2ff', 0.04, 1, 0.04));
      line.position.set(x + dx, 0, z);
      return line;
    });
    const when = once();
    return (k, t) => {
      const fall = ease(span(k, 0.05, 0.65));
      body.position.y = 11 * (1 - fall);
      body.rotation.z = Math.sin(t * 5) * 0.35 * (1 - fall);
      threads.forEach((line) => {
        const top = 14,
          low = body.position.y + 2.2;
        line.scale.y = Math.max(0.01, top - low);
        line.position.y = (top + low) / 2;
        line.visible = k < 0.72;
      });
      when('land', k >= 0.65, () => {
        fx.ring('#e8e2ff', x, z, 0.3, 5, 0.6);
        fx.ring('#d38ae8', x, z, 0.3, 3, 0.5);
        fx.burst(x, 0.3, z, '#e8e2ff', 26, 5);
        fx.shake(0.5);
      });
    };
  },
  // Raízes saem da terra, se juntam e viram a árvore.
  quebranto({ body, add, fx, x, z }) {
    const roots = many(14, (i) => {
      const root = add(cube(i % 2 ? '#4a3a30' : '#6b4a2a', 0.22, 1.6, 0.22));
      root.userData = { a: (i / 14) * 6.283, r: 3.4 - (i % 3) * 0.5 };
      return root;
    });
    const when = once();
    return (k, t) => {
      roots.forEach((root, i) => {
        const up = ease(span(k, i * 0.02, 0.2 + i * 0.02)),
          pull = ease(span(k, 0.35, 0.62)),
          { a, r } = root.userData,
          far = r * (1 - pull) + 0.3;
        root.position.set(
          x + Math.sin(a + pull) * far,
          -1 + up * 1.5 + pull * 0.4,
          z + Math.cos(a + pull) * far,
        );
        root.rotation.set(
          -Math.cos(a) * (0.3 + pull),
          0,
          Math.sin(a) * (0.3 + pull) + Math.sin(t * 9 + i) * 0.15,
        );
        root.visible = k < 0.72;
        when('root' + i, up > 0, () => fx.shatter(root.position.x, root.position.z, 0.6));
      });
      const grow = pop(span(k, 0.55, 0.85));
      body.visible = k >= 0.55;
      body.scale.set(0.4 + 0.6 * grow, Math.max(0.05, grow), 0.4 + 0.6 * grow);
      when('born', k >= 0.66, () => {
        fx.burst(x, 2, z, '#8fbf3a', 30, 5);
        fx.ring('#8fbf3a', x, z, 0.5, 5, 0.6);
        fx.shake(0.6);
      });
    };
  },
  // Escurece tudo, a lua engole o sol e desce.
  lua({ body, add, fx, dark, x, z }) {
    const sun = add(new THREE.Group());
    sun.add(cube('#ffd45a', 1.5), cube('#ffb02e', 1.9, 0.9, 0.9), cube('#ffb02e', 0.9, 1.9, 0.9));
    const rays = many(8, (i) => {
      const ray = cube('#ffe9a0', 0.18, 0.18, 0.8);
      const a = (i / 8) * 6.283;
      ray.position.set(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0);
      ray.lookAt(0, 0, 0);
      sun.add(ray);
      return ray;
    });
    const when = once();
    return (k, t) => {
      dark(ease(span(k, 0, 0.2)) * (1 - ease(span(k, 0.78, 1))) * 0.88);
      const cross = ease(span(k, 0.18, 0.55)),
        eaten = ease(span(k, 0.5, 0.68)),
        down = ease(span(k, 0.68, 0.9));
      sun.position.set(x, 3.6, z);
      sun.scale.setScalar(Math.max(0.001, pop(span(k, 0.04, 0.24)) * (1 - eaten)));
      sun.rotation.z = t;
      rays.forEach((r, i) => r.scale.setScalar(0.8 + Math.sin(t * 8 + i) * 0.3));
      // O corpo já flutua a 1,8: aqui é só o quanto ele sobe além disso.
      body.position.set(-7 * (1 - cross), 1.8 * (1 - down), 0.6 * (1 - down));
      body.visible = k >= 0.18;
      body.scale.setScalar(1 + eaten * 0.25 * (1 - down));
      when('eat', k >= 0.6, () => {
        fx.burst(x, 3.6, z, '#ffd45a', 40, 6);
        fx.shake(0.4);
      });
      when('land', k >= 0.9, () => {
        fx.ring('#c3cfff', x, z, 0.3, 5, 0.6);
        fx.shatter(x, z, 2);
      });
    };
  },
  // As sombras voam de todo lado e se juntam.
  collector({ body, add, fx, dark, x, z }) {
    const shades = many(36, (i) => {
      const s = add(cube(i % 5 ? '#171030' : '#35e0c8', i % 5 ? 0.38 : 0.14));
      s.userData = { a: (i * 2.4) % 6.283, r: 5 + (i % 6), y: (i % 4) * 0.4, d: (i % 9) * 0.035 };
      return s;
    });
    const when = once();
    return (k, t) => {
      dark(ease(span(k, 0, 0.2)) * (1 - ease(span(k, 0.75, 1))) * 0.5);
      shades.forEach((s) => {
        const { a, r, y, d } = s.userData,
          go = ease(span(k, d, d + 0.45)),
          far = r * (1 - go);
        s.position.set(
          x + Math.sin(a + go * 4) * far,
          0.1 + go * (y + 0.6),
          z + Math.cos(a + go * 4) * far,
        );
        s.rotation.y = t * 6;
        s.visible = go < 1;
      });
      // Primeiro é só uma sombra no chão, depois fica de pé.
      const spread = ease(span(k, 0.3, 0.6)),
        rise = pop(span(k, 0.62, 0.86));
      body.visible = k >= 0.3;
      body.scale.set(
        spread * (1.8 - 0.8 * rise),
        Math.max(0.04, rise),
        spread * (1.8 - 0.8 * rise),
      );
      when('rise', k >= 0.7, () => {
        fx.ring('#35e0c8', x, z, 0.3, 5, 0.6);
        fx.burst(x, 2, z, '#35e0c8', 24, 5);
        fx.shake(0.45);
      });
    };
  },
  // Uma poça pesada; as mãos saem primeiro e puxam o resto.
  encostoMor({ body, add, fx, x, z }) {
    const puddle = add(cube('#241a3d', 1, 0.04, 1));
    puddle.position.set(x, 0.07, z);
    const hands = [-1, 1].map((side) => add(hand('#3b3456', side)));
    const when = once();
    return (k, t) => {
      const spread = ease(span(k, 0, 0.3)) * 4 * (1 - ease(span(k, 0.85, 1)));
      puddle.scale.set(Math.max(0.01, spread), 0.04, Math.max(0.01, spread * 0.8));
      hands.forEach((h, i) => {
        const up = pop(span(k, 0.18 + i * 0.1, 0.36 + i * 0.1));
        h.position.set(x + (i ? 1.4 : -1.4), -1.4 + up * 1.7, z + 0.4);
        h.rotation.x = Math.sin(t * 7 + i * 2) * 0.2;
        h.visible = k < 0.82;
      });
      const rise = ease(span(k, 0.45, 0.85)),
        wobble = Math.sin(t * 16) * 0.12 * (1 - rise);
      body.visible = k >= 0.45;
      body.scale.set(1 + wobble, Math.max(0.05, rise), 1 + wobble);
      body.position.y = -0.4 * (1 - rise);
      when('out', k >= 0.8, () => {
        fx.burst(x, 1, z, '#7a5cd0', 30, 4);
        fx.ring('#7a5cd0', x, z, 0.3, 4, 0.6);
        fx.shake(0.4);
      });
    };
  },
  // O chão abre, as mãos agarram a borda e ele se puxa para fora.
  diabo({ body, add, fx, x, z }) {
    const lava = add(cube('#ff5a1f', 1, 0.04, 1));
    lava.position.set(x, -0.5, z);
    const hands = [-1, 1].map((side) => add(hand('#a5343a', side)));
    const when = once();
    return (k) => {
      when('crack', k >= 0.02, () => fx.shatter(x, z, 1.2));
      when('open', k >= 0.16, () => {
        fx.shatter(x, z, 2.2);
        fx.ring('#ff6a1f', x, z, 0.5, 4, 0.7);
        fx.shake(0.45);
      });
      const hot = ease(span(k, 0.05, 0.25)) * (1 - ease(span(k, 0.8, 0.95)));
      lava.scale.set(Math.max(0.01, hot * 3), 0.04, Math.max(0.01, hot * 3));
      hands.forEach((h, i) => {
        const slam = span(k, 0.22 + i * 0.12, 0.34 + i * 0.12),
          lift = Math.sin(slam * Math.PI) * 1.2;
        h.position.set(x + (i ? 1.45 : -1.45), -1.5 + ease(slam) * 1.75 + lift, z + 0.7);
        h.visible = k < 0.82;
        when('hand' + i, slam >= 1, () => {
          fx.burst(h.position.x, 0.3, h.position.z + 0.5, '#ff6a1f', 14, 3);
          fx.shake(0.35);
        });
      });
      const climb = ease(span(k, 0.5, 0.82));
      body.visible = k >= 0.48;
      // Só dois braços: os dele aparecem quando as mãos da borda somem.
      for (const arm of body.arms) arm.visible = k >= 0.82;
      body.position.y = -3.4 * (1 - climb) + Math.sin(climb * Math.PI) * 0.5;
      body.rotation.x = 0.5 * Math.sin(climb * Math.PI);
      if (k > 0.45 && k < 0.8 && Math.random() < 0.3) fx.burst(x, 0.2, z, '#ffb02e', 2, 3);
      when('roar', k >= 0.84, () => {
        fx.ring('#ff5a3d', x, z, 0.5, 7, 0.6);
        fx.shake(0.8);
      });
      if (k > 0.82) body.scale.setScalar(1 + Math.sin(span(k, 0.82, 1) * Math.PI) * 0.15);
    };
  },
  // O enxame chega de todos os lados e forma o corpo.
  praga({ body, add, fx, x, z }) {
    const flies = many(48, (i) => {
      const f = add(cube(['#9fe06a', '#5e8a3a', '#26351c'][i % 3], 0.2, 0.14, 0.2));
      f.userData = { a: i * 2.4, r: 6 + (i % 7), y: 0.4 + (i % 6) * 0.4 };
      return f;
    });
    const when = once();
    return (k, t) => {
      flies.forEach((f, i) => {
        const { a, r, y } = f.userData,
          near = ease(span(k, 0, 0.7)),
          far = r * (1 - near) + 0.5,
          turn = a + t * (2 + near * 7);
        f.position.set(
          x + Math.sin(turn) * far + Math.sin(t * 23 + i) * 0.15,
          y + Math.sin(t * 17 + i) * 0.2,
          z + Math.cos(turn) * far,
        );
        f.visible = k < 0.74;
      });
      const form = pop(span(k, 0.6, 0.85));
      body.visible = k >= 0.6;
      body.scale.setScalar(Math.max(0.05, form));
      when('burst', k >= 0.74, () => {
        fx.burst(x, 1.6, z, '#9fe06a', 44, 7);
        fx.ring('#7fbf3a', x, z, 0.3, 5, 0.6);
        fx.shake(0.5);
      });
    };
  },
  // Chove moeda, forma um monte e ele sai de dentro.
  ouro({ body, add, fx, x, z }) {
    const coins = many(60, (i) => {
      const c = add(cube(i % 3 ? '#ffd23f' : '#c9952c', 0.34, 0.09, 0.34));
      const a = i * 2.4,
        r = 2 * Math.sqrt(i / 60);
      c.userData = {
        x: x + Math.sin(a) * r,
        z: z + Math.cos(a) * r,
        rest: 0.1 + (1 - r / 2) * 1.1 + (i % 3) * 0.08,
        start: (i / 60) * 0.45,
      };
      return c;
    });
    const when = once();
    return (k, t) => {
      coins.forEach((c, i) => {
        const fall = span(k, c.userData.start, c.userData.start + 0.2);
        c.position.set(c.userData.x, c.userData.rest + 9 * (1 - fall * fall), c.userData.z);
        c.rotation.x = (1 - fall) * (t * 9 + i);
        c.visible = fall > 0 && k < 0.7;
      });
      const rise = pop(span(k, 0.66, 0.9));
      body.visible = k >= 0.66;
      body.position.y = -2 * (1 - Math.min(1, rise));
      body.scale.setScalar(Math.max(0.1, rise));
      when('burst', k >= 0.7, () => {
        fx.burst(x, 1.2, z, '#ffd23f', 50, 8);
        fx.ring('#ffd23f', x, z, 0.3, 6, 0.6);
        fx.shatter(x, z, 1.8);
        fx.shake(0.6);
      });
    };
  },
  // Cacos voam de todos os lados e colam a imagem dela.
  vaidade({ body, add, fx, x, z }) {
    const shards = many(24, (i) => {
      const s = add(cube(i % 3 ? '#bcd8ff' : '#d0a85a', 0.12, 0.6, 0.3));
      s.userData = { a: (i / 24) * 6.283, h: 0.4 + (i % 6) * 0.45 };
      return s;
    });
    const when = once();
    return (k, t) => {
      const near = ease(span(k, 0.05, 0.66));
      shards.forEach((s, i) => {
        const a = s.userData.a + (1 - near) * 4,
          r = 7 * (1 - near) + 0.3;
        s.position.set(x + Math.cos(a) * r, s.userData.h, z + Math.sin(a) * r);
        s.rotation.set(t * 3 + i, t * 2, 0);
        s.visible = k < 0.68;
      });
      body.visible = k >= 0.66;
      body.scale.setScalar(Math.max(0.1, pop(span(k, 0.66, 0.9))));
      when('glass', k >= 0.66, () => {
        fx.burst(x, 1.6, z, '#e8f4ff', 50, 8);
        fx.ring('#c9d4ff', x, z, 0.3, 6, 0.6);
        fx.shake(0.6);
      });
    };
  },
  // Dois corações se perseguem, batem um no outro e nasce o Ciúme.
  ciume({ body, add, fx, x, z }) {
    const hearts = [add(cube('#ff4f86', 0.6)), add(cube('#2f7a4a', 0.6))];
    const when = once();
    return (k, t) => {
      const close = ease(span(k, 0.1, 0.66));
      hearts.forEach((h, i) => {
        const a = t * 4 + i * Math.PI,
          r = 3.4 * (1 - close);
        h.position.set(x + Math.cos(a) * r, 1.5, z + Math.sin(a) * r);
        h.rotation.y = t * 5;
        h.visible = k < 0.66;
      });
      body.visible = k >= 0.66;
      body.scale.setScalar(Math.max(0.1, pop(span(k, 0.66, 0.9))));
      when('crash', k >= 0.66, () => {
        fx.burst(x, 1.5, z, '#ff4f86', 46, 8);
        fx.ring('#ff4f86', x, z, 0.4, 6, 0.6);
        fx.shatter(x, z, 1.6);
        fx.shake(0.6);
      });
    };
  },
  // Gotas caem até encher a taça, que transborda.
  excesso({ body, add, fx, x, z }) {
    const drops = many(16, (i) => {
      const d = add(cube(i % 2 ? '#c04bd9' : '#e07af0', 0.3));
      d.userData = { x: x + Math.cos(i * 2.4) * 0.7, z: z + Math.sin(i * 2.4) * 0.7 };
      return d;
    });
    const when = once();
    return (k) => {
      drops.forEach((d, i) => {
        const fall = span(k, 0.02 + i * 0.03, 0.2 + i * 0.03);
        d.position.set(d.userData.x, 8 * (1 - fall * fall) + 0.2, d.userData.z);
        d.visible = fall > 0 && fall < 1;
      });
      const grow = ease(span(k, 0.2, 0.75));
      body.visible = k > 0.2;
      body.scale.set(1, Math.max(0.05, grow), 1);
      when('spill', k >= 0.76, () => {
        fx.burst(x, 2.4, z, '#e07af0', 50, 8);
        fx.ring('#c04bd9', x, z, 0.5, 7, 0.7);
        fx.shake(0.6);
      });
    };
  },
  // Três imagens tremulam; duas se desfazem e a verdadeira fica.
  miragem({ body, add, fx, x, z }) {
    const fakes = [-2.4, 0, 2.4].map((dx) => {
      const f = add(cube('#f2c08a', 0.7, 2.2, 0.4));
      f.userData.x = dx;
      return f;
    });
    const when = once();
    return (k, t) => {
      fakes.forEach((f, i) => {
        f.position.set(x + f.userData.x + Math.sin(t * 9 + i * 2) * 0.25, 1.2, z);
        f.visible = k > 0.08 && k < 0.66 - (i === 1 ? 0 : 0.16);
      });
      body.visible = k >= 0.66;
      body.scale.setScalar(Math.max(0.1, pop(span(k, 0.66, 0.9))));
      when('show', k >= 0.66, () => {
        fx.burst(x, 1.6, z, '#ffd9a0', 46, 7);
        fx.ring('#ffd9a0', x, z, 0.3, 6, 0.7);
        fx.shake(0.5);
      });
    };
  },
  // Dois pratos caem, um de cada lado, e a Balança se ergue no meio.
  balanca({ body, add, fx, x, z }) {
    const pans = [-1, 1].map((s) => {
      const pan = add(cube('#d9a83c', 1.4, 0.25, 1.4));
      pan.userData.s = s;
      return pan;
    });
    const when = once();
    return (k) => {
      pans.forEach((pan, i) => {
        const fall = span(k, 0.08 + i * 0.22, 0.28 + i * 0.22);
        pan.position.set(x + pan.userData.s * 2.6, 9 * (1 - fall * fall) + 0.15, z);
        pan.visible = fall > 0 && k < 0.66;
        when(`hit${i}`, fall >= 1, () => {
          fx.shatter(x + pan.userData.s * 2.6, z, 1.3);
          fx.shake(0.4);
        });
      });
      body.visible = k >= 0.66;
      body.position.y = -2.5 * (1 - ease(span(k, 0.66, 0.9)));
      when('rise', k >= 0.7, () => {
        fx.burst(x, 2, z, '#ffe45c', 40, 7);
        fx.ring('#d9a83c', x, z, 0.4, 6, 0.6);
      });
    };
  },
  // Escurece tudo e o disco desce do alto, apagando o dia.
  solNegro({ body, fx, dark, x, z }) {
    const when = once();
    return (k) => {
      dark(Math.min(ease(span(k, 0, 0.3)), 1 - ease(span(k, 0.72, 0.96))) * 0.85);
      const fall = ease(span(k, 0.15, 0.75));
      body.position.y = 9 * (1 - fall);
      body.scale.setScalar(0.3 + 0.7 * fall);
      when('flare', k >= 0.75, () => {
        fx.ring('#ff7a1f', x, z, 0.5, 8, 0.8);
        fx.ring('#ffb13d', x, z, 0.5, 5, 0.6);
        fx.burst(x, 2.2, z, '#ff7a1f', 60, 9);
        fx.shatter(x, z, 2.2);
        fx.shake(0.8);
      });
    };
  },
  // As folhas rodam no chão, fecham a coroa e a serpente sobe de dentro dela.
  guirlanda({ body, add, fx, x, z }) {
    const leaves = many(20, (i) => {
      const leaf = add(cube(i % 2 ? '#3f7a4a' : '#6aa85a', 0.5, 0.18, 0.3));
      leaf.userData.a = (i / 20) * 6.283;
      return leaf;
    });
    const when = once();
    return (k, t) => {
      const close = ease(span(k, 0.05, 0.65));
      leaves.forEach((leaf, i) => {
        const a = leaf.userData.a + t * 2.4,
          r = 7 - close * 5.4;
        leaf.position.set(
          x + Math.cos(a) * r,
          0.2 + Math.abs(Math.sin(t * 5 + i)) * (1 - close),
          z + Math.sin(a) * r,
        );
        leaf.rotation.y = -a;
        leaf.visible = k < 0.7;
      });
      body.visible = k >= 0.6;
      body.position.y = -2 * (1 - ease(span(k, 0.6, 0.88)));
      body.scale.setScalar(Math.max(0.1, pop(span(k, 0.6, 0.9))));
      when('rise', k >= 0.66, () => {
        fx.burst(x, 1.2, z, '#6aa85a', 46, 8);
        fx.ring('#6aa85a', x, z, 0.4, 6, 0.6);
        fx.shatter(x, z, 1.8);
        fx.shake(0.7);
      });
    };
  },
  // Dois fachos descem, se cruzam no palco e ela aparece no meio do giro.
  dancarina({ body, add, fx, dark, x, z }) {
    const spots = [-1, 1].map((s) => {
      const spot = add(cube('#f0b0ff', 0.3, 7, 0.3));
      spot.userData.s = s;
      return spot;
    });
    const when = once();
    return (k) => {
      dark(Math.min(ease(span(k, 0, 0.2)), 1 - ease(span(k, 0.72, 0.95))) * 0.85);
      const meet = ease(span(k, 0.1, 0.62));
      spots.forEach((spot) => {
        spot.position.set(x + spot.userData.s * 5 * (1 - meet), 3.5, z);
        spot.rotation.z = spot.userData.s * 0.35 * (1 - meet);
        spot.visible = k < 0.68;
      });
      body.visible = k >= 0.64;
      body.scale.setScalar(Math.max(0.1, pop(span(k, 0.64, 0.9))));
      when('bow', k >= 0.66, () => {
        fx.burst(x, 2, z, '#f0b0ff', 50, 8);
        fx.ring('#c04bd9', x, z, 0.4, 7, 0.7);
        fx.shake(0.5);
      });
    };
  },
  // Uma luz de cada canto; as quatro se encontram e o Mundo se abre.
  mundo({ body, add, fx, dark, x, z }) {
    const lights = ['#ff7a1f', '#4ab8ff', '#e8f4ff', '#ffd23f'].map((color, i) => {
      const light = add(cube(color, 0.6));
      light.userData.a = (i / 4) * 6.283 + 0.785;
      return light;
    });
    const when = once();
    return (k, t) => {
      dark(Math.min(ease(span(k, 0, 0.2)), 1 - ease(span(k, 0.7, 0.95))) * 0.85);
      const close = ease(span(k, 0.08, 0.66));
      lights.forEach((light) => {
        const a = light.userData.a + close * 5,
          r = 8 * (1 - close);
        light.position.set(x + Math.cos(a) * r, 2.4, z + Math.sin(a) * r);
        light.rotation.set(t * 4, t * 3, 0);
        light.visible = k < 0.67;
      });
      body.visible = k >= 0.66;
      body.scale.setScalar(Math.max(0.1, pop(span(k, 0.66, 0.92))));
      when('open', k >= 0.66, () => {
        ['#ff7a1f', '#4ab8ff', '#e8f4ff', '#ffd23f'].forEach((color, i) => {
          fx.ring(color, x, z, 0.4, 4 + i * 1.6, 0.5 + i * 0.12);
          fx.burst(x, 2.4, z, color, 18, 8);
        });
        fx.shatter(x, z, 2.4);
        fx.shake(0.9);
      });
    };
  },
  // Blocos caem do alto e o trono se monta.
  imperador({ body, add, fx, x, z }) {
    const blocks = many(18, (i) => {
      const block = add(cube(i % 4 ? '#7d7688' : '#d9a83c', 0.55));
      block.userData = { x: x + ((i % 3) - 1) * 0.62, y: 0.3 + Math.floor(i / 3) * 0.55, z };
      return block;
    });
    const when = once();
    return (k) => {
      blocks.forEach((b, i) => {
        const fall = span(k, 0.02 + i * 0.028, 0.14 + i * 0.028);
        b.position.set(b.userData.x, b.userData.y + 9 * (1 - fall * fall), b.userData.z);
        b.visible = fall > 0 && k < 0.66;
      });
      body.visible = k >= 0.66;
      body.scale.setScalar(Math.max(0.1, pop(span(k, 0.66, 0.9))));
      when('rise', k >= 0.66, () => {
        fx.burst(x, 1.4, z, '#d9b98a', 46, 8);
        fx.ring('#d9b98a', x, z, 0.4, 6, 0.6);
        fx.shatter(x, z, 1.8);
        fx.shake(0.7);
      });
    };
  },
  // Só a lanterna no breu, até o resto aparecer.
  eremita({ body, add, fx, dark, x, z }) {
    const lamp = add(cube('#ffd23f', 0.4));
    const when = once();
    return (k, t) => {
      dark(Math.min(ease(span(k, 0, 0.2)), 1 - ease(span(k, 0.7, 0.95))) * 0.9);
      const walk = ease(span(k, 0.1, 0.65));
      lamp.position.set(x + Math.sin(t * 3) * 3 * (1 - walk), 2 + Math.sin(t * 6) * 0.2, z);
      lamp.visible = k < 0.68;
      body.visible = k >= 0.66;
      body.position.y = 1.2 * (1 - ease(span(k, 0.66, 0.9)));
      when('show', k >= 0.66, () => {
        fx.ring('#ffe9a0', x, z, 0.3, 6, 0.7);
        fx.burst(x, 1.6, z, '#ffe9a0', 34, 6);
        fx.shake(0.4);
      });
    };
  },
  // Sobe da terra, tremendo, e acende o alto.
  torre({ body, fx, x, z }) {
    const when = once();
    let dust = 0;
    return (k, t, dt) => {
      const up = ease(span(k, 0.08, 0.78));
      body.visible = k > 0.08;
      body.position.set(Math.sin(t * 40) * 0.07 * (1 - up), -5 * (1 - up), 0);
      dust -= dt;
      if (up > 0 && up < 1 && dust <= 0) {
        dust = 0.12;
        fx.burst(x, 0.3, z, '#857c90', 9, 5);
        fx.shatter(x, z, 1 + up * 1.4);
        fx.shake(0.3);
      }
      when('top', k >= 0.8, () => {
        fx.burst(x, 4, z, '#ff7a3d', 50, 8);
        fx.ring('#ff7a3d', x, z, 0.5, 7, 0.6);
        fx.shake(0.8);
      });
    };
  },
  // Vem rolando de longe, abrindo uma vala, e para na sua frente.
  roda({ body, fx, x, z }) {
    const when = once();
    let trail = 0;
    return (k, t, dt) => {
      const roll = ease(span(k, 0.02, 0.72)),
        away = 11 * (1 - roll);
      // O corpo olha para a personagem; vir de trás é vir de longe, em linha reta.
      body.position.set(0, Math.abs(Math.sin(t * 11)) * 0.3 * (1 - roll), -away);
      const yaw = body.rotation.y;
      trail -= dt;
      if (roll > 0 && roll < 1 && trail <= 0) {
        trail = 0.07;
        const dir = { x: Math.sin(yaw), z: Math.cos(yaw) };
        fx.shatter(x - dir.x * away, z - dir.z * away, 1.3, dir);
        fx.burst(x - dir.x * away, 0.3, z - dir.z * away, '#ffd23f', 4, 3);
      }
      when('stop', k >= 0.72, () => {
        fx.ring('#ffd23f', x, z, 0.5, 6, 0.6);
        fx.shatter(x, z, 2);
        fx.shake(0.7);
      });
      body.rotation.z = Math.sin(span(k, 0.72, 0.95) * Math.PI * 3) * 0.18;
    };
  },
};

export const INTROS = Object.keys(SCENES);

// Monta a cena de um chefe. `advance(dt)` devolve false quando ela acaba.
export function createIntro(type, { scene, root, body, shadow, fx, dark }) {
  const props = [];
  const add = (o) => {
    scene.add(o);
    props.push(o);
    return o;
  };
  const { x, z } = root.position;
  const tick = SCENES[type]({ body, add, fx, dark, x, z });
  let t = 0;
  const end = () => {
    for (const o of props) scene.remove(o);
    props.length = 0;
    body.visible = true;
    for (const arm of body.arms || []) arm.visible = true;
    body.position.set(0, 0, 0);
    body.scale.setScalar(1);
    body.rotation.x = body.rotation.z = 0;
    if (shadow) shadow.visible = true;
    dark(0);
  };
  if (shadow) shadow.visible = false;
  tick(0, 0, 0);
  return {
    end,
    get k() {
      return Math.min(1, t / INTRO_TIME);
    },
    advance(dt) {
      t += dt;
      tick(Math.min(1, t / INTRO_TIME), t, dt);
      if (t < INTRO_TIME) return true;
      end();
      return false;
    },
  };
}
