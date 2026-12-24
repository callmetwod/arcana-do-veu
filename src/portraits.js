// Retratos dos personagens, gerados uma vez a partir dos modelos.
import * as THREE from 'three';
import { CHARS } from './data.js';
import { MODEL } from './models.js';
import { M, geo } from './world.js';

export const PORTRAIT = {};
{
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  r.setSize(160, 190);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight('#fff', '#4a3a70', 2.4));
  const d = new THREE.DirectionalLight('#fff', 1.2);
  d.position.set(3, 5, 6);
  sc.add(d);
  const cam = new THREE.PerspectiveCamera(30, 128 / 152, 0.1, 50);
  cam.position.set(1.5, 2.6, 5.4);
  cam.lookAt(0, 1.3, 0);
  for (const c of CHARS) {
    const m = M(geo('hero-' + c.id, () => MODEL.hero(c)));
    sc.add(m);
    r.render(sc, cam);
    PORTRAIT[c.id] = r.domElement.toDataURL();
    sc.remove(m);
  }
  r.dispose();
  r.forceContextLoss();
}
