// A horda num desenho só por modelo: cada espírito continua sendo um objeto, mas fica fora da
// cena, e a cada quadro a posição dele é copiada para o lote. Assim 200 custam quase o mesmo que 20.
import * as THREE from 'three';
import { ink, shell } from './looks.js';

export function createHerd(scene, { flash, shadowGeo, shadowMat }) {
  const batches = new Map();

  // Um lote que cresce quando enche.
  const batch = (key, geometry, material) => {
    let b = batches.get(key);
    if (b && b.used < b.mesh.instanceMatrix.count) return b;
    const size = b ? b.used * 2 : 32;
    const mesh = new THREE.InstancedMesh(geometry, material, size);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (b) {
      mesh.instanceMatrix.array.set(b.mesh.instanceMatrix.array);
      scene.remove(b.mesh);
      b.mesh.dispose();
      b.mesh = mesh;
    } else batches.set(key, (b = { mesh, used: 0 }));
    scene.add(mesh);
    return b;
  };
  const put = (key, geometry, material, matrix) => {
    const b = batch(key, geometry, material);
    b.mesh.setMatrixAt(b.used++, matrix);
  };

  return function draw(enemies, outline) {
    for (const b of batches.values()) b.used = 0;
    for (const e of enemies) {
      if (!e.herd) continue;
      e.m.updateMatrixWorld(true);
      const { body, shadow } = e.m;
      const { geometry, material, matrixWorld } = body;
      const lit = material === flash;
      put(`${geometry.id}${lit ? '!' : ''}`, geometry, material, matrixWorld);
      if (outline) put(`${geometry.id}~`, shell(geometry), ink, matrixWorld);
      put('shadow', shadowGeo, shadowMat, shadow.matrixWorld);
    }
    for (const { mesh, used } of batches.values()) {
      mesh.count = used;
      mesh.visible = used > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
