// Vitrine dos golpes: chão quebrado e projéteis, com o mesmo código do jogo.
import * as THREE from 'three';
import { createBoss, RIGGED } from '../src/rigs.js';
import { createGround } from '../src/ground.js';
import { SHOTS, shotGeo } from '../src/shots.js';
import { setOutline } from '../src/looks.js';
import { TYPES } from '../src/foes.js';
import { PHASES } from '../src/maps.js';
import { MODEL } from '../src/models.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
const sun = new THREE.DirectionalLight('#ffe2bd', 1.3);
sun.position.set(-6, 12, 7);
const floorMat = new THREE.MeshLambertMaterial();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), floorMat);
scene.add(new THREE.HemisphereLight('#e5dcff', '#3a2a55', 2.1), sun, floor);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
const ground = createGround(scene);

// Os chefes e os dois espíritos comuns que também atiram.
const LIST = [...RIGGED, 'crier', 'olho'];
const NAMES = { crier: 'Carpideira', olho: 'Olho Gordo' };
let kind;
let actor;
let phase;
let shots = [];
let clock = 0;

const tabs = document.getElementById('tabs');
function open(id) {
  if (actor) scene.remove(actor);
  kind = id;
  if (RIGGED.includes(id)) {
    actor = createBoss(id, mat, glow);
    actor.scale.setScalar(TYPES[id].size || 1);
  } else actor = new THREE.Group().add(new THREE.Mesh(MODEL[id](), mat));
  setOutline(actor, true);
  scene.add(actor);
  // O chão da fase em que ele aparece no jogo.
  const at = RIGGED.indexOf(id);
  phase = PHASES[at < 0 ? 0 : at];
  floorMat.color.set(phase.ground[0]);
  scene.background = new THREE.Color(phase.sky);
  ground.clear();
  for (const s of shots) scene.remove(s.m);
  shots = [];
  clock = 0.6;
  for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.type === id);
}
function strike() {
  if (RIGGED.includes(kind)) ground.add(kind, 0, 0, 3.6, phase.path[0], false);
  if (!SHOTS[kind]) return;
  const count = RIGGED.includes(kind) ? 10 : 3;
  for (let i = 0; i < count; i++) {
    const a = RIGGED.includes(kind) ? (i / count) * 6.283 : (i - 1) * 0.5;
    const m = new THREE.Mesh(shotGeo(kind), glow);
    m.position.set(0, 0.65, 0);
    m.rotation.y = a;
    scene.add(m);
    shots.push({ m, a, life: 1.8 });
  }
}
for (const id of LIST) {
  const b = Object.assign(document.createElement('button'), {
    textContent: NAMES[id] || TYPES[id].short,
  });
  b.dataset.type = id;
  b.onclick = () => open(id);
  tabs.append(b);
}
open(LIST[0]);

let last = performance.now();
let time = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  clock += dt;
  if (clock >= 2.6) {
    clock = 0;
    strike();
  }
  const angry = clock > 1.9;
  actor.tick?.(dt, time, { angry });
  ground.update(dt);
  shots = shots.filter((s) => {
    s.life -= dt;
    s.m.position.x += Math.sin(s.a) * 3.4 * dt;
    s.m.position.z += Math.cos(s.a) * 3.4 * dt;
    SHOTS[kind].turn(s.m, time, dt);
    if (s.life > 0) return true;
    scene.remove(s.m);
    return false;
  });
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const distance = Math.max(14, 4.6 / (Math.tan((19 * Math.PI) / 180) * camera.aspect));
  camera.position.set(0, distance * 0.79, distance * 0.61);
  camera.lookAt(0, 0.4, 0);
  renderer.render(scene, camera);
});
