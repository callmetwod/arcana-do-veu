// Vitrine dos chefes e das cartomantes: os mesmos bonecos do jogo.
import * as THREE from 'three';
import { createBoss, RIGGED } from '../src/rigs.js';
import { setOutline } from '../src/looks.js';
import { TYPES } from '../src/foes.js';
import { createHero, createShow } from '../src/puppet.js';
import { CHARS } from '../src/data.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1d2a33');
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const sun = new THREE.DirectionalLight('#ffe2bd', 1.3);
sun.position.set(-6, 12, 7);
scene.add(new THREE.HemisphereLight('#e5dcff', '#3a2a55', 2.1), sun);
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: '#35584a' }),
);
scene.add(floor);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

let boss;
let attack = false;
let ink = true;
const tabs = document.getElementById('tabs');
let show;
function open(id) {
  if (boss) scene.remove(boss);
  const ch = CHARS.find((c) => c.id === id);
  if (ch) {
    // Cartomante: o mesmo número que ela faz no menu.
    const hero = createHero(ch, mat, glow);
    show = createShow(hero, ch, glow);
    boss = new THREE.Group();
    boss.add(hero, show);
    boss.scale.setScalar(1.6);
    boss.hero = hero;
    setOutline(hero, ink);
  } else {
    show = null;
    boss = createBoss(id, mat, glow);
    boss.scale.setScalar(TYPES[id].size || 1);
    setOutline(boss, ink);
  }
  scene.add(boss);
  for (const b of tabs.children) b.setAttribute?.('aria-pressed', b.dataset.type === id);
}
function chip(id, label) {
  const b = Object.assign(document.createElement('button'), { textContent: label });
  b.dataset.type = id;
  b.onclick = () => open(id);
  tabs.append(b);
}
for (const ch of CHARS) chip(ch.id, ch.n);
tabs.append(Object.assign(document.createElement('hr'), {}));
for (const type of RIGGED) chip(type, TYPES[type].short);
document.getElementById('attack').onclick = (event) => {
  attack = !attack;
  event.target.setAttribute('aria-pressed', attack);
};
document.getElementById('ink').onclick = (event) => {
  ink = !ink;
  event.target.setAttribute('aria-pressed', ink);
  setOutline(boss.hero || boss, ink);
};
open(RIGGED[0]);

let last = performance.now();
let time = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const distance = Math.max(12, 2.7 / (Math.tan((15 * Math.PI) / 180) * camera.aspect));
  camera.position.set(0, 1.6 + distance * 0.4, distance * 0.86);
  camera.lookAt(0, 1.6, 0);
  boss.rotation.y = Math.sin(time * 0.5) * 0.45;
  if (show) {
    show.tick(dt);
    boss.hero.rotation.y = boss.hero.spin;
  } else boss.tick(dt, time, { angry: attack });
  renderer.render(scene, camera);
});
