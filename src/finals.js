// Os golpes que ficam vivos na arena: corpo de serpente, anel que fecha, feixes que giram,
// piso que alterna e feras que atravessam. Cada um avisa antes de valer.
import * as THREE from 'three';

const TURN = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createFinals({ scene, geos, material, player, hurt, boss, ring, quake }) {
  let list = [];
  const flat = (color, opacity) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const bar = new THREE.BoxGeometry(1, 0.06, 1).translate(0, 0, 0.5);
  const tile = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const add = (mesh) => {
    scene.add(mesh);
    return mesh;
  };
  const cube = (key, scale) => {
    const m = add(new THREE.Mesh(geos(key), material));
    m.scale.setScalar(scale);
    return m;
  };
  const push = (act) => {
    list.push(act);
    return act;
  };
  const drop = (act) => {
    for (const m of act.meshes) {
      scene.remove(m);
      if (m.material !== material) m.material.dispose();
    }
  };

  const make = {
    // O corpo segue o caminho que a cabeça fez.
    tail({ length = 16, dmg = 12, gap = 0.55 }) {
      const owner = boss();
      const trail = [];
      const meshes = Array.from({ length }, (_, i) => cube('leaf', 1.5 - (i / length) * 0.8));
      return {
        meshes,
        owner,
        update() {
          const q = owner.m.position;
          const last = trail[0];
          if (!last || Math.hypot(q.x - last.x, q.z - last.z) > 0.12)
            trail.unshift({ x: q.x, z: q.z });
          if (trail.length > length * 8) trail.pop();
          let at = 0;
          let far = 0;
          meshes.forEach((m, i) => {
            const want = (i + 2) * gap;
            while (at < trail.length - 1 && far < want) {
              at++;
              far += Math.hypot(trail[at].x - trail[at - 1].x, trail[at].z - trail[at - 1].z);
            }
            const s = trail[at] || q;
            m.visible = far >= want * 0.9;
            m.position.set(s.x, 0.15, s.z);
            m.rotation.y = i * 0.7;
            if (m.visible && Math.hypot(player().x - s.x, player().z - s.z) < 0.55) hurt(dmg);
          });
          return owner.hp > 0;
        },
      };
    },
    // Um anel em volta de você que vai fechando; a saída gira devagar.
    noose({ x, z, from = 6.5, to = 1.2, warn = 0.9, time = 3.4, dmg = 18, spin = 0.9 }) {
      const n = 34;
      const meshes = Array.from({ length: n }, () => cube('leaf', 1.15));
      let age = 0;
      let gapAt = Math.random() * TURN;
      return {
        meshes,
        update(dt) {
          age += dt;
          gapAt += spin * dt;
          const k = Math.max(0, age - warn) / time;
          const r = from + (to - from) * Math.min(1, k);
          meshes.forEach((m, i) => {
            const a = (i / n) * TURN;
            const open = Math.abs(wrap(a - gapAt)) < 0.55;
            m.visible = !open && (age > warn || Math.sin(age * 30) > 0);
            m.position.set(x + Math.sin(a) * r, age > warn ? 0.2 : 0, z + Math.cos(a) * r);
            m.rotation.y = a;
          });
          const p = player();
          const d = Math.hypot(p.x - x, p.z - z);
          if (age > warn && Math.abs(d - r) < 0.45) {
            if (Math.abs(wrap(Math.atan2(p.x - x, p.z - z) - gapAt)) > 0.5) hurt(dmg);
          }
          return k < 1;
        },
      };
    },
    // Feixes que saem do chefe e giram como ponteiros.
    beams({
      count = 2,
      length = 11,
      width = 0.7,
      warn = 1,
      time = 3.6,
      speed = 0.8,
      dmg = 16,
      color = '#ffd23f',
    }) {
      const owner = boss();
      const meshes = Array.from({ length: count }, () =>
        add(new THREE.Mesh(bar, flat(color, 0.3))),
      );
      let age = 0;
      let turn = Math.random() * TURN;
      return {
        meshes,
        owner,
        update(dt) {
          age += dt;
          const live = age > warn;
          if (live) turn += speed * dt;
          const q = owner.m.position;
          const p = player();
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          meshes.forEach((m, i) => {
            const a = turn + (i / count) * TURN;
            m.position.set(q.x, 0.25, q.z);
            m.rotation.y = a;
            m.scale.set(live ? width : 0.14, 1, length);
            m.material.opacity = live ? 0.75 + Math.sin(age * 24) * 0.15 : 0.45;
            const off = wrap(Math.atan2(p.x - q.x, p.z - q.z) - a);
            if (
              live &&
              d < length &&
              Math.cos(off) > 0 &&
              Math.abs(Math.sin(off) * d) < width / 2 + 0.25
            )
              hurt(dmg);
          });
          return age < warn + time && owner.hp > 0;
        },
      };
    },
    // O palco da dança: quadrados que acendem alternados, no compasso.
    floor({ x, z, side = 2.3, half = 3, beats = 4, beat = 1.05, dmg = 14, color = '#c04bd9' }) {
      const cells = [];
      for (let i = -half; i <= half; i++)
        for (let j = -half; j <= half; j++) {
          const m = add(new THREE.Mesh(tile, flat(color, 0)));
          m.position.set(x + i * side, 0.12, z + j * side);
          m.scale.setScalar(side * 0.94);
          cells.push({ m, odd: (i + j) & 1 });
        }
      let age = 0;
      let struck = -1;
      return {
        meshes: cells.map((c) => c.m),
        update(dt) {
          age += dt;
          const n = Math.floor(age / beat);
          const t = age / beat - n;
          const strike = t > 0.7;
          for (const c of cells) {
            const mine = c.odd === (n & 1);
            c.m.material.opacity = !mine ? 0.04 : strike ? 0.75 : 0.1 + t * 0.3;
          }
          if (strike && struck !== n) {
            const p = player();
            const i = Math.round((p.x - x) / side);
            const j = Math.round((p.z - z) / side);
            if (Math.abs(i) <= half && Math.abs(j) <= half && ((i + j) & 1) === (n & 1)) {
              hurt(dmg);
              struck = n;
            }
          }
          return n < beats;
        },
      };
    },
    // Uma fera atravessa a arena em linha reta, por uma faixa marcada antes.
    beast({ key, x, z, angle, span = 24, warn = 1, speed = 16, dmg = 22, color = '#ff7a1f' }) {
      const dx = Math.sin(angle),
        dz = Math.cos(angle);
      const lane = add(new THREE.Mesh(bar, flat(color, 0.3)));
      lane.position.set(x - (dx * span) / 2, 0.1, z - (dz * span) / 2);
      lane.rotation.y = angle;
      lane.scale.set(1.8, 1, span);
      const body = cube(key, 1.7);
      body.rotation.y = angle;
      let age = 0;
      let step = 0;
      return {
        meshes: [lane, body],
        update(dt) {
          age += dt;
          const run = age - warn;
          body.visible = run > 0;
          lane.material.opacity = run > 0 ? 0.18 : 0.25 + Math.sin(age * 18) * 0.12;
          if (run <= 0) return true;
          const s = run * speed - span / 2;
          const bx = x + dx * s,
            bz = z + dz * s;
          body.position.set(bx, Math.abs(Math.sin(run * 18)) * 0.4, bz);
          step -= dt;
          if (step <= 0) {
            step = 0.1;
            quake('mundo', bx, bz, 1.3);
          }
          if (Math.hypot(player().x - bx, player().z - bz) < 1.1) hurt(dmg);
          return s < span / 2;
        },
      };
    },
  };

  return {
    cast(kind, opts) {
      if (opts.x !== undefined) ring(opts.color || '#e0b23c', opts.x, opts.z, 0.4, 3, 0.6);
      return push(make[kind](opts));
    },
    update(dt) {
      list = list.filter((act) => act.update(dt) || (drop(act), false));
    },
    clear() {
      list.forEach(drop);
      list = [];
    },
  };
}
