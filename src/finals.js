// Os golpes que ficam vivos na arena: corpo de serpente, anel que fecha, feixes que giram,
// piso que alterna e feras que atravessam. Cada um avisa antes de valer.
import * as THREE from 'three';

const TURN = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createFinals({
  scene,
  geos,
  material,
  player,
  hurt,
  boss,
  ring,
  quake,
  dark,
  say,
  self,
}) {
  let list = [];
  let night = 0;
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
  const disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const column = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0);
  const glass = (tint, opacity) =>
    new THREE.MeshBasicMaterial({ color: tint, vertexColors: true, transparent: true, opacity });
  const ghost = (source, look) => {
    const copy = source.clone(true);
    copy.traverse((o) => {
      if (o.isMesh) o.material = look;
    });
    copy.visible = true;
    return add(copy);
  };
  const push = (act) => {
    list.push(act);
    return act;
  };
  const drop = (act) => {
    for (const m of act.meshes) {
      scene.remove(m);
      if (m.material && m.material !== material) m.material.dispose();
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

  Object.assign(make, {
    // A guirlanda se fecha em volta de você e as quatro feras rondam por fora. Uma de cada
    // vez, ela mira, risca o caminho e atravessa o círculo.
    cage({ x, z, r = 5, warn = 1.1, charges = 6, every = 1.05, aim = 0.75, dmg = 18 }) {
      const owner = boss();
      const n = 44;
      const leaves = Array.from({ length: n }, () => cube('leaf', 1.3));
      const beasts = ['lion', 'angel', 'bull', 'eagle'].map((key, i) => ({
        m: cube(key, 1.35),
        a: (i / 4) * TURN,
        run: null,
      }));
      const lanes = beasts.map(() => {
        const lane = add(new THREE.Mesh(bar, flat('#ff3d6e', 0.3)));
        lane.visible = false;
        return lane;
      });
      const orbit = r + 1.2;
      const speed = 15;
      say('A guirlanda se fechou: desvie das feras!', 2400);
      let age = 0;
      let next = warn + 0.5;
      let sent = 0;
      return {
        meshes: [...leaves, ...beasts.map((b) => b.m), ...lanes],
        update(dt) {
          age += dt;
          const now = r + 3 * Math.max(0, 1 - age / warn);
          leaves.forEach((m, i) => {
            const a = (i / n) * TURN + age * 0.3;
            m.position.set(x + Math.sin(a) * now, 0.2, z + Math.cos(a) * now);
            m.rotation.y = a;
          });
          const p = player();
          const d = Math.hypot(p.x - x, p.z - z);
          if (d > now - 0.5) {
            p.x = x + ((p.x - x) / d) * (now - 0.5);
            p.z = z + ((p.z - z) / d) * (now - 0.5);
          }
          // O Mundo assiste de fora.
          const q = owner.m.position;
          const far = Math.hypot(q.x - x, q.z - z) || 0.01;
          if (far < r + 3.5) {
            q.x = x + ((q.x - x) / far) * (r + 3.5);
            q.z = z + ((q.z - z || 0.01) / far) * (r + 3.5);
          }
          const idle = beasts.findIndex((b, i) => !b.run && i === sent % 4);
          if (sent < charges && age >= next && idle >= 0) {
            const beast = beasts[idle];
            const sx = x + Math.sin(beast.a) * orbit,
              sz = z + Math.cos(beast.a) * orbit;
            // Mira onde você está e vai até o outro lado do círculo.
            const angle = Math.atan2(p.x - sx, p.z - sz);
            const dx = Math.sin(angle),
              dz = Math.cos(angle);
            const span = Math.max(2, -2 * ((sx - x) * dx + (sz - z) * dz));
            beast.run = { sx, sz, dx, dz, span, t: 0 };
            const lane = lanes[idle];
            lane.visible = true;
            lane.position.set(sx, 0.12, sz);
            lane.rotation.y = angle;
            lane.scale.set(2, 1, span);
            sent++;
            next = age + every;
          }
          beasts.forEach((b, i) => {
            const run = b.run;
            if (!run) {
              b.a += dt * 0.9;
              b.m.position.set(x + Math.sin(b.a) * orbit, 0, z + Math.cos(b.a) * orbit);
              b.m.rotation.y = b.a + Math.PI / 2;
              return;
            }
            run.t += dt;
            const go = Math.max(0, run.t - aim) * speed;
            const s = Math.min(run.span, go);
            const bx = run.sx + run.dx * s,
              bz = run.sz + run.dz * s;
            b.m.position.set(bx, go > 0 ? Math.abs(Math.sin(run.t * 18)) * 0.4 : 0, bz);
            b.m.rotation.y = Math.atan2(run.dx, run.dz);
            lanes[i].material.opacity = go > 0 ? 0.18 : 0.3 + Math.sin(run.t * 20) * 0.14;
            if (go > 0 && Math.hypot(p.x - bx, p.z - bz) < 1) hurt(dmg);
            if (go >= run.span) {
              b.a = Math.atan2(bx - x, bz - z);
              b.run = null;
              lanes[i].visible = false;
            }
          });
          const busy = sent < charges || beasts.some((b) => b.run);
          return busy && owner.hp > 0;
        },
      };
    },
    // Quatro muralhas sobem e apertam: quem está dentro fica dentro.
    walls({ x, z, from = 6.5, to = 3.4, warn = 1, time = 4.6, dmg = 7 }) {
      const owner = boss();
      const n = 11;
      const meshes = Array.from({ length: n * 4 }, () => cube('stone', 1));
      let age = 0;
      return {
        meshes,
        update(dt) {
          age += dt;
          const live = age > warn;
          const h = from + (to - from) * Math.min(1, Math.max(0, age - warn) / (time * 0.7));
          meshes.forEach((m, i) => {
            const side = Math.floor(i / n);
            const along = (((i % n) + 0.5) / n) * 2 * h - h;
            const wx = side < 2 ? along : side === 2 ? -h : h;
            const wz = side < 2 ? (side ? h : -h) : along;
            m.scale.set((2 * h) / n / 0.7, live ? 2.3 : 0.25, (2 * h) / n / 0.7);
            m.position.set(x + wx, 0, z + wz);
            m.rotation.y = side < 2 ? 0 : Math.PI / 2;
          });
          if (live) {
            const p = player();
            const edge = h - 0.55;
            if (Math.abs(p.x - x) > edge || Math.abs(p.z - z) > edge) {
              p.x = Math.max(x - edge, Math.min(x + edge, p.x));
              p.z = Math.max(z - edge, Math.min(z + edge, p.z));
              hurt(dmg);
            }
          }
          return age < warn + time && owner.hp > 0;
        },
      };
    },
    // Uma fileira de lanças marcha pela arena; só há uma brecha.
    march({ x, z, angle, warn = 1.1, speed = 4.6, span = 16, dmg = 18, color = '#d9a83c' }) {
      const owner = boss();
      const dx = Math.sin(angle),
        dz = Math.cos(angle);
      const n = 17;
      const gap = (Math.random() - 0.5) * 6;
      const meshes = Array.from({ length: n }, () => cube('spear', 1.15));
      const line = add(new THREE.Mesh(bar, flat(color, 0.3)));
      let age = 0;
      return {
        meshes: [...meshes, line],
        update(dt) {
          age += dt;
          const s = Math.max(0, age - warn) * speed - span / 2;
          const cx = x + dx * s,
            cz = z + dz * s;
          meshes.forEach((m, i) => {
            const off = (i - (n - 1) / 2) * 0.85;
            m.visible = Math.abs(off - gap) > 1.25;
            m.position.set(
              cx + dz * off,
              age > warn ? Math.abs(Math.sin(age * 9 + i)) * 0.12 : -0.4,
              cz - dx * off,
            );
            m.rotation.y = angle;
          });
          line.visible = age <= warn;
          line.position.set(cx + dz * 7, 0.1, cz - dx * 7);
          line.rotation.y = angle - Math.PI / 2;
          line.scale.set(0.5, 1, 14);
          const p = player();
          const ahead = (p.x - cx) * dx + (p.z - cz) * dz;
          const off = (p.x - cx) * dz - (p.z - cz) * dx;
          if (age > warn && Math.abs(ahead) < 0.5 && Math.abs(off) < 7 && Math.abs(off - gap) > 1.1)
            hurt(dmg);
          return s < span / 2 && owner.hp > 0;
        },
      };
    },
    // Tudo escurece e o cone da lanterna procura você.
    lantern({ length = 10, half = 0.42, warn = 1, time = 4.2, speed = 1.15, dmg = 15 }) {
      const owner = boss();
      const cone = add(
        new THREE.Mesh(
          new THREE.CircleGeometry(1, 24, -Math.PI / 2 - half, half * 2).rotateX(-Math.PI / 2),
          flat('#ffe9a0', 0.2),
        ),
      );
      let age = 0;
      let at = null;
      const act = {
        meshes: [cone],
        dark: 0,
        update(dt) {
          age += dt;
          const q = owner.m.position;
          const p = player();
          const want = Math.atan2(p.x - q.x, p.z - q.z);
          if (at === null) at = want + 2;
          const live = age > warn;
          if (live) at += Math.max(-speed * dt, Math.min(speed * dt, wrap(want - at)));
          act.dark = 0.88 * Math.min(1, age / 0.6, (warn + time - age) / 0.5);
          cone.position.set(q.x, 0.22, q.z);
          cone.rotation.y = at;
          cone.scale.setScalar(length);
          cone.material.opacity = live ? 0.55 + Math.sin(age * 20) * 0.08 : 0.22;
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (live && d < length && Math.abs(wrap(want - at)) < half) hurt(dmg);
          return age < warn + time && owner.hp > 0;
        },
      };
      return act;
    },
    // No breu, só quem está numa luz acesa escapa.
    refuge({ x, z, lights = 3, r = 1.5, warn = 2.4, dmg = 24, half = 8, side = 1.6 }) {
      const owner = boss();
      const turn = Math.random() * TURN;
      const spots = Array.from({ length: lights }, (_, i) => {
        const a = turn + (i / lights) * TURN;
        const m = add(new THREE.Mesh(disc, flat('#ffe9a0', 0.6)));
        m.position.set(x + Math.sin(a) * 3.4, 0.2, z + Math.cos(a) * 3.4);
        return m;
      });
      // Uma coluna de luz em cada abrigo, para se ver de longe para onde correr.
      const pillars = spots.map((s) => {
        const m = add(new THREE.Mesh(column, flat('#fff3c4', 0.22)));
        m.position.copy(s.position);
        return m;
      });
      // O quadrado em volta das luzes: é nele que o céu desaba.
      const red = flat('#ff5a3d', 0.1);
      const lit = (px, pz, slack = 0) =>
        spots.some((m) => Math.hypot(px - m.position.x, pz - m.position.z) < r + slack);
      const tiles = [];
      const n = Math.floor(half / side);
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const tx = x + i * side,
            tz = z + j * side;
          if (lit(tx, tz, 0.3)) continue;
          const m = add(new THREE.Mesh(tile, red));
          m.position.set(tx, 0.12, tz);
          m.scale.setScalar(side * 0.94);
          tiles.push(m);
        }
      const rocks = tiles
        .filter((_, i) => i % 3 === 0)
        .map((t) => {
          const m = cube('rubble', 1.5);
          m.visible = false;
          m.userData = { at: t.position, late: Math.random() * 0.25 };
          return m;
        });
      say('O breu vai cair: corra para uma luz!', warn * 1000);
      let age = 0;
      let struck = false;
      const act = {
        meshes: [...spots, ...pillars, ...tiles, ...rocks],
        dark: 0,
        update(dt) {
          age += dt;
          act.dark = 0.9 * Math.min(1, age / 0.5, Math.max(0, warn + 0.6 - age) / 0.4);
          const k = Math.min(1, age / warn);
          spots.forEach((m) => m.scale.setScalar(r * (1.25 - k * 0.25)));
          pillars.forEach((m) => m.scale.set(r * 0.8, 5 + Math.sin(age * 12) * 0.4, r * 0.8));
          red.opacity = age < warn ? 0.12 + k * 0.3 + Math.sin(age * (8 + k * 16)) * 0.05 : 0.8;
          for (const m of rocks) {
            const down = Math.min(1, (age - warn * 0.65 - m.userData.late) / (warn * 0.35 - 0.25));
            m.visible = down > 0;
            m.position.set(m.userData.at.x, 9 * (1 - down * down), m.userData.at.z);
          }
          if (!struck && age >= warn) {
            struck = true;
            const p = player();
            const safe = lit(p.x, p.z) || Math.abs(p.x - x) > half || Math.abs(p.z - z) > half;
            for (let i = 0; i < 14; i++)
              quake('eremita', x + (Math.random() - 0.5) * 12, z + (Math.random() - 0.5) * 12, 0.8);
            if (!safe) hurt(dmg);
          }
          return age < warn + 0.6 && owner.hp > 0;
        },
      };
      return act;
    },
    // Um andar inteiro da torre tomba na sua direção; o entulho fica.
    slab({
      angle,
      length = 9,
      warn = 1.2,
      stay = 2.4,
      dmg = 26,
      key = 'floorblock',
      tint = '#ff7a3d',
    }) {
      const owner = boss();
      const q = { x: owner.m.position.x, z: owner.m.position.z };
      const lane = add(new THREE.Mesh(bar, flat(tint, 0.3)));
      lane.position.set(q.x, 0.1, q.z);
      lane.rotation.y = angle;
      lane.scale.set(2, 1, length);
      const floors = Math.round(length / 1.1);
      const meshes = Array.from({ length: floors }, () => cube(key, 1));
      let age = 0;
      let hit = false;
      return {
        meshes: [lane, ...meshes],
        update(dt) {
          age += dt;
          // De pé até quase o fim do aviso, depois tomba de uma vez.
          const k = Math.min(1, Math.max(0, age - warn * 0.55) / (warn * 0.45));
          const tilt = k * k * (Math.PI / 2);
          meshes.forEach((m, i) => {
            const d = 0.7 + i * 1.1;
            m.position.set(
              q.x + Math.sin(angle) * Math.sin(tilt) * d,
              Math.cos(tilt) * d * (age < warn ? 1 : 0.2),
              q.z + Math.cos(angle) * Math.sin(tilt) * d,
            );
            m.rotation.set(0, angle, 0);
            m.rotateX(tilt);
          });
          lane.material.opacity = age < warn ? 0.28 + Math.sin(age * 18) * 0.12 : 0.12;
          const p = player();
          const ahead = (p.x - q.x) * Math.sin(angle) + (p.z - q.z) * Math.cos(angle);
          const off = (p.x - q.x) * Math.cos(angle) - (p.z - q.z) * Math.sin(angle);
          const under = ahead > 0.5 && ahead < length && Math.abs(off) < 1.1;
          if (!hit && age >= warn) {
            hit = true;
            for (let d = 1.5; d < length; d += 2)
              quake('torre', q.x + Math.sin(angle) * d, q.z + Math.cos(angle) * d, 1.4);
            if (under) hurt(dmg);
          } else if (hit && under) hurt(8);
          return age < warn + stay && owner.hp > 0;
        },
      };
    },
    // O tremor da queda se abre em roda: passe pela brecha.
    wave({ warn = 0.7, speed = 4.2, max = 11, dmg = 18, gaps = 2 }) {
      const owner = boss();
      const q = { x: owner.m.position.x, z: owner.m.position.z };
      const n = 44;
      const meshes = Array.from({ length: n }, () => cube('rubble', 1));
      const turn = Math.random() * TURN;
      const open = (a) =>
        Array.from({ length: gaps }, (_, i) => turn + (i / gaps) * TURN).some(
          (g) => Math.abs(wrap(a - g)) < 0.42,
        );
      let age = 0;
      return {
        meshes,
        update(dt) {
          age += dt;
          const r = 1.6 + Math.max(0, age - warn) * speed;
          meshes.forEach((m, i) => {
            const a = (i / n) * TURN;
            m.visible = !open(a) && (age > warn || Math.sin(age * 30) > 0);
            m.position.set(q.x + Math.sin(a) * r, age > warn ? 0.1 : -0.3, q.z + Math.cos(a) * r);
            m.rotation.y = a + i;
          });
          const p = player();
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (age > warn && Math.abs(d - r) < 0.4 && !open(Math.atan2(p.x - q.x, p.z - q.z)))
            hurt(dmg);
          return r < max && owner.hp > 0;
        },
      };
    },
  });

  const dist = (p, a, b) => {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)),
    );
    return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
  };
  const line = (mesh, a, b, wide) => {
    mesh.position.set(a.x, 0.3, a.z);
    mesh.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    mesh.scale.set(wide, 1, Math.hypot(b.x - a.x, b.z - a.z));
  };

  Object.assign(make, {
    // Quatro Vaidades em volta de você: cada uma fere em linha reta; depois as falsas se quebram.
    mirrors({ x, z, far = 5, warn = 1.2, dmg = 18 }) {
      const owner = boss();
      const turn = (Math.floor(Math.random() * 2) * Math.PI) / 4;
      const real = Math.floor(Math.random() * 4);
      const look = glass('#bcd8ff', 0.85);
      const spots = Array.from({ length: 4 }, (_, i) => {
        const a = turn + (i / 4) * TURN;
        return { x: x + Math.sin(a) * far, z: z + Math.cos(a) * far, a };
      });
      owner.m.position.set(spots[real].x, owner.m.position.y, spots[real].z);
      const copies = spots
        .filter((_, i) => i !== real)
        .map((s) => {
          const c = ghost(owner.m, look);
          c.position.set(s.x, c.position.y, s.z);
          c.rotation.y = s.a + Math.PI;
          ring('#bcd8ff', s.x, s.z, 2.5, 0.4, 0.5);
          return c;
        });
      const lanes = spots.map((s) => {
        const m = add(new THREE.Mesh(bar, flat('#bcd8ff', 0.3)));
        line(m, s, { x: 2 * x - s.x, z: 2 * z - s.z }, 0.2);
        return m;
      });
      let age = 0;
      let broke = false;
      return {
        meshes: [...copies, ...lanes],
        update(dt) {
          age += dt;
          const live = age > warn;
          for (const m of lanes) {
            m.scale.x = live ? 1.3 : 0.2;
            m.material.opacity = live ? 0.85 : 0.3 + Math.sin(age * 20) * 0.12;
          }
          if (live && !broke) {
            broke = true;
            for (const s of spots) quake('vaidade', s.x, s.z, 1.5);
          }
          const p = player();
          if (live && spots.some((s) => dist(p, s, { x: 2 * x - s.x, z: 2 * z - s.z }) < 0.75))
            hurt(dmg);
          return age < warn + 0.45 && owner.hp > 0;
        },
      };
    },
    // O seu reflexo refaz o seu caminho com atraso: não volte por onde passou.
    echo({ delay = 1.5, time = 6, dmg = 14 }) {
      const owner = boss();
      const copy = ghost(self(), glass('#ff8fd0', 0.7));
      copy.visible = false;
      const trail = [];
      say('Seu reflexo repete seus passos: não pare!', 2400);
      let age = 0;
      return {
        meshes: [copy],
        update(dt) {
          age += dt;
          const me = self();
          trail.push({ t: age, x: me.position.x, z: me.position.z, r: me.rotation.y });
          while (trail.length > 1 && trail[1].t <= age - delay) trail.shift();
          const s = trail[0];
          copy.visible = age > delay;
          copy.position.set(s.x, me.position.y, s.z);
          copy.rotation.y = s.r;
          if (copy.visible && Math.hypot(me.position.x - s.x, me.position.z - s.z) < 0.6) hurt(dmg);
          return age < delay + time && owner.hp > 0;
        },
      };
    },
    // Duas pontas e um fio vermelho: o par roda em volta, e o fio varre a arena.
    thread({ x, z, far = 5.5, warn = 1.1, time = 5.5, spin = 0.75, dmg = 16 }) {
      const owner = boss();
      const pair = ghost(owner.m, glass('#ff6a8a', 0.8));
      const cord = add(new THREE.Mesh(bar, flat('#ff2a55', 0.4)));
      let age = 0;
      let a = Math.atan2(x - owner.m.position.x, z - owner.m.position.z);
      return {
        meshes: [pair, cord],
        update(dt) {
          age += dt;
          const live = age > warn;
          if (live) a += spin * dt;
          pair.position.set(x + Math.sin(a) * far, pair.position.y, z + Math.cos(a) * far);
          pair.rotation.y = a + Math.PI;
          const q = owner.m.position;
          line(cord, q, pair.position, live ? 0.45 : 0.1);
          cord.material.opacity = live ? 0.95 : 0.45;
          if (live && dist(player(), q, pair.position) < 0.5) hurt(dmg);
          return age < warn + time && owner.hp > 0;
        },
      };
    },
    // Amarrada: se você se afasta demais, o fio puxa de volta.
    leash({ reach = 5.5, warn = 1, time = 5, dmg = 10 }) {
      const owner = boss();
      const cord = add(new THREE.Mesh(bar, flat('#ff2a55', 0.9)));
      const edge = add(
        new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1, 64).rotateX(-Math.PI / 2),
          flat('#ff2a55', 0.5),
        ),
      );
      say('O Ciúme te amarrou: não se afaste!', 2200);
      let age = 0;
      return {
        meshes: [cord, edge],
        update(dt) {
          age += dt;
          const live = age > warn;
          const q = owner.m.position;
          const p = player();
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          edge.position.set(q.x, 0.2, q.z);
          edge.scale.setScalar(live ? reach : reach + (warn - age) * 6);
          line(cord, q, p, 0.12);
          if (live && d > reach) {
            const back = Math.min(d - reach, 7 * dt);
            p.x -= ((p.x - q.x) / d) * back;
            p.z -= ((p.z - q.z) / d) * back;
            hurt(dmg);
          }
          return age < warn + time && owner.hp > 0;
        },
      };
    },
    // Transbordou: só as ilhas de pedra ficam de fora, e elas afundam uma a uma.
    flood({ x, z, half = 9, r = 1.7, warn = 1.8, time = 6, every = 1.7, dmg = 13 }) {
      const owner = boss();
      const wine = add(new THREE.Mesh(tile, flat('#b13fd0', 0.1)));
      wine.position.set(x, 0.1, z);
      wine.scale.setScalar(half * 2);
      const stone = flat('#d9c8a0', 0.95);
      const islands = Array.from({ length: 4 }, () => {
        const m = add(new THREE.Mesh(disc, stone.clone()));
        m.userData.born = 0;
        return m;
      });
      // Cada ilha nasce perto da anterior, para dar para pular de uma para outra.
      let last = { x: player().x, z: player().z };
      const place = (m, born, a = Math.random() * TURN) => {
        const step = 3.6;
        const nx = Math.max(x - 6, Math.min(x + 6, last.x + Math.sin(a) * step));
        const nz = Math.max(z - 6, Math.min(z + 6, last.z + Math.cos(a) * step));
        last = { x: nx, z: nz };
        m.position.set(nx, 0.2, nz);
        m.userData.born = born;
      };
      islands.forEach((m, i) => place(m, i * every, (i * TURN) / 4));
      say('Vai transbordar: suba nas ilhas!', warn * 1000);
      let age = 0;
      return {
        meshes: [wine, ...islands],
        update(dt) {
          age += dt;
          const live = age > warn;
          wine.material.opacity = live ? 0.66 + Math.sin(age * 5) * 0.06 : 0.1 + (age / warn) * 0.2;
          const life = every * islands.length;
          let safe = false;
          const p = player();
          for (const m of islands) {
            const lived = age - warn - m.userData.born + life - every;
            if (lived > life) place(m, age - warn + every);
            const left = life - lived;
            const size = r * Math.max(0.05, Math.min(1, left / every + 0.25));
            m.scale.setScalar(size);
            if (Math.hypot(p.x - m.position.x, p.z - m.position.z) < size) safe = true;
          }
          if (live && !safe && Math.abs(p.x - x) < half && Math.abs(p.z - z) < half) hurt(dmg);
          return age < warn + time && owner.hp > 0;
        },
      };
    },
  });

  Object.assign(make, {
    // Bebeu além da conta: incha, vem atrás e estoura. É só sair de perto.
    gorge({ reach = 10.5, warn = 3.8, chase = 1, dmg = 40 }) {
      const owner = boss();
      const base = owner.m.scale.x;
      const area = add(new THREE.Mesh(disc, flat('#e0409a', 0.2)));
      const fill = add(new THREE.Mesh(disc, flat('#ff4f86', 0.4)));
      const rim = add(
        new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1, 64).rotateX(-Math.PI / 2),
          flat('#fff3c4', 0.9),
        ),
      );
      say('Ele bebeu demais e vai estourar: corra para longe!', warn * 1000);
      let age = 0;
      let burst = false;
      return {
        meshes: [area, fill, rim],
        update(dt) {
          age += dt;
          const k = Math.min(1, age / warn);
          const q = owner.m.position;
          const p = player();
          if (!burst) {
            const d = Math.hypot(p.x - q.x, p.z - q.z) || 1;
            q.x += ((p.x - q.x) / d) * chase * dt;
            q.z += ((p.z - q.z) / d) * chase * dt;
            owner.m.scale.setScalar(
              base * (1 + k * 1.15 + Math.sin(age * (10 + k * 25)) * 0.04 * k),
            );
          }
          for (const m of [area, fill, rim]) m.position.set(q.x, 0.14, q.z);
          fill.position.y = 0.16;
          rim.position.y = 0.18;
          area.scale.setScalar(reach);
          rim.scale.setScalar(reach);
          fill.scale.setScalar(Math.max(0.01, reach * k));
          if (!burst && age >= warn) {
            burst = true;
            owner.m.scale.setScalar(base);
            fill.material.opacity = 0.9;
            quake('excesso', q.x, q.z, reach);
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * TURN;
              quake('excesso', q.x + Math.sin(a) * reach * 0.7, q.z + Math.cos(a) * reach * 0.7, 1);
            }
            ring('#f0b0ff', q.x, q.z, 1, reach, 0.4);
            if (Math.hypot(p.x - q.x, p.z - q.z) < reach) hurt(dmg);
          }
          return age < warn + 0.35 && owner.hp > 0;
        },
      };
    },
    // O banquete: taças que vão atrás de você. No terceiro gole, estoura; o que sobrar derrama.
    feast({ x, z, count = 14, time = 5.5, chase = 1.25, sip = 32, spill = 18 }) {
      const owner = boss();
      const goblets = Array.from({ length: count }, (_, i) => {
        const m = cube('goblet', 1.15);
        const a = (i / count) * TURN + Math.random() * 0.4;
        const d = 2.8 + (i % 3) * 1.6;
        m.position.set(x + Math.sin(a) * d, 0, z + Math.cos(a) * d);
        return m;
      });
      const puddles = goblets.map(() => {
        const m = add(new THREE.Mesh(disc, flat('#c04bd9', 0.3)));
        m.visible = false;
        return m;
      });
      const sips = Array.from({ length: 3 }, () => cube('drop', 0.9));
      say('Cada gole pesa: no terceiro, você estoura!', 2600);
      let age = 0;
      let drunk = 0;
      let spilled = false;
      return {
        meshes: [...goblets, ...puddles, ...sips],
        update(dt) {
          age += dt;
          const p = player();
          for (const m of goblets) {
            if (!m.userData.gone && age < time) {
              const dx = p.x - m.position.x,
                dz = p.z - m.position.z;
              const d = Math.hypot(dx, dz) || 1;
              if (age > 0.9) {
                m.position.x += (dx / d) * chase * dt;
                m.position.z += (dz / d) * chase * dt;
              }
              m.position.y = Math.abs(Math.sin(age * 5 + d)) * 0.3;
              m.rotation.y += dt * 2;
              if (age > 0.9 && d < 0.65) {
                m.userData.gone = true;
                m.visible = false;
                ring('#f0b0ff', p.x, p.z, 0.4, 1.6, 0.35);
                if (++drunk === 3) {
                  drunk = 0;
                  quake('excesso', p.x, p.z, 2.5);
                  hurt(sip);
                }
              }
            }
          }
          sips.forEach((m, i) => {
            const a = age * 3 + (i / 3) * TURN;
            m.visible = i < drunk;
            m.position.set(p.x + Math.sin(a) * 0.9, 1.5, p.z + Math.cos(a) * 0.9);
          });
          // As que sobraram tombam: cada uma vira uma poça que estoura.
          if (age >= time) {
            goblets.forEach((m, i) => {
              if (m.userData.gone) return;
              m.rotation.z = Math.min(1.5, (age - time) * 4);
              puddles[i].visible = true;
              puddles[i].position.set(m.position.x, 0.14, m.position.z);
              puddles[i].scale.setScalar(1.35);
              puddles[i].material.opacity = age < time + 0.8 ? 0.35 : 0.85;
              if (age >= time + 0.8 && Math.hypot(p.x - m.position.x, p.z - m.position.z) < 1.35)
                hurt(spill);
            });
            if (!spilled && age >= time + 0.8) {
              spilled = true;
              for (const m of goblets)
                if (!m.userData.gone) quake('excesso', m.position.x, m.position.z, 0.9);
            }
          }
          return age < time + 1.2 && owner.hp > 0;
        },
      };
    },
  });

  Object.assign(make, {
    // Areia movediça: o chão te puxa para o buraco. Ande contra.
    sink({ x, z, r = 6.5, warn = 0.8, time = 5, pull = 2.5, dmg = 14 }) {
      const owner = boss();
      const sand = add(new THREE.Mesh(disc, flat('#d9a35a', 0.2)));
      sand.position.set(x, 0.11, z);
      sand.scale.setScalar(r);
      const pit = add(new THREE.Mesh(disc, flat('#3a1c10', 0.85)));
      pit.position.set(x, 0.14, z);
      const grains = Array.from({ length: 48 }, () => cube('grain', 1));
      say('Areia movediça: ande contra!', 2200);
      let age = 0;
      return {
        meshes: [sand, pit, ...grains],
        update(dt) {
          age += dt;
          const live = age > warn;
          sand.material.opacity = live ? 0.62 : 0.25 + Math.sin(age * 16) * 0.1;
          pit.scale.setScalar(Math.min(1.5, age * 1.4));
          // Grãos descendo em espiral: é o que mostra para onde puxa.
          grains.forEach((m, i) => {
            const k = (i / grains.length + age * 0.35) % 1;
            const a = (i % 4) * (TURN / 4) + k * 5 + age;
            const d = r * (1 - k);
            m.position.set(x + Math.sin(a) * d, 0.1, z + Math.cos(a) * d);
          });
          const p = player();
          const d = Math.hypot(p.x - x, p.z - z) || 1;
          if (live && d < r) {
            const step = Math.min(d, pull * dt);
            p.x -= ((p.x - x) / d) * step;
            p.z -= ((p.z - z) / d) * step;
            if (d < 1.5) hurt(dmg);
          }
          return age < warn + time && owner.hp > 0;
        },
      };
    },
    // Ela some. Só o rastro mostra por onde vem, até o bote.
    stalk({ time = 2.8, speed = 3.2, pounce = 0.8, r = 2.3, dmg = 26 }) {
      const owner = boss();
      const at = { x: owner.m.position.x, z: owner.m.position.z };
      // Um sulco na areia, do mesmo marrom do fundo da areia movediça, que afina para trás.
      const paint = flat('#3a1c10', 0.85);
      const trail = Array.from({ length: 48 }, () => {
        const m = add(new THREE.Mesh(disc, paint));
        m.visible = false;
        return m;
      });
      const mark = add(new THREE.Mesh(disc, flat('#ff7a3d', 0.4)));
      mark.visible = false;
      say('A Miragem sumiu: siga o rastro!', 2200);
      let age = 0;
      let next = 0;
      let step = 0;
      let spot = null;
      let done = false;
      return {
        meshes: [...trail, mark],
        update(dt) {
          age += dt;
          const p = player();
          if (age < time) {
            owner.m.visible = false;
            const d = Math.hypot(p.x - at.x, p.z - at.z) || 1;
            const go = Math.min(Math.max(0, d - 1), speed * dt);
            at.x += ((p.x - at.x) / d) * go;
            at.z += ((p.z - at.z) / d) * go;
            if (age >= next) {
              next = age + 0.06;
              const m = trail[step++ % trail.length];
              m.visible = true;
              m.position.set(at.x, 0.17, at.z);
            }
          } else if (!done) {
            owner.m.visible = false;
            if (!spot) {
              spot = { x: p.x, z: p.z };
              mark.visible = true;
              mark.position.set(spot.x, 0.14, spot.z);
            }
            const k = Math.min(1, (age - time) / pounce);
            mark.scale.setScalar(r * k);
            if (k >= 1) {
              done = true;
              mark.visible = false;
              owner.m.position.set(spot.x, owner.m.position.y, spot.z);
              owner.m.visible = true;
              quake('miragem', spot.x, spot.z, r * 1.6);
              if (Math.hypot(p.x - spot.x, p.z - spot.z) < r) hurt(dmg);
            }
          }
          trail.forEach((m, i) => {
            const old = (step - 1 - i + trail.length * 2) % trail.length;
            m.scale.setScalar(0.34 * (1 - (old / trail.length) * 0.75));
          });
          return age < time + pounce + 0.3 && owner.hp > 0;
        },
      };
    },
    // A balança vira: o chão inteiro entorta e você escorrega para os espinhos. Depois vira de novo.
    tilt({ x, z, half = 5.5, warn = 1, time = 6, force = 2.4, dmg = 16 }) {
      const owner = boss();
      const first = Math.random() < 0.5 ? -1 : 1;
      const spikes = Array.from({ length: 16 }, () => cube('thorn', 1.3));
      const arrows = Array.from({ length: 20 }, () => cube('arrow', 1.4));
      say('O chão entortou: não escorregue!', 2200);
      let age = 0;
      return {
        meshes: [...spikes, ...arrows],
        update(dt) {
          age += dt;
          const live = age > warn;
          const side = age < warn + time / 2 ? first : -first;
          spikes.forEach((m, i) => m.position.set(x + side * half, 0, z + (i - 7.5) * 0.8));
          arrows.forEach((m, i) => {
            const k = (i % 5) * 2 + ((age * 3 * (live ? 1 : 0.4)) % 2);
            m.position.set(x + side * (k - 5), 0.12, z + (Math.floor(i / 5) - 1.5) * 2.6);
            m.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          });
          const p = player();
          if (live && Math.abs(p.z - z) < 7) {
            p.x += side * force * dt;
            if ((p.x - x) * side > half - 0.6) {
              p.x = x + side * (half - 0.6);
              hurt(dmg);
            }
          }
          return age < warn + time && owner.hp > 0;
        },
      };
    },
    // Os dois pratos gigantes despencam, um de cada vez, onde você está.
    pans({ count = 4, every = 0.9, r = 2.6, dmg = 24 }) {
      const owner = boss();
      const marks = Array.from({ length: count }, () => {
        const m = add(new THREE.Mesh(disc, flat('#ffe45c', 0.35)));
        m.visible = false;
        return m;
      });
      const plates = marks.map(() => {
        const m = cube('pan', r / 1.5);
        m.visible = false;
        return m;
      });
      const hit = [];
      let age = 0;
      return {
        meshes: [...marks, ...plates],
        update(dt) {
          age += dt;
          const p = player();
          marks.forEach((mark, i) => {
            const t = age - i * every;
            if (t < 0) return;
            if (!mark.userData.set) {
              mark.userData.set = true;
              mark.position.set(p.x, 0.13 + i * 0.003, p.z);
              mark.visible = true;
            }
            const k = Math.min(1, t / 1.1);
            mark.scale.setScalar(r * (0.4 + k * 0.6));
            const plate = plates[i];
            plate.visible = t > 0.5 && t < 1.7;
            plate.position.set(mark.position.x, 9 * (1 - k * k * k), mark.position.z);
            if (!hit[i] && k >= 1) {
              hit[i] = true;
              quake('balanca', mark.position.x, mark.position.z, r * 1.5);
              if (Math.hypot(p.x - mark.position.x, p.z - mark.position.z) < r) hurt(dmg);
            }
            if (t > 1.5) mark.visible = false;
          });
          return age < (count - 1) * every + 1.8 && owner.hp > 0;
        },
      };
    },
    // O sol queima tudo, menos a sombra que cada pedra projeta.
    shadows({ x, z, warn = 2.8, long = 3.4, wide = 1.8, dmg = 40, half = 10 }) {
      const owner = boss();
      const a = Math.random() * TURN;
      const dx = Math.sin(a),
        dz = Math.cos(a);
      const glare = add(new THREE.Mesh(tile, flat('#ff9a1f', 0.1)));
      glare.position.set(x, 0.1, z);
      glare.scale.setScalar(half * 2);
      const sun = cube('sun', 1.6);
      sun.position.set(x - dx * 8, 1.5, z - dz * 8);
      const rocks = Array.from({ length: 4 }, (_, i) => {
        const b = a + Math.PI / 4 + (i / 4) * TURN;
        const m = cube('boulder', 1.5);
        m.position.set(x + Math.sin(b) * 3.3, 0, z + Math.cos(b) * 3.3);
        return m;
      });
      const shades = rocks.map((rock) => {
        const m = add(new THREE.Mesh(bar, flat('#140a22', 0.75)));
        m.position.set(rock.position.x + dx * 0.4, 0.2, rock.position.z + dz * 0.4);
        m.rotation.y = a;
        m.scale.set(wide, 1, long);
        return m;
      });
      const hidden = (p) =>
        rocks.some((rock) => {
          const px = p.x - rock.position.x,
            pz = p.z - rock.position.z;
          const ahead = px * dx + pz * dz;
          const off = px * dz - pz * dx;
          return ahead > 0.2 && ahead < long + 0.4 && Math.abs(off) < wide / 2;
        });
      say('O sol vai queimar: entre na sombra de uma pedra!', warn * 1000);
      let age = 0;
      let struck = false;
      return {
        meshes: [glare, sun, ...rocks, ...shades],
        update(dt) {
          age += dt;
          const k = Math.min(1, age / warn);
          glare.material.opacity = age < warn ? 0.1 + k * 0.3 : 0.8;
          sun.scale.setScalar(1.6 * (0.6 + k * 0.8));
          sun.rotation.y += dt * 3;
          if (!struck && age >= warn) {
            struck = true;
            const p = player();
            quake('solNegro', x, z, 6);
            if (!hidden(p)) hurt(dmg);
          }
          return age < warn + 0.6 && owner.hp > 0;
        },
      };
    },
    // O olho abre: quem se mexe é visto.
    stare({ x, z, times = 2, warn = 1.2, watch = 1.6, half = 12, dmg = 14 }) {
      const owner = boss();
      const floor = add(new THREE.Mesh(tile, flat('#ffd23f', 0.1)));
      floor.position.set(x, 0.1, z);
      floor.scale.setScalar(half * 2);
      say('Quando o olho abrir, PARE!', warn * 1000 + 600);
      const cycle = warn + watch + 0.7;
      let age = 0;
      let last = null;
      return {
        meshes: [floor],
        update(dt) {
          age += dt;
          const t = age % cycle;
          const open = t > warn && t < warn + watch;
          const blink = t < warn && Math.sin(t * t * 22) > 0;
          floor.material.color.set(open ? '#d81f3a' : '#ffd23f');
          floor.material.opacity = open ? 0.55 : blink ? 0.3 : 0.06;
          // O olho do próprio Sol: fechado no aviso e no descanso, escancarado no golpe.
          owner.m.body.shut = !open;
          const p = player();
          // Um instante de tolerância para soltar o controle.
          if (open && t > warn + 0.2 && last && Math.hypot(p.x - last.x, p.z - last.z) > 0.8 * dt)
            hurt(dmg);
          last = { x: p.x, z: p.z };
          const going = age < cycle * times && owner.hp > 0;
          if (!going) delete owner.m.body.shut;
          return going;
        },
      };
    },
  });

  const shade = () => {
    const want = list.reduce((k, act) => Math.max(k, act.dark || 0), 0);
    if (want !== night) dark((night = want));
  };

  return {
    cast(kind, opts) {
      // Sem chefe em campo (ele caiu no mesmo instante), não há golpe.
      if (!boss()) return null;
      if (opts.x !== undefined) ring(opts.color || '#e0b23c', opts.x, opts.z, 0.4, 3, 0.6);
      return push(make[kind](opts));
    },
    update(dt) {
      list = list.filter((act) => act.update(dt) || (drop(act), false));
      shade();
    },
    clear() {
      list.forEach(drop);
      list = [];
      shade();
    },
  };
}
