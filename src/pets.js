// Mascotes: um por partida, três níveis, comprados com moedas.
import * as THREE from 'three';
import { Vox } from './models.js';

export const PETS = [
  {
    id: 'gato',
    n: 'Gato preto',
    d: 'Busca o que ficou longe',
    cost: 600,
    // segundos entre uma busca e outra
    power: [5, 4, 3],
    text: (v) => `traz um item distante a cada ${v} s`,
  },
  {
    id: 'coruja',
    n: 'Coruja',
    d: 'Avisa os golpes dos chefes mais cedo',
    cost: 900,
    power: [0.2, 0.3, 0.4],
    text: (v) => `golpes no chão avisam ${Math.round(v * 100)}% mais cedo`,
  },
  {
    id: 'cobra',
    n: 'Cobra',
    d: 'Envenena um inimigo de tempos em tempos',
    cost: 1200,
    power: [6, 5, 4],
    text: (v) => `envenena o inimigo mais perto a cada ${v} s`,
  },
  {
    id: 'corvo',
    n: 'Corvo',
    d: 'Junta mais moedas no fim da partida',
    cost: 1500,
    power: [0.1, 0.15, 0.2],
    text: (v) => `+${Math.round(v * 100)}% de moedas`,
  },
];
export const PET_MAX = 3;
const UPGRADE = [800, 1600];

export const petById = (id) => PETS.find((p) => p.id === id);
// Preço do próximo passo: desbloquear, depois nível 2 e 3. Nulo quando está completo.
export const petPrice = (pet, level) =>
  level >= PET_MAX ? null : level === 0 ? pet.cost : UPGRADE[level - 1];
export const petPower = (id, level) => petById(id).power[level - 1];

const part = (draw, material, scale = 0.09) => {
  const v = Vox();
  draw(v);
  const m = new THREE.Mesh(v.geo(scale), material);
  if (material.isMeshBasicMaterial) m.userData.noInk = true;
  return m;
};
const at = (o, x, y, z) => (o.position.set(x, y, z), o);
const eyes = (glow, color, y, z) => part((v) => v.pair(1, y, z, 1, 1, 1, color), glow);

const BUILD = {
  gato(mat, glow) {
    const fur = '#1d1826';
    const body = part(
      (v) => v.c(3, 1, 3, 5, fur).pair(0, 0, 1, 1, 1, 1, fur).pair(0, 0, -3, 1, 1, 1, fur),
      mat,
    );
    const head = part(
      (v) => v.c(5, 3, 4, 3, fur, 0, 3).pair(1, 7, 3, 1, 1, 1, fur).c(3, 3, 1, 1, '#e8b85c', 0, 1),
      mat,
    );
    const gaze = eyes(glow, '#ffd23f', 5, 5);
    const tail = at(
      part((v) => v.box(0, 0, 0, 1, 5, 1, fur), mat),
      0,
      0.25,
      -0.24,
    );
    const root = new THREE.Group().add(body, head, gaze, tail);
    root.tick = (time, moving) => {
      tail.rotation.z = Math.sin(time * 3) * 0.45;
      root.position.y = moving ? Math.abs(Math.sin(time * 12)) * 0.09 : 0;
    };
    return root;
  },
  coruja(mat, glow) {
    const c = '#8a6440';
    const body = part(
      (v) =>
        v
          .c(5, 0, 6, 4, c)
          .c(3, 1, 3, 1, '#e8d6b0', 0, 2)
          .pair(1, 6, 0, 1, 2, 1, c)
          .c(1, 3, 1, 1, '#f0a030', 0, 3),
      mat,
    );
    const gaze = eyes(glow, '#ffe27a', 4, 2);
    const wings = [-1, 1].map((s) =>
      at(
        part((v) => v.box(s > 0 ? 0 : -3, -1, -1, 3, 1, 3, '#6b4a2c'), mat),
        s * 0.23,
        0.36,
        0,
      ),
    );
    const root = new THREE.Group().add(body, gaze, ...wings);
    root.tick = (time) => {
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(time * 7) * 0.6));
      root.position.y = 1.15 + Math.sin(time * 2.4) * 0.12;
    };
    return root;
  },
  cobra(mat, glow) {
    const skin = '#3f8f4a';
    const coils = [0, 1, 2, 3, 4].map((i) =>
      at(
        part((v) => v.c(i ? 3 : 4, 0, 2, 3, i % 2 ? '#c9d65a' : skin), mat),
        0,
        0,
        -i * 0.21,
      ),
    );
    const head = part((v) => v.c(4, 2, 3, 3, skin, 0, 1).c(1, 2, 1, 2, '#ff4f6a', 0, 4), mat);
    const gaze = eyes(glow, '#ffd23f', 4, 2);
    const root = new THREE.Group().add(...coils, head, gaze);
    root.tick = (time, moving) => {
      const wave = moving ? 0.12 : 0.05;
      coils.forEach((c, i) => (c.position.x = Math.sin(time * 7 - i * 1.1) * wave));
      head.position.x = gaze.position.x = Math.sin(time * 7 + 1.1) * wave;
    };
    return root;
  },
  corvo(mat, glow) {
    const c = '#171b33';
    const body = part(
      (v) =>
        v
          .c(3, 0, 3, 5, c)
          .c(3, 3, 3, 3, c, 0, 2)
          .c(1, 4, 1, 2, '#e8b85c', 0, 4)
          .c(3, 1, 1, 3, '#262c52', 0, -3),
      mat,
    );
    const gaze = eyes(glow, '#c79bff', 4, 3);
    const wings = [-1, 1].map((s) =>
      at(
        part((v) => v.box(s > 0 ? 0 : -5, 0, -1, 5, 1, 3, '#262c52'), mat),
        s * 0.14,
        0.2,
        0,
      ),
    );
    const root = new THREE.Group().add(body, gaze, ...wings);
    root.tick = (time) => {
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(time * 9) * 0.7));
      root.position.y = 0.9 + Math.sin(time * 3) * 0.18;
    };
    return root;
  },
};

export const createPetModel = (id, mat, glow) => BUILD[id](mat, glow);
