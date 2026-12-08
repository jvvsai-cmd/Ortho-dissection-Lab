/**
 * Offline build script: extracts authentic Z-Anatomy blood vessels (CardioVascular41.fbx)
 * and peripheral/spinal nerves (NervousSystem100.fbx) from https://github.com/LluisV/Z-Anatomy,
 * transforms them into exact BodyBook10 Blender Z-up meters (0.01*x, -0.01*z, 0.01*y),
 * clips strictly to the 3D anatomical envelope around each BodyBook10 regional specimen
 * (using a 3D occupancy voxel grid built from the actual pack's bone/joint/muscle vertices),
 * welds vertices into compact indexed Float32/Uint32 binary overlays, and writes
 * public/zanatomy-nv/<key>.json + .bin.
 */

import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

if (typeof globalThis.window === 'undefined') {
  (globalThis as unknown as { window: unknown }).window = globalThis;
}

const FBX_DIR = '/tmp/zanatomy';
const PACKS_DIR = 'public/bodybook10/packs';
const OUT_DIR = 'public/zanatomy-nv';

type NvKind = 'artery' | 'vein' | 'nerve';

interface RawNvMesh {
  rawName: string;
  cleanName: string;
  side: 'r' | 'l' | 'mid';
  kind: NvKind;
  positions: Float32Array;
  indices: Uint32Array;
  min: [number, number, number];
  max: [number, number, number];
}

interface OverlayStructureMeta {
  id: string;
  name: string;
  kind: NvKind;
  side: 'r' | 'l' | 'mid';
  vertexCount: number;
  center: [number, number, number];
  positions: [number, number];
  indices: [number, number];
}

interface OverlayPackMeta {
  format: 1;
  source: 'LluisV/Z-Anatomy (PC-Version)';
  overlayKey: string;
  bilateral: boolean;
  structures: OverlayStructureMeta[];
}

interface SpecimenVoxelMask {
  bilateral: boolean;
  voxelSize: number;
  voxels: Set<string>;
  min: [number, number, number];
  max: [number, number, number];
}

function detectSideAndCleanName(
  rawName: string,
  allNamesLower: Set<string>,
): { cleanName: string; side: 'r' | 'l' | 'mid' } {
  let s = rawName.trim();
  let side: 'r' | 'l' | 'mid' = 'mid';
  const lower = s.toLowerCase();

  // Exact paired-mesh check: if <stem>r and <stem>l BOTH exist in Z-Anatomy, side is 100% certain
  if (lower.endsWith('r') && allNamesLower.has(`${lower.slice(0, -1)}l`)) {
    side = 'r';
    s = s.slice(0, -1);
  } else if (lower.endsWith('l') && allNamesLower.has(`${lower.slice(0, -1)}r`)) {
    side = 'l';
    s = s.slice(0, -1);
  } else if (/(?:_r|\br)$/i.test(s) && !/(?:major|minor|anterior|posterior|superior|inferior|extensor|flexor|obturator|lumbar|palmar|plantar|ulnar|fibular|muscular|articular|jugular|sural|crural)$/i.test(s)) {
    const withoutLast = s.slice(0, -1);
    if (/(?:nerve|nerves|artery|arteries|vein|veins|branch|branches|plexus|ganglion|ganglia|trunk|arch|anastomosis|network|muscle|forearm|hand|foot|leg|thigh|arm|\))$/i.test(withoutLast)) {
      side = 'r';
      s = withoutLast;
    }
  } else if (/(?:_l|\bl)$/i.test(s)) {
    const withoutLast = s.slice(0, -1);
    if (/(?:nerve|nerves|artery|arteries|vein|veins|branch|branches|plexus|ganglion|ganglia|trunk|arch|anastomosis|network|muscle|forearm|hand|foot|leg|thigh|arm|\))$/i.test(withoutLast)) {
      side = 'l';
      s = withoutLast;
    }
  }

  if (side === 'mid') {
    if (/^Right[_\s]/i.test(s) || /[_\s]right$/i.test(s)) side = 'r';
    else if (/^Left[_\s]/i.test(s) || /[_\s]left$/i.test(s)) side = 'l';
  }

  let clean = s
    .replace(/_/g, ' ')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (clean.startsWith('(') && clean.endsWith(')')) {
    clean = clean.slice(1, -1).trim();
  }
  if (clean.length > 0) {
    clean = clean[0].toUpperCase() + clean.slice(1);
  }
  return { cleanName: clean, side };
}

function loadFbxMeshes(filePath: string, mode: 'vascular' | 'nervous'): RawNvMesh[] {
  const loader = new FBXLoader();
  const buf = fs.readFileSync(filePath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const group = loader.parse(ab, '');
  group.updateMatrixWorld(true);

  const rawMeshes: THREE.Mesh[] = [];
  const allNamesLower = new Set<string>();
  group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    if (m.name) allNamesLower.add(m.name.trim().toLowerCase());
    rawMeshes.push(m);
  });

  const out: RawNvMesh[] = [];
  const v = new THREE.Vector3();

  for (const m of rawMeshes) {
    const posAttr = m.geometry.getAttribute('position');
    if (!posAttr || posAttr.count < 3) continue;

    const rawName = (m.name || '').trim();
    if (!rawName || rawName.startsWith('?') || rawName.endsWith('j')) continue;

    const matName = Array.isArray(m.material)
      ? m.material.map((x) => x.name).join(',')
      : (m.material?.name ?? '');
    if (matName === '__DEFAULT') continue;

    let kind: NvKind | null = null;
    if (mode === 'vascular') {
      if (matName === 'Artery' || matName === 'Pulmonary artery') {
        kind = 'artery';
      } else if (matName === 'Vein' || matName === 'Pulmonary vein') {
        kind = 'vein';
      } else {
        continue;
      }
    } else {
      if (/^Nerve/i.test(matName)) {
        kind = 'nerve';
      } else if (
        rawName === 'White_matter_of_spinal_cord' ||
        rawName === 'Cauda_equina' ||
        rawName.startsWith('Hypoglossal_nerve')
      ) {
        kind = 'nerve';
      } else {
        continue;
      }
    }

    const { cleanName, side } = detectSideAndCleanName(rawName, allNamesLower);

    const vCount = posAttr.count;
    const positions = new Float32Array(vCount * 3);
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(m.matrixWorld);
      // Exact verified Z-Anatomy FBX -> BodyBook10 Blender Z-up meters transform
      const bx = 0.01 * v.x;
      const by = -0.01 * v.z;
      const bz = 0.01 * v.y;
      positions[i * 3] = bx;
      positions[i * 3 + 1] = by;
      positions[i * 3 + 2] = bz;
      if (bx < minX) minX = bx; if (bx > maxX) maxX = bx;
      if (by < minY) minY = by; if (by > maxY) maxY = by;
      if (bz < minZ) minZ = bz; if (bz > maxZ) maxZ = bz;
    }

    const idxAttr = m.geometry.getIndex();
    let indices: Uint32Array;
    if (idxAttr) {
      indices = new Uint32Array(idxAttr.count);
      for (let i = 0; i < idxAttr.count; i++) indices[i] = idxAttr.getX(i);
    } else {
      const triVertCount = Math.floor(vCount / 3) * 3;
      indices = new Uint32Array(triVertCount);
      for (let i = 0; i < triVertCount; i++) indices[i] = i;
    }

    let resolvedSide = side;
    if (resolvedSide === 'mid') {
      if (maxX < -0.015) resolvedSide = 'r';
      else if (minX > 0.015) resolvedSide = 'l';
    }

    const finalName =
      rawName === 'White_matter_of_spinal_cord' ? 'Spinal cord' : cleanName;

    out.push({
      rawName,
      cleanName: finalName,
      side: resolvedSide,
      kind,
      positions,
      indices,
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    });
  }

  return out;
}

/**
 * Builds a dilated 3D voxel occupancy mask around the actual BodyBook10 bone/joint/muscle
 * vertices of `packKey`, so neurovascular overlays hug the real 3D specimen tightly
 * without picking up unrelated torso/pelvis structures inside a loose AABB.
 */
function buildSpecimenVoxelMask(
  packKey: string,
  voxelSize: number,
  dilateRadiusVoxels: number,
  clipZ?: [number, number],
): SpecimenVoxelMask {
  const meta = JSON.parse(fs.readFileSync(path.join(PACKS_DIR, `${packKey}.json`), 'utf8'));
  const bin = fs.readFileSync(path.join(PACKS_DIR, `${packKey}.bin`));
  const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);

  const inv = 1 / voxelSize;
  const rawCells = new Set<string>();
  let hasLeft = false;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const s of meta.structures) {
    if (s.id.endsWith('.l') || s.id.endsWith('.L')) hasLeft = true;
    const [off, len] = s.positions;
    const arr = new Float32Array(ab, off, len / 4);
    // Stride every 2nd vertex for speed; bone/muscle meshes are very dense
    for (let i = 0; i < arr.length; i += 6) {
      const x = arr[i] + s.center[0];
      const y = arr[i + 1] + s.center[1];
      const z = arr[i + 2] + s.center[2];
      if (clipZ && (z < clipZ[0] || z > clipZ[1])) continue;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      rawCells.add(`${Math.floor(x * inv)},${Math.floor(y * inv)},${Math.floor(z * inv)}`);
    }
  }

  const dilated = new Set<string>();
  const r = dilateRadiusVoxels;
  for (const key of rawCells) {
    const [gx, gy, gz] = key.split(',').map(Number);
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dy * dy + dz * dz > r * r + 1) continue;
          dilated.add(`${gx + dx},${gy + dy},${gz + dz}`);
        }
      }
    }
  }

  const pad = voxelSize * (r + 1);
  return {
    bilateral: hasLeft,
    voxelSize,
    voxels: dilated,
    min: [minX - pad, minY - pad, minZ - pad],
    max: [maxX + pad, maxY + pad, maxZ + pad],
  };
}

function clipAndWeldWithMask(
  mesh: RawNvMesh,
  mask: SpecimenVoxelMask | null,
  weldGridMeters: number,
  clipZ?: [number, number],
  clipX?: [number, number],
): { positions: Float32Array; indices: Uint32Array; center: [number, number, number] } | null {
  const pos = mesh.positions;
  const idx = mesh.indices;
  const invGrid = 1 / weldGridMeters;
  const invMask = mask ? 1 / mask.voxelSize : 0;

  const cellToNewIdx = new Map<string, number>();
  const sumX: number[] = [];
  const sumY: number[] = [];
  const sumZ: number[] = [];
  const counts: number[] = [];
  const newIndices: number[] = [];

  const triInside = (a: number, b: number, c: number): boolean => {
    const cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3;
    const cy = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3;
    const cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    if (clipZ && (cz < clipZ[0] || cz > clipZ[1])) return false;
    if (clipX && (cx < clipX[0] || cx > clipX[1])) return false;
    if (!mask) return true;
    const key = `${Math.floor(cx * invMask)},${Math.floor(cy * invMask)},${Math.floor(cz * invMask)}`;
    return mask.voxels.has(key);
  };

  const getWelded = (vi: number): number => {
    const x = pos[vi * 3];
    const y = pos[vi * 3 + 1];
    const z = pos[vi * 3 + 2];
    const gx = Math.round(x * invGrid);
    const gy = Math.round(y * invGrid);
    const gz = Math.round(z * invGrid);
    const key = `${gx},${gy},${gz}`;
    const existing = cellToNewIdx.get(key);
    if (existing !== undefined) {
      sumX[existing] += x;
      sumY[existing] += y;
      sumZ[existing] += z;
      counts[existing] += 1;
      return existing;
    }
    const ni = sumX.length;
    cellToNewIdx.set(key, ni);
    sumX.push(x);
    sumY.push(y);
    sumZ.push(z);
    counts.push(1);
    return ni;
  };

  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t];
    const b = idx[t + 1];
    const c = idx[t + 2];
    if (!triInside(a, b, c)) continue;
    const na = getWelded(a);
    const nb = getWelded(b);
    const nc = getWelded(c);
    if (na === nb || nb === nc || nc === na) continue;
    newIndices.push(na, nb, nc);
  }

  if (newIndices.length < 18) return null; // Drop tiny edge fragment (< 6 tris)

  const remap = new Int32Array(sumX.length).fill(-1);
  let outVerts = 0;
  for (let i = 0; i < newIndices.length; i++) {
    const oldI = newIndices[i];
    if (remap[oldI] === -1) remap[oldI] = outVerts++;
    newIndices[i] = remap[oldI];
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const worldPos = new Float32Array(outVerts * 3);
  for (let oldI = 0; oldI < remap.length; oldI++) {
    const ni = remap[oldI];
    if (ni === -1) continue;
    const invC = 1 / counts[oldI];
    const x = sumX[oldI] * invC;
    const y = sumY[oldI] * invC;
    const z = sumZ[oldI] * invC;
    worldPos[ni * 3] = x;
    worldPos[ni * 3 + 1] = y;
    worldPos[ni * 3 + 2] = z;
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  const centeredPos = new Float32Array(outVerts * 3);
  for (let i = 0; i < outVerts; i++) {
    centeredPos[i * 3] = worldPos[i * 3] - cx;
    centeredPos[i * 3 + 1] = worldPos[i * 3 + 1] - cy;
    centeredPos[i * 3 + 2] = worldPos[i * 3 + 2] - cz;
  }

  return {
    positions: centeredPos,
    indices: new Uint32Array(newIndices),
    center: [+cx.toFixed(6), +cy.toFixed(6), +cz.toFixed(6)],
  };
}

function boxesOverlap(
  aMin: [number, number, number],
  aMax: [number, number, number],
  bMin: [number, number, number],
  bMax: [number, number, number],
): boolean {
  return (
    aMax[0] >= bMin[0] && aMin[0] <= bMax[0] &&
    aMax[1] >= bMin[1] && aMin[1] <= bMax[1] &&
    aMax[2] >= bMin[2] && aMin[2] <= bMax[2]
  );
}

// Exclude visceral organ / cranial-intraparenchymal clutter not relevant to orthopaedic dissection
const EXCLUDE_NON_ORTHO_RE =
  /pulmonary|coronary|cardiac|bronchial|pericard|esophageal|mediastin|thymic|penis|clitoris|uterine|ovarian|testicular|vesical|prostatic|vaginal|rectal|hemorrhoidal|pudendal|perineal|scrotal|labial|bulb of|renal|suprarenal|hepatic|splenic|gastric|gastro|pancreatic|mesenteric|colic|ileal|jejunal|duodenal|cystic|portal|optic|olfactory|oculomotor|trochlear|abducens|ciliary|lacrimal|ethmoidal|ophthalmic|orbital|meningeal|cerebral|cerebellar|choroid|stria|alveolar|dental|gingival|lingual|palatine|nasal|sphenopalatine|buccal|mental nerve|infraorbital|supraorbital|zygomatic|auricular|tympanic|cochlear|vestibular|petrosal|chorda|facial nerve|trigeminal|maxillary|mandibular|glossopharyngeal|hypoglossal/i;

const EXCLUDE_TORSO_IN_LIMB_RE =
  /intercostal|subcostal|phrenic|vagus|sympathetic|aorta|vena cava|azygos|hemiazygos|internal thoracic|epigastric|iliohypogastric|ilio-inguinal|genitofemoral|obturator|femoral|sciatic|gluteal|cauda equina|spinal cord/i;

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log('Parsing CardioVascular41.fbx...');
  const vessels = loadFbxMeshes(path.join(FBX_DIR, 'CardioVascular41.fbx'), 'vascular');
  console.log(`  Loaded ${vessels.length} vascular meshes`);

  console.log('Parsing NervousSystem100.fbx...');
  const nerves = loadFbxMeshes(path.join(FBX_DIR, 'NervousSystem100.fbx'), 'nervous');
  console.log(`  Loaded ${nerves.length} peripheral/spinal nerve meshes`);

  const allMeshes = [...vessels, ...nerves];

  const overlaySpecs: {
    overlayKey: string;
    refPackKey: string;
    weldGridMeters: number;
    voxelSize?: number;
    dilateVoxels?: number;
    clipZ?: [number, number];
    clipX?: [number, number];
    isUpperLimbOnly?: boolean;
    isLowerLimbOnly?: boolean;
    allowVagusAndCranial?: boolean;
  }[] = [
    {
      overlayKey: 'hip',
      refPackKey: 'hip',
      weldGridMeters: 0.0012,
      voxelSize: 0.022,
      dilateVoxels: 2,
      clipZ: [0.42, 1.03],
      isLowerLimbOnly: true,
    },
    {
      overlayKey: 'shoulder',
      refPackKey: 'shoulder',
      weldGridMeters: 0.0012,
      voxelSize: 0.022,
      dilateVoxels: 2,
      clipZ: [1.02, 1.50],
      clipX: [-0.36, 0.02],
      isUpperLimbOnly: true,
    },
    {
      overlayKey: 'elbow',
      refPackKey: 'elbow',
      weldGridMeters: 0.0011,
      voxelSize: 0.02,
      dilateVoxels: 2,
      clipZ: [0.76, 1.38],
      clipX: [-0.36, -0.11],
      isUpperLimbOnly: true,
    },
    {
      overlayKey: 'forearm',
      refPackKey: 'forearm',
      weldGridMeters: 0.0009,
      voxelSize: 0.018,
      dilateVoxels: 2,
      clipZ: [0.72, 1.24],
      clipX: [-0.36, -0.14],
      isUpperLimbOnly: true,
    },
    {
      overlayKey: 'hand',
      refPackKey: 'hand',
      weldGridMeters: 0.0007,
      voxelSize: 0.016,
      dilateVoxels: 2,
      clipZ: [0.68, 0.96],
      clipX: [-0.36, -0.19],
      isUpperLimbOnly: true,
    },
    {
      overlayKey: 'knee',
      refPackKey: 'knee',
      weldGridMeters: 0.001,
      voxelSize: 0.02,
      dilateVoxels: 2,
      clipZ: [0.22, 0.72],
      isLowerLimbOnly: true,
    },
    {
      overlayKey: 'ankle',
      refPackKey: 'ankle',
      weldGridMeters: 0.0008,
      voxelSize: 0.018,
      dilateVoxels: 2,
      clipZ: [0.00, 0.36],
      isLowerLimbOnly: true,
    },
    {
      overlayKey: 'spine',
      refPackKey: 'spine',
      weldGridMeters: 0.0014,
      voxelSize: 0.022,
      dilateVoxels: 2,
      clipZ: [0.80, 1.23],
      clipX: [-0.14, 0.14],
    },
    {
      overlayKey: 'neck',
      refPackKey: 'neck',
      weldGridMeters: 0.0013,
      voxelSize: 0.02,
      dilateVoxels: 2,
      clipZ: [1.26, 1.59],
      clipX: [-0.17, 0.17],
      allowVagusAndCranial: true,
    },
    {
      overlayKey: 'body',
      refPackKey: 'body',
      weldGridMeters: 0.0028,
    },
  ];

  for (const spec of overlaySpecs) {
    const isFullBody = spec.overlayKey === 'body';
    const mask = isFullBody
      ? null
      : buildSpecimenVoxelMask(
          spec.refPackKey,
          spec.voxelSize ?? 0.02,
          spec.dilateVoxels ?? 2,
          spec.clipZ,
        );
    const bilateral = isFullBody ? true : Boolean(mask?.bilateral);

    const structures: OverlayStructureMeta[] = [];
    const chunks: Buffer[] = [];
    let byteOffset = 0;
    let totalTris = 0;
    const usedIds = new Map<string, number>();

    for (const mesh of allMeshes) {
      if (!bilateral && mesh.side === 'l') continue;

      if (EXCLUDE_NON_ORTHO_RE.test(mesh.cleanName)) {
        // Keep Vagus & Accessory in Neck (important for anterior/posterior cervical spine!)
        if (!(spec.allowVagusAndCranial && /vagus|accessory/i.test(mesh.cleanName))) {
          continue;
        }
      }

      if (spec.isUpperLimbOnly && EXCLUDE_TORSO_IN_LIMB_RE.test(mesh.cleanName)) {
        continue;
      }
      if (spec.isLowerLimbOnly && /intercostal|subcostal|phrenic|vagus|sympathetic|brachial|radial|ulnar|median|axillary|cephalic|basilic/i.test(mesh.cleanName)) {
        continue;
      }

      if (mask && !boxesOverlap(mesh.min, mesh.max, mask.min, mask.max)) continue;

      const welded = clipAndWeldWithMask(
        mesh,
        mask,
        spec.weldGridMeters,
        spec.clipZ,
        spec.clipX,
      );
      if (!welded) continue;

      const sideTag = bilateral && mesh.side !== 'mid' ? ` (${mesh.side.toUpperCase()})` : '';
      const displayName = `${mesh.cleanName}${sideTag}`;
      const baseId = `zanv:${mesh.kind}:${displayName}`;
      const dupCount = usedIds.get(baseId) ?? 0;
      usedIds.set(baseId, dupCount + 1);
      const id = dupCount === 0 ? baseId : `${baseId} #${dupCount + 1}`;

      const posBuf = Buffer.from(
        welded.positions.buffer,
        welded.positions.byteOffset,
        welded.positions.byteLength,
      );
      const idxBuf = Buffer.from(
        welded.indices.buffer,
        welded.indices.byteOffset,
        welded.indices.byteLength,
      );

      const posOffset = byteOffset;
      byteOffset += posBuf.byteLength;
      const idxOffset = byteOffset;
      byteOffset += idxBuf.byteLength;

      chunks.push(posBuf, idxBuf);
      totalTris += welded.indices.length / 3;

      structures.push({
        id,
        name: displayName,
        kind: mesh.kind,
        side: mesh.side,
        vertexCount: welded.positions.length / 3,
        center: welded.center,
        positions: [posOffset, posBuf.byteLength],
        indices: [idxOffset, idxBuf.byteLength],
      });
    }

    const kindOrder: Record<NvKind, number> = { nerve: 0, artery: 1, vein: 2 };
    structures.sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || a.name.localeCompare(b.name));

    const meta: OverlayPackMeta = {
      format: 1,
      source: 'LluisV/Z-Anatomy (PC-Version)',
      overlayKey: spec.overlayKey,
      bilateral,
      structures,
    };

    fs.writeFileSync(path.join(OUT_DIR, `${spec.overlayKey}.json`), JSON.stringify(meta));
    fs.writeFileSync(path.join(OUT_DIR, `${spec.overlayKey}.bin`), Buffer.concat(chunks));

    const nNerve = structures.filter((s) => s.kind === 'nerve').length;
    const nArt = structures.filter((s) => s.kind === 'artery').length;
    const nVein = structures.filter((s) => s.kind === 'vein').length;
    const mb = (byteOffset / (1024 * 1024)).toFixed(2);
    console.log(
      `Wrote ${spec.overlayKey.padEnd(10)} -> ${String(structures.length).padStart(3)} meshes (N:${String(nNerve).padStart(3)} A:${String(nArt).padStart(3)} V:${String(nVein).padStart(3)}) | ${String(Math.round(totalTris)).padStart(6)} tris | ${mb} MB`,
    );
  }
}

main();
