// Cena 3D: câmera, luzes, cenário e criação de atores.
import * as THREE from 'three';
import { MODEL } from './models.js';
import { $, rand, pickOne } from './utils.js';
import { perf } from './perf.js';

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
export const BIOMES = [
  {
    name: 'Mata Sagrada',
    sky: '#150f2b',
    light: '#e5dcff',
    ground: ['#2f5c50', '#336355', '#2b564b', '#376a57'],
    path: ['#6b5a7c', '#75648a'],
    outside: ['#1d2b3c', '#223246'],
    onPath: (x, z) => Math.abs(Math.hypot(x, z) - 5) < 0.7,
    border: ['tree'],
    scattered: ['rock', 'mush', 'mush'],
  },
  {
    name: 'Cemitério das Almas',
    sky: '#0f1420',
    light: '#c4d6ff',
    ground: ['#3b4054', '#41465b', '#353a4d', '#464b60'],
    path: ['#77738a', '#817d94'],
    outside: ['#191c2a', '#1e2232'],
    onPath: (x, z) => Math.abs(x) < 1.5 || (Math.abs(z) % 8 < 0.6 && Math.abs(x) < 12),
    border: ['deadTree'],
    scattered: ['tomb', 'tomb', 'cross', 'rock'],
  },
  {
    name: 'Encruzilhada',
    sky: '#210f16',
    light: '#ffd6bd',
    ground: ['#5c3a30', '#654034', '#53342c', '#6b4638'],
    path: ['#93714c', '#9d7b54'],
    outside: ['#2a161c', '#311a20'],
    onPath: (x, z) => Math.abs(x) < 1.6 || Math.abs(z) < 1.6,
    border: ['deadTree', 'tree'],
    scattered: ['offering', 'rock', 'rock'],
  },
];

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
      o.position.set(x, -0.25 + (out ? 0.18 : 0) + (Math.random() < 0.07 ? 0.07 : 0), z);
      o.updateMatrix();
      tiles.setMatrixAt(spots.length, o.matrix);
      spots.push({ x, z, out });
    }
  scene.add(tiles);
}

// Árvores têm três variações; o resto, um modelo só.
function shape(kind) {
  const variant = kind === 'tree' || kind === 'deadTree' ? (Math.random() * 3) | 0 : 0;
  return geo(kind + variant, () => MODEL[kind](variant));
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
    const kind = pickOne(biome.scattered);
    const big = kind === 'tomb' || kind === 'cross';
    place(
      shape(kind),
      rand(-ARENA, ARENA),
      rand(-ARENA, ARENA),
      big ? rand(0.7, 0.95) : rand(0.5, 0.8),
    );
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.283;
    place(shape('candle'), Math.cos(a) * 5, Math.sin(a) * 5, 1, glowMat);
  }
  scene.add(group);
  return group;
}

// Cada cenário é montado na primeira visita e depois só aparece ou some.
const built = [];
let shown = -1;

export function setBiome(index) {
  const id = index % BIOMES.length;
  if (id === shown) return BIOMES[id];
  const biome = BIOMES[id];
  const color = new THREE.Color();
  spots.forEach(({ x, z, out }, i) => {
    const tones = out ? biome.outside : biome.onPath(x, z) ? biome.path : biome.ground;
    tiles.setColorAt(i, color.set(pickOne(tones)));
  });
  tiles.instanceColor.needsUpdate = true;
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
const shadowGeo = new THREE.CircleGeometry(0.6, 12).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({
  color: 0,
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
});
export function actor(g, x, z, m = vmat, sh = 1) {
  const root = new THREE.Group(),
    body = M(g, m),
    s = M(shadowGeo, shadowMat);
  s.position.y = 0.03;
  s.scale.setScalar(sh);
  root.add(body, s);
  root.position.set(x, 0, z);
  root.body = body;
  scene.add(root);
  return root;
}

export { view };
