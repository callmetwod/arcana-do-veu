// Cena 3D: câmera, luzes, cenário e criação de atores.
import * as THREE from 'three';
import { MODEL } from './models.js';
import { $, rand, pickOne } from './utils.js';

export const ARENA = 20;

/* ---------- cena ---------- */
export const renderer = new THREE.WebGLRenderer({ canvas: $('three'), antialias: true });
export const scene = new THREE.Scene();
scene.background = new THREE.Color('#150f2b');
scene.fog = new THREE.Fog('#150f2b', 44, 70);
export const camera = new THREE.PerspectiveCamera(38, 0.6, 1, 120);
scene.add(new THREE.HemisphereLight('#e5dcff', '#3a2a55', 2.3));
const sun = new THREE.DirectionalLight('#ffe2bd', 1.5);
sun.position.set(-6, 12, 7);
scene.add(sun);
export const vmat = new THREE.MeshLambertMaterial({ vertexColors: true });
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export const fx = $('fx').getContext('2d');
// Medidas atuais da tela, lidas pelo desenho.
const view = { W: 1, H: 1, camDist: 40 };
function resize() {
  const app = $('app');
  view.W = app.clientWidth;
  view.H = app.clientHeight;
  const { W, H } = view;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  $('fx').width = W * dpr;
  $('fx').height = H * dpr;
  fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  view.camDist = Math.min(48, 15.5 / (2 * Math.tan((19 * Math.PI) / 180) * camera.aspect));
  view.camDist = Math.max(26, view.camDist);
}
addEventListener('resize', resize);
resize();

const GEO = {};
export const geo = (k, f) => GEO[k] || (GEO[k] = f());
export const M = (g, m = vmat) => new THREE.Mesh(g, m);

// chão e cenário
{
  const n = 60,
    tiles = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 0.5, 1),
      new THREE.MeshLambertMaterial(),
      n * n,
    ),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  let i = 0;
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      const x = a - n / 2 + 0.5,
        z = b - n / 2 + 0.5,
        out = Math.max(Math.abs(x), Math.abs(z)) > ARENA;
      const path = Math.abs(Math.hypot(x, z) - 5) < 0.7;
      o.position.set(x, -0.25 + (out ? 0.18 : 0) + (Math.random() < 0.07 ? 0.07 : 0), z);
      o.updateMatrix();
      tiles.setMatrixAt(i, o.matrix);
      c.set(
        out
          ? pickOne(['#1d2b3c', '#223246'])
          : path
            ? pickOne(['#6b5a7c', '#75648a'])
            : pickOne(['#2f5c50', '#336355', '#2b564b', '#376a57']),
      );
      tiles.setColorAt(i++, c);
    }
  scene.add(tiles);
  const place = (g, x, z, s = 1, m = vmat) => {
    const q = M(g, m);
    q.position.set(x, 0, z);
    q.scale.setScalar(s);
    q.rotation.y = (((Math.random() * 4) | 0) * Math.PI) / 2;
    scene.add(q);
  };
  for (let k = -ARENA - 1; k <= ARENA + 1; k += 3)
    for (const [x, z] of [
      [k, -ARENA - 2],
      [k, ARENA + 2],
      [-ARENA - 2, k],
      [ARENA + 2, k],
    ]) {
      const t = (Math.random() * 3) | 0;
      place(
        geo('tree' + t, () => MODEL.tree(t)),
        x + rand(-1, 1),
        z + rand(-1, 1),
        rand(0.9, 1.4),
      );
      const u = (Math.random() * 3) | 0;
      place(
        geo('tree' + u, () => MODEL.tree(u)),
        x * 1.17 + rand(-1, 1),
        z * 1.17 + rand(-1, 1),
        rand(1, 1.5),
      );
    }
  for (let k = 0; k < 70; k++) {
    const t = pickOne(['rock', 'mush', 'mush']);
    place(geo(t, MODEL[t]), rand(-ARENA, ARENA), rand(-ARENA, ARENA), rand(0.5, 0.8));
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.283;
    place(geo('candle', MODEL.candle), Math.cos(a) * 5, Math.sin(a) * 5, 1, glowMat);
  }
}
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
