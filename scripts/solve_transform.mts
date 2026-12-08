import fs from 'node:fs';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

if (typeof globalThis.window === 'undefined') {
  (globalThis as any).window = globalThis;
}

const loader = new FBXLoader();

// BodyBook10 body.json reference landmarks (Blender Z-up meters)
const bodyMeta = JSON.parse(fs.readFileSync('public/bodybook10/packs/body.json', 'utf8'));
const bodyBin = fs.readFileSync('public/bodybook10/packs/body.bin');
const bodyAb = bodyBin.buffer.slice(bodyBin.byteOffset, bodyBin.byteOffset + bodyBin.byteLength);

function bbBounds(exactId: string) {
  const s = bodyMeta.structures.find((st: any) => st.id === exactId);
  if (!s) return null;
  const [off, len] = s.positions;
  const arr = new Float32Array(bodyAb, off, len / 4);
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i] + s.center[0];
    const y = arr[i + 1] + s.center[1];
    const z = arr[i + 2] + s.center[2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
    size: [maxX - minX, maxY - minY, maxZ - minZ],
    center: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
  };
}

const skelBuf = fs.readFileSync('/tmp/zanatomy/SkeletalSystem100.fbx');
const skelGroup = loader.parse(skelBuf.buffer.slice(skelBuf.byteOffset, skelBuf.byteOffset + skelBuf.byteLength), '');
skelGroup.updateMatrixWorld(true);

const fbxBones = new Map<string, { min: number[]; max: number[]; size: number[]; center: number[] }>();
const v = new THREE.Vector3();
skelGroup.traverse((obj) => {
  const m = obj as THREE.Mesh;
  if (!m.isMesh || !m.geometry) return;
  const pos = m.geometry.getAttribute('position');
  if (!pos || pos.count === 0) return;
  const box = new THREE.Box3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
    box.expandByPoint(v);
  }
  const sz = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  fbxBones.set(m.name, {
    min: box.min.toArray(),
    max: box.max.toArray(),
    size: sz.toArray(),
    center: c.toArray(),
  });
});

// Print matching pairs
const pairs: [string, string][] = [
  ['Femur', 'Femurr'],
  ['Humerus', 'Humerusr'],
  ['Patella', 'Patellar'],
  ['Tibia', 'Tibiar'],
  ['Fibula', 'Fibular'],
  ['Radius', 'Radiusr'],
  ['Ulna', 'Ulnar'],
  ['Clavicle', 'Clavicler'],
  ['Sacrum', 'Sacrum'],
  ['Talus', 'Talusr'],
];

// Find actual exact FBX bone names if casing differs
for (const [bbName, fbxHint] of pairs) {
  const bb = bbBounds(bbName);
  const fbxKey = [...fbxBones.keys()].find((k) => k.toLowerCase() === fbxHint.toLowerCase())
    ?? [...fbxBones.keys()].find((k) => k.toLowerCase().includes(bbName.toLowerCase()) && k.toLowerCase().endsWith('r'));
  const fbx = fbxKey ? fbxBones.get(fbxKey) : null;
  if (!bb || !fbx) {
    console.log(`MISSING: ${bbName} -> ${fbxKey}`);
    continue;
  }
  // Test candidate transform: BodyBook(x, y, z) = (fx * 0.01 + dx, -fz * 0.01 + dy, fy * 0.01 + dz)
  // Wait: check ratios of size AND center difference!
  const sx = bb.size[0] / fbx.size[0];
  const sy = bb.size[1] / fbx.size[2];
  const sz = bb.size[2] / fbx.size[1];
  console.log(`\n${bbName} <-> ${fbxKey}:`);
  console.log('  BB center:', bb.center.map((n) => +n.toFixed(5)), 'size:', bb.size.map((n) => +n.toFixed(5)));
  console.log('  FBX center:', fbx.center.map((n) => +n.toFixed(4)), 'size:', fbx.size.map((n) => +n.toFixed(4)));
  console.log('  Scale ratios (bbX/fbxX, bbY/fbxZ, bbZ/fbxY):', [+sx.toFixed(6), +sy.toFixed(6), +sz.toFixed(6)]);
  // Check both signs of Z -> Y
  const scale = (sx + sy + sz) / 3;
  const offNegZ = [
    bb.center[0] - fbx.center[0] * scale,
    bb.center[1] - (-fbx.center[2]) * scale,
    bb.center[2] - fbx.center[1] * scale,
  ];
  const offPosZ = [
    bb.center[0] - fbx.center[0] * scale,
    bb.center[1] - (fbx.center[2]) * scale,
    bb.center[2] - fbx.center[1] * scale,
  ];
  console.log('  If (x, -z, y)*s + off => off:', offNegZ.map((n) => +n.toFixed(5)));
  console.log('  If (x, +z, y)*s + off => off:', offPosZ.map((n) => +n.toFixed(5)));
}
