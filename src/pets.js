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

// Um pedaço de voxel. Larguras sempre pares, para o boneco não sair torto.
const part = (draw, material, scale = 0.08) => {
  const v = Vox();
  draw(v);
  const m = new THREE.Mesh(v.geo(scale), material);
  if (material.isMeshBasicMaterial) m.userData.noInk = true;
  return m;
};
const at = (o, x, y, z) => (o.position.set(x, y, z), o);
const U = 0.08;
// Detalhe chapado na face da frente (olho, pupila): sem relevo e sem contorno.
function decal(x, y, z, w, h, color, mat, depth = 0.25) {
  const m = part((v) => v.box(0, 0, 0, w, h, 1, color), mat);
  m.scale.z = depth;
  m.userData.noInk = true;
  return at(m, x * U, y * U, z * U);
}
// Os dois olhos com pupila; o grupo encolhe na altura para piscar.
function eyes(mat, glow, { x, y, z, w = 2, h = 2, color, pupil = '#140d20' }) {
  const group = new THREE.Group();
  for (const s of [-1, 1]) {
    const left = s > 0 ? x : -x - w;
    group.add(decal(left, 0, z, w, h, color, glow));
    group.add(decal(left + (s > 0 ? 0 : w - 1), 0, z + 0.26, 1, h, pupil, mat, 0.1));
  }
  group.position.y = y * U;
  return group;
}
const blink = (time) => (time % 3.7 < 0.12 ? 0.15 : 1);
const flight = () => {
  // Sobe e desce aos poucos quando começa e quando para de voar.
  let air = 0,
    last = 0;
  return (time, moving) => {
    const dt = Math.min(0.05, Math.max(0, time - last));
    last = time;
    air += ((moving ? 1 : 0) - air) * Math.min(1, dt * 6);
    return air;
  };
};

const BUILD = {
  gato(mat, glow) {
    const fur = '#342a52',
      light = '#5e4d86';
    const body = part(
      (v) => v.c(6, 3, 5, 8, fur, 0, -1).c(4, 3, 4, 1, light, 0, 2).c(4, 8, 1, 6, fur, 0, -1),
      mat,
    );
    const head = at(
      part(
        (v) =>
          v
            .c(8, 0, 6, 6, fur)
            .pair(2, 6, -1, 2, 1, 3, fur)
            .pair(3, 7, -1, 1, 1, 3, fur)
            .c(4, 0, 2, 1, light, 0, 3)
            .c(6, 0, 1, 6, '#b8344f'),
        mat,
      ),
      0,
      7 * U,
      3 * U,
    );
    const gaze = eyes(mat, glow, { x: 1, y: 2, z: 3, color: '#ffd23f' });
    head.add(gaze, decal(-1, 1, 4, 2, 1, '#e88aa0', mat), decal(-1, -1, 3, 2, 2, '#ffd76a', glow));
    const legs = [
      [-2, 2],
      [2, 2],
      [-2, -3],
      [2, -3],
    ].map(([x, z]) =>
      at(
        part((v) => v.box(-1, -3, -1, 2, 3, 2, fur).box(-1, -3, 1, 2, 1, 1, light), mat),
        x * U,
        3 * U,
        z * U,
      ),
    );
    const tip = at(
      part((v) => v.box(-1, 0, -1, 2, 4, 2, light), mat),
      0,
      5 * U,
      0,
    );
    const tail = at(
      part((v) => v.box(-1, 0, -1, 2, 5, 2, fur), mat),
      0,
      7 * U,
      -5 * U,
    );
    tail.add(tip);
    const root = new THREE.Group().add(body, head, tail, ...legs);
    root.tick = (time, moving) => {
      const step = moving ? Math.sin(time * 13) : 0;
      legs.forEach((l, i) => (l.rotation.x = step * (i === 0 || i === 3 ? 0.6 : -0.6)));
      root.position.y = moving ? Math.abs(Math.cos(time * 13)) * 0.05 : 0;
      tail.rotation.x = -0.45;
      tail.rotation.z = Math.sin(time * 2.2) * 0.25;
      tip.rotation.x = 0.5 + Math.sin(time * 2.2 - 1) * 0.25;
      head.rotation.z = moving ? 0 : Math.sin(time * 0.9) * 0.08;
      gaze.scale.y = blink(time);
    };
    return root;
  },
  coruja(mat, glow) {
    const c = '#8a6440',
      dark = '#5e422b',
      face = '#ead9b4';
    const body = part(
      (v) =>
        v
          .c(8, 2, 9, 6, c)
          .c(6, 1, 1, 4, c)
          .c(6, 11, 1, 4, c)
          .pair(2, 12, -1, 2, 1, 2, dark)
          .pair(3, 13, -1, 1, 1, 2, dark)
          // Rosto e peito pintados na própria caixa, para o contorno não criar anel.
          .box(-4, 6, 2, 8, 5, 1, face)
          .box(-1, 9, 2, 2, 2, 1, c)
          .box(-2, 2, 2, 4, 4, 1, '#c9ab7c')
          .box(-2, 4, 2, 1, 1, 1, dark)
          .box(1, 4, 2, 1, 1, 1, dark)
          .box(0, 2, 2, 1, 1, 1, dark)
          .box(-1, 6, 3, 2, 2, 1, '#f0a030')
          .pair(1, 0, 0, 2, 1, 3, '#f0a030'),
      mat,
    );
    const gaze = eyes(mat, glow, { x: 1, y: 7.5, z: 3, color: '#ffd23f' });
    const wings = [-1, 1].map((s) =>
      at(
        part(
          (v) =>
            v
              .box(s > 0 ? 0 : -1, -4, -3, 1, 4, 5, dark)
              .box(s > 0 ? 0 : -1, -6, -3, 1, 2, 3, '#46301f')
              .box(s > 0 ? 0 : -1, -2, -1, 1, 1, 1, face)
              .box(s > 0 ? 0 : -1, -4, 0, 1, 1, 1, face),
          mat,
        ),
        s * 4 * U,
        9 * U,
        0,
      ),
    );
    const root = new THREE.Group().add(body, gaze, ...wings);
    const fly = flight();
    root.tick = (time, moving) => {
      const air = fly(time, moving);
      const flap = 1.1 + Math.sin(time * 11) * 0.7;
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.08 + air * flap)));
      root.position.y = air * (0.55 + Math.sin(time * 3) * 0.08);
      body.scale.y = 1 + (1 - air) * Math.sin(time * 2) * 0.015;
      root.rotation.z = (1 - air) * Math.sin(time * 0.8) * 0.05;
      gaze.scale.y = blink(time);
    };
    return root;
  },
  cobra(mat, glow) {
    const skin = '#3f8f4a',
      mark = '#e0d65a';
    const COUNT = 11,
      GAP = 0.12;
    const segments = Array.from({ length: COUNT }, (_, i) => {
      const w = i > 8 ? 2 : 4,
        h = i > 8 ? 2 : 3;
      const seg = part((v) => {
        v.c(w, 0, h, 4, skin);
        if (i % 3 === 1) v.box(-1, h - 1, -1, 2, 1, 2, mark);
      }, mat);
      seg.userData.softInk = true;
      return seg;
    });
    const head = part(
      (v) =>
        v
          .c(6, 0, 4, 5, skin, 0, 1)
          .box(-3, 0, -1, 6, 1, 5, '#cfe08a')
          .box(-1, 3, -1, 2, 1, 2, mark),
      mat,
    );
    const gaze = eyes(mat, glow, { x: 1, y: 2, z: 4, color: '#ffd23f' });
    const tongue = at(
      part((v) => v.box(-1, 0, 0, 2, 1, 3, '#ff4f6a'), mat, 0.05),
      0,
      0.07,
      4 * U,
    );
    tongue.userData.noInk = true;
    const front = new THREE.Group().add(head, gaze, tongue);
    const root = new THREE.Group().add(front, ...segments);

    // O corpo segue o caminho que a cabeça fez, no chão do mundo: parada, ela fica quieta.
    const trail = [],
      here = new THREE.Vector3(),
      point = new THREE.Vector3(),
      turn = new THREE.Quaternion(),
      euler = new THREE.Euler();
    let travel = 0,
      size = 1;
    function reset() {
      trail.length = 0;
      for (let k = 0; k <= 36; k++) {
        const d = k * 0.05;
        point.set(Math.sin(d * 5) * 0.14, 0, -d);
        const w = root.localToWorld(point);
        trail.push({ x: w.x, z: w.z });
      }
    }
    function along(distance) {
      let left = distance;
      for (let k = 1; k < trail.length; k++) {
        const a = trail[k - 1],
          b = trail[k],
          d = Math.hypot(b.x - a.x, b.z - a.z);
        if (left <= d || k === trail.length - 1) {
          const t = d ? Math.min(1, left / d) : 0;
          const dx = d ? (a.x - b.x) / d : 0,
            dz = d ? (a.z - b.z) / d : 1;
          return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx, dz };
        }
        left -= d;
      }
      return { ...trail[0], dx: 0, dz: 1 };
    }
    root.tick = (time) => {
      root.updateWorldMatrix(true, false);
      root.getWorldPosition(here);
      size = root.getWorldScale(point).x;
      const moved = trail.length ? Math.hypot(here.x - trail[0].x, here.z - trail[0].z) : Infinity;
      if (moved > 2) reset();
      else if (moved > 0.03) {
        trail.unshift({ x: here.x, z: here.z });
        travel += moved;
        if (trail.length > 90) trail.pop();
      }
      const yaw = euler.setFromQuaternion(root.getWorldQuaternion(turn), 'YXZ').y;
      segments.forEach((seg, i) => {
        const d = (i + 1) * GAP * size,
          p = along(d),
          sway = Math.sin((travel / size) * 7 - i * 0.8) * 0.05 * size * Math.min(1, i / 2);
        point.set(p.x + p.dz * sway, here.y, p.z - p.dx * sway);
        root.worldToLocal(point);
        // Um degrau mínimo de altura evita que as faces de cima briguem entre si.
        // Os pedaços com desenho ficam um fio acima, para a mancha aparecer inteira.
        seg.position.set(point.x, (COUNT - i) * 0.0015 + (i % 3 === 1 ? 0.014 : 0), point.z);
        seg.rotation.y = Math.atan2(p.dx, p.dz) - yaw;
      });
      front.position.y = 0.04 + Math.sin(time * 2) * 0.012;
      const flick = time % 2.6;
      tongue.scale.z = flick < 0.35 ? Math.abs(Math.sin((flick / 0.35) * Math.PI * 2)) : 0.01;
      tongue.visible = flick < 0.35;
      gaze.scale.y = blink(time);
    };
    return root;
  },
  corvo(mat, glow) {
    const c = '#343d6e',
      dark = '#232a4d',
      beak = '#9096b0';
    const body = part(
      (v) =>
        v
          .c(6, 3, 5, 7, c, 0, -1)
          .c(4, 4, 3, 1, '#5966a8', 0, 2)
          .c(4, 5, 2, 3, dark, 0, -6)
          .c(2, 4, 2, 3, dark, 0, -8)
          .pair(1, 0, -1, 1, 3, 1, beak)
          .pair(1, 0, 0, 1, 1, 2, beak),
      mat,
    );
    const head = at(
      part(
        (v) =>
          v
            .c(6, 0, 5, 5, c)
            .c(2, 5, 1, 2, dark, 0, -1)
            .box(-1, 1, 3, 2, 2, 3, beak)
            .box(-1, 1, 6, 2, 1, 1, '#5c6180'),
        mat,
      ),
      0,
      7 * U,
      3 * U,
    );
    const gaze = eyes(mat, glow, { x: 1, y: 2, z: 3, color: '#d3a8ff' });
    head.add(gaze);
    const folded = [-1, 1].map((s) =>
      part(
        (v) =>
          v.box(s > 0 ? 3 : -4, 4, -4, 1, 4, 6, dark).box(s > 0 ? 3 : -4, 4, -7, 1, 2, 3, dark),
        mat,
      ),
    );
    const open = [-1, 1].map((s) =>
      at(
        part((v) => {
          const span = (x, w, z, d, color) => v.box(s > 0 ? x : -x - w, 0, z, w, 1, d, color);
          span(0, 4, -3, 5, c);
          span(4, 3, -3, 4, dark);
          span(7, 2, -3, 2, dark);
        }, mat),
        s * 3 * U,
        7 * U,
        0,
      ),
    );
    const root = new THREE.Group().add(body, head, ...folded, ...open);
    const fly = flight();
    root.tick = (time, moving) => {
      const air = fly(time, moving),
        flying = air > 0.25;
      folded.forEach((w) => (w.visible = !flying));
      open.forEach((w, i) => {
        w.visible = flying;
        w.rotation.z = (i ? 1 : -1) * Math.sin(time * 12) * 0.75;
      });
      root.position.y = air * (0.7 + Math.sin(time * 4) * 0.08);
      root.rotation.x = air * 0.2;
      // Parado, vira a cabeça aos trancos, como corvo.
      const look = Math.abs(Math.floor(time / 1.4)) % 4;
      const aim = flying ? 0 : [0, 0.45, 0, -0.45][look];
      head.rotation.y += (aim - head.rotation.y) * 0.25;
      head.rotation.z = flying ? 0 : look === 2 ? 0.18 : 0;
      gaze.scale.y = blink(time);
    };
    return root;
  },
};

// Ajuste de tamanho por bicho.
const SIZE = { corvo: 0.82 };
export function createPetModel(id, mat, glow) {
  const body = BUILD[id](mat, glow);
  body.scale.setScalar(SIZE[id] || 1);
  return body;
}
