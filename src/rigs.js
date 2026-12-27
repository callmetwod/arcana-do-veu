// Chefes com peças próprias. Por serem um só na tela, podem ter micro animações.
import * as THREE from 'three';
import { MODEL } from './models.js';

const geos = {};
const geo = (name) => (geos[name] ||= MODEL[name]());

// A Roda gira, pisca, segue você com o olhar e se enfurece antes de investir.
export function wheelRig(material, glow) {
  const group = new THREE.Group();
  const hub = new THREE.Group();
  hub.position.y = 1.85;
  const wheel = new THREE.Mesh(geo('wheel'), material);
  const face = new THREE.Mesh(geo('wheelFace'), material);
  face.position.z = 0.1;
  const eyes = [-0.28, 0.28].map((x) => {
    const eye = new THREE.Mesh(geo('eye'), glow);
    eye.position.set(x, 0.12, 0.47);
    const pupil = new THREE.Mesh(geo('pupil'), glow);
    pupil.position.set(-0.05, -0.05, 0.16);
    eye.add(pupil);
    face.add(eye);
    return eye;
  });
  hub.add(wheel, face);
  group.add(hub);
  let turn = 0;
  group.tick = (dt, time, { angry }) => {
    turn += dt * (angry ? 11 : 1.8);
    wheel.rotation.z = -turn;
    face.position.y = Math.sin(time * 3) * 0.08;
    const blink = time % 3.3 < 0.13;
    eyes.forEach((eye, i) => {
      eye.scale.set(angry ? 1.25 : 1, blink ? 0.12 : angry ? 0.55 : 1, 1);
      // Bravo, os olhos se inclinam para o meio, como sobrancelhas franzidas.
      eye.rotation.z = angry ? (i ? 0.45 : -0.45) : 0;
      const pupil = eye.children[0];
      pupil.position.x = -0.05 + (angry ? 0 : Math.sin(time * 1.4) * 0.07);
    });
  };
  return group;
}
