// Acabamentos que dá para ligar e desligar: contorno escuro e brilhos da noite.
import * as THREE from 'three';

const inflated = new WeakMap();
export const ink = new THREE.MeshBasicMaterial({ color: '#100a1c', side: THREE.BackSide });

// Traço recuado na profundidade: entre pedaços encostados some, só o contorno de fora fica.
const softInk = ink.clone();
softInk.polygonOffset = true;
softInk.polygonOffsetUnits = 9000;

// Uma cópia um pouco maior do modelo, vista por dentro, vira o traço em volta.
export function shell(source) {
  if (inflated.has(source)) return inflated.get(source);
  const g = source.clone();
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const key = (i) =>
    `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
  const sum = new Map();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    if (!sum.has(key(i))) sum.set(key(i), new THREE.Vector3());
    sum.get(key(i)).add(v.fromBufferAttribute(nor, i));
  }
  const moved = Array.from({ length: pos.count }, (_, i) =>
    sum.get(key(i)).clone().normalize().multiplyScalar(0.035),
  );
  moved.forEach((d, i) => pos.setXYZ(i, pos.getX(i) + d.x, pos.getY(i) + d.y, pos.getZ(i) + d.z));
  inflated.set(source, g);
  return g;
}

export function setOutline(root, on) {
  const meshes = [];
  root.traverse((o) => {
    const paint = o.isMesh && !o.userData.ink && !o.userData.noInk;
    if (paint && o.geometry.getAttribute('color')) meshes.push(o);
  });
  for (const m of meshes) {
    let line = m.children.find((c) => c.userData.ink);
    if (on && !line) {
      line = new THREE.Mesh(shell(m.geometry), m.userData.softInk ? softInk : ink);
      line.userData.ink = true;
      m.add(line);
    }
    if (line) line.visible = on;
  }
}

let texture;
function glowTexture() {
  if (texture) return texture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (texture = new THREE.CanvasTexture(c));
}

// Brilho desenhado, sem luz nem sombra de verdade.
export function glow(color, size, y = 0.8) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  );
  s.scale.setScalar(size);
  s.position.y = y;
  s.userData.glow = true;
  return s;
}
