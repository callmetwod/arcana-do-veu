// Os ataques automáticos. Cada personagem usa um; os arcanos valem para todos.
import * as THREE from 'three';
import { M, geo, glowMat, scene } from './world.js';
import { MODEL } from './models.js';
import { burst, ring, ringGeo, zap } from './effects.js';
import { beep } from './audio.js';
import { sfx } from './sfx.js';
import { weaponSpec } from './rules.js';
import { rand } from './utils.js';

const disc = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
const flat = (color, opacity) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
const pillar = new THREE.CylinderGeometry(0.55, 0.9, 9, 14, 1, true).translate(0, 4.5, 0);
const glowing = (color, opacity) => {
  const m = flat(color, opacity);
  m.blending = THREE.AdditiveBlending;
  return m;
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// game: { player, stats, color, enemies, nearest, damage, boss, swing }
export function createArsenal(game) {
  let shots = [];
  let clouds = [];
  let swipes = [];
  let orbiters = [];
  let beams = [];
  let cool = 0.3;
  let angle = 0;

  function drop(list) {
    for (const item of list) {
      scene.remove(item.m);
      if (item.own) {
        item.m.material.dispose();
        if (item.own === 'mesh') item.m.geometry.dispose();
      }
    }
    return [];
  }
  function dropBeams(list) {
    for (const b of list) {
      scene.remove(b.m);
      b.m.material.dispose();
      for (const child of b.m.children) child.material.dispose();
    }
    return [];
  }
  function clear() {
    shots = drop(shots);
    clouds = drop(clouds);
    swipes = drop(swipes);
    orbiters = drop(orbiters);
    beams = dropBeams(beams);
    cool = 0.3;
    angle = 0;
  }

  // Um golpe de qualquer arma: aplica crítico e os efeitos do orixá e dos arcanos.
  function hit(e, base, { dir, push = 4, chance = 1, seen } = {}) {
    const s = game.stats();
    const crit = Math.random() < s.crit;
    const amount = base * (crit ? 2.2 : 1) * rand(0.9, 1.1);
    const p = e.m.position;
    if (s.burn) {
      e.burn = 3;
      e.venom = false;
      e.burnD = amount * s.burn;
    }
    if (s.slow) e.slow = 1.5;
    if (!e.d.boss && dir !== undefined) {
      e.kx += Math.sin(dir) * push;
      e.kz += Math.cos(dir) * push;
    }
    burst(p.x, 0.8, p.z, game.color(), 3, 2);
    if (s.chain && Math.random() < chance) {
      const other = game.nearest(p, 4, seen || new Set([e]));
      if (other) {
        zap(p, other.m.position, '#ffe45c');
        game.damage(other, amount * 0.5, '#ffe45c');
      }
    }
    game.damage(e, amount, crit ? '#ffd23f' : '#fff');
  }

  const angleTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

  function throwCards(spec, p) {
    const target = game.nearest(p, 7.5 + game.stats().range);
    if (!target) return false;
    const base = angleTo(p, target.m.position);
    for (let i = 0; i < spec.amount; i++) {
      const a = base + (i - (spec.amount - 1) / 2) * 0.2;
      const m = M(geo('card', MODEL.card), glowMat);
      m.position.set(p.x, 0.7, p.z);
      m.rotation.set(-Math.PI / 2.4, a, 0, 'YXZ');
      scene.add(m);
      shots.push({ m, a, speed: 13, life: spec.life, pierce: spec.pierce, hit: new Set() });
    }
    beep(620, 0.05, 'square', 0.018, -300);
    return true;
  }

  function throwDice(spec, p) {
    const target = game.nearest(p, spec.reach);
    if (!target) return false;
    const base = angleTo(p, target.m.position);
    // O primeiro vai direto no alvo; os outros procuram quem mais estiver por perto.
    const aimed = new Set([target]);
    for (let i = 0; i < spec.amount; i++) {
      let a = base;
      if (i) {
        const other = game.nearest(p, spec.reach, aimed);
        if (other) {
          aimed.add(other);
          a = angleTo(p, other.m.position);
        } else a += (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.1;
      }
      const m = M(geo('die', MODEL.die), glowMat);
      m.position.set(p.x, 0.7, p.z);
      scene.add(m);
      shots.push({ m, a, speed: 11, life: 1.4, bounces: spec.bounces, die: true, hit: new Set() });
    }
    beep(340, 0.06, 'square', 0.025, 200);
    return true;
  }

  function smoke(spec, p) {
    const near = game
      .enemies()
      .filter((e) => dist(e.m.position, p) < 8)
      .sort(
        (a, b) =>
          Boolean(b.d.boss) - Boolean(a.d.boss) || dist(a.m.position, p) - dist(b.m.position, p),
      );
    if (!near.length) return false;
    for (let i = 0; i < spec.amount; i++) {
      const at = near[(i * 3) % near.length].m.position;
      const m = M(disc, flat('#9dffc4', 0.45));
      m.position.set(at.x, 0.12, at.z);
      m.scale.setScalar(spec.radius);
      // Borda clara para a área da fumaça ficar legível no chão verde.
      const rim = new THREE.Mesh(ringGeo, flat('#e6fff0', 0.9));
      rim.position.y = 0.02;
      m.add(rim);
      scene.add(m);
      clouds.push({ m, own: true, t: spec.duration, tick: 0, radius: spec.radius });
      ring('#c9ffd9', at.x, at.z, 0.2, spec.radius, 0.3);
    }
    beep(180, 0.25, 'sine', 0.04, -60);
    return true;
  }

  function sweep(spec, p) {
    const target = game.nearest(p, spec.reach + 1);
    if (!target) return false;
    const base = angleTo(p, target.m.position);
    const struck = new Set();
    for (let i = 0; i < spec.amount; i++) {
      const a = base + (i * 6.283) / spec.amount;
      // O ângulo é medido no plano XY; ao deitar, a frente (+z) fica em -90°.
      const shape = new THREE.RingGeometry(
        spec.reach * 0.55,
        spec.reach,
        24,
        1,
        -Math.PI / 2 - spec.arc,
        spec.arc * 2,
      ).rotateX(-Math.PI / 2);
      const m = M(shape, flat('#d9ff9a', 0.75));
      m.position.set(p.x, 0.15, p.z);
      m.rotation.y = a;
      scene.add(m);
      swipes.push({ m, own: 'mesh', t: 0.3 });
      for (const e of [...game.enemies()]) {
        const to = angleTo(p, e.m.position);
        const off = Math.abs(Math.atan2(Math.sin(to - a), Math.cos(to - a)));
        if (!struck.has(e) && dist(e.m.position, p) < spec.reach + e.r && off <= spec.arc) {
          struck.add(e);
          hit(e, spec.damage, { dir: to, push: 9 });
        }
      }
      burst(p.x + Math.sin(a) * 1.6, 0.8, p.z + Math.cos(a) * 1.6, '#7ddc6f', 6, 2);
    }
    beep(240, 0.09, 'triangle', 0.05, 180);
    return true;
  }

  // Clara: a oração chama a luz sobre os espíritos, o chefe primeiro.
  function pray(spec, p) {
    const near = game
      .enemies()
      .filter((e) => e.hp > 0 && dist(e.m.position, p) < spec.reach)
      .sort(
        (a, b) =>
          Boolean(b.d.boss) - Boolean(a.d.boss) || dist(a.m.position, p) - dist(b.m.position, p),
      );
    if (!near.length) return false;
    const picked = [];
    // Cada feixe procura um lugar que os outros ainda não alcançam.
    for (let i = 0; i < spec.amount; i++)
      picked.push(
        near.find((e) => picked.every((o) => dist(e.m.position, o.m.position) > spec.radius)) ||
          near[i % near.length],
      );
    for (const target of picked) {
      const m = M(ringGeo, flat('#fff0b8', 0.9));
      m.position.set(target.m.position.x, 0.14, target.m.position.z);
      m.scale.setScalar(spec.radius);
      const light = new THREE.Mesh(pillar, glowing('#ffd76a', 0));
      light.scale.set(0.7, 1, 0.7);
      m.add(light);
      scene.add(m);
      beams.push({ m, target, t: 0, radius: spec.radius, struck: false });
    }
    sfx.prayer();
    return true;
  }

  function updateBeams(dt, spec) {
    for (const b of beams) {
      b.t += dt;
      const q = b.m.position;
      const light = b.m.children[0];
      if (!b.struck) {
        if (spec.follow && b.target.hp > 0)
          q.set(b.target.m.position.x, q.y, b.target.m.position.z);
        light.material.opacity = (b.t / spec.delay) * 0.25;
        if (b.t < spec.delay) continue;
        b.struck = true;
        for (const e of [...game.enemies()])
          if (dist(e.m.position, q) < b.radius + e.r * 0.5) hit(e, spec.damage, { chance: 0.3 });
        burst(q.x, 0.4, q.z, '#ffe9a8', 10, 2.5);
      }
      const fade = Math.max(0, 1 - (b.t - spec.delay) / 0.35);
      light.material.opacity = fade * 0.55;
      b.m.material.opacity = fade * 0.9;
    }
    beams = beams.filter((b) => b.t < spec.delay + 0.35 || (dropBeams([b]), false));
  }

  function orbit(spec, p, dt, cards) {
    while (orbiters.length < cards) {
      const m = M(geo('card', MODEL.card), glowMat);
      scene.add(m);
      orbiters.push({ m });
    }
    angle += spec.spin * dt;
    orbiters.forEach((o, i) => {
      const a = angle + (i * 6.283) / orbiters.length;
      o.m.position.set(p.x + Math.cos(a) * spec.radius, 0.6, p.z + Math.sin(a) * spec.radius);
      o.m.rotation.set(-1, -a, 0, 'YXZ');
    });
  }

  // Só a Morgana tem cartas em órbita: nenhum arcano copia o ataque de outra personagem.
  function updateOrbit(dt, p) {
    if (game.weapon() !== 'orbita') return;
    const spec = weaponSpec('orbita', game.stats());
    orbit(spec, p, dt, spec.amount);
    for (const o of orbiters)
      for (const e of [...game.enemies()])
        if (e.orbitCd <= 0 && dist(e.m.position, o.m.position) < e.r + spec.size) {
          e.orbitCd = spec.cooldown;
          hit(e, spec.damage, { dir: angleTo(p, e.m.position), push: 5, chance: 0.35 });
        }
  }

  function updateShots(dt, spec) {
    const s = game.stats();
    for (const c of shots) {
      const q = c.m.position;
      if (s.homing && !c.die) {
        const t = game.nearest(q, 5, c.hit);
        if (t) {
          const w = angleTo(q, t.m.position);
          c.a += Math.atan2(Math.sin(w - c.a), Math.cos(w - c.a)) * Math.min(1, s.homing * dt);
        }
      }
      q.x += Math.sin(c.a) * c.speed * dt;
      q.z += Math.cos(c.a) * c.speed * dt;
      c.m.rotation.y += dt * 16;
      if (c.die) c.m.rotation.x += dt * 12;
      c.life -= dt;
      for (const e of game.enemies())
        if (e.hp > 0 && !c.hit.has(e) && dist(e.m.position, q) < e.r + 0.3) {
          c.hit.add(e);
          hit(e, spec.damage, { dir: c.a, seen: c.hit });
          // Com um chefe em cena, os menores não seguram cartas nem dados.
          if (game.boss() && !e.d.boss) continue;
          if (c.die) {
            const next = c.bounces-- > 0 && game.nearest(q, 5 + s.range, c.hit);
            if (next) {
              c.a = angleTo(q, next.m.position);
              c.life = 0.9;
            } else c.life = 0;
          } else if (c.pierce-- <= 0) c.life = 0;
          break;
        }
    }
    shots = shots.filter((c) => c.life > 0 || (scene.remove(c.m), false));
  }

  function updateClouds(dt, spec) {
    for (const c of clouds) {
      c.t -= dt;
      c.tick -= dt;
      const q = c.m.position;
      if (spec.drift) {
        const t = game.nearest(q, 5);
        if (t) {
          q.x += Math.sign(t.m.position.x - q.x) * spec.drift * dt;
          q.z += Math.sign(t.m.position.z - q.z) * spec.drift * dt;
        }
      }
      if (Math.random() < dt * 30)
        burst(q.x + rand(-1, 1), 0.3, q.z + rand(-1, 1), '#c9ffd9', 1, 0.5);
      c.m.material.opacity = Math.min(0.45, c.t * 0.7);
      if (c.tick <= 0) {
        c.tick = 0.5;
        for (const e of [...game.enemies()])
          if (dist(e.m.position, q) < c.radius + e.r * 0.5) hit(e, spec.damage, { chance: 0.2 });
      }
    }
    clouds = clouds.filter((c) => c.t > 0 || (drop([c]), false));
  }

  function update(dt) {
    const id = game.weapon();
    const spec = weaponSpec(id, game.stats());
    const p = game.player().position;
    const attack = {
      cartas: throwCards,
      dados: throwDice,
      defumacao: smoke,
      arruda: sweep,
      prece: pray,
    }[id];
    cool -= dt;
    if (attack && cool <= 0 && attack(spec, p)) {
      cool = spec.cooldown;
      game.swing();
    }
    updateOrbit(dt, p);
    updateShots(dt, spec);
    updateClouds(dt, spec);
    updateBeams(dt, spec);
    for (const w of swipes) {
      w.t -= dt;
      w.m.material.opacity = Math.max(0, w.t * 2.5);
    }
    swipes = swipes.filter((w) => w.t > 0 || (drop([w]), false));
  }

  return { update, clear };
}
