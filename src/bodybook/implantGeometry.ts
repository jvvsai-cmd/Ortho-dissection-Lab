/**
 * Procedural CAD-Derived 3D Orthopaedic Implant Geometry, Bone-Contour Snapping,
 * Medullary Canal Fitting, Surgical Instruments (Layer 7) & C-Arm Fluoroscopy Materials.
 *
 * All anatomical math runs in Blender Z-up meters (matching Layer 1–7 under `anatomySpaceRoot`).
 * Pure geometric solvers (`extractBoneGeometryData`, `computeMedullaryCanalSamples`,
 * `raycastBoneTriangles`, `solveImplantPlacement`) run cleanly in headless Node (`node:test`).
 */

import * as THREE from 'three';
import type { BodyBookStructureJson } from './types';
import {
  SCREW_KIND_META,
  getActiveHolesForVariant,
  getImplantDefinitionById,
} from './implantCatalog';
import type {
  ImplantDefinition,
  ImplantFinish,
  ImplantHoleSpec,
  ImplantSizeVariant,
  PlacedImplantInstance,
  PlacedScrewInstance,
} from './implantCatalog';

export type Vec3Tuple = [number, number, number];

export interface BoneGeometryData {
  boneId: string;
  center: Vec3Tuple;
  /** World-space (anatomySpaceRoot Blender Z-up) vertex positions: length = vertexCount * 3 */
  worldPositions: Float32Array;
  /** Triangle index triples referencing worldPositions */
  indices: Uint32Array;
  boundsMin: Vec3Tuple;
  boundsMax: Vec3Tuple;
}

export interface CanalSample {
  z: number;
  cx: number;
  cy: number;
  radiusX: number;
  radiusY: number;
}

export interface SolvedHolePose {
  holeId: string;
  label: string;
  /** World-space entry point on implant / cortex (Blender Z-up meters) */
  origin: Vec3Tuple;
  /** Unit direction vector of screw shaft travel into bone (Blender Z-up) */
  direction: Vec3Tuple;
  /** Outward surface normal at the plate hole */
  normal: Vec3Tuple;
  spec: ImplantHoleSpec;
}

export interface SolvedImplantPlacement {
  definitionId: string;
  variant: ImplantSizeVariant;
  /** Sampled centerline curve of the plate or IM nail in Blender Z-up meters */
  spinePoints: Vec3Tuple[];
  /** Outward surface normal along each spine point (for plates) or anterior vector (for nails) */
  spineNormals: Vec3Tuple[];
  /** Tangent vector along each spine point (distal → proximal) */
  spineTangents: Vec3Tuple[];
  /** Resolved hole entry positions & default screw axes after snapping + 6-DOF delta */
  holes: SolvedHolePose[];
  /** Anchor pivot used for 6-DOF rotation (center of implant) */
  pivot: Vec3Tuple;
}

export type SurgicalInstrumentId =
  | 'inst-hohmann-medial'
  | 'inst-hohmann-lateral'
  | 'inst-weber-clamp'
  | 'inst-drill-sleeve'
  | 'inst-nail-jig';

// =========================================================================
// 1. PURE BONE GEOMETRY EXTRACTION, RAYCASTING & MEDULLARY CANAL SOLVER
// =========================================================================

export function extractBoneGeometryData(
  bin: ArrayBuffer | Uint8Array,
  structure: BodyBookStructureJson,
): BoneGeometryData {
  const buf = bin instanceof ArrayBuffer ? bin : bin.buffer;
  const byteOffset = bin instanceof ArrayBuffer ? 0 : bin.byteOffset;

  const [posOff, posBytes] = structure.positions;
  const [idxOff, idxBytes] = structure.indices;

  const localPos = new Float32Array(buf, byteOffset + posOff, posBytes / 4);
  const rawIndices =
    structure.vertexCount > 65535
      ? new Uint32Array(buf, byteOffset + idxOff, idxBytes / 4)
      : new Uint16Array(buf, byteOffset + idxOff, idxBytes / 2);

  const worldPositions = new Float32Array(localPos.length);
  const [cx, cy, cz] = structure.center;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (let i = 0; i < localPos.length; i += 3) {
    const x = localPos[i] + cx;
    const y = localPos[i + 1] + cy;
    const z = localPos[i + 2] + cz;
    worldPositions[i] = x;
    worldPositions[i + 1] = y;
    worldPositions[i + 2] = z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const indices = new Uint32Array(rawIndices.length);
  for (let i = 0; i < rawIndices.length; i++) {
    indices[i] = rawIndices[i];
  }

  return {
    boneId: structure.id,
    center: [cx, cy, cz],
    worldPositions,
    indices,
    boundsMin: [minX, minY, minZ],
    boundsMax: [maxX, maxY, maxZ],
  };
}

export interface RayTriangleHit {
  distance: number;
  point: Vec3Tuple;
  normal: Vec3Tuple;
}

/**
 * Exact Möller–Trumbore raycast returning ALL positive-distance intersections along a ray
 * against a bone's triangle mesh, sorted ascending by distance (meters).
 */
export function raycastBoneTriangles(
  bone: BoneGeometryData,
  origin: readonly [number, number, number],
  dir: readonly [number, number, number],
  maxDistance = 0.25,
): RayTriangleHit[] {
  const ox = origin[0], oy = origin[1], oz = origin[2];
  const dLen = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const dx = dir[0] / dLen, dy = dir[1] / dLen, dz = dir[2] / dLen;

  // Quick AABB slab rejection
  const [bMinX, bMinY, bMinZ] = bone.boundsMin;
  const [bMaxX, bMaxY, bMaxZ] = bone.boundsMax;
  let tMin = 0;
  let tMax = maxDistance;
  const slabs: [number, number, number, number][] = [
    [ox, dx, bMinX - 0.002, bMaxX + 0.002],
    [oy, dy, bMinY - 0.002, bMaxY + 0.002],
    [oz, dz, bMinZ - 0.002, bMaxZ + 0.002],
  ];
  for (const [o, d, mn, mx] of slabs) {
    if (Math.abs(d) < 1e-8) {
      if (o < mn || o > mx) return [];
    } else {
      let t1 = (mn - o) / d;
      let t2 = (mx - o) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) return [];
    }
  }

  const pos = bone.worldPositions;
  const idx = bone.indices;
  const hits: RayTriangleHit[] = [];
  const EPS = 1e-7;

  for (let i = 0; i < idx.length; i += 3) {
    const i0 = idx[i] * 3;
    const i1 = idx[i + 1] * 3;
    const i2 = idx[i + 2] * 3;

    const v0x = pos[i0], v0y = pos[i0 + 1], v0z = pos[i0 + 2];
    const e1x = pos[i1] - v0x, e1y = pos[i1 + 1] - v0y, e1z = pos[i1 + 2] - v0z;
    const e2x = pos[i2] - v0x, e2y = pos[i2 + 1] - v0y, e2z = pos[i2 + 2] - v0z;

    const hx = dy * e2z - dz * e2y;
    const hy = dz * e2x - dx * e2z;
    const hz = dx * e2y - dy * e2x;

    const a = e1x * hx + e1y * hy + e1z * hz;
    if (a > -EPS && a < EPS) continue;

    const f = 1 / a;
    const sx = ox - v0x, sy = oy - v0y, sz = oz - v0z;
    const u = f * (sx * hx + sy * hy + sz * hz);
    if (u < -1e-4 || u > 1 + 1e-4) continue;

    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const v = f * (dx * qx + dy * qy + dz * qz);
    if (v < -1e-4 || u + v > 1 + 1e-4) continue;

    const t = f * (e2x * qx + e2y * qy + e2z * qz);
    if (t > 1e-5 && t <= maxDistance) {
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
      hits.push({
        distance: t,
        point: [ox + dx * t, oy + dy * t, oz + dz * t],
        normal: [nx, ny, nz],
      });
    }
  }

  hits.sort((a, b) => a.distance - b.distance);
  // Deduplicate near-coincident hits along shared triangle edges (< 0.4 mm)
  const deduped: RayTriangleHit[] = [];
  for (const h of hits) {
    if (deduped.length === 0 || h.distance - deduped[deduped.length - 1].distance > 0.0004) {
      deduped.push(h);
    }
  }
  return deduped;
}

/**
 * Slices a real Z-Anatomy long bone along Z to extract its authentic medullary canal centerline
 * and mediolateral / anteroposterior cortical radii.
 */
export function computeMedullaryCanalSamples(
  bone: BoneGeometryData,
  zStartFrac: number,
  zEndFrac: number,
  sampleCount = 16,
): CanalSample[] {
  const zMin = bone.boundsMin[2];
  const zSpan = Math.max(1e-4, bone.boundsMax[2] - zMin);
  const pos = bone.worldPositions;
  const samples: CanalSample[] = [];
  const halfBand = Math.max(0.006, (zSpan * (zEndFrac - zStartFrac)) / (sampleCount * 1.4));

  for (let s = 0; s < sampleCount; s++) {
    const t = sampleCount === 1 ? 0.5 : s / (sampleCount - 1);
    const zTarget = zMin + zSpan * (zStartFrac + (zEndFrac - zStartFrac) * t);

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let count = 0;

    for (let i = 0; i < pos.length; i += 3) {
      const z = pos[i + 2];
      if (Math.abs(z - zTarget) <= halfBand) {
        const x = pos[i];
        const y = pos[i + 1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        count++;
      }
    }

    if (count > 0) {
      samples.push({
        z: zTarget,
        cx: (minX + maxX) * 0.5,
        cy: (minY + maxY) * 0.5,
        radiusX: Math.max(0.004, (maxX - minX) * 0.5),
        radiusY: Math.max(0.004, (maxY - minY) * 0.5),
      });
    } else {
      samples.push({
        z: zTarget,
        cx: (bone.boundsMin[0] + bone.boundsMax[0]) * 0.5,
        cy: (bone.boundsMin[1] + bone.boundsMax[1]) * 0.5,
        radiusX: 0.012,
        radiusY: 0.012,
      });
    }
  }

  // Smooth the canal centerline slightly (3-point moving average preserving endpoints)
  const smoothed = samples.map((s) => ({ ...s }));
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < smoothed.length - 1; i++) {
      smoothed[i].cx = (smoothed[i - 1].cx + smoothed[i].cx * 2 + smoothed[i + 1].cx) * 0.25;
      smoothed[i].cy = (smoothed[i - 1].cy + smoothed[i].cy * 2 + smoothed[i + 1].cy) * 0.25;
    }
  }
  return smoothed;
}

function applyDeltaToPoint(
  pt: Vec3Tuple,
  pivot: Vec3Tuple,
  delta: PlacedImplantInstance['delta'],
): Vec3Tuple {
  const rx = (delta.rxDeg * Math.PI) / 180;
  const ry = (delta.ryDeg * Math.PI) / 180;
  const rz = (delta.rzDeg * Math.PI) / 180;

  let x = pt[0] - pivot[0];
  let y = pt[1] - pivot[1];
  let z = pt[2] - pivot[2];

  // Apply XYZ Euler rotation around pivot
  if (rx !== 0) {
    const c = Math.cos(rx), s = Math.sin(rx);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny; z = nz;
  }
  if (ry !== 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx; z = nz;
  }
  if (rz !== 0) {
    const c = Math.cos(rz), s = Math.sin(rz);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx; y = ny;
  }

  return [
    x + pivot[0] + delta.txMm / 1000,
    y + pivot[1] + delta.tyMm / 1000,
    z + pivot[2] + delta.tzMm / 1000,
  ];
}

function applyDeltaRotationToVec(
  vec: Vec3Tuple,
  delta: PlacedImplantInstance['delta'],
): Vec3Tuple {
  const rx = (delta.rxDeg * Math.PI) / 180;
  const ry = (delta.ryDeg * Math.PI) / 180;
  const rz = (delta.rzDeg * Math.PI) / 180;
  let [x, y, z] = vec;
  if (rx !== 0) {
    const c = Math.cos(rx), s = Math.sin(rx);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny; z = nz;
  }
  if (ry !== 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx; z = nz;
  }
  if (rz !== 0) {
    const c = Math.cos(rz), s = Math.sin(rz);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx; y = ny;
  }
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

export function applyPolyaxialOffsets(
  baseDir: readonly [number, number, number],
  pitchDeg: number,
  yawDeg: number,
): Vec3Tuple {
  const bLen = Math.hypot(baseDir[0], baseDir[1], baseDir[2]) || 1;
  const bx = baseDir[0] / bLen;
  const by = baseDir[1] / bLen;
  const bz = baseDir[2] / bLen;

  // Construct orthonormal basis around baseDir using Z-up reference
  let ux = 0, uy = 0, uz = 1;
  if (Math.abs(bz) > 0.92) {
    ux = 1; uy = 0; uz = 0;
  }
  // Right vector = normalize(baseDir × up)
  let rx = by * uz - bz * uy;
  let ry = bz * ux - bx * uz;
  let rz = bx * uy - by * ux;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen; ry /= rLen; rz /= rLen;

  // True up = right × baseDir
  const tux = ry * bz - rz * by;
  const tuy = rz * bx - rx * bz;
  const tuz = rx * by - ry * bx;

  const pRad = (pitchDeg * Math.PI) / 180;
  const yRad = (yawDeg * Math.PI) / 180;

  const tanP = Math.tan(pRad);
  const tanY = Math.tan(yRad);

  const dx = bx + tux * tanP + rx * tanY;
  const dy = by + tuy * tanP + ry * tanY;
  const dz = bz + tuz * tanP + rz * tanY;
  const len = Math.hypot(dx, dy, dz) || 1;
  return [dx / len, dy / len, dz / len];
}

function interpolateVec3Array(arr: readonly Vec3Tuple[], t: number): Vec3Tuple {
  if (arr.length === 0) return [0, 0, 0];
  if (arr.length === 1) return [...arr[0]];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (arr.length - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  const f = scaled - i0;
  return [
    arr[i0][0] + (arr[i1][0] - arr[i0][0]) * f,
    arr[i0][1] + (arr[i1][1] - arr[i0][1]) * f,
    arr[i0][2] + (arr[i1][2] - arr[i0][2]) * f,
  ];
}

/**
 * Solves exact anatomical bone-contour snap (for locking plates, lag screws, K-wires) or
 * medullary-canal alignment (for tibial IM nails & stemmed prostheses) on the real Z-Anatomy bone,
 * then applies the surgeon's live 6-DOF transform delta and seating progress.
 */
export function solveImplantPlacement(
  bone: BoneGeometryData,
  instance: PlacedImplantInstance,
  defOverride?: ImplantDefinition,
): SolvedImplantPlacement {
  const def = defOverride ?? getImplantDefinitionById(instance.definitionId);
  if (!def) {
    throw new Error(`Implant definition not found: ${instance.definitionId}`);
  }
  const variant =
    def.sizeVariants.find((v) => v.id === instance.variantId) ?? def.sizeVariants[0];

  const zMin = bone.boundsMin[2];
  const zSpan = Math.max(1e-4, bone.boundsMax[2] - zMin);
  const lengthM = variant.lengthMm / 1000;

  // Compute physical Z span centered at the definition's distal anchor
  const zStart = zMin + zSpan * def.zStartFrac;
  const zEnd =
    def.family === 'im_nail'
      ? Math.min(bone.boundsMax[2] - 0.012, zStart + lengthM)
      : Math.min(bone.boundsMax[2] - 0.02, zStart + lengthM);

  const zStartFracEff = Math.max(0.01, (zStart - zMin) / zSpan);
  const zEndFracEff = Math.min(0.97, (zEnd - zMin) / zSpan);

  const sampleCount = def.family === 'im_nail' ? 20 : 16;
  const canal = computeMedullaryCanalSamples(bone, zStartFracEff, zEndFracEff, sampleCount);

  const rawSpine: Vec3Tuple[] = [];
  const rawNormals: Vec3Tuple[] = [];

  if (def.family === 'im_nail' || def.family === 'prosthesis') {
    // Follow exact medullary canal centerline with authentic proximal Herzog anterior sweep
    const herzogRad = ((def.herzogBendDeg ?? 0) * Math.PI) / 180;
    for (let i = 0; i < canal.length; i++) {
      const t = i / Math.max(1, canal.length - 1);
      const s = canal[i];
      // Proximal 24% of tibial IM nail angles gently anteriorly toward the suprapatellar entry point (-Y)
      const herzogFactor = t > 0.76 ? Math.pow((t - 0.76) / 0.24, 1.35) : 0;
      const yShift = -Math.sin(herzogRad) * 0.048 * herzogFactor;
      rawSpine.push([s.cx, s.cy + yShift, s.z]);
      rawNormals.push([0, -1, 0]);
    }
  } else {
    // Surface-cortex contour snapping via Möller–Trumbore raycasts inward from outside the cortex!
    const azRad = (def.cortexAzimuthDeg * Math.PI) / 180;
    const outX = Math.cos(azRad);
    const outY = Math.sin(azRad);
    const standoffM =
      def.family === 'locking_plate'
        ? (variant.thicknessMm / 1000) * 0.42 + 0.0003
        : 0.0012;

    for (let i = 0; i < canal.length; i++) {
      const s = canal[i];
      const probeDist = Math.max(s.radiusX, s.radiusY) + 0.065;
      const probeOrigin: Vec3Tuple = [s.cx + outX * probeDist, s.cy + outY * probeDist, s.z];
      const hits = raycastBoneTriangles(bone, probeOrigin, [-outX, -outY, 0], probeDist + 0.04);

      if (hits.length > 0) {
        const hit = hits[0];
        // Ensure surface normal faces outward along [outX, outY, 0]
        const dotOut = hit.normal[0] * outX + hit.normal[1] * outY;
        const nSign = dotOut >= 0 ? 1 : -1;
        const nx = hit.normal[0] * nSign * 0.45 + outX * 0.55;
        const ny = hit.normal[1] * nSign * 0.45 + outY * 0.55;
        const nz = hit.normal[2] * nSign * 0.2;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const nVec: Vec3Tuple = [nx / nLen, ny / nLen, nz / nLen];
        rawSpine.push([
          hit.point[0] + nVec[0] * standoffM,
          hit.point[1] + nVec[1] * standoffM,
          hit.point[2] + nVec[2] * standoffM,
        ]);
        rawNormals.push(nVec);
      } else {
        rawSpine.push([
          s.cx + outX * (s.radiusX + standoffM),
          s.cy + outY * (s.radiusY + standoffM),
          s.z,
        ]);
        rawNormals.push([outX, outY, 0]);
      }
    }

    // Light single-pass smoothing that preserves concave metaphyseal flare contact
    const smoothedX = rawSpine.map((p) => p[0]);
    const smoothedY = rawSpine.map((p) => p[1]);
    for (let i = 1; i < rawSpine.length - 1; i++) {
      smoothedX[i] = rawSpine[i - 1][0] * 0.12 + rawSpine[i][0] * 0.76 + rawSpine[i + 1][0] * 0.12;
      smoothedY[i] = rawSpine[i - 1][1] * 0.12 + rawSpine[i][1] * 0.76 + rawSpine[i + 1][1] * 0.12;
    }
    for (let i = 1; i < rawSpine.length - 1; i++) {
      rawSpine[i][0] = smoothedX[i];
      rawSpine[i][1] = smoothedY[i];
    }
  }

  // Pivot at geometric midpoint of the implant
  const midPt = interpolateVec3Array(rawSpine, 0.5);

  // Seating offset: when seatingProgress < 1 (procedure animation), back the implant cleanly along its insertion axis!
  const unseated = Math.max(0, 1 - Math.max(0, Math.min(1, instance.seatingProgress)));
  const seatingShift: Vec3Tuple =
    def.family === 'im_nail'
      ? [0, -0.025 * unseated, 0.14 * unseated] // IM nail slides down from proximal suprapatellar entry
      : def.family === 'prosthesis'
        ? [0, 0, -0.045 * unseated]
        : [
            rawNormals[Math.floor(rawNormals.length / 2)][0] * 0.055 * unseated,
            rawNormals[Math.floor(rawNormals.length / 2)][1] * 0.055 * unseated,
            0.012 * unseated,
          ];

  const effectiveDelta = {
    ...instance.delta,
    txMm: instance.delta.txMm + seatingShift[0] * 1000,
    tyMm: instance.delta.tyMm + seatingShift[1] * 1000,
    tzMm: instance.delta.tzMm + seatingShift[2] * 1000,
  };

  const spinePoints = rawSpine.map((p) => applyDeltaToPoint(p, midPt, effectiveDelta));
  const spineNormals = rawNormals.map((n) => applyDeltaRotationToVec(n, effectiveDelta));
  const spineTangents: Vec3Tuple[] = spinePoints.map((p, idx) => {
    const prev = spinePoints[Math.max(0, idx - 1)];
    const next = spinePoints[Math.min(spinePoints.length - 1, idx + 1)];
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const tz = next[2] - prev[2];
    const len = Math.hypot(tx, ty, tz) || 1;
    return [tx / len, ty / len, tz / len];
  });

  // Resolve active screw/bolt holes along the snapped & transformed spine
  const activeSpecs = getActiveHolesForVariant(def, variant.id);
  const holes: SolvedHolePose[] = activeSpecs.map((spec) => {
    const basePt = interpolateVec3Array(spinePoints, spec.tLong);
    const nVec = interpolateVec3Array(spineNormals, spec.tLong);
    const tVec = interpolateVec3Array(spineTangents, spec.tLong);
    const nLen = Math.hypot(nVec[0], nVec[1], nVec[2]) || 1;
    const norm: Vec3Tuple = [nVec[0] / nLen, nVec[1] / nLen, nVec[2] / nLen];

    // Transverse plate-width vector = tangent × normal
    let bx = tVec[1] * norm[2] - tVec[2] * norm[1];
    let by = tVec[2] * norm[0] - tVec[0] * norm[2];
    let bz = tVec[0] * norm[1] - tVec[1] * norm[0];
    const bLen = Math.hypot(bx, by, bz) || 1;
    bx /= bLen; by /= bLen; bz /= bLen;

    const transM = spec.transverseMm / 1000;
    const rawOrigin: Vec3Tuple = [
      basePt[0] + bx * transM,
      basePt[1] + by * transM,
      basePt[2] + bz * transM,
    ];
    const dir = applyDeltaRotationToVec([spec.defaultDir[0], spec.defaultDir[1], spec.defaultDir[2]], effectiveDelta);

    // For IM nail interlocking bolts, place the screw head on the near entry cortex along -dir!
    let origin = rawOrigin;
    if (def.family === 'im_nail') {
      const probeStart: Vec3Tuple = [
        rawOrigin[0] - dir[0] * 0.055,
        rawOrigin[1] - dir[1] * 0.055,
        rawOrigin[2] - dir[2] * 0.055,
      ];
      const cortexHits = raycastBoneTriangles(bone, probeStart, dir, 0.09);
      if (cortexHits.length > 0) {
        const entry = cortexHits[0].point;
        origin = [
          entry[0] - dir[0] * 0.0018,
          entry[1] - dir[1] * 0.0018,
          entry[2] - dir[2] * 0.0018,
        ];
      } else {
        origin = [
          rawOrigin[0] - dir[0] * 0.018,
          rawOrigin[1] - dir[1] * 0.018,
          rawOrigin[2] - dir[2] * 0.018,
        ];
      }
    }

    return {
      holeId: spec.holeId,
      label: spec.label,
      origin,
      direction: dir,
      normal: norm,
      spec,
    };
  });

  return {
    definitionId: def.id,
    variant,
    spinePoints,
    spineNormals,
    spineTangents,
    holes,
    pivot: applyDeltaToPoint(midPt, midPt, effectiveDelta),
  };
}

// =========================================================================
// 2. CALIBRATED METALLIC PBR & C-ARM FLUOROSCOPY MATERIAL BUILDERS
// =========================================================================

const FINISH_PALETTE: Record<ImplantFinish, { color: string; metalness: number; roughness: number }> = {
  titanium: { color: '#bec8d2', metalness: 0.90, roughness: 0.24 },
  anodized_gold: { color: '#cfa963', metalness: 0.88, roughness: 0.26 },
  anodized_blue: { color: '#5f8bb0', metalness: 0.88, roughness: 0.25 },
  stainless: { color: '#dde4ec', metalness: 0.95, roughness: 0.15 },
};

export function createImplantMetalMaterial(
  finish: ImplantFinish,
  clipPlanes: THREE.Plane[],
  fluoroscopyMode = false,
): THREE.MeshPhysicalMaterial {
  if (fluoroscopyMode) {
    // High-density radiopaque titanium/steel silhouette under C-arm image intensifier
    return new THREE.MeshPhysicalMaterial({
      color: '#060a0e',
      emissive: '#020406',
      emissiveIntensity: 0.2,
      metalness: 0.1,
      roughness: 0.85,
      clippingPlanes: clipPlanes,
    });
  }
  const spec = FINISH_PALETTE[finish];
  return new THREE.MeshPhysicalMaterial({
    color: spec.color,
    metalness: spec.metalness,
    roughness: spec.roughness,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22,
    clippingPlanes: clipPlanes,
  });
}

/**
 * Lightweight, software-WebGL-safe Fresnel X-Ray / C-Arm Fluoroscopy bone material.
 * Renders cortical rims darker (higher radiographic attenuation) and medullary core lighter,
 * matching a clinical operating-room C-arm image intensifier!
 */
export function createFluoroscopyBoneMaterial(
  clipPlanes: THREE.Plane[],
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRimColor: { value: new THREE.Color('#273545') },
      uCoreColor: { value: new THREE.Color('#7f93a8') },
      uOpacity: { value: 0.44 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uCoreColor;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float cortexEdge = pow(1.0 - ndv, 1.45);
        vec3 col = mix(uCoreColor, uRimColor, cortexEdge);
        float alpha = clamp(uOpacity * 0.55 + cortexEdge * 0.52, 0.14, 0.86);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    clipping: clipPlanes.length > 0,
    clippingPlanes: clipPlanes,
  });
}

// =========================================================================
// 3. COMPOSITE CAD-DERIVED 3D IMPLANT & INSTRUMENT MESH BUILDERS
// =========================================================================

/**
 * Builds a multi-part anatomically contoured Locking Plate (`THREE.Group`):
 *   - Contoured, beveled titanium body lofted along the bone-snapped cortical spine
 *     (flaring distally into a cloverleaf/malleolar head)
 *   - Machined chamfered locking collar rings + recessed dark hole bores at every hole
 */
export function buildLockingPlateGroup(
  def: ImplantDefinition,
  placement: SolvedImplantPlacement,
  finish: ImplantFinish,
  clipPlanes: THREE.Plane[],
  fluoroscopyMode = false,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `implant-plate-${def.id}`;

  const bodyMat = createImplantMetalMaterial(finish, clipPlanes, fluoroscopyMode);
  const collarMat = fluoroscopyMode
    ? bodyMat
    : new THREE.MeshPhysicalMaterial({
        color: '#e5ecf2',
        metalness: 0.94,
        roughness: 0.14,
        clippingPlanes: clipPlanes,
      });
  const boreMat = new THREE.MeshStandardMaterial({
    color: fluoroscopyMode ? '#526273' : '#1e293b',
    metalness: 0.4,
    roughness: 0.7,
    clippingPlanes: clipPlanes,
  });

  const { spinePoints, spineNormals, spineTangents, variant } = placement;
  const halfWBase = (variant.widthMm / 1000) * 0.5;
  const halfThick = (variant.thicknessMm / 1000) * 0.5;
  const flareRatio = def.hasAnatomicFlare ? (def.distalFlareRatio ?? 1.75) : 1.0;

  // 8-point bevelled cross-section around the plate perimeter for genuine machined CAD look
  const profile: [number, number][] = [
    [-1.0, -0.55],
    [-0.78, -1.0],
    [0.78, -1.0],
    [1.0, -0.55],
    [1.0, 0.55],
    [0.78, 1.0],
    [-0.78, 1.0],
    [-1.0, 0.55],
  ];
  const ringLen = profile.length;
  const segs = spinePoints.length;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < segs; i++) {
    const t = i / Math.max(1, segs - 1);
    // Anatomic distal flare (spoon/cloverleaf widening on distal 26% of plate + tapered proximal tip)
    let widthScale = 1.0;
    if (t < 0.28) {
      const u = 1 - t / 0.28;
      widthScale = 1.0 + (flareRatio - 1.0) * Math.sin(u * Math.PI * 0.85);
    }
    if (t < 0.04) widthScale *= 0.78 + (t / 0.04) * 0.22;
    if (t > 0.92) widthScale *= 0.72 + ((1 - t) / 0.08) * 0.28;

    const thickScale = t < 0.22 ? 0.84 + (t / 0.22) * 0.16 : 1.0;
    const hw = halfWBase * widthScale;
    const ht = halfThick * thickScale;

    const p = spinePoints[i];
    const n = spineNormals[i];
    const tan = spineTangents[i];

    // Binormal across plate width = tan × n
    let bx = tan[1] * n[2] - tan[2] * n[1];
    let by = tan[2] * n[0] - tan[0] * n[2];
    let bz = tan[0] * n[1] - tan[1] * n[0];
    const bLen = Math.hypot(bx, by, bz) || 1;
    bx /= bLen; by /= bLen; bz /= bLen;

    for (let k = 0; k < ringLen; k++) {
      const [pu, pv] = profile[k];
      positions.push(
        p[0] + bx * (pu * hw) + n[0] * (pv * ht),
        p[1] + by * (pu * hw) + n[1] * (pv * ht),
        p[2] + bz * (pu * hw) + n[2] * (pv * ht),
      );
    }
  }

  for (let i = 0; i < segs - 1; i++) {
    const rowA = i * ringLen;
    const rowB = (i + 1) * ringLen;
    for (let k = 0; k < ringLen; k++) {
      const kNext = (k + 1) % ringLen;
      indices.push(rowA + k, rowB + k, rowB + kNext);
      indices.push(rowA + k, rowB + kNext, rowA + kNext);
    }
  }

  // Cap distal & proximal ends cleanly
  const distalCenterIdx = positions.length / 3;
  positions.push(spinePoints[0][0], spinePoints[0][1], spinePoints[0][2]);
  for (let k = 0; k < ringLen; k++) {
    indices.push(distalCenterIdx, (k + 1) % ringLen, k);
  }
  const proxCenterIdx = positions.length / 3;
  const lastRow = (segs - 1) * ringLen;
  positions.push(
    spinePoints[segs - 1][0],
    spinePoints[segs - 1][1],
    spinePoints[segs - 1][2],
  );
  for (let k = 0; k < ringLen; k++) {
    indices.push(proxCenterIdx, lastRow + k, lastRow + ((k + 1) % ringLen));
  }

  const plateGeo = new THREE.BufferGeometry();
  plateGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  plateGeo.setIndex(indices);
  plateGeo.computeVertexNormals();

  const plateMesh = new THREE.Mesh(plateGeo, bodyMat);
  plateMesh.name = `plate-body-${def.id}`;
  plateMesh.castShadow = !fluoroscopyMode;
  plateMesh.receiveShadow = !fluoroscopyMode;
  group.add(plateMesh);

  // Add machined locking hole collars & countersunk bores along every hole
  const collarGeo = new THREE.TorusGeometry(0.0024, 0.00055, 8, 16);
  const boreGeo = new THREE.CylinderGeometry(0.0020, 0.0020, (variant.thicknessMm / 1000) * 1.15, 14);
  const upZ = new THREE.Vector3(0, 0, 1);
  const upY = new THREE.Vector3(0, 1, 0);

  for (const h of placement.holes) {
    const nVec = new THREE.Vector3(h.normal[0], h.normal[1], h.normal[2]).normalize();
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(
      h.origin[0] + nVec.x * (halfThick * 0.96),
      h.origin[1] + nVec.y * (halfThick * 0.96),
      h.origin[2] + nVec.z * (halfThick * 0.96),
    );
    collar.quaternion.setFromUnitVectors(upZ, nVec);
    group.add(collar);

    const bore = new THREE.Mesh(boreGeo, boreMat);
    bore.position.set(h.origin[0], h.origin[1], h.origin[2]);
    bore.quaternion.setFromUnitVectors(upY, nVec);
    group.add(bore);
  }

  return group;
}

/**
 * Builds a composite Cannulated Tibial Intramedullary Nail (`THREE.Group`):
 *   - Smooth fluted tubular shaft following the medullary canal + 10° Herzog bend
 *   - Proximal end-cap collar & aiming-jig notch
 *   - Tapered bullet distal tip
 *   - Machined interlocking slot sleeves at each proximal & distal locking hole
 */
export function buildIntramedullaryNailGroup(
  def: ImplantDefinition,
  placement: SolvedImplantPlacement,
  finish: ImplantFinish,
  clipPlanes: THREE.Plane[],
  fluoroscopyMode = false,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `implant-im-nail-${def.id}`;

  const mat = createImplantMetalMaterial(finish, clipPlanes, fluoroscopyMode);
  const accentMat = fluoroscopyMode
    ? mat
    : createImplantMetalMaterial('titanium', clipPlanes, false);

  const radiusM = ((placement.variant.diameterMm ?? 10) / 1000) * 0.5;
  const pts = placement.spinePoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.3);

  // Primary cannulated shaft
  const shaftGeo = new THREE.TubeGeometry(curve, 36, radiusM, 18, false);
  const shaftMesh = new THREE.Mesh(shaftGeo, mat);
  shaftMesh.name = `im-nail-shaft-${def.id}`;
  group.add(shaftMesh);

  // Distal tapered bullet nose
  const distPt = pts[0];
  const distTan = new THREE.Vector3().subVectors(pts[1], pts[0]).normalize();
  const noseGeo = new THREE.ConeGeometry(radiusM * 0.98, radiusM * 2.4, 18);
  const noseMesh = new THREE.Mesh(noseGeo, accentMat);
  noseMesh.position.copy(distPt).addScaledVector(distTan, -radiusM * 1.15);
  noseMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), distTan.clone().negate());
  group.add(noseMesh);

  // Proximal end-cap & threaded extraction collar
  const proxPt = pts[pts.length - 1];
  const proxTan = new THREE.Vector3().subVectors(proxPt, pts[pts.length - 2]).normalize();
  const capGeo = new THREE.CylinderGeometry(radiusM * 1.18, radiusM * 1.05, 0.009, 20);
  const capMesh = new THREE.Mesh(capGeo, accentMat);
  capMesh.position.copy(proxPt).addScaledVector(proxTan, 0.004);
  capMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), proxTan);
  group.add(capMesh);

  // Interlocking slot rings along the nail body
  const slotRingGeo = new THREE.TorusGeometry(radiusM * 0.52, 0.00055, 8, 16);
  const upZ = new THREE.Vector3(0, 0, 1);
  for (const h of placement.holes) {
    const nailCenter = curve.getPoint(Math.max(0, Math.min(1, h.spec.tLong)));
    const dirVec = new THREE.Vector3(h.direction[0], h.direction[1], h.direction[2]).normalize();
    for (const sideSign of [-1, 1]) {
      const ring = new THREE.Mesh(slotRingGeo, accentMat);
      ring.position.copy(nailCenter).addScaledVector(dirVec, sideSign * radiusM * 1.01);
      ring.quaternion.setFromUnitVectors(upZ, dirVec);
      group.add(ring);
    }
  }

  return group;
}

/**
 * Builds a composite multi-part Orthopaedic Screw / Interlocking Bolt / K-Wire (`THREE.Group`):
 *   - Recessed hex/StarDrive head + beveled neck (except trocar-tipped K-wires)
 *   - Core shaft with realistic pitched helical-ribbed thread flutes (partial for cancellous lag, full for locking/cortical)
 *   - Self-tapping conical tip
 */
export function buildScrewOrWireGroup(
  screw: PlacedScrewInstance,
  origin: Vec3Tuple,
  direction: Vec3Tuple,
  clipPlanes: THREE.Plane[],
  fluoroscopyMode = false,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `implant-screw-${screw.holeId}`;

  const meta = SCREW_KIND_META[screw.kind];
  const radiusM = (screw.diameterMm / 1000) * 0.5;
  const lengthM = screw.lengthMm / 1000;
  const isKWire = screw.kind === 'kwire_16';

  const headMat = fluoroscopyMode
    ? createImplantMetalMaterial('titanium', clipPlanes, true)
    : new THREE.MeshPhysicalMaterial({
        color: meta.headColor,
        metalness: 0.90,
        roughness: 0.22,
        clearcoat: 0.2,
        clippingPlanes: clipPlanes,
      });

  const shaftMat = fluoroscopyMode
    ? headMat
    : new THREE.MeshPhysicalMaterial({
        color: meta.shaftColor,
        metalness: 0.92,
        roughness: 0.24,
        clippingPlanes: clipPlanes,
      });

  const driveMat = new THREE.MeshStandardMaterial({
    color: fluoroscopyMode ? '#475569' : '#1e293b',
    metalness: 0.5,
    roughness: 0.7,
    clippingPlanes: clipPlanes,
  });

  // Back the screw out smoothly along -direction when insertionProgress < 1
  const backOutM = Math.max(0, 1 - Math.max(0, Math.min(1, screw.insertionProgress))) * (lengthM * 0.85 + 0.012);
  const dirVec = new THREE.Vector3(direction[0], direction[1], direction[2]).normalize();
  group.position.set(
    origin[0] - dirVec.x * backOutM,
    origin[1] - dirVec.y * backOutM,
    origin[2] - dirVec.z * backOutM,
  );
  // Local +Y runs from head (y=0) to tip (y=lengthM)
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec);

  if (isKWire) {
    // Trocar-tipped stainless K-wire extending cleanly out of cortex for wire driver grip
    const wireLen = lengthM;
    const shaftGeo = new THREE.CylinderGeometry(radiusM, radiusM, wireLen, 12);
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.y = wireLen * 0.5 - 0.014;
    group.add(shaft);

    const tipGeo = new THREE.ConeGeometry(radiusM * 1.05, 0.0045, 3); // 3-faceted trocar point
    const tip = new THREE.Mesh(tipGeo, headMat);
    tip.position.y = wireLen - 0.014 + 0.0022;
    group.add(tip);
    return group;
  }

  // Machined screw head (Lathe silhouette) + recessed hex drive socket
  const headH = Math.max(0.0024, radiusM * 1.45);
  const headR = radiusM * 1.72;
  const headGeo = new THREE.CylinderGeometry(headR * 0.92, headR, headH, 16);
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.position.y = -headH * 0.35;
  group.add(headMesh);

  const socketGeo = new THREE.CylinderGeometry(headR * 0.42, headR * 0.42, headH * 0.45, 6);
  const socketMesh = new THREE.Mesh(socketGeo, driveMat);
  socketMesh.position.y = -headH * 0.68;
  group.add(socketMesh);

  // Core shaft
  const coreLen = Math.max(0.006, lengthM - 0.0025);
  const coreGeo = new THREE.CylinderGeometry(radiusM * 0.78, radiusM * 0.74, coreLen, 12);
  const coreMesh = new THREE.Mesh(coreGeo, shaftMat);
  coreMesh.position.y = coreLen * 0.5;
  group.add(coreMesh);

  // Self-tapping conical tip
  const tipGeo = new THREE.ConeGeometry(radiusM * 0.76, 0.0028, 12);
  const tipMesh = new THREE.Mesh(tipGeo, shaftMat);
  tipMesh.position.y = coreLen + 0.0014;
  group.add(tipMesh);

  // Pitched thread crests (partially threaded distal 42% for cancellous lag, full-length for locking/cortical/bolts)
  const isLag = screw.kind === 'cancellous_40';
  const threadStart = isLag ? coreLen * 0.56 : 0.003;
  const threadPitch = isLag ? 0.0022 : 0.0018;
  const threadCount = Math.min(22, Math.max(4, Math.floor((coreLen - threadStart) / threadPitch)));
  if (threadCount > 0) {
    const ringGeo = new THREE.TorusGeometry(radiusM * 0.96, radiusM * 0.24, 6, 12);
    ringGeo.rotateX(Math.PI / 2);
    const inst = new THREE.InstancedMesh(ringGeo, shaftMat, threadCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < threadCount; i++) {
      const yPos = threadStart + ((coreLen - threadStart - 0.0015) * i) / Math.max(1, threadCount - 1);
      dummy.position.set(0, yPos, 0);
      dummy.rotation.set(0.08, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  return group;
}

/**
 * Builds the Modular Distal Tibia / Ankle Prosthetic Tray & Stem archetype (Layer 6 extensibility).
 */
export function buildProstheticSpacerGroup(
  def: ImplantDefinition,
  placement: SolvedImplantPlacement,
  finish: ImplantFinish,
  clipPlanes: THREE.Plane[],
  fluoroscopyMode = false,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `implant-prosthesis-${def.id}`;

  const stemMat = createImplantMetalMaterial(finish, clipPlanes, fluoroscopyMode);
  const trayMat = createImplantMetalMaterial('stainless', clipPlanes, fluoroscopyMode);
  const polyMat = fluoroscopyMode
    ? new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.22 })
    : new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        metalness: 0.05,
        roughness: 0.32,
        clearcoat: 0.35,
        clippingPlanes: clipPlanes,
      });

  const pts = placement.spinePoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const basePt = pts[0];
  const topPt = pts[pts.length - 1];
  const axis = new THREE.Vector3().subVectors(topPt, basePt);
  const stemLen = Math.max(0.032, axis.length());
  axis.normalize();

  const stemR = ((placement.variant.diameterMm ?? 11) / 1000) * 0.5;
  const trayW = (placement.variant.widthMm / 1000) * 0.85;
  const trayD = trayW * 0.92;
  const trayH = (placement.variant.thicknessMm / 1000) * 0.65;

  // Tapered ribbed intramedullary stem
  const stemGeo = new THREE.CylinderGeometry(stemR * 0.68, stemR, stemLen, 18);
  const stemMesh = new THREE.Mesh(stemGeo, stemMat);
  stemMesh.position.copy(basePt).addScaledVector(axis, stemLen * 0.5);
  stemMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  group.add(stemMesh);

  // Contoured metallic tibial plafond tray
  const trayShape = new THREE.Shape();
  const hw = trayW * 0.5;
  const hd = trayD * 0.5;
  const r = 0.005;
  trayShape.moveTo(-hw + r, -hd);
  trayShape.lineTo(hw - r, -hd);
  trayShape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  trayShape.lineTo(hw, hd - r);
  trayShape.quadraticCurveTo(hw, hd, hw - r, hd);
  trayShape.lineTo(-hw + r, hd);
  trayShape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  trayShape.lineTo(-hw, -hd + r);
  trayShape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const trayGeo = new THREE.ExtrudeGeometry(trayShape, {
    depth: trayH,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 2,
  });
  trayGeo.center();
  const trayMesh = new THREE.Mesh(trayGeo, trayMat);
  trayMesh.position.copy(basePt);
  group.add(trayMesh);

  // UHMWPE polyethylene bearing insert under the metallic tray
  const polyGeo = new THREE.BoxGeometry(trayW * 0.88, trayD * 0.86, trayH * 0.72);
  const polyMesh = new THREE.Mesh(polyGeo, polyMat);
  polyMesh.position.copy(basePt).addScaledVector(axis, -trayH * 0.85);
  group.add(polyMesh);

  return group;
}

/**
 * Builds composite Layer 7 Surgical Instruments positioned cleanly relative to the target Tibia:
 *   - Hohmann soft-tissue retractors (medial & lateral)
 *   - Weber pointed reduction clamp
 *   - Locking drill sleeve
 *   - Suprapatellar tibial IM nail radiolucent aiming jig
 */
export function buildSurgicalInstrumentGroup(
  instrumentId: SurgicalInstrumentId,
  bone: BoneGeometryData,
  clipPlanes: THREE.Plane[],
): THREE.Group {
  const group = new THREE.Group();
  group.name = `surgical-instrument-${instrumentId}`;

  const steelMat = createImplantMetalMaterial('stainless', clipPlanes, false);
  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: '#1e293b',
    metalness: 0.25,
    roughness: 0.42,
    clippingPlanes: clipPlanes,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: '#0f766e',
    metalness: 0.15,
    roughness: 0.65,
    clippingPlanes: clipPlanes,
  });

  const cx = (bone.boundsMin[0] + bone.boundsMax[0]) * 0.5;
  const cy = (bone.boundsMin[1] + bone.boundsMax[1]) * 0.5;
  const zMin = bone.boundsMin[2];
  const zSpan = bone.boundsMax[2] - zMin;

  if (instrumentId === 'inst-hohmann-medial' || instrumentId === 'inst-hohmann-lateral') {
    const side = instrumentId === 'inst-hohmann-medial' ? 1 : -1;
    const zAnchor = zMin + zSpan * 0.16;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx + side * 0.018, cy + 0.008, zAnchor),
      new THREE.Vector3(cx + side * 0.036, cy - 0.014, zAnchor + 0.004),
      new THREE.Vector3(cx + side * 0.072, cy - 0.044, zAnchor + 0.014),
      new THREE.Vector3(cx + side * 0.118, cy - 0.068, zAnchor + 0.022),
    ]);
    const bladeGeo = new THREE.TubeGeometry(curve, 20, 0.0036, 10, false);
    bladeGeo.scale(1, 1, 0.45);
    const blade = new THREE.Mesh(bladeGeo, steelMat);
    group.add(blade);

    const handleEnd = curve.getPoint(1);
    const ringGeo = new THREE.TorusGeometry(0.011, 0.0024, 10, 20);
    const ring = new THREE.Mesh(ringGeo, gripMat);
    ring.position.copy(handleEnd);
    group.add(ring);
    return group;
  }

  if (instrumentId === 'inst-weber-clamp') {
    const zClamp = zMin + zSpan * 0.10;
    for (const side of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx + side * 0.024, cy + 0.002, zClamp),
        new THREE.Vector3(cx + side * 0.042, cy - 0.028, zClamp),
        new THREE.Vector3(cx + side * 0.022, cy - 0.068, zClamp + 0.004),
        new THREE.Vector3(cx - side * 0.014, cy - 0.118, zClamp + 0.006),
      ]);
      const armGeo = new THREE.TubeGeometry(armCurve, 22, 0.0024, 10, false);
      group.add(new THREE.Mesh(armGeo, steelMat));
    }
    const hingeGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.005, 14);
    const hinge = new THREE.Mesh(hingeGeo, carbonMat);
    hinge.position.set(cx, cy - 0.078, zClamp + 0.005);
    group.add(hinge);
    return group;
  }

  if (instrumentId === 'inst-drill-sleeve') {
    const zSleeve = zMin + zSpan * 0.22;
    const sleeveGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.075, 14);
    const sleeve = new THREE.Mesh(sleeveGeo, steelMat);
    sleeve.position.set(cx + 0.056, cy - 0.018, zSleeve);
    sleeve.rotation.z = Math.PI / 2;
    group.add(sleeve);

    const collarGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.014, 16);
    const collar = new THREE.Mesh(collarGeo, gripMat);
    collar.position.set(cx + 0.088, cy - 0.018, zSleeve);
    collar.rotation.z = Math.PI / 2;
    group.add(collar);
    return group;
  }

  // Suprapatellar / Proximal Tibial IM Nail Aiming Jig (`inst-nail-jig`)
  const zTop = bone.boundsMax[2] - 0.01;
  const jigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(cx, cy - 0.012, zTop),
    new THREE.Vector3(cx + 0.012, cy - 0.028, zTop + 0.055),
    new THREE.Vector3(cx + 0.058, cy - 0.024, zTop + 0.052),
    new THREE.Vector3(cx + 0.072, cy - 0.012, zTop - 0.068),
  ]);
  const jigGeo = new THREE.TubeGeometry(jigCurve, 28, 0.0052, 12, false);
  group.add(new THREE.Mesh(jigGeo, carbonMat));

  const boltConnector = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.018, 16),
    steelMat,
  );
  boltConnector.position.set(cx, cy - 0.012, zTop + 0.008);
  boltConnector.rotation.x = Math.PI / 2;
  group.add(boltConnector);

  return group;
}

// =========================================================================
// 5. INTERACTIVE PER-HOLE PLATE INSTRUMENTS (DRILL SLEEVE, POWER DRILL, DEPTH GAUGE, SCREWDRIVER)
// =========================================================================

export type HoleInstrumentTool =
  | 'none'
  | 'drill_sleeve'
  | 'power_drill'
  | 'depth_gauge'
  | 'screwdriver';

export interface ActiveHoleInstrumentState {
  instanceId: string;
  holeId: string;
  tool: HoleInstrumentTool;
  /** Animation / stroke progress in [0..1] */
  progress: number;
}

/**
 * Pure real-bone Depth Gauge measurement: raycasts from plate hole origin along the live
 * screw trajectory through the authentic Z-Anatomy bone mesh and returns the exact bicortical
 * depth rounded to the clinical 2 mm screw length increment.
 */
export function measureHoleDepthMm(
  bone: BoneGeometryData,
  origin: Vec3Tuple,
  direction: Vec3Tuple,
): { rawFarCortexMm: number | null; recommendedScrewMm: number | null } {
  const hits = raycastBoneTriangles(bone, origin, direction, 0.095);
  if (hits.length === 0) {
    return { rawFarCortexMm: null, recommendedScrewMm: null };
  }
  const farDistMm = hits[hits.length - 1].distance * 1000;
  // Clinical AO depth gauge rounds to nearest even mm just engaging far cortex
  const rounded = Math.max(12, Math.min(60, Math.round(farDistMm / 2) * 2));
  return {
    rawFarCortexMm: Number(farDistMm.toFixed(1)),
    recommendedScrewMm: rounded,
  };
}

let cachedDepthGaugeRulerTex: THREE.CanvasTexture | null = null;

/**
 * Generates a cached procedural laser-etched millimeter scale texture (10–60 mm)
 * for the Orthopaedic Calibrated Depth Gauge bar. Safely returns `null` in headless Node tests.
 */
function getDepthGaugeScaleTexture(): THREE.CanvasTexture | null {
  if (cachedDepthGaugeRulerTex) return cachedDepthGaugeRulerTex;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Brushed satin anodized gold/steel gauge face
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#c89b3c');
  grad.addColorStop(0.5, '#e6c468');
  grad.addColorStop(1, '#b6892e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle vertical milled channels
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(14, 0, 8, 512);
  ctx.fillRect(234, 0, 8, 512);

  // Laser-etched millimeter graduation ticks (10 mm .. 60 mm)
  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';

  for (let mm = 10; mm <= 60; mm += 2) {
    const y = 32 + ((mm - 10) / 50) * 448;
    const isMajor = mm % 10 === 0;
    const isMid = mm % 5 === 0;
    ctx.lineWidth = isMajor ? 4 : isMid ? 2.5 : 1.5;
    const tickW = isMajor ? 72 : isMid ? 48 : 30;
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(28 + tickW, y);
    ctx.moveTo(228, y);
    ctx.lineTo(228 - tickW * 0.65, y);
    ctx.stroke();

    if (isMajor) {
      ctx.fillText(`${mm}`, 112, y);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedDepthGaugeRulerTex = tex;
  return tex;
}

/**
 * Builds high-fidelity composite multi-part CAD 3D surgical instruments mounted directly onto
 * a selected locking plate hole along its live origin and polyaxial trajectory vector:
 *   - `drill_sleeve`: Threaded gold plate-locking nozzle, stepped stainless cannula, lathe knurled collar & funnel
 *   - `power_drill`: Seated sleeve, double-helix fluted 2.8 mm twist bit, 3-jaw Jacobs chuck, motor body, pistol-grip handle, trigger guard & battery pack
 *   - `depth_gauge`: Laser-etched calibrated millimeter bar (`CanvasTexture`), sliding anodized indicator collar, far-cortex 90° hook probe & surgeon finger-ring grip
 *   - `screwdriver`: StarDrive/hex shaft, AO quick-coupling gold collar & contoured tri-lobe ergonomic surgical handle
 */
export function buildActiveHoleInstrumentGroup(params: {
  tool: HoleInstrumentTool;
  origin: Vec3Tuple;
  direction: Vec3Tuple;
  targetDepthMm: number;
  progress: number;
  clipPlanes: THREE.Plane[];
  fluoroscopyMode?: boolean;
}): THREE.Group | null {
  const { tool, origin, direction, targetDepthMm, progress, clipPlanes, fluoroscopyMode = false } =
    params;
  if (tool === 'none') return null;

  const group = new THREE.Group();
  group.name = `hole-instrument-${tool}`;

  const dir = new THREE.Vector3(direction[0], direction[1], direction[2]).normalize();
  const holePt = new THREE.Vector3(origin[0], origin[1], origin[2]);

  // Build clean local instrument basis:
  //   local +Y = `dir` (into bone along trajectory; -Y = outside bone toward surgeon)
  //   local +Z = stable handle/pistol-grip down direction (biased toward distal -Z world)
  //   local +X = right-hand perpendicular
  const worldRef = new THREE.Vector3(0, 0, -1);
  if (Math.abs(dir.dot(worldRef)) > 0.86) worldRef.set(0, -1, 0);
  const basisX = new THREE.Vector3().crossVectors(dir, worldRef).normalize();
  const basisZ = new THREE.Vector3().crossVectors(basisX, dir).normalize();
  const basisMat = new THREE.Matrix4().makeBasis(basisX, dir, basisZ);

  const localRoot = new THREE.Group();
  localRoot.position.copy(holePt);
  localRoot.quaternion.setFromRotationMatrix(basisMat);
  group.add(localRoot);

  // Distinct PBR material roughness/metalness contrast (>= 0.25 separation)
  const steelMat = createImplantMetalMaterial('stainless', clipPlanes, fluoroscopyMode);
  const darkHousingMat = new THREE.MeshPhysicalMaterial({
    color: fluoroscopyMode ? '#222b38' : '#1e293b',
    metalness: 0.42,
    roughness: 0.48,
    clearcoat: 0.15,
    clippingPlanes: clipPlanes,
  });
  const rubberGripMat = new THREE.MeshStandardMaterial({
    color: fluoroscopyMode ? '#1e293b' : '#0f172a',
    metalness: 0.05,
    roughness: 0.86,
    clippingPlanes: clipPlanes,
  });
  const tealGripMat = new THREE.MeshPhysicalMaterial({
    color: fluoroscopyMode ? '#334155' : '#0f766e',
    metalness: 0.22,
    roughness: 0.56,
    clearcoat: 0.12,
    clippingPlanes: clipPlanes,
  });
  const goldScaleMat = new THREE.MeshPhysicalMaterial({
    color: fluoroscopyMode ? '#1e293b' : '#d97706',
    metalness: 0.84,
    roughness: 0.24,
    clearcoat: 0.25,
    clippingPlanes: clipPlanes,
  });

  const p = Math.max(0, Math.min(1, progress));
  const depthM = Math.max(0.016, Math.min(0.065, targetDepthMm / 1000));

  const addLocalCyl = (
    rTop: number,
    rBot: number,
    y0: number,
    y1: number,
    mat: THREE.Material,
    radialSegs = 18,
  ) => {
    const len = Math.max(0.001, Math.abs(y1 - y0));
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, radialSegs), mat);
    mesh.position.y = (y0 + y1) * 0.5;
    localRoot.add(mesh);
    return mesh;
  };

  if (tool === 'drill_sleeve') {
    const seat = -0.024 * (1 - p);
    // 1. Threaded gold locking nozzle engaging plate threads
    addLocalCyl(0.0029, 0.0022, seat - 0.005, seat + 0.0018, goldScaleMat, 16);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0026, 0.00032, 6, 14), goldScaleMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = seat - 0.001 - i * 0.0012;
      localRoot.add(ring);
    }
    // 2. Stepped stainless guide cannula barrel
    addLocalCyl(0.0032, 0.0032, seat - 0.056, seat - 0.005, steelMat, 18);
    addLocalCyl(0.0042, 0.0032, seat - 0.064, seat - 0.056, steelMat, 18);
    // 3. Ergonomic contoured Lathe knurled handle
    const lathePts = [
      new THREE.Vector2(0.0042, seat - 0.064),
      new THREE.Vector2(0.0064, seat - 0.068),
      new THREE.Vector2(0.0056, seat - 0.078),
      new THREE.Vector2(0.0068, seat - 0.090),
      new THREE.Vector2(0.0048, seat - 0.094),
    ];
    const handleMesh = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 20), tealGripMat);
    localRoot.add(handleMesh);
    // 4. Tactile grip ribs around handle
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.022, 6), rubberGripMat);
      rib.position.set(Math.cos(ang) * 0.0061, seat - 0.079, Math.sin(ang) * 0.0061);
      localRoot.add(rib);
    }
    // 5. Flared proximal funnel lip for bit alignment
    addLocalCyl(0.0046, 0.0082, seat - 0.102, seat - 0.094, steelMat, 20);
    return group;
  }

  if (tool === 'power_drill') {
    // 1. Seated locking drill sleeve remains flush on plate hole
    addLocalCyl(0.0029, 0.0022, -0.005, 0.001, goldScaleMat, 14);
    addLocalCyl(0.0032, 0.0032, -0.048, -0.005, steelMat, 16);
    addLocalCyl(0.0056, 0.0052, -0.060, -0.046, tealGripMat, 16);

    // 2. 2.8 mm stainless twist drill bit advancing into bone (`p * depthM`)
    const tipY = -0.004 + p * (depthM + 0.005);
    const chuckY = tipY - 0.098;
    addLocalCyl(0.0014, 0.0014, chuckY, tipY - 0.0032, steelMat, 14);
    addLocalCyl(0.0002, 0.00145, tipY - 0.0032, tipY, steelMat, 10);

    // True double-helix spiral flutes along the active cutting length of the twist bit
    const fluteLen = Math.min(0.056, tipY - chuckY - 0.014);
    if (fluteLen > 0.01) {
      for (const phase of [0, Math.PI]) {
        const helixPts: THREE.Vector3[] = [];
        const steps = 18;
        for (let k = 0; k <= steps; k++) {
          const u = k / steps;
          const y = tipY - 0.004 - u * fluteLen;
          const theta = phase + u * Math.PI * 6;
          helixPts.push(new THREE.Vector3(Math.cos(theta) * 0.00155, y, Math.sin(theta) * 0.00155));
        }
        const fluteGeo = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(helixPts),
          20,
          0.00032,
          5,
          false,
        );
        localRoot.add(new THREE.Mesh(fluteGeo, darkHousingMat));
      }
    }

    // 3. Machined 3-jaw Jacobs chuck with gold locking ring
    addLocalCyl(0.0076, 0.0044, chuckY - 0.022, chuckY, darkHousingMat, 18);
    addLocalCyl(0.0080, 0.0080, chuckY - 0.014, chuckY - 0.009, goldScaleMat, 18);
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * Math.PI * 2;
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.008, 0.0024), steelMat);
      jaw.position.set(Math.cos(a) * 0.0032, chuckY - 0.003, Math.sin(a) * 0.0032);
      jaw.rotation.y = -a;
      localRoot.add(jaw);
    }

    // 4. Brushed orthopedic motor barrel housing + teal collar + rear vent cap
    addLocalCyl(0.0128, 0.0108, chuckY - 0.088, chuckY - 0.022, darkHousingMat, 20);
    addLocalCyl(0.0132, 0.0132, chuckY - 0.036, chuckY - 0.028, tealGripMat, 20);
    addLocalCyl(0.0112, 0.0128, chuckY - 0.098, chuckY - 0.088, rubberGripMat, 18);

    // 5. Ergonomic Pistol-Grip Handle angled cleanly along +Z (away from bone axis)
    const gripCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, chuckY - 0.056, 0.008),
      new THREE.Vector3(0, chuckY - 0.064, 0.036),
      new THREE.Vector3(0, chuckY - 0.072, 0.066),
    ]);
    const gripGeo = new THREE.TubeGeometry(gripCurve, 14, 0.0096, 14, false);
    gripGeo.scale(0.76, 1.0, 1.0);
    localRoot.add(new THREE.Mesh(gripGeo, tealGripMat));

    // Dual forward/reverse surgical triggers inside trigger guard
    const triggerA = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.007, 0.011), goldScaleMat);
    triggerA.position.set(0, chuckY - 0.044, 0.023);
    localRoot.add(triggerA);
    const triggerB = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.007, 0.010), steelMat);
    triggerB.position.set(0, chuckY - 0.044, 0.037);
    localRoot.add(triggerB);

    // Base Lithium-Ion Sterile Battery Pack at pistol-grip foot
    const battery = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.034, 0.016), rubberGripMat);
    battery.position.set(0, chuckY - 0.072, 0.076);
    localRoot.add(battery);
    const batAccent = new THREE.Mesh(new THREE.BoxGeometry(0.023, 0.006, 0.017), goldScaleMat);
    batAccent.position.set(0, chuckY - 0.058, 0.072);
    localRoot.add(batAccent);

    return group;
  }

  if (tool === 'depth_gauge') {
    const hookY = 0.002 + p * (depthM - 0.001);
    const slideShift = hookY - 0.002;

    // 1. Conical bone-resting measurement nose seated flush on plate hole
    addLocalCyl(0.0038, 0.0022, -0.018, -0.0008, steelMat, 18);
    // 2. Calibrated flat millimeter ruler body with procedural laser-etched scale texture
    const rulerTex = fluoroscopyMode ? null : getDepthGaugeScaleTexture();
    const rulerFaceMat = rulerTex
      ? new THREE.MeshStandardMaterial({
          map: rulerTex,
          metalness: 0.45,
          roughness: 0.35,
          clippingPlanes: clipPlanes,
        })
      : goldScaleMat;
    const rulerBar = new THREE.Mesh(new THREE.BoxGeometry(0.0086, 0.064, 0.0056), rulerFaceMat);
    rulerBar.position.y = -0.050;
    localRoot.add(rulerBar);

    // 3. Sliding dark-titanium measurement readout window / locking collar
    const collarY = -0.026 - slideShift * 0.85;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.0112, 0.012, 0.0086), darkHousingMat);
    collar.position.y = Math.max(-0.078, Math.min(-0.022, collarY));
    localRoot.add(collar);
    // Crisp teal vernier pointer line on collar
    const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.0118, 0.0018, 0.0092), tealGripMat);
    pointer.position.y = collar.position.y + 0.004;
    localRoot.add(pointer);

    // 4. Stainless inner measuring probe rod passing cleanly through bone
    addLocalCyl(0.00105, 0.00105, -0.106, hookY, steelMat, 12);

    // 5. Precision 90° beveled far-cortex hook lip
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0016, 0.0048), goldScaleMat);
    hook.position.set(0, hookY, 0.0020);
    localRoot.add(hook);

    // 6. Ergonomic surgeon thumb-ring grip at proximal end of probe rod
    addLocalCyl(0.0044, 0.0032, -0.114, -0.098, tealGripMat, 16);
    const thumbRing = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0021, 10, 22), tealGripMat);
    thumbRing.position.set(0, -0.125, 0);
    localRoot.add(thumbRing);

    return group;
  }

  // `screwdriver`: Precision StarDrive/Hex Orthopedic Screwdriver with Contoured Tri-Lobe Handle
  const retreat = (1 - p) * Math.min(0.036, depthM * 0.8);
  const engageY = -0.0015 - retreat;
  // 1. Hex/StarDrive precision tip + tapered stainless shaft
  addLocalCyl(0.0015, 0.0012, engageY - 0.006, engageY, darkHousingMat, 6);
  addLocalCyl(0.0021, 0.0016, engageY - 0.078, engageY - 0.006, steelMat, 14);
  // 2. Gold AO quick-coupling retaining collar
  addLocalCyl(0.0048, 0.0032, engageY - 0.094, engageY - 0.074, goldScaleMat, 18);
  // 3. Contoured ergonomic surgical ratcheting handle (`LatheGeometry`)
  const driverPts = [
    new THREE.Vector2(0.0048, engageY - 0.094),
    new THREE.Vector2(0.0094, engageY - 0.104),
    new THREE.Vector2(0.0078, engageY - 0.122),
    new THREE.Vector2(0.0112, engageY - 0.144),
    new THREE.Vector2(0.0096, engageY - 0.158),
    new THREE.Vector2(0.0035, engageY - 0.163),
  ];
  localRoot.add(new THREE.Mesh(new THREE.LatheGeometry(driverPts, 22), tealGripMat));
  // 4. Longitudinal dark elastomer palm grip flutes
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.048, 8), rubberGripMat);
    flute.position.set(Math.cos(a) * 0.0094, engageY - 0.130, Math.sin(a) * 0.0094);
    localRoot.add(flute);
  }
  // 5. Rotating palm swivel cap
  addLocalCyl(0.0086, 0.0098, engageY - 0.165, engageY - 0.157, darkHousingMat, 18);
  return group;
}

// =========================================================================
// 6. DEDICATED 6-STAGE INTRAMEDULLARY NAILING LAYER 7 INSTRUMENTS
//    (Safe-Zone Target + Curved Entry Awl, Ball-Tipped Guidewire, Isthmus Ring +
//     Multi-Fluted Flexible Canal Reamer, Carbon Aiming Jig + Bolt Sleeves)
// =========================================================================

export function buildImNailingStageInstrumentsGroup(params: {
  stage: 'entry_point' | 'guidewire' | 'reaming' | 'nail_insertion' | 'locking' | 'inspection';
  idealEntryPoint: Vec3Tuple;
  actualEntryPoint: Vec3Tuple;
  entryGrade: 'optimal' | 'caution' | 'malaligned';
  centerline: readonly Vec3Tuple[];
  isthmusPoint?: Vec3Tuple;
  isthmusRadiusM?: number;
  proximalBoltTargets?: readonly { origin: Vec3Tuple; direction: Vec3Tuple }[];
  guidewireProgress: number;
  reamingEnabled: boolean;
  reamerDiameterMm: number;
  reamerProgress: number;
  bone: BoneGeometryData;
  clipPlanes: THREE.Plane[];
  fluoroscopyMode?: boolean;
}): THREE.Group {
  const {
    stage,
    idealEntryPoint,
    actualEntryPoint,
    entryGrade,
    centerline,
    isthmusPoint,
    isthmusRadiusM,
    proximalBoltTargets,
    guidewireProgress,
    reamingEnabled,
    reamerDiameterMm,
    reamerProgress,
    bone,
    clipPlanes,
    fluoroscopyMode = false,
  } = params;

  const group = new THREE.Group();
  group.name = `im-nailing-stage-${stage}`;

  const steelMat = createImplantMetalMaterial('stainless', clipPlanes, fluoroscopyMode);
  const goldMat = createImplantMetalMaterial('anodized_gold', clipPlanes, fluoroscopyMode);
  const gripMat = new THREE.MeshPhysicalMaterial({
    color: fluoroscopyMode ? '#222b38' : '#0f766e',
    metalness: 0.2,
    roughness: 0.56,
    clippingPlanes: clipPlanes,
  });
  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: fluoroscopyMode ? '#1e293b' : '#1e293b',
    metalness: 0.3,
    roughness: 0.42,
    clippingPlanes: clipPlanes,
  });

  // 1) STAGE 1: Concentric Safe-Zone + Caution Target Rings + Curved Cannulated Entry Awl / T-Handle
  if (stage === 'entry_point') {
    const safeColor = '#10b981';
    const cautionColor = '#f59e0b';
    const pinColor =
      entryGrade === 'optimal' ? '#10b981' : entryGrade === 'caution' ? '#f59e0b' : '#ef4444';

    const safeRingMat = new THREE.MeshStandardMaterial({
      color: safeColor,
      emissive: safeColor,
      emissiveIntensity: 0.5,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      clippingPlanes: clipPlanes,
    });
    const safeRing = new THREE.Mesh(new THREE.TorusGeometry(0.0032, 0.00055, 10, 28), safeRingMat);
    safeRing.position.set(idealEntryPoint[0], idealEntryPoint[1], idealEntryPoint[2] + 0.0018);
    group.add(safeRing);

    const cautionRingMat = new THREE.MeshStandardMaterial({
      color: cautionColor,
      emissive: cautionColor,
      emissiveIntensity: 0.28,
      roughness: 0.4,
      transparent: true,
      opacity: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      clippingPlanes: clipPlanes,
    });
    const cautionRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.0058, 0.00038, 8, 32),
      cautionRingMat,
    );
    cautionRing.position.set(idealEntryPoint[0], idealEntryPoint[1], idealEntryPoint[2] + 0.0016);
    group.add(cautionRing);

    // Subtle crosshair ticks across the ideal target zone
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.0005, 0.0005), safeRingMat);
    crossA.position.set(idealEntryPoint[0], idealEntryPoint[1], idealEntryPoint[2] + 0.0019);
    group.add(crossA);
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.0005, 0.013, 0.0005), safeRingMat);
    crossB.position.set(idealEntryPoint[0], idealEntryPoint[1], idealEntryPoint[2] + 0.0019);
    group.add(crossB);

    const pinAccentMat = new THREE.MeshPhysicalMaterial({
      color: pinColor,
      emissive: pinColor,
      emissiveIntensity: 0.35,
      roughness: 0.36,
      metalness: 0.28,
      clippingPlanes: clipPlanes,
    });

    // Curved cannulated tibial entry awl seated squarely at `actualEntryPoint`
    const entryVec = new THREE.Vector3(
      actualEntryPoint[0],
      actualEntryPoint[1],
      actualEntryPoint[2],
    );
    const awlCurve = new THREE.CatmullRomCurve3([
      entryVec.clone().add(new THREE.Vector3(0, 0.001, -0.004)),
      entryVec.clone().add(new THREE.Vector3(0, -0.005, 0.024)),
      entryVec.clone().add(new THREE.Vector3(0, -0.016, 0.062)),
      entryVec.clone().add(new THREE.Vector3(0, -0.022, 0.104)),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(awlCurve, 22, 0.0019, 12, false), steelMat));

    // Trocar entry tip cone + status indicator collar
    const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.0024, 0.007, 4), pinAccentMat);
    tipCone.position.copy(entryVec).add(new THREE.Vector3(0, 0.0005, -0.002));
    tipCone.rotation.x = Math.PI;
    group.add(tipCone);

    const collarPt = awlCurve.getPoint(0.76);
    const collarTan = awlCurve.getTangent(0.76).normalize();
    const collarQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), collarTan);
    const statusCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0042, 0.016, 16), pinAccentMat);
    statusCollar.position.copy(collarPt);
    statusCollar.quaternion.copy(collarQuat);
    group.add(statusCollar);

    // Ergonomic T-Handle crossbar at proximal end of entry awl
    const topPt = awlCurve.getPoint(1);
    const tBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.068, 18), gripMat);
    tBar.position.copy(topPt);
    tBar.rotation.z = Math.PI / 2;
    group.add(tBar);
    for (const side of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 12, 12), pinAccentMat);
      cap.position.copy(topPt).add(new THREE.Vector3(side * 0.034, 0, 0));
      group.add(cap);
    }
  }

  // 2) STAGES 2–4: Ball-Tipped Intramedullary Guidewire riding down the medullary canal
  if (
    (stage === 'guidewire' || stage === 'reaming' || stage === 'nail_insertion') &&
    guidewireProgress > 0.01 &&
    centerline.length >= 2
  ) {
    const proxToDist: THREE.Vector3[] = [];
    const proxTop = new THREE.Vector3(
      actualEntryPoint[0],
      actualEntryPoint[1] - 0.014,
      actualEntryPoint[2] + 0.082,
    );
    proxToDist.push(proxTop);
    proxToDist.push(
      new THREE.Vector3(actualEntryPoint[0], actualEntryPoint[1], actualEntryPoint[2]),
    );
    for (let i = centerline.length - 1; i >= 0; i--) {
      const c = centerline[i];
      const fracFromTop = (centerline.length - 1 - i) / Math.max(1, centerline.length - 1);
      const blend = Math.max(0, 1 - fracFromTop * 3.5);
      const ox = (actualEntryPoint[0] - idealEntryPoint[0]) * blend;
      const oy = (actualEntryPoint[1] - idealEntryPoint[1]) * blend;
      proxToDist.push(new THREE.Vector3(c[0] + ox, c[1] + oy, c[2]));
    }

    const fullCurve = new THREE.CatmullRomCurve3(proxToDist);
    const maxU = Math.max(0.08, Math.min(1, 0.14 + guidewireProgress * 0.86));
    const subPts: THREE.Vector3[] = [];
    const steps = 30;
    for (let k = 0; k <= steps; k++) {
      subPts.push(fullCurve.getPoint((k / steps) * maxU));
    }
    const wireCurve = new THREE.CatmullRomCurve3(subPts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 36, 0.00125, 10, false), steelMat));

    // Laser-etched depth marker bands on the exposed proximal wire
    for (const frac of [0.04, 0.08, 0.12]) {
      if (frac < maxU) {
        const pt = fullCurve.getPoint(frac);
        const tan = fullCurve.getTangent(frac).normalize();
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.00145, 0.00145, 0.003, 10), carbonMat);
        band.position.copy(pt);
        band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        group.add(band);
      }
    }

    // Olive ball tip at distal end of guidewire (signature orthopaedic ball-tipped wire)
    const tipPt = wireCurve.getPoint(1);
    const ballTip = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 14, 14), goldMat);
    ballTip.position.copy(tipPt);
    group.add(ballTip);

    // Sculpted proximal T-chuck wire holder with collet nut
    const handlePt = wireCurve.getPoint(0);
    const collet = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0032, 0.014, 14), goldMat);
    collet.position.copy(handlePt).add(new THREE.Vector3(0, 0, -0.007));
    collet.rotation.x = Math.PI / 2;
    group.add(collet);
    const tBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.046, 16), gripMat);
    tBar.position.copy(handlePt);
    tBar.rotation.z = Math.PI / 2;
    group.add(tBar);

    // 3) STAGE 3: Medullary Isthmus Cortical Ring + Multi-Fluted Flexible Spiral Reamer
    if (stage === 'reaming') {
      if (isthmusPoint && isthmusRadiusM && !fluoroscopyMode) {
        const isthmusMat = new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0284c7',
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.72,
          roughness: 0.3,
          clippingPlanes: clipPlanes,
        });
        const isthmusRing = new THREE.Mesh(
          new THREE.TorusGeometry(isthmusRadiusM, 0.00075, 10, 32),
          isthmusMat,
        );
        isthmusRing.position.set(isthmusPoint[0], isthmusPoint[1], isthmusPoint[2]);
        group.add(isthmusRing);
      }

      if (reamingEnabled && reamerProgress > 0.01) {
        const reamU = Math.max(0.14, Math.min(0.95, 0.16 + reamerProgress * 0.78));
        const reamPts: THREE.Vector3[] = [];
        const rSteps = 24;
        for (let k = 0; k <= rSteps; k++) {
          reamPts.push(fullCurve.getPoint((k / rSteps) * reamU));
        }
        const reamCurve = new THREE.CatmullRomCurve3(reamPts);
        // Flexible metallic drive shaft + segmented coil ribs
        group.add(new THREE.Mesh(new THREE.TubeGeometry(reamCurve, 28, 0.0024, 12, false), gripMat));
        for (let c = 2; c < 14; c++) {
          const u = c / 15;
          const pt = reamCurve.getPoint(u);
          const tan = reamCurve.getTangent(u).normalize();
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.00255, 0.00035, 6, 12), steelMat);
          coil.position.copy(pt);
          coil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
          group.add(coil);
        }

        // Multi-fluted tapered spiral reamer cutting head sized accurately to `reamerDiameterMm`
        const headPt = reamCurve.getPoint(1);
        const headTan = reamCurve.getTangent(1).normalize();
        const headQuat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          headTan,
        );
        const headRadiusM = (reamerDiameterMm / 1000) * 0.5;

        const headGrp = new THREE.Group();
        headGrp.position.copy(headPt);
        headGrp.quaternion.copy(headQuat);

        // Central core body
        headGrp.add(
          new THREE.Mesh(new THREE.CylinderGeometry(headRadiusM * 0.68, headRadiusM * 0.74, 0.020, 14), goldMat),
        );
        // 6 angled radial spiral cutting flutes
        for (let f = 0; f < 6; f++) {
          const ang = (f / 6) * Math.PI * 2;
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(headRadiusM * 0.34, 0.022, headRadiusM * 0.52),
            steelMat,
          );
          blade.position.set(Math.cos(ang) * headRadiusM * 0.78, 0.001, Math.sin(ang) * headRadiusM * 0.78);
          blade.rotation.y = -ang;
          blade.rotation.z = 0.24;
          headGrp.add(blade);
        }
        // Tapered leading bullet cone
        const noseMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(headRadiusM * 0.30, headRadiusM * 0.82, 0.009, 14),
          goldMat,
        );
        noseMesh.position.y = 0.014;
        headGrp.add(noseMesh);

        group.add(headGrp);
      }
    }
  }

  // 4) STAGE 5: Mounted Carbon-Fiber Proximal Aiming Jig + Live Proximal Bolt Targeting Sleeves
  if (stage === 'locking') {
    const jig = buildSurgicalInstrumentGroup('inst-nail-jig', bone, clipPlanes);
    group.add(jig);

    if (proximalBoltTargets && proximalBoltTargets.length > 0 && !fluoroscopyMode) {
      const upY = new THREE.Vector3(0, 1, 0);
      for (const target of proximalBoltTargets) {
        const orig = new THREE.Vector3(target.origin[0], target.origin[1], target.origin[2]);
        const dir = new THREE.Vector3(target.direction[0], target.direction[1], target.direction[2]).normalize();
        const sleeveQuat = new THREE.Quaternion().setFromUnitVectors(upY, dir);

        // Cannulated targeting sleeve spanning from lateral/medial jig arm cleanly to near cortex
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.056, 14), steelMat);
        sleeve.position.copy(orig).addScaledVector(dir, -0.032);
        sleeve.quaternion.copy(sleeveQuat);
        group.add(sleeve);

        // Gold depth-stop locking collar on jig sleeve
        const stopCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0054, 0.0054, 0.011, 16), goldMat);
        stopCollar.position.copy(orig).addScaledVector(dir, -0.056);
        stopCollar.quaternion.copy(sleeveQuat);
        group.add(stopCollar);
      }
    }
  }

  return group;
}


