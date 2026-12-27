// Os bichos que os chefes criam: aranhas com oito patas e moscas que batem asas.
import * as THREE from 'three';
import { Vox } from './models.js';

const cache = new Map();
function part(key, draw, material) {
  if (!cache.has(key)) {
    const v = Vox();
    draw(v);
    cache.set(key, v.geo(0.08));
  }
  const m = new THREE.Mesh(cache.get(key), material);
  if (material.isMeshBasicMaterial) m.userData.noInk = true;
  return m;
}

const BUILD = {
  aranha(mat, glow) {
    const d = '#241033';
    const torso = part(
      'spider',
      (v) =>
        v.c(6, 2, 4, 6, d, 0, -3).c(4, 2, 3, 3, '#3a1a52', 0, 2).c(2, 6, 1, 2, '#ff4f86', 0, -3),
      mat,
    );
    const eyes = part('spider-eyes', (v) => v.pair(1, 3, 4, 1, 1, 1, '#ff5d7a'), glow);
    // Quatro patas de cada lado, em dois grupos que se revezam.
    const legs = [1, -1].flatMap((side) =>
      [0, 1, 2, 3].map((i) => {
        const leg = part(
          side > 0 ? 'spider-leg-r' : 'spider-leg-l',
          (v) =>
            side > 0
              ? v.box(0, 0, 0, 4, 1, 1, '#4a2a62').box(3, -3, 0, 1, 3, 1, d)
              : v.box(-4, 0, 0, 4, 1, 1, '#4a2a62').box(-4, -3, 0, 1, 3, 1, d),
          mat,
        );
        leg.position.set(side * 0.14, 0.27, 0.2 - i * 0.12);
        leg.userData = { side, spread: (i - 1.5) * 0.42, beat: (i + (side > 0 ? 0 : 1)) % 2 };
        return leg;
      }),
    );
    const root = new THREE.Group().add(torso, eyes, ...legs);
    let walk = Math.random() * 6;
    root.tick = (dt, time, { moving, air = 0 }) => {
      if (moving) walk += dt * 26;
      for (const leg of legs) {
        const { side, spread, beat } = leg.userData,
          step = Math.sin(walk + beat * Math.PI);
        leg.rotation.y = side * (spread + (moving ? step * 0.35 : 0));
        leg.rotation.z = side * ((moving ? Math.max(0, step) * 0.45 : 0.04) - air * 0.6);
      }
      root.position.y = air * 1.1;
      root.rotation.x = -air * 0.4;
    };
    return root;
  },
  mosca(mat, glow) {
    const torso = part(
      'fly',
      (v) => v.c(4, 0, 3, 5, '#2f3a22', 0, -1).c(3, 0, 3, 2, '#1a2213', 0, 2),
      mat,
    );
    const eyes = part('fly-eyes', (v) => v.pair(1, 1, 3, 1, 1, 1, '#ff6a3d'), glow);
    const wings = [1, -1].map((side) => {
      const wing = part(
        side > 0 ? 'fly-wing-r' : 'fly-wing-l',
        (v) => v.box(side > 0 ? 0 : -5, 0, -2, 5, 1, 3, '#d8f0e0'),
        glow,
      );
      wing.position.set(side * 0.08, 0.24, -0.04);
      return wing;
    });
    const root = new THREE.Group().add(torso, eyes, ...wings);
    const phase = Math.random() * 6;
    root.tick = (dt, time) => {
      wings.forEach(
        (wing, i) => (wing.rotation.z = (i ? -1 : 1) * (0.2 + Math.sin(time * 55) * 0.7)),
      );
      root.position.y = 0.75 + Math.sin(time * 9 + phase) * 0.18;
      root.rotation.z = Math.sin(time * 13 + phase) * 0.2;
    };
    return root;
  },
};

export const BUGS = Object.keys(BUILD);
export const createBug = (type, material, glow) => BUILD[type](material, glow);
