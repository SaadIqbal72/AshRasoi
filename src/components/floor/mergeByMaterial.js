import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The floor model has thousands of small meshes (chairs, people, plants).
 * Merging them per material turns thousands of draw calls into about thirty.
 */
export function mergeByMaterial(root) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const extras = [];
  root.traverse((o) => {
    const m = o;
    if (!m.isMesh) return;
    const mat = m.material;
    if (Array.isArray(m.material)) { extras.push(m); return; }
    let g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
  });
  const out = new THREE.Group();
  for (const [mat, list] of buckets) {
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    // light bulbs (basic materials) should not throw shadows
    mesh.castShadow = !mat.isMeshBasicMaterial;
    mesh.receiveShadow = true;
    out.add(mesh);
  }
  extras.forEach((e) => out.add(e));
  return out;
}

export function disposeTree(o) {
  o.traverse((x) => {
    const m = x;
    if (m.isMesh) m.geometry.dispose();
  });
}
