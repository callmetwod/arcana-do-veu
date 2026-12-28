// Cena 3D: câmera, luzes, cenário e criação de atores.
import * as THREE from 'three';
import { MODEL } from './models.js';
import { $, rand, pickOne } from './utils.js';
import { perf } from './perf.js';
import { PHASES } from './maps.js';
import { glow } from './looks.js';

export const ARENA = 20;

/* ---------- cena ---------- */
export const renderer = new THREE.WebGLRenderer({
  canvas: $('three'),
  antialias: !perf.lite,
});
export const scene = new THREE.Scene();
scene.background = new THREE.Color('#150f2b');
scene.fog = new THREE.Fog('#150f2b', 44, 70);
export const camera = new THREE.PerspectiveCamera(38, 0.6, 1, 120);
const sky = new THREE.HemisphereLight('#e5dcff', '#3a2a55', 2.3);
scene.add(sky);
const sun = new THREE.DirectionalLight('#ffe2bd', 1.5);
sun.position.set(-6, 12, 7);
scene.add(sun);
export const vmat = new THREE.MeshLambertMaterial({ vertexColors: true });
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
// Medidas atuais da tela, lidas pelo desenho.
const view = { W: 1, H: 1, camDist: 40 };
export function resize() {
  const app = $('app');
  view.W = app.clientWidth;
  view.H = app.clientHeight;
  const { W, H } = view;
  const dpr = perf.lite ? 1 : Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  view.camDist = Math.min(48, 15.5 / (2 * Math.tan((19 * Math.PI) / 180) * camera.aspect));
  view.camDist = camera.aspect > 1 ? 23 : Math.max(26, view.camDist);
}
addEventListener('resize', resize);
resize();

const GEO = {};
export const geo = (k, f) => GEO[k] || (GEO[k] = f());
export const M = (g, m = vmat) => new THREE.Mesh(g, m);

/* ---------- cenários: um por fase ---------- */
const SIZE = 60;
const tiles = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1, 0.5, 1),
  new THREE.MeshLambertMaterial(),
  SIZE * SIZE,
);
const spots = [];
{
  const o = new THREE.Object3D();
  for (let a = 0; a < SIZE; a++)
    for (let b = 0; b < SIZE; b++) {
      const x = a - SIZE / 2 + 0.5,
        z = b - SIZE / 2 + 0.5,
        out = Math.max(Math.abs(x), Math.abs(z)) > ARENA;
      const y = -0.25 + (out ? 0.18 : 0) + (Math.random() < 0.07 ? 0.07 : 0);
      o.position.set(x, y, z);
      o.updateMatrix();
      tiles.setMatrixAt(spots.length, o.matrix);
      spots.push({ x, y, z, out });
    }
  scene.add(tiles);
}

// Blocos arrancados pelos chefes: afundam, escurecem e depois se refazem.
const PIT = 0.95;
const RISE = 0.7;
const broken = new Map();
const block = new THREE.Object3D();
const stone = new THREE.Color();
const tileAt = (x, z) => {
  const a = Math.floor(x + SIZE / 2),
    b = Math.floor(z + SIZE / 2);
  return a >= 0 && b >= 0 && a < SIZE && b < SIZE ? a * SIZE + b : -1;
};
function placeTile(i, depth, tilt, tint) {
  const s = spots[i];
  block.position.set(s.x, s.y - depth, s.z);
  block.rotation.set(tilt[0], 0, tilt[1]);
  block.updateMatrix();
  tiles.setMatrixAt(i, block.matrix);
  tiles.setColorAt(i, tint);
  tiles.instanceMatrix.needsUpdate = true;
  tiles.instanceColor.needsUpdate = true;
}
// Devolve os blocos que acabaram de quebrar, para as lascas saírem voando.
export function breakTiles(x, z, radius, hold = 7) {
  const fresh = [];
  const reach = Math.ceil(radius);
  for (let dx = -reach; dx <= reach; dx++)
    for (let dz = -reach; dz <= reach; dz++) {
      const i = tileAt(x + dx, z + dz);
      if (i < 0 || spots[i].out) continue;
      const s = spots[i];
      if (Math.hypot(s.x - x, s.z - z) > radius) continue;
      const old = broken.get(i);
      if (old) {
        old.hold = Math.max(old.hold, old.t + hold);
        continue;
      }
      const color = new THREE.Color();
      tiles.getColorAt(i, color);
      // No meio abre o buraco; na borda ficam placas tortas, meio levantadas.
      const rim = Math.hypot(s.x - x, s.z - z) > radius * 0.7;
      const slant = rim ? 1.1 : 0.4;
      const tilt = [(Math.random() - 0.5) * slant, (Math.random() - 0.5) * slant];
      const depth = rim ? -0.05 - Math.random() * 0.12 : PIT + Math.random() * 0.3;
      const shade = rim ? 0.7 : 0.16;
      broken.set(i, { t: 0, hold, color, depth, tilt, shade });
      placeTile(i, depth, tilt, stone.copy(color).multiplyScalar(shade));
      fresh.push({ x: s.x, z: s.z, color: color.getHex() });
    }
  return fresh;
}
// Quanto o chão está afundado neste ponto.
export const depthAt = (x, z) => -Math.max(0, broken.get(tileAt(x, z))?.depth || 0);
export function updateTiles(dt) {
  for (const [i, q] of broken) {
    q.t += dt;
    if (q.t < q.hold) continue;
    const k = Math.min(1, (q.t - q.hold) / RISE);
    placeTile(
      i,
      q.depth * (1 - k),
      [q.tilt[0] * (1 - k), q.tilt[1] * (1 - k)],
      stone.copy(q.color).multiplyScalar(q.shade + (1 - q.shade) * k),
    );
    if (k === 1) broken.delete(i);
  }
}
export function healTiles() {
  for (const [i, q] of broken) placeTile(i, 0, [0, 0], q.color);
  broken.clear();
}

// Árvores têm três variações; o resto, um modelo só.
function shape(kind) {
  const variant = kind === 'tree' || kind === 'deadTree' ? (Math.random() * 3) | 0 : 0;
  return geo(kind + variant, () => MODEL[kind](variant));
}

// Noite com velas: menos luz do céu e brilhos quentes.
let night = false;
const halos = [];
export function setNight(on) {
  night = on;
  sky.intensity = on ? 1.45 : 2.3;
  sun.intensity = on ? 0.75 : 1.5;
  for (const h of halos) h.visible = on;
}

// Apaga a luz aos poucos, para as cenas de chegada (0 normal, 1 breu).
const black = new THREE.Color('#000000');
let skyColor = new THREE.Color('#150f2b');
export function setDark(k) {
  sky.intensity = (night ? 1.45 : 2.3) * (1 - k);
  sun.intensity = (night ? 0.75 : 1.5) * (1 - k);
  scene.background.copy(skyColor).lerp(black, k);
  scene.fog.color.copy(scene.background);
}

function decorate(biome) {
  const group = new THREE.Group();
  const place = (g, x, z, s = 1, m = vmat) => {
    const q = M(g, m);
    q.position.set(x, 0, z);
    q.scale.setScalar(s);
    q.rotation.y = (((Math.random() * 4) | 0) * Math.PI) / 2;
    group.add(q);
  };
  for (let k = -ARENA - 1; k <= ARENA + 1; k += 3)
    for (const [x, z] of [
      [k, -ARENA - 2],
      [k, ARENA + 2],
      [-ARENA - 2, k],
      [ARENA + 2, k],
    ]) {
      place(shape(pickOne(biome.border)), x + rand(-1, 1), z + rand(-1, 1), rand(0.9, 1.4));
      place(
        shape(pickOne(biome.border)),
        x * 1.17 + rand(-1, 1),
        z * 1.17 + rand(-1, 1),
        rand(1, 1.5),
      );
    }
  for (let k = 0; k < 70; k++) {
    let kind = pickOne(biome.scattered);
    // Carroças e fogueiras são grandes: poucas, para não poluir.
    if ((kind === 'wagon' || kind === 'campfire') && k > 8) kind = 'rock';
    const big = ['tomb', 'cross', 'wagon', 'campfire'].includes(kind);
    place(
      shape(kind),
      rand(-ARENA, ARENA),
      rand(-ARENA, ARENA),
      big ? rand(0.7, 0.95) : rand(0.5, 0.8),
    );
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.283;
    const x = Math.cos(a) * 5,
      z = Math.sin(a) * 5;
    place(shape('candle'), x, z, 1, glowMat);
    const halo = glow('#ffb45a', 2.6, 0.7);
    halo.position.set(x, 0.7, z);
    halo.visible = night;
    halos.push(halo);
    group.add(halo);
  }
  scene.add(group);
  return group;
}

// Cada cenário é montado na primeira visita e depois só aparece ou some.
const built = [];
let shown = -1;

export function setBiome(index) {
  const id = index % PHASES.length;
  if (id === shown) return PHASES[id];
  healTiles();
  const biome = PHASES[id];
  const color = new THREE.Color();
  spots.forEach(({ x, z, out }, i) => {
    const tones = out ? biome.outside : biome.onPath(x, z) ? biome.path : biome.ground;
    tiles.setColorAt(i, color.set(pickOne(tones)));
  });
  tiles.instanceColor.needsUpdate = true;
  skyColor = new THREE.Color(biome.sky);
  scene.background.set(biome.sky);
  scene.fog.color.set(biome.sky);
  sky.color.set(biome.light);
  if (built[shown]) built[shown].visible = false;
  built[id] ||= decorate(biome);
  built[id].visible = true;
  shown = id;
  return biome;
}
setBiome(0);
export const shadowGeo = new THREE.CircleGeometry(0.6, 12).rotateX(-Math.PI / 2);
export const shadowMat = new THREE.MeshBasicMaterial({
  color: 0,
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
});
// Solto (`loose`) fica fora da cena: quem o desenha é a horda, em lote.
export function actor(g, x, z, m = vmat, sh = 1, loose = false) {
  const root = new THREE.Group(),
    body = M(g, m),
    s = M(shadowGeo, shadowMat);
  s.position.y = 0.03;
  s.scale.setScalar(sh);
  root.add(body, s);
  root.position.set(x, 0, z);
  root.body = body;
  root.shadow = s;
  if (!loose) scene.add(root);
  return root;
}

export { view };
