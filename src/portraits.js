// Retratos dos personagens, gerados uma vez a partir dos modelos.
import * as THREE from 'three';
import { CHARS } from './data.js';
import { SKINS, dressed } from './skins.js';
import { MODEL } from './models.js';
import { setOutline } from './looks.js';
import { PETS, createPetModel } from './pets.js';
import { M, geo, glowMat, vmat } from './world.js';

export const PORTRAIT = {};
export const PET_PORTRAIT = {};
{
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  r.setSize(320, 380);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight('#fff', '#4a3a70', 2.4));
  const d = new THREE.DirectionalLight('#fff', 1.2);
  d.position.set(3, 5, 6);
  sc.add(d);
  const cam = new THREE.PerspectiveCamera(30, 128 / 152, 0.1, 50);
  cam.position.set(1.5, 2.6, 5.4);
  cam.lookAt(0, 1.3, 0);
  // Um retrato por cartomante e um por skin, todos guardados pela mesma chave.
  const looks = CHARS.flatMap((c) => [c, ...SKINS.map((s) => dressed(c, s.id))]);
  for (const c of looks) {
    const m = M(geo('hero-' + (c.key ?? c.id), () => MODEL.hero(c)));
    sc.add(m);
    r.render(sc, cam);
    PORTRAIT[c.key ?? c.id] = r.domElement.toDataURL();
    sc.remove(m);
  }
  r.setSize(150, 150);
  cam.aspect = 1;
  cam.updateProjectionMatrix();
  for (const p of PETS) {
    const m = createPetModel(p.id, vmat, glowMat);
    setOutline(m, true);
    m.rotation.y = p.id === 'cobra' ? -0.9 : -0.35;
    sc.add(m);
    m.tick(0.5, false);
    const box = new THREE.Box3().setFromObject(m),
      mid = box.getCenter(new THREE.Vector3()),
      size = box.getSize(new THREE.Vector3()).length();
    cam.position.set(mid.x, mid.y + size * 0.5, mid.z + size * 1.7);
    cam.lookAt(mid);
    r.render(sc, cam);
    PET_PORTRAIT[p.id] = r.domElement.toDataURL();
    sc.remove(m);
  }
  r.dispose();
  r.forceContextLoss();
}
