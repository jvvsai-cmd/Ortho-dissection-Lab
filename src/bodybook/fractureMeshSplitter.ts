/**
 * Pure 3D Orthopaedic Bone Mesh-Splitting & Reduction Telemetry Engine (Phase 3).
 *
 * Splits authentic Z-Anatomy / BodyBook10 bone triangle meshes cleanly along anatomical
 * fracture planes with deterministic organic cortical ridges or helical spiral offsets:
 *  - Preserves 100% of original Z-Anatomy cortical bone & articular cartilage surface vertices.
 *  - Triangulates solid exposed trabecular/cancellous bone end-caps per connected cut loop.
 *  - Extracts exact cortical surface fracture perimeter polylines for crisp 3D fracture line overlays.
 *  - Computes live 6-DOF fragment transforms & clinical alignment telemetry (mm / degrees).
 */

import * as THREE from 'three';
import type { BodyBookStructureJson } from './types';

export type Vec3 = readonly [number, number, number];

export interface FragmentTransformDelta {
  /** Translation in anatomical millimeters (in bone-local Blender space: -X lat/+X med, -Y ant/+Y post, +Z prox/-Z dist) */
  txMm: number;
  tyMm: number;
  tzMm: number;
  /** Rotation in degrees around bone-local axes (rx: flex/ext, ry: varus/valgus, rz: int/ext rotation) */
  rxDeg: number;
  ryDeg: number;
  rzDeg: number;
}

export const ZERO_FRAGMENT_DELTA: FragmentTransformDelta = {
  txMm: 0,
  tyMm: 0,
  tzMm: 0,
  rxDeg: 0,
  ryDeg: 0,
  rzDeg: 0,
};

export interface FractureCutSpec {
  /** Which fragment to split (`'root'` for the whole intact bone, or an ID produced by an earlier cut) */
  targetFragmentId: string;
  /** Fragment ID assigned to vertices on the positive side (`sdf >= 0`) */
  positiveFragmentId: string;
  /** Fragment ID assigned to vertices on the negative side (`sdf < 0`) */
  negativeFragmentId: string;
  /** Point on fracture plane in normalized bone bounding-box coords [0..1] (u: lat->med, v: ant->post, w: dist->prox) */
  normalizedPoint: Vec3;
  /** Outward unit normal of the positive half-space in Blender bone-local coords */
  normal: Vec3;
  /** Deterministic cortical ridge roughness in meters (default ~0.0018m for organic bone break) */
  ridgeAmplitude?: number;
  /** Spatial frequency of cortical irregularity */
  ridgeFrequency?: number;
  /** Optional helical spiral twist factor (meters per radian around plane normal) for torsional spiral fractures */
  spiralPitchMeters?: number;
  /** Deterministic phase seed */
  seed?: number;
}

export interface FractureFragmentMeta {
  id: string;
  label: string;
  role: 'reference' | 'displaced' | 'articular' | 'wedge' | 'avulsion';
  /** Subtle distinguishing tint hex when Fragment Tint mode is active */
  tintHex: string;
  /** Clinical default pre-reduction displacement & angulation */
  defaultDisplacement: FragmentTransformDelta;
  /** Optional anatomical note on deforming muscular pull */
  deformingForce?: string;
}

export interface BoneFracturePlan {
  boneId: string;
  cuts: readonly FractureCutSpec[];
  fragments: readonly FractureFragmentMeta[];
}

export interface SplitFragmentMeshData {
  id: string;
  boneId: string;
  meta: FractureFragmentMeta;
  /** Cortical bone triangles (flat non-indexed positions & normals, length = triCount * 9) */
  corticalPositions: Float32Array;
  corticalNormals: Float32Array;
  /** Articular cartilage triangles preserved from original Z-Anatomy bone */
  cartilagePositions: Float32Array;
  cartilageNormals: Float32Array;
  /** Exposed trabecular / cancellous bone cross-section cap triangles */
  cancellousPositions: Float32Array;
  cancellousNormals: Float32Array;
  /** Geometric centroid in bone-local Blender meters (used as 6-DOF rotation pivot) */
  centroid: [number, number, number];
  /** Cortical fracture perimeter rim loops recentered around `centroid` so lines move with each fragment */
  rimLoops: [number, number, number][][];
  triangleCount: number;
}

export interface SplitBoneResult {
  boneId: string;
  fragments: SplitFragmentMeshData[];
  /** Ordered 3D cortical fracture perimeter loops in bone-local Blender meters */
  fractureLoops: [number, number, number][][];
  /** Local bounding box min/max of the original intact bone */
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
}

export interface ReductionTelemetry {
  maxDisplacementMm: number;
  maxAngulationDeg: number;
  shorteningMm: number;
  status: 'Anatomic' | 'Acceptable' | 'Displaced';
  perFragment: {
    id: string;
    label: string;
    displacementMm: number;
    angulationDeg: number;
  }[];
}

interface TriBuffer {
  /** 9 floats per triangle: ax,ay,az, bx,by,bz, cx,cy,cz */
  pos: number[];
  /** 9 floats per triangle */
  nrm: number[];
  /** 1 byte per triangle: 0 = cortical bone, 1 = cartilage, 2 = cancellous cap */
  mat: number[];
}

interface RawSegment {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z);
  if (len < 1e-8) return [0, 0, 1];
  return [x / len, y / len, z / len];
}

function cross3(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): [number, number, number] {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function buildOrthonormalBasis(n: readonly [number, number, number]): {
  t1: [number, number, number];
  t2: [number, number, number];
} {
  const ref: [number, number, number] = Math.abs(n[2]) < 0.85 ? [0, 0, 1] : [1, 0, 0];
  const c1 = cross3(n[0], n[1], n[2], ref[0], ref[1], ref[2]);
  const t1 = normalize3(c1[0], c1[1], c1[2]);
  const c2 = cross3(n[0], n[1], n[2], t1[0], t1[1], t1[2]);
  const t2 = normalize3(c2[0], c2[1], c2[2]);
  return { t1, t2 };
}

function computeTriNormal(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): [number, number, number] {
  const c = cross3(bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az);
  return normalize3(c[0], c[1], c[2]);
}

function pushTri(
  buf: TriBuffer,
  ax: number,
  ay: number,
  az: number,
  anx: number,
  any: number,
  anz: number,
  bx: number,
  by: number,
  bz: number,
  bnx: number,
  bny: number,
  bnz: number,
  cx: number,
  cy: number,
  cz: number,
  cnx: number,
  cny: number,
  cnz: number,
  matKind: number,
): void {
  buf.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  buf.nrm.push(anx, any, anz, bnx, bny, bnz, cnx, cny, cnz);
  buf.mat.push(matKind);
}

/**
 * Evaluates deterministic organic fracture signed distance (meters) for vertex (vx, vy, vz).
 * Positive side (`>= 0`) maps to `positiveFragmentId`, negative (`< 0`) maps to `negativeFragmentId`.
 */
function evalFractureSdf(
  vx: number,
  vy: number,
  vz: number,
  px: number,
  py: number,
  pz: number,
  n: readonly [number, number, number],
  t1: readonly [number, number, number],
  t2: readonly [number, number, number],
  ridgeAmp: number,
  ridgeFreq: number,
  spiralPitch: number,
  seed: number,
): number {
  const dx = vx - px;
  const dy = vy - py;
  const dz = vz - pz;
  const planeDist = dx * n[0] + dy * n[1] + dz * n[2];

  const u = dx * t1[0] + dy * t1[1] + dz * t1[2];
  const v = dx * t2[0] + dy * t2[1] + dz * t2[2];

  let offset = 0;
  if (ridgeAmp > 1e-6) {
    offset +=
      ridgeAmp *
      (0.58 * Math.sin(u * ridgeFreq + seed) +
        0.42 * Math.cos(v * ridgeFreq * 1.37 - seed * 0.73) +
        0.25 * Math.sin((u + v) * ridgeFreq * 2.1 + seed * 1.3));
  }

  if (Math.abs(spiralPitch) > 1e-6) {
    const theta = Math.atan2(v, u);
    offset += spiralPitch * (theta / Math.PI);
  }

  return planeDist + offset;
}

/**
 * Chains unordered boundary intersection segments into ordered 3D polylines
 * (one polyline per connected cortical loop).
 */
function chainSegmentsIntoLoops(segments: RawSegment[]): [number, number, number][][] {
  if (segments.length === 0) return [];

  const quantKey = (x: number, y: number, z: number): string =>
    `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;

  interface EdgeRec {
    aKey: string;
    bKey: string;
    a: [number, number, number];
    b: [number, number, number];
    used: boolean;
  }

  const edges: EdgeRec[] = [];
  const adj = new Map<string, number[]>();

  for (const s of segments) {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay, s.bz - s.az);
    if (len < 1e-5) continue;
    const aKey = quantKey(s.ax, s.ay, s.az);
    const bKey = quantKey(s.bx, s.by, s.bz);
    if (aKey === bKey) continue;
    const idx = edges.length;
    edges.push({
      aKey,
      bKey,
      a: [s.ax, s.ay, s.az],
      b: [s.bx, s.by, s.bz],
      used: false,
    });
    let listA = adj.get(aKey);
    if (!listA) {
      listA = [];
      adj.set(aKey, listA);
    }
    listA.push(idx);
    let listB = adj.get(bKey);
    if (!listB) {
      listB = [];
      adj.set(bKey, listB);
    }
    listB.push(idx);
  }

  const loops: [number, number, number][][] = [];

  for (let i = 0; i < edges.length; i++) {
    if (edges[i].used) continue;
    edges[i].used = true;
    const chain: [number, number, number][] = [edges[i].a, edges[i].b];
    let curKey = edges[i].bKey;

    // Walk forward
    for (let guard = 0; guard < edges.length; guard++) {
      const nextList = adj.get(curKey);
      if (!nextList) break;
      let foundIdx = -1;
      for (const ei of nextList) {
        if (!edges[ei].used) {
          foundIdx = ei;
          break;
        }
      }
      if (foundIdx === -1) break;
      const e = edges[foundIdx];
      e.used = true;
      if (e.aKey === curKey) {
        chain.push(e.b);
        curKey = e.bKey;
      } else {
        chain.push(e.a);
        curKey = e.aKey;
      }
    }

    // Walk backward from chain[0]
    let startKey = edges[i].aKey;
    for (let guard = 0; guard < edges.length; guard++) {
      const prevList = adj.get(startKey);
      if (!prevList) break;
      let foundIdx = -1;
      for (const ei of prevList) {
        if (!edges[ei].used) {
          foundIdx = ei;
          break;
        }
      }
      if (foundIdx === -1) break;
      const e = edges[foundIdx];
      e.used = true;
      if (e.bKey === startKey) {
        chain.unshift(e.a);
        startKey = e.aKey;
      } else {
        chain.unshift(e.b);
        startKey = e.bKey;
      }
    }

    if (chain.length >= 4) {
      loops.push(chain);
    }
  }

  return loops;
}

/**
 * Adds solid cancellous bone end-cap triangles for each connected boundary loop on both
 * the positive fragment (normal pointing `-N`) and negative fragment (normal pointing `+N`).
 */
function appendCancellousCaps(
  loops: [number, number, number][][],
  n: readonly [number, number, number],
  posBuf: TriBuffer,
  negBuf: TriBuffer,
): void {
  for (const loop of loops) {
    if (loop.length < 4) continue;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const p of loop) {
      cx += p[0];
      cy += p[1];
      cz += p[2];
    }
    cx /= loop.length;
    cy /= loop.length;
    cz /= loop.length;

    const count = loop.length - 1;
    for (let i = 0; i < count; i++) {
      const a = loop[i];
      const b = loop[i + 1];
      const fn = computeTriNormal(cx, cy, cz, a[0], a[1], a[2], b[0], b[1], b[2]);
      const dot = fn[0] * n[0] + fn[1] * n[1] + fn[2] * n[2];

      // Negative fragment cap faces +N; Positive fragment cap faces -N
      if (dot >= 0) {
        pushTri(
          negBuf,
          cx, cy, cz, n[0], n[1], n[2],
          a[0], a[1], a[2], n[0], n[1], n[2],
          b[0], b[1], b[2], n[0], n[1], n[2],
          2,
        );
        pushTri(
          posBuf,
          cx, cy, cz, -n[0], -n[1], -n[2],
          b[0], b[1], b[2], -n[0], -n[1], -n[2],
          a[0], a[1], a[2], -n[0], -n[1], -n[2],
          2,
        );
      } else {
        pushTri(
          negBuf,
          cx, cy, cz, n[0], n[1], n[2],
          b[0], b[1], b[2], n[0], n[1], n[2],
          a[0], a[1], a[2], n[0], n[1], n[2],
          2,
        );
        pushTri(
          posBuf,
          cx, cy, cz, -n[0], -n[1], -n[2],
          a[0], a[1], a[2], -n[0], -n[1], -n[2],
          b[0], b[1], b[2], -n[0], -n[1], -n[2],
          2,
        );
      }
    }
  }
}

/**
 * Clips a single triangle buffer against a fracture cut specification, producing two child
 * triangle buffers plus the exact cortical surface intersection segments.
 */
function splitTriBufferByCut(
  src: TriBuffer,
  cut: FractureCutSpec,
  boundsMin: readonly [number, number, number],
  boundsMax: readonly [number, number, number],
): {
  posBuf: TriBuffer;
  negBuf: TriBuffer;
  corticalLoops: [number, number, number][][];
} {
  const posBuf: TriBuffer = { pos: [], nrm: [], mat: [] };
  const negBuf: TriBuffer = { pos: [], nrm: [], mat: [] };

  const px = boundsMin[0] + (boundsMax[0] - boundsMin[0]) * cut.normalizedPoint[0];
  const py = boundsMin[1] + (boundsMax[1] - boundsMin[1]) * cut.normalizedPoint[1];
  const pz = boundsMin[2] + (boundsMax[2] - boundsMin[2]) * cut.normalizedPoint[2];

  const n = normalize3(cut.normal[0], cut.normal[1], cut.normal[2]);
  const { t1, t2 } = buildOrthonormalBasis(n);
  const boneSpan = Math.max(
    boundsMax[0] - boundsMin[0],
    boundsMax[1] - boundsMin[1],
    boundsMax[2] - boundsMin[2],
  );
  const ridgeAmp = cut.ridgeAmplitude ?? Math.min(0.0024, Math.max(0.0005, boneSpan * 0.0075));
  const ridgeFreq = cut.ridgeFrequency ?? (boneSpan > 0.16 ? 78 : 145);
  const spiralPitch = cut.spiralPitchMeters ?? 0;
  const seed = cut.seed ?? 1.37;

  const corticalSegments: RawSegment[] = [];
  const allCapSegments: RawSegment[] = [];

  const triCount = src.mat.length;
  for (let t = 0; t < triCount; t++) {
    const o = t * 9;
    const matKind = src.mat[t];

    const v0x = src.pos[o], v0y = src.pos[o + 1], v0z = src.pos[o + 2];
    const v1x = src.pos[o + 3], v1y = src.pos[o + 4], v1z = src.pos[o + 5];
    const v2x = src.pos[o + 6], v2y = src.pos[o + 7], v2z = src.pos[o + 8];

    const n0x = src.nrm[o], n0y = src.nrm[o + 1], n0z = src.nrm[o + 2];
    const n1x = src.nrm[o + 3], n1y = src.nrm[o + 4], n1z = src.nrm[o + 5];
    const n2x = src.nrm[o + 6], n2y = src.nrm[o + 7], n2z = src.nrm[o + 8];

    const d0 = evalFractureSdf(v0x, v0y, v0z, px, py, pz, n, t1, t2, ridgeAmp, ridgeFreq, spiralPitch, seed);
    const d1 = evalFractureSdf(v1x, v1y, v1z, px, py, pz, n, t1, t2, ridgeAmp, ridgeFreq, spiralPitch, seed);
    const d2 = evalFractureSdf(v2x, v2y, v2z, px, py, pz, n, t1, t2, ridgeAmp, ridgeFreq, spiralPitch, seed);

    const p0 = d0 >= 0;
    const p1 = d1 >= 0;
    const p2 = d2 >= 0;

    if (p0 && p1 && p2) {
      pushTri(posBuf, v0x, v0y, v0z, n0x, n0y, n0z, v1x, v1y, v1z, n1x, n1y, n1z, v2x, v2y, v2z, n2x, n2y, n2z, matKind);
      continue;
    }
    if (!p0 && !p1 && !p2) {
      pushTri(negBuf, v0x, v0y, v0z, n0x, n0y, n0z, v1x, v1y, v1z, n1x, n1y, n1z, v2x, v2y, v2z, n2x, n2y, n2z, matKind);
      continue;
    }

    // Reorder so vertex A is the lone vertex on its side and (B, C) are on the opposite side
    // preserving cyclic winding order (A, B, C)
    const verts = [
      { x: v0x, y: v0y, z: v0z, nx: n0x, ny: n0y, nz: n0z, d: d0, p: p0 },
      { x: v1x, y: v1y, z: v1z, nx: n1x, ny: n1y, nz: n1z, d: d1, p: p1 },
      { x: v2x, y: v2y, z: v2z, nx: n2x, ny: n2y, nz: n2z, d: d2, p: p2 },
    ];

    let loneIdx = 0;
    if (p0 !== p1 && p0 !== p2) loneIdx = 0;
    else if (p1 !== p0 && p1 !== p2) loneIdx = 1;
    else loneIdx = 2;

    const A = verts[loneIdx];
    const B = verts[(loneIdx + 1) % 3];
    const C = verts[(loneIdx + 2) % 3];

    const denomAB = A.d - B.d;
    const tAB = Math.abs(denomAB) > 1e-10 ? Math.max(0, Math.min(1, A.d / denomAB)) : 0.5;
    const denomAC = A.d - C.d;
    const tAC = Math.abs(denomAC) > 1e-10 ? Math.max(0, Math.min(1, A.d / denomAC)) : 0.5;

    const abx = A.x + (B.x - A.x) * tAB;
    const aby = A.y + (B.y - A.y) * tAB;
    const abz = A.z + (B.z - A.z) * tAB;
    const abn = normalize3(
      A.nx + (B.nx - A.nx) * tAB,
      A.ny + (B.ny - A.ny) * tAB,
      A.nz + (B.nz - A.nz) * tAB,
    );

    const acx = A.x + (C.x - A.x) * tAC;
    const acy = A.y + (C.y - A.y) * tAC;
    const acz = A.z + (C.z - A.z) * tAC;
    const acn = normalize3(
      A.nx + (C.nx - A.nx) * tAC,
      A.ny + (C.ny - A.ny) * tAC,
      A.nz + (C.nz - A.nz) * tAC,
    );

    const loneTarget = A.p ? posBuf : negBuf;
    const pairTarget = A.p ? negBuf : posBuf;

    // 1 triangle on the lone side: (A, AB, AC)
    pushTri(
      loneTarget,
      A.x, A.y, A.z, A.nx, A.ny, A.nz,
      abx, aby, abz, abn[0], abn[1], abn[2],
      acx, acy, acz, acn[0], acn[1], acn[2],
      matKind,
    );

    // 2 triangles on the pair side: (AB, B, C) and (AB, C, AC)
    pushTri(
      pairTarget,
      abx, aby, abz, abn[0], abn[1], abn[2],
      B.x, B.y, B.z, B.nx, B.ny, B.nz,
      C.x, C.y, C.z, C.nx, C.ny, C.nz,
      matKind,
    );
    pushTri(
      pairTarget,
      abx, aby, abz, abn[0], abn[1], abn[2],
      C.x, C.y, C.z, C.nx, C.ny, C.nz,
      acx, acy, acz, acn[0], acn[1], acn[2],
      matKind,
    );

    const seg: RawSegment = { ax: abx, ay: aby, az: abz, bx: acx, by: acy, bz: acz };
    allCapSegments.push(seg);
    if (matKind !== 2) {
      corticalSegments.push(seg);
    }
  }

  const capLoops = chainSegmentsIntoLoops(allCapSegments);
  appendCancellousCaps(capLoops, n, posBuf, negBuf);

  const corticalLoops =
    corticalSegments.length === allCapSegments.length
      ? capLoops
      : chainSegmentsIntoLoops(corticalSegments);

  return { posBuf, negBuf, corticalLoops };
}

/**
 * Extracts raw indexed vertex positions, smooth vertex normals, and material-tagged triangles
 * directly from a BodyBook10 binary pack for a bone structure (zero DOM/WebGL dependency).
 */
export function extractBoneRawTriangles(
  bin: ArrayBuffer,
  structure: BodyBookStructureJson,
): {
  triBuffer: TriBuffer;
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
} {
  const [posOff, posBytes] = structure.positions;
  const [idxOff, idxBytes] = structure.indices;
  const positions = new Float32Array(bin, posOff, posBytes / 4);
  const indexCount = idxBytes / 4;
  const indices = new Uint32Array(bin, idxOff, indexCount);

  const vCount = positions.length / 3;
  const smoothNormals = new Float32Array(positions.length);

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < vCount; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  // Accumulate area-weighted smooth vertex normals across all bone triangles
  for (let i = 0; i < indexCount; i += 3) {
    const i0 = indices[i] * 3;
    const i1 = indices[i + 1] * 3;
    const i2 = indices[i + 2] * 3;
    const ax = positions[i0], ay = positions[i0 + 1], az = positions[i0 + 2];
    const bx = positions[i1], by = positions[i1 + 1], bz = positions[i1 + 2];
    const cx = positions[i2], cy = positions[i2 + 1], cz = positions[i2 + 2];
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    smoothNormals[i0] += nx; smoothNormals[i0 + 1] += ny; smoothNormals[i0 + 2] += nz;
    smoothNormals[i1] += nx; smoothNormals[i1 + 1] += ny; smoothNormals[i1 + 2] += nz;
    smoothNormals[i2] += nx; smoothNormals[i2 + 1] += ny; smoothNormals[i2 + 2] += nz;
  }
  for (let i = 0; i < vCount; i++) {
    const o = i * 3;
    const n = normalize3(smoothNormals[o], smoothNormals[o + 1], smoothNormals[o + 2]);
    smoothNormals[o] = n[0];
    smoothNormals[o + 1] = n[1];
    smoothNormals[o + 2] = n[2];
  }

  const triBuffer: TriBuffer = { pos: [], nrm: [], mat: [] };
  const parts =
    structure.parts && structure.parts.length > 0
      ? structure.parts
      : [{ material: 'bone', start: 0, count: indexCount }];

  for (const part of parts) {
    const matKind = part.material.toLowerCase().includes('cartilage') ? 1 : 0;
    const end = Math.min(indexCount, part.start + part.count);
    for (let i = part.start; i + 2 < end; i += 3) {
      const i0 = indices[i] * 3;
      const i1 = indices[i + 1] * 3;
      const i2 = indices[i + 2] * 3;
      pushTri(
        triBuffer,
        positions[i0], positions[i0 + 1], positions[i0 + 2],
        smoothNormals[i0], smoothNormals[i0 + 1], smoothNormals[i0 + 2],
        positions[i1], positions[i1 + 1], positions[i1 + 2],
        smoothNormals[i1], smoothNormals[i1 + 1], smoothNormals[i1 + 2],
        positions[i2], positions[i2 + 1], positions[i2 + 2],
        smoothNormals[i2], smoothNormals[i2 + 1], smoothNormals[i2 + 2],
        matKind,
      );
    }
  }

  return {
    triBuffer,
    boundsMin: [minX, minY, minZ],
    boundsMax: [maxX, maxY, maxZ],
  };
}

/**
 * Executes a full BoneFracturePlan (1 to N hierarchical cuts) on an authentic BodyBook10 bone mesh.
 */
export function splitBoneMeshForFracture(
  bin: ArrayBuffer,
  structure: BodyBookStructureJson,
  plan: BoneFracturePlan,
): SplitBoneResult {
  const { triBuffer: rootBuf, boundsMin, boundsMax } = extractBoneRawTriangles(bin, structure);
  const activeBuffers = new Map<string, TriBuffer>();
  activeBuffers.set('root', rootBuf);

  const activeLoops = new Map<string, [number, number, number][][]>();
  activeLoops.set('root', []);

  const allFractureLoops: [number, number, number][][] = [];

  for (const cut of plan.cuts) {
    const targetBuf = activeBuffers.get(cut.targetFragmentId);
    if (!targetBuf || targetBuf.mat.length === 0) continue;
    const { posBuf, negBuf, corticalLoops } = splitTriBufferByCut(
      targetBuf,
      cut,
      boundsMin,
      boundsMax,
    );
    activeBuffers.delete(cut.targetFragmentId);
    activeBuffers.set(cut.positiveFragmentId, posBuf);
    activeBuffers.set(cut.negativeFragmentId, negBuf);

    // Partition any inherited rim loops onto the positive/negative child side by cut plane sign
    const inherited = activeLoops.get(cut.targetFragmentId) ?? [];
    activeLoops.delete(cut.targetFragmentId);
    const posLoops: [number, number, number][][] = [];
    const negLoops: [number, number, number][][] = [];

    if (inherited.length > 0) {
      const px = boundsMin[0] + (boundsMax[0] - boundsMin[0]) * cut.normalizedPoint[0];
      const py = boundsMin[1] + (boundsMax[1] - boundsMin[1]) * cut.normalizedPoint[1];
      const pz = boundsMin[2] + (boundsMax[2] - boundsMin[2]) * cut.normalizedPoint[2];
      const n = normalize3(cut.normal[0], cut.normal[1], cut.normal[2]);

      for (const loop of inherited) {
        let curPos: [number, number, number][] = [];
        let curNeg: [number, number, number][] = [];
        for (const pt of loop) {
          const d = (pt[0] - px) * n[0] + (pt[1] - py) * n[1] + (pt[2] - pz) * n[2];
          if (d >= 0) {
            curPos.push(pt);
            if (curNeg.length >= 2) negLoops.push(curNeg);
            curNeg = [];
          } else {
            curNeg.push(pt);
            if (curPos.length >= 2) posLoops.push(curPos);
            curPos = [];
          }
        }
        if (curPos.length >= 2) posLoops.push(curPos);
        if (curNeg.length >= 2) negLoops.push(curNeg);
      }
    }

    for (const loop of corticalLoops) {
      allFractureLoops.push(loop);
      posLoops.push(loop);
      negLoops.push(loop);
    }
    activeLoops.set(cut.positiveFragmentId, posLoops);
    activeLoops.set(cut.negativeFragmentId, negLoops);
  }

  const fragments: SplitFragmentMeshData[] = [];
  for (const fragMeta of plan.fragments) {
    const buf = activeBuffers.get(fragMeta.id);
    if (!buf || buf.mat.length === 0) continue;

    const cortPos: number[] = [];
    const cortNrm: number[] = [];
    const cartPos: number[] = [];
    const cartNrm: number[] = [];
    const cancPos: number[] = [];
    const cancNrm: number[] = [];

    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    let vertCount = 0;

    for (let t = 0; t < buf.mat.length; t++) {
      const o = t * 9;
      const mk = buf.mat[t];
      const dstP = mk === 1 ? cartPos : mk === 2 ? cancPos : cortPos;
      const dstN = mk === 1 ? cartNrm : mk === 2 ? cancNrm : cortNrm;

      for (let k = 0; k < 9; k++) {
        dstP.push(buf.pos[o + k]);
        dstN.push(buf.nrm[o + k]);
      }

      sumX += buf.pos[o] + buf.pos[o + 3] + buf.pos[o + 6];
      sumY += buf.pos[o + 1] + buf.pos[o + 4] + buf.pos[o + 7];
      sumZ += buf.pos[o + 2] + buf.pos[o + 5] + buf.pos[o + 8];
      vertCount += 3;
    }

    const centroid: [number, number, number] =
      vertCount > 0 ? [sumX / vertCount, sumY / vertCount, sumZ / vertCount] : [0, 0, 0];

    // Recenter fragment vertices around its own centroid so 6-DOF rotations pivot cleanly on the fragment
    const recenter = (arr: number[]) => {
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] -= centroid[0];
        arr[i + 1] -= centroid[1];
        arr[i + 2] -= centroid[2];
      }
    };
    recenter(cortPos);
    recenter(cartPos);
    recenter(cancPos);

    const rawLoops = activeLoops.get(fragMeta.id) ?? [];
    const rimLoops: [number, number, number][][] = rawLoops.map((loop) =>
      loop.map((pt) => [pt[0] - centroid[0], pt[1] - centroid[1], pt[2] - centroid[2]]),
    );

    fragments.push({
      id: fragMeta.id,
      boneId: structure.id,
      meta: fragMeta,
      corticalPositions: new Float32Array(cortPos),
      corticalNormals: new Float32Array(cortNrm),
      cartilagePositions: new Float32Array(cartPos),
      cartilageNormals: new Float32Array(cartNrm),
      cancellousPositions: new Float32Array(cancPos),
      cancellousNormals: new Float32Array(cancNrm),
      centroid,
      rimLoops,
      triangleCount: buf.mat.length,
    });
  }

  return {
    boneId: structure.id,
    fragments,
    fractureLoops: allFractureLoops,
    boundsMin,
    boundsMax,
  };
}

/**
 * Builds a multi-material Three.js BufferGeometry (groups: 0=cortical bone, 1=cartilage, 2=cancellous cap)
 * from a pure SplitFragmentMeshData record.
 */
export function buildFragmentThreeGeometry(data: SplitFragmentMeshData): THREE.BufferGeometry {
  const totalFloats =
    data.corticalPositions.length +
    data.cartilagePositions.length +
    data.cancellousPositions.length;

  const positions = new Float32Array(totalFloats);
  const normals = new Float32Array(totalFloats);
  const geo = new THREE.BufferGeometry();

  let floatOffset = 0;
  const appendGroup = (pos: Float32Array, nrm: Float32Array, matIndex: number) => {
    if (pos.length === 0) return;
    positions.set(pos, floatOffset);
    normals.set(nrm, floatOffset);
    geo.addGroup(floatOffset / 3, pos.length / 3, matIndex);
    floatOffset += pos.length;
  };

  appendGroup(data.corticalPositions, data.corticalNormals, 0);
  appendGroup(data.cartilagePositions, data.cartilageNormals, 1);
  appendGroup(data.cancellousPositions, data.cancellousNormals, 2);

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Computes effective 6-DOF displacement for a fragment given master reduction progress [0..1]
 * (`0` = full clinical pre-op displacement, `1` = anatomic reduction) plus optional manual surgeon delta.
 */
export function computeEffectiveFragmentDelta(
  defaultDisp: FragmentTransformDelta,
  reductionProgress: number,
  manualOverride?: Partial<FragmentTransformDelta>,
): FragmentTransformDelta {
  const factor = Math.max(0, Math.min(1, 1 - reductionProgress));
  return {
    txMm: defaultDisp.txMm * factor + (manualOverride?.txMm ?? 0),
    tyMm: defaultDisp.tyMm * factor + (manualOverride?.tyMm ?? 0),
    tzMm: defaultDisp.tzMm * factor + (manualOverride?.tzMm ?? 0),
    rxDeg: defaultDisp.rxDeg * factor + (manualOverride?.rxDeg ?? 0),
    ryDeg: defaultDisp.ryDeg * factor + (manualOverride?.ryDeg ?? 0),
    rzDeg: defaultDisp.rzDeg * factor + (manualOverride?.rzDeg ?? 0),
  };
}

/**
 * Computes live clinical alignment telemetry across all fragments of the active fracture pattern.
 */
export function evaluateReductionTelemetry(
  fragments: readonly FractureFragmentMeta[],
  reductionProgress: number,
  overrides: Readonly<Record<string, Partial<FragmentTransformDelta>>>,
  isArticular: boolean,
): ReductionTelemetry {
  let maxDisplacementMm = 0;
  let maxAngulationDeg = 0;
  let maxShorteningMm = 0;
  const perFragment: ReductionTelemetry['perFragment'] = [];

  for (const f of fragments) {
    const eff = computeEffectiveFragmentDelta(
      f.defaultDisplacement,
      reductionProgress,
      overrides[f.id],
    );
    const dispMm = Math.hypot(eff.txMm, eff.tyMm, eff.tzMm);
    const angDeg = Math.hypot(eff.rxDeg, eff.ryDeg, eff.rzDeg);
    const shortMm = Math.abs(eff.tzMm);

    if (dispMm > maxDisplacementMm) maxDisplacementMm = dispMm;
    if (angDeg > maxAngulationDeg) maxAngulationDeg = angDeg;
    if (shortMm > maxShorteningMm) maxShorteningMm = shortMm;

    perFragment.push({
      id: f.id,
      label: f.label,
      displacementMm: Number(dispMm.toFixed(1)),
      angulationDeg: Number(angDeg.toFixed(1)),
    });
  }

  const anatomicDispLimit = isArticular ? 1.0 : 2.0;
  const acceptableDispLimit = isArticular ? 2.5 : 5.5;
  const status: ReductionTelemetry['status'] =
    maxDisplacementMm <= anatomicDispLimit && maxAngulationDeg <= 2.0
      ? 'Anatomic'
      : maxDisplacementMm <= acceptableDispLimit && maxAngulationDeg <= 6.5
        ? 'Acceptable'
        : 'Displaced';

  return {
    maxDisplacementMm: Number(maxDisplacementMm.toFixed(1)),
    maxAngulationDeg: Number(maxAngulationDeg.toFixed(1)),
    shorteningMm: Number(maxShorteningMm.toFixed(1)),
    status,
    perFragment,
  };
}

// =========================================================================
// PREDEFINED ANIMATED REDUCTION DEMONSTRATIONS (Non-Destructive Staged Maneuvers)
// =========================================================================

export type ReductionManeuverId =
  | 'maneuver-ligamentotaxis'
  | 'maneuver-articular-orif'
  | 'maneuver-traction-derotation';

export interface ReductionManeuverPhase {
  startT: number;
  endT: number;
  label: string;
  detail: string;
}

export interface ReductionManeuverPreset {
  id: ReductionManeuverId;
  name: string;
  shortName: string;
  indication: string;
  durationMs: number;
  phases: readonly ReductionManeuverPhase[];
}

export const REDUCTION_MANEUVER_PRESETS: readonly ReductionManeuverPreset[] = [
  {
    id: 'maneuver-ligamentotaxis',
    name: 'Closed Ligamentotaxis & Traction',
    shortName: 'Ligamentotaxis',
    indication: 'Sequential length restoration, angular alignment, and cortical apposition.',
    durationMs: 4800,
    phases: [
      {
        startT: 0,
        endT: 0.36,
        label: '1. Longitudinal Traction',
        detail: 'Restoring skeletal length and overcoming gastroc-soleus / muscular shortening.',
      },
      {
        startT: 0.36,
        endT: 0.72,
        label: '2. Angular & Rotational Correction',
        detail: 'Neutralizing varus/valgus, recurvatum, and axial malrotation.',
      },
      {
        startT: 0.72,
        endT: 1.0,
        label: '3. Cortical Apposition',
        detail: 'Translating fragments cleanly onto the anatomical cortical bridge.',
      },
    ],
  },
  {
    id: 'maneuver-articular-orif',
    name: 'Open Articular Reconstruction',
    shortName: 'Articular ORIF',
    indication: 'Disimpaction, anatomic joint-surface congruency, then metaphyseal reduction.',
    durationMs: 5200,
    phases: [
      {
        startT: 0,
        endT: 0.34,
        label: '1. Joint Disimpaction',
        detail: 'Distracting impacted fragments out of the articular roof.',
      },
      {
        startT: 0.34,
        endT: 0.72,
        label: '2. Articular Block Congruency',
        detail: 'Reducing articular fragments to <1 mm step-off before shaft attachment.',
      },
      {
        startT: 0.72,
        endT: 1.0,
        label: '3. Metaphyseal-to-Shaft Alignment',
        detail: 'Bringing the reconstructed articular block back onto the diaphyseal axis.',
      },
    ],
  },
  {
    id: 'maneuver-traction-derotation',
    name: 'Axial Traction & Derotation',
    shortName: 'Traction + Derotate',
    indication: 'Spiral/oblique shaft reduction: distract length, unwind torsion, then seat cortex.',
    durationMs: 4600,
    phases: [
      {
        startT: 0,
        endT: 0.34,
        label: '1. Axial Distraction',
        detail: 'Applying inline calcaneal/skeletal traction to clear overriding spiral spikes.',
      },
      {
        startT: 0.34,
        endT: 0.70,
        label: '2. Axial Derotation',
        detail: 'Unwinding external/internal torsion until the anterior tibial crest aligns.',
      },
      {
        startT: 0.70,
        endT: 1.0,
        label: '3. Coronal & Sagittal Seating',
        detail: 'Neutralizing residual varus/valgus angulation and seating the cortical key.',
      },
    ],
  },
];

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export interface EvaluatedReductionManeuver {
  /** Equivalent master reduction progress [0..1] */
  reductionProgress: number;
  /** Non-destructive per-fragment delta overrides reproducing staged phase kinematics */
  fragmentOverrides: Record<string, Partial<FragmentTransformDelta>>;
  activePhaseIndex: number;
  activePhaseLabel: string;
  activePhaseDetail: string;
}

/**
 * Evaluates a staged clinical fracture reduction maneuver at normalized time `t` in `[0..1]`.
 * At `t = 0`, fragments match exact pre-reduction displacement (`reductionProgress = 0`, no overrides).
 * At `t = 1`, fragments converge cleanly to `0 mm / 0°` anatomic alignment (`reductionProgress = 1`, no overrides).
 */
export function evaluateReductionManeuverAtTime(
  fragments: readonly FractureFragmentMeta[],
  maneuverId: ReductionManeuverId,
  tInput: number,
): EvaluatedReductionManeuver {
  const t = Math.max(0, Math.min(1, tInput));
  const preset =
    REDUCTION_MANEUVER_PRESETS.find((p) => p.id === maneuverId) ?? REDUCTION_MANEUVER_PRESETS[0];

  let activePhaseIndex = preset.phases.length - 1;
  for (let i = 0; i < preset.phases.length; i++) {
    if (t <= preset.phases[i].endT || i === preset.phases.length - 1) {
      activePhaseIndex = i;
      break;
    }
  }
  const activePhase = preset.phases[activePhaseIndex];

  if (t <= 0.001) {
    return {
      reductionProgress: 0,
      fragmentOverrides: {},
      activePhaseIndex: 0,
      activePhaseLabel: preset.phases[0].label,
      activePhaseDetail: preset.phases[0].detail,
    };
  }
  if (t >= 0.999) {
    return {
      reductionProgress: 1,
      fragmentOverrides: {},
      activePhaseIndex: preset.phases.length - 1,
      activePhaseLabel: activePhase.label,
      activePhaseDetail: activePhase.detail,
    };
  }

  const baseFactor = 1 - t;
  const fragmentOverrides: Record<string, Partial<FragmentTransformDelta>> = {};

  for (const f of fragments) {
    if (f.role === 'reference') continue;
    const d = f.defaultDisplacement;

    let remTx = 1;
    let remTy = 1;
    let remTz = 1;
    let remRx = 1;
    let remRy = 1;
    let remRz = 1;

    if (maneuverId === 'maneuver-ligamentotaxis') {
      const pLength = smoothStep(0.0, 0.38, t);
      const pAngle = smoothStep(0.32, 0.74, t);
      const pTrans = smoothStep(0.66, 1.0, t);
      remTz = 1 - pLength;
      remRx = 1 - pAngle;
      remRy = 1 - pAngle;
      remRz = 1 - pAngle;
      remTx = 1 - pTrans;
      remTy = 1 - pTrans;
    } else if (maneuverId === 'maneuver-traction-derotation') {
      const pDistract = smoothStep(0.0, 0.35, t);
      const pDerot = smoothStep(0.30, 0.72, t);
      const pSeat = smoothStep(0.64, 1.0, t);
      remTz = 1 - pDistract;
      remRz = 1 - pDerot;
      remRx = 1 - pSeat;
      remRy = 1 - pSeat;
      remTx = 1 - pSeat;
      remTy = 1 - pSeat;
    } else {
      // Articular reconstruction: disimpact first, seat articular pieces second, attach metaphysis third
      const isArticularFrag = f.role === 'articular';
      const pDisimpact = smoothStep(0.0, 0.36, t);
      const pArticular = smoothStep(0.32, 0.74, t);
      const pShaft = smoothStep(0.66, 1.0, t);
      if (isArticularFrag) {
        remTz = 1 - pDisimpact;
        remTx = 1 - pArticular;
        remTy = 1 - pArticular;
        remRx = 1 - pArticular;
        remRy = 1 - pArticular;
        remRz = 1 - pArticular;
      } else {
        remTz = 1 - pDisimpact * 0.7 - pShaft * 0.3;
        remTx = 1 - pShaft;
        remTy = 1 - pShaft;
        remRx = 1 - pShaft;
        remRy = 1 - pShaft;
        remRz = 1 - pShaft;
      }
    }

    // Override = desiredResidual - (default * baseFactor)
    fragmentOverrides[f.id] = {
      txMm: Number((d.txMm * (remTx - baseFactor)).toFixed(2)),
      tyMm: Number((d.tyMm * (remTy - baseFactor)).toFixed(2)),
      tzMm: Number((d.tzMm * (remTz - baseFactor)).toFixed(2)),
      rxDeg: Number((d.rxDeg * (remRx - baseFactor)).toFixed(2)),
      ryDeg: Number((d.ryDeg * (remRy - baseFactor)).toFixed(2)),
      rzDeg: Number((d.rzDeg * (remRz - baseFactor)).toFixed(2)),
    };
  }

  return {
    reductionProgress: Number(t.toFixed(3)),
    fragmentOverrides,
    activePhaseIndex,
    activePhaseLabel: activePhase.label,
    activePhaseDetail: activePhase.detail,
  };
}

