// O chão quebrado. Cada chefe deixa um estrago com o seu desenho e a sua cor.
import * as THREE from 'three';

export const GROUNDS = {
  widow: { shape: 'web', line: '#d38ae8', chip: '#3a1050' },
  quebranto: { shape: 'roots', line: '#3d2616', chip: '#8fbf3a' },
  lua: { shape: 'craters', line: '#aab8ff', chip: '#dfe6ff' },
  collector: { shape: 'rays', line: '#06140f', chip: '#35e0c8' },
  encostoMor: { shape: 'pools', line: '#2a1650', chip: '#c8f26a' },
  diabo: { shape: 'rays', line: '#ff6a1f', chip: '#2a0d10' },
  praga: { shape: 'pools', line: '#5e8a3a', chip: '#b6f07a' },
  ouro: { shape: 'rays', line: '#ffd23f', chip: '#ffe487' },
  roda: { shape: 'wheel', line: '#3a1a40', chip: '#e8a83c' },
  vaidade: { shape: 'craters', line: '#c9d4ff', chip: '#e8f4ff' },
  ciume: { shape: 'roots', line: '#5a0f2c', chip: '#ff4f86' },
  excesso: { shape: 'pools', line: '#6a1f7a', chip: '#e07af0' },
  miragem: { shape: 'pools', line: '#e8a870', chip: '#ffe4c0' },
  balanca: { shape: 'rays', line: '#d9a83c', chip: '#ffe45c' },
  solNegro: { shape: 'craters', line: '#ff7a1f', chip: '#14060e' },
  mundo: { shape: 'wheel', line: '#e0b23c', chip: '#3f7a4a' },
  guirlanda: { shape: 'roots', line: '#2f5a32', chip: '#6aa85a' },
  dancarina: { shape: 'rays', line: '#c04bd9', chip: '#f0b0ff' },
  imperador: { shape: 'rays', line: '#2c2734', chip: '#d9b98a' },
  eremita: { shape: 'rays', line: '#ffe9a0', chip: '#3c3f5c' },
  torre: { shape: 'craters', line: '#ff7a3d', chip: '#857c90' },
};
const PLAIN = { shape: 'rays', line: '#0b0710' };
const LIFE = 6;
const TURN = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

// Um traço deitado no chão, do ponto a até o ponto b.
const stroke = (ax, az, bx, bz, width, height = 0.04) => ({
  x: (ax + bx) / 2,
  y: height,
  z: (az + bz) / 2,
  sx: Math.hypot(bx - ax, bz - az) + 0.06,
  sy: height,
  sz: width,
  ry: -Math.atan2(bz - az, bx - ax),
  rx: 0,
  line: true,
});
// Uma lasca que salta e fica tombada.
const chip = (x, z, size = 1) => ({
  x,
  y: 0.1,
  z,
  sx: rand(0.22, 0.45) * size,
  sy: rand(0.14, 0.34) * size,
  sz: rand(0.22, 0.45) * size,
  ry: rand(0, 3),
  rx: rand(-0.5, 0.5),
});
const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
const circle = (list, r, parts, width, turn = 0) => {
  for (let i = 0; i < parts; i++)
    list.push(
      stroke(
        ...polar((i / parts) * TURN + turn, r),
        ...polar(((i + 1) / parts) * TURN + turn, r),
        width,
      ),
    );
};
// Rachaduras em ziguezague saindo do meio.
const jagged = (list, radius, count, width, wobble, chips, height) => {
  for (let b = 0; b < count; b++) {
    let a = (b / count) * TURN + rand(-0.3, 0.3);
    let [x, z] = [0, 0];
    for (let d = 0; d < radius; d += 0.5) {
      a += rand(-wobble, wobble);
      const [nx, nz] = [x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5];
      list.push(stroke(x, z, nx, nz, width * (1 - d / radius) + 0.08, height));
      [x, z] = [nx, nz];
      if (Math.random() < chips) list.push(chip(x + rand(-0.3, 0.3), z + rand(-0.3, 0.3)));
    }
  }
};

// Os desenhos, com o centro no zero.
const SHAPES = {
  rays(list, r, few) {
    jagged(list, r, (few ? 3 : 4) + Math.round(r), 0.34, 0.6, few ? 0.2 : 0.45);
  },
  // Raízes grossas que sobem do chão, soltando folhas.
  roots(list, r, few) {
    jagged(list, r, few ? 4 : 6, 0.55, 0.9, few ? 0.15 : 0.35, 0.14);
  },
  // Teia: fios retos e voltas em volta.
  web(list, r, few) {
    const spokes = few ? 6 : 8;
    for (let i = 0; i < spokes; i++)
      list.push(stroke(0, 0, ...polar((i / spokes) * TURN, r), 0.08));
    for (const k of few ? [0.55, 1] : [0.35, 0.65, 0.95]) circle(list, r * k, spokes, 0.08);
    for (let i = 0; i < spokes; i += 2) list.push(chip(...polar((i / spokes) * TURN, r), 0.7));
  },
  // Crateras redondas, uma dentro da outra.
  craters(list, r, few) {
    circle(list, r, few ? 12 : 18, 0.22);
    circle(list, r * 0.5, few ? 8 : 12, 0.16, 0.2);
    for (let i = 0; i < (few ? 6 : 12); i++) list.push(chip(...polar(rand(0, TURN), r * 1.05)));
  },
  // Poças que borbulham.
  pools(list, r, few) {
    const count = few ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const [x, z] = i ? polar((i / (count - 1)) * TURN, r * rand(0.5, 0.85)) : [0, 0];
      const size = r * rand(0.25, 0.45);
      for (const turn of [0, 0.8])
        list.push({
          x,
          y: 0.04,
          z,
          sx: size,
          sy: 0.04 + turn * 0.01,
          sz: size,
          ry: turn,
          rx: 0,
          line: true,
        });
      for (let k = 0; k < (few ? 1 : 3); k++)
        list.push({ ...chip(x + rand(-0.3, 0.3), z + rand(-0.3, 0.3), 0.6), bubble: rand(0, 6) });
    }
  },
  // O desenho de uma roda afundado na terra.
  wheel(list, r, few) {
    circle(list, r, few ? 12 : 20, 0.26);
    circle(list, r * 0.35, few ? 6 : 10, 0.18);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TURN;
      list.push(stroke(...polar(a, r * 0.35), ...polar(a, r), 0.14));
      list.push(chip(...polar(a, r * 1.08), 0.8));
    }
  },
};

export function createGround(scene, limit = 520, depthAt = () => 0) {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial(),
    limit,
  );
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let pieces = [];

  return {
    add(kind, x, z, radius, floor, few) {
      const style = GROUNDS[kind] || PLAIN;
      const list = [];
      SHAPES[style.shape](list, radius, few);
      for (const p of list) {
        // O estrago se espalha do meio para fora.
        const delay = (Math.hypot(p.x, p.z) / radius) * 0.22;
        const paint = p.line ? style.line : style.chip || floor;
        pieces.push({ ...p, x: x + p.x, z: z + p.z, t: -delay, color: color.set(paint).getHex() });
      }
      const max = few ? 180 : limit;
      if (pieces.length > max) pieces.splice(0, pieces.length - max);
    },
    update(dt) {
      pieces = pieces.filter((p) => (p.t += dt) < LIFE);
      pieces.forEach((p, i) => {
        // Salta ao quebrar e afunda no fim.
        let lift = p.line ? 0 : Math.sin(Math.max(0, Math.min(1, p.t / 0.3)) * Math.PI) * 0.4;
        if (p.bubble !== undefined) lift += Math.abs(Math.sin(p.t * 6 + p.bubble)) * 0.25;
        const k = p.t < 0 ? 0 : Math.min(1, LIFE - p.t);
        dummy.position.set(p.x, p.y * k + lift + depthAt(p.x, p.z), p.z);
        dummy.rotation.set(p.rx, p.ry, 0);
        dummy.scale.set(p.sx * k, p.sy * k, p.sz * k);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, color.setHex(p.color));
      });
      mesh.count = pieces.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    clear() {
      pieces = [];
      mesh.count = 0;
    },
  };
}
