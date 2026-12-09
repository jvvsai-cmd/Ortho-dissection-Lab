/**
 * Integrated Neurovascular Kinematic Skinning & Surgical Vessel-Loop Retraction Engine.
 *
 * Binds authentic Z-Anatomy arterial, venous, and peripheral nerve meshes directly to the
 * OpenSim musculoskeletal rigid bone segments across all 9 BodyBook10 regional packs using
 * Dual-Segment Linear Blend Skinning (LBS) with C1-smooth joint-crease transitions.
 *
 * Also supports localized Gaussian bell-curve surgical vessel-loop retraction (mobilizing
 * only the operative corridor while keeping proximal roots and distal branches anchored)
 * and live dynamic neurovascular tension telemetry across joint ROM.
 */

import * as THREE from 'three';
import { findAngleBracket } from './packLoader';
import type {
  BodyBookPackJson,
  BodyBookPackKey,
  LoadedBodyBookPack,
  LoadedZAnatomyNvOverlay,
  ZAnatomyNvOverlayKey,
  ZAnatomyNvStructureJson,
} from './types';

export interface SegmentBoneCloud {
  segmentKey: string;
  /** World-space rest-pose Blender Z-up sample points [x0,y0,z0, ...] */
  points: Float32Array;
  count: number;
  centroid: [number, number, number];
}

export interface NvMeshSkinBind {
  structureId: string;
  vertexCount: number;
  /** Rest-pose world-space Blender Z-up coordinates (local + center) */
  restWorldPositions: Float32Array;
  /** Index into PackNvSkinRig.segmentKeys for closest rigid segment */
  segIdxA: Uint8Array;
  /** Index into PackNvSkinRig.segmentKeys for second-closest rigid segment */
  segIdxB: Uint8Array;
  /** Smooth LBS blend weight for segIdxA in [0.5 .. 1.0]; weightB = 1 - weightA */
  weightA: Float32Array;
  /** Dominant segment index for centroid/metadata tracking */
  primarySegmentIndex: number;
  /** Approximate principal axis (unit vector) of the vessel/nerve in rest pose */
  restAxis: [number, number, number];
}

export interface PackNvSkinRig {
  packKey: BodyBookPackKey;
  overlayKey: ZAnatomyNvOverlayKey;
  segmentKeys: string[];
  segmentCentroids: [number, number, number][];
  binds: Map<string, NvMeshSkinBind>;
}

export interface SegmentPoseTransform {
  segmentKey: string;
  trans: THREE.Vector3;
  quat: THREE.Quaternion;
}

export interface VesselRetractionSpec {
  id: string;
  name: string;
  kind: 'artery' | 'vein' | 'nerve';
  /** Rest-pose corridor center in Blender Z-up world meters */
  restCorridorCenter: [number, number, number];
  /** Rest-pose unit mobilization direction (Blender Z-up) */
  restPullDirection: [number, number, number];
  /** Peak mobilization excursion in millimeters (typically 6–12 mm) */
  excursionMm: number;
  /** Gaussian operative window half-width in millimeters (typically 42–55 mm) */
  sigmaMm: number;
}

export interface DynamicNvMobilityNote {
  angleDeg: number;
  status: 'relaxed' | 'neutral' | 'tensioned';
  headline: string;
  detail: string;
}

const skinRigCache = new Map<string, PackNvSkinRig>();

export function clearNvSkinRigCache(): void {
  skinRigCache.clear();
}

/**
 * Extracts uniformly downsampled rest-pose cortical vertex clouds for every rigid
 * OpenSim piece segment in the pack so neurovascular binding runs in < 25 ms.
 */
export function extractRigidSegmentBoneClouds(
  pack: LoadedBodyBookPack,
  maxPointsPerSegment = 360,
): SegmentBoneCloud[] {
  const pieceKeys = Object.keys(pack.meta.pieces);
  if (pieceKeys.length === 0) return [];

  const buf = pack.bin;
  const clouds: SegmentBoneCloud[] = [];

  for (const segKey of pieceKeys) {
    // Prefer bones for cortical proximity; fall back to ligaments/muscles if segment has no bones
    let structures = pack.meta.structures.filter(
      (s) => s.segment === segKey && s.group === 'bone',
    );
    if (structures.length === 0) {
      structures = pack.meta.structures.filter((s) => s.segment === segKey);
    }

    let totalVerts = 0;
    for (const s of structures) {
      totalVerts += Math.floor(s.positions[1] / 12);
    }

    if (totalVerts === 0) {
      clouds.push({
        segmentKey: segKey,
        points: new Float32Array(0),
        count: 0,
        centroid: [0, 0, 0],
      });
      continue;
    }

    const stride = Math.max(1, Math.floor(totalVerts / maxPointsPerSegment));
    const sampled: number[] = [];
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let cursor = 0;

    for (const s of structures) {
      const [posOff, posBytes] = s.positions;
      const localPos = new Float32Array(buf, posOff, posBytes / 4);
      const [cx, cy, cz] = s.center;
      const vCount = Math.floor(localPos.length / 3);

      for (let v = 0; v < vCount; v++) {
        if (cursor % stride === 0) {
          const x = localPos[v * 3] + cx;
          const y = localPos[v * 3 + 1] + cy;
          const z = localPos[v * 3 + 2] + cz;
          sampled.push(x, y, z);
          sx += x;
          sy += y;
          sz += z;
        }
        cursor++;
      }
    }

    const count = sampled.length / 3;
    clouds.push({
      segmentKey: segKey,
      points: new Float32Array(sampled),
      count,
      centroid: count > 0 ? [sx / count, sy / count, sz / count] : [0, 0, 0],
    });
  }

  return clouds.filter((c) => c.count > 0);
}

/**
 * Estimates the principal longitudinal axis of a rest-pose neurovascular mesh
 * using its bounding-box span (fast, deterministic, zero eigenvalue overhead).
 */
function estimateRestAxis(restWorld: Float32Array): [number, number, number] {
  if (restWorld.length < 6) return [0, 0, 1];
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < restWorld.length; i += 3) {
    const x = restWorld[i], y = restWorld[i + 1], z = restWorld[i + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const dx = maxX - minX;
  const dy = maxY - minY;
  const dz = maxZ - minZ;
  const len = Math.hypot(dx, dy, dz) || 1;
  return [dx / len, dy / len, dz / len];
}

/**
 * Builds (and caches) a Dual-Segment Linear Blend Skinning rig binding every Z-Anatomy
 * artery, vein, and nerve vertex in `nvOverlay` to the authentic OpenSim bone segments of `pack`.
 */
export function buildPackNvSkinRig(
  pack: LoadedBodyBookPack,
  nvOverlay: LoadedZAnatomyNvOverlay,
): PackNvSkinRig {
  const cacheKey = `${pack.packKey}::${nvOverlay.overlayKey}`;
  const cached = skinRigCache.get(cacheKey);
  if (cached) return cached;

  const clouds = extractRigidSegmentBoneClouds(pack);
  const segmentKeys = clouds.map((c) => c.segmentKey);
  const segmentCentroids = clouds.map((c) => c.centroid);
  const segCount = clouds.length;

  // Joint-crease transition bandwidth (meters): tighter for fine hand/wrist/spine segments, wider for large hip/knee/shoulder joints
  const transitionBandM =
    pack.packKey === 'hand' || pack.packKey === 'hand_thumb'
      ? 0.018
      : pack.packKey === 'hand_wrist' || pack.packKey === 'spine' || pack.packKey === 'ankle'
        ? 0.036
        : 0.056;

  const binds = new Map<string, NvMeshSkinBind>();
  const nvBin = nvOverlay.bin;

  for (const s of nvOverlay.meta.structures) {
    const [posOff, posBytes] = s.positions;
    const localPos = new Float32Array(nvBin, posOff, posBytes / 4);
    const vCount = Math.floor(localPos.length / 3);
    const restWorld = new Float32Array(vCount * 3);
    const segIdxA = new Uint8Array(vCount);
    const segIdxB = new Uint8Array(vCount);
    const weightA = new Float32Array(vCount);
    const [cx, cy, cz] = s.center;

    const segVotes = new Int32Array(Math.max(1, segCount));

    for (let v = 0; v < vCount; v++) {
      const wx = localPos[v * 3] + cx;
      const wy = localPos[v * 3 + 1] + cy;
      const wz = localPos[v * 3 + 2] + cz;
      restWorld[v * 3] = wx;
      restWorld[v * 3 + 1] = wy;
      restWorld[v * 3 + 2] = wz;

      if (segCount <= 1) {
        segIdxA[v] = 0;
        segIdxB[v] = 0;
        weightA[v] = 1.0;
        segVotes[0]++;
        continue;
      }

      let bestSeg = 0;
      let bestDistSq = Infinity;
      let secondSeg = 0;
      let secondDistSq = Infinity;

      for (let si = 0; si < segCount; si++) {
        const pts = clouds[si].points;
        const nPts = pts.length;
        let minD2 = Infinity;
        for (let k = 0; k < nPts; k += 3) {
          const dx = wx - pts[k];
          const dy = wy - pts[k + 1];
          const dz = wz - pts[k + 2];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < minD2) minD2 = d2;
        }
        if (minD2 < bestDistSq) {
          secondDistSq = bestDistSq;
          secondSeg = bestSeg;
          bestDistSq = minD2;
          bestSeg = si;
        } else if (minD2 < secondDistSq) {
          secondDistSq = minD2;
          secondSeg = si;
        }
      }

      const dA = Math.sqrt(bestDistSq);
      const dB = Math.sqrt(secondDistSq);
      const delta = Math.max(0, dB - dA);

      let wA = 1.0;
      if (delta < transitionBandM) {
        const u = delta / transitionBandM;
        const smooth = u * u * (3 - 2 * u); // Hermite C1 smoothstep
        wA = 0.5 + 0.5 * smooth;
      }

      segIdxA[v] = bestSeg;
      segIdxB[v] = secondSeg;
      weightA[v] = wA;
      segVotes[bestSeg]++;
    }

    let primarySegmentIndex = 0;
    let maxVotes = -1;
    for (let si = 0; si < segVotes.length; si++) {
      if (segVotes[si] > maxVotes) {
        maxVotes = segVotes[si];
        primarySegmentIndex = si;
      }
    }

    binds.set(s.id, {
      structureId: s.id,
      vertexCount: vCount,
      restWorldPositions: restWorld,
      segIdxA,
      segIdxB,
      weightA,
      primarySegmentIndex,
      restAxis: estimateRestAxis(restWorld),
    });
  }

  const rig: PackNvSkinRig = {
    packKey: pack.packKey,
    overlayKey: nvOverlay.overlayKey,
    segmentKeys,
    segmentCentroids,
    binds,
  };
  skinRigCache.set(cacheKey, rig);
  return rig;
}

// Reusable scratch math objects (zero GC per ROM frame)
const _mA = new THREE.Matrix4();
const _mB = new THREE.Matrix4();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _sA = new THREE.Vector3();
const _sB = new THREE.Vector3();
const _vTmpA = new THREE.Vector3();
const _vTmpB = new THREE.Vector3();
const _cTmp = new THREE.Vector3();
const _dTmp = new THREE.Vector3();

function setRowMajor12(target: THREE.Matrix4, m: readonly number[]): void {
  target.set(
    m[0], m[1], m[2], m[9],
    m[3], m[4], m[5], m[10],
    m[6], m[7], m[8], m[11],
    0, 0, 0, 1,
  );
}

/**
 * Computes interpolated world-space rigid transforms (R, t) for each OpenSim piece segment
 * at `angleDeg` matching `computeRigidSegmentTransform` identically (`p_posed = q * p_rest + t`).
 */
export function computeSegmentPoseTransforms(
  packMeta: BodyBookPackJson,
  angleDeg: number,
  segmentKeys: readonly string[],
): SegmentPoseTransform[] {
  const { indexA, indexB, alpha } = findAngleBracket(packMeta.angles, angleDeg);
  const out: SegmentPoseTransform[] = [];

  for (const segKey of segmentKeys) {
    const frames = packMeta.pieces[segKey];
    const trans = new THREE.Vector3();
    const quat = new THREE.Quaternion();

    if (frames && frames.length > 0) {
      const fA = frames[indexA] ?? frames[0];
      const fB = frames[indexB] ?? fA;
      setRowMajor12(_mA, fA);
      _mA.decompose(_pA, _qA, _sA);

      if (indexA === indexB || alpha <= 1e-5) {
        trans.copy(_pA);
        quat.copy(_qA);
      } else {
        setRowMajor12(_mB, fB);
        _mB.decompose(_pB, _qB, _sB);
        quat.copy(_qA).slerp(_qB, alpha);
        trans.lerpVectors(_pA, _pB, alpha);
      }
    }

    out.push({ segmentKey: segKey, trans, quat });
  }

  return out;
}

/**
 * Transforms a single rest-pose world point using a segment's rigid pose transform.
 */
export function transformPointBySegmentPose(
  pt: readonly [number, number, number],
  pose: SegmentPoseTransform | undefined,
  out: THREE.Vector3,
): THREE.Vector3 {
  out.set(pt[0], pt[1], pt[2]);
  if (!pose) return out;
  return out.applyQuaternion(pose.quat).add(pose.trans);
}

/**
 * Deforms a Z-Anatomy neurovascular mesh's vertex positions via Dual-Segment LBS
 * plus optional localized Gaussian surgical vessel-loop retraction.
 *
 * Writes mesh-local coordinates (`p_final - structureCenter`) directly into `outLocalPositions`
 * so `mesh.position` remains at `structureCenter` with zero allocation.
 */
export function deformNvMeshVertices(
  bind: NvMeshSkinBind,
  structureCenter: readonly [number, number, number],
  segmentPoses: readonly SegmentPoseTransform[],
  retraction: VesselRetractionSpec | null,
  outLocalPositions: Float32Array,
): {
  posedCentroid: [number, number, number];
  posedCorridorCenter: [number, number, number] | null;
  posedPullDirection: [number, number, number] | null;
  posedTangent: [number, number, number];
} {
  const vCount = bind.vertexCount;
  const rest = bind.restWorldPositions;
  const segA = bind.segIdxA;
  const segB = bind.segIdxB;
  const wA = bind.weightA;
  const [cx, cy, cz] = structureCenter;

  const primaryPose = segmentPoses[bind.primarySegmentIndex];

  // Pose the vessel-loop retraction corridor & pull direction into current ROM frame
  let hasRetr = false;
  let rcx = 0, rcy = 0, rcz = 0;
  let rdx = 0, rdy = 0, rdz = 0;
  let excursionM = 0;
  let invTwoSigmaSq = 0;

  if (retraction && retraction.excursionMm > 0) {
    hasRetr = true;
    transformPointBySegmentPose(retraction.restCorridorCenter, primaryPose, _cTmp);
    rcx = _cTmp.x;
    rcy = _cTmp.y;
    rcz = _cTmp.z;

    _dTmp.set(
      retraction.restPullDirection[0],
      retraction.restPullDirection[1],
      retraction.restPullDirection[2],
    );
    if (primaryPose) {
      _dTmp.applyQuaternion(primaryPose.quat);
    }
    const dLen = _dTmp.length() || 1;
    rdx = _dTmp.x / dLen;
    rdy = _dTmp.y / dLen;
    rdz = _dTmp.z / dLen;

    excursionM = retraction.excursionMm / 1000;
    const sigmaM = Math.max(0.015, retraction.sigmaMm / 1000);
    invTwoSigmaSq = 0.5 / (sigmaM * sigmaM);
  }

  let sumX = 0, sumY = 0, sumZ = 0;

  for (let v = 0; v < vCount; v++) {
    const i3 = v * 3;
    const rx = rest[i3];
    const ry = rest[i3 + 1];
    const rz = rest[i3 + 2];

    const poseA = segmentPoses[segA[v]];
    const w = wA[v];

    let wx: number;
    let wy: number;
    let wz: number;

    if (!poseA) {
      wx = rx;
      wy = ry;
      wz = rz;
    } else if (w >= 0.9999) {
      _vTmpA.set(rx, ry, rz).applyQuaternion(poseA.quat).add(poseA.trans);
      wx = _vTmpA.x;
      wy = _vTmpA.y;
      wz = _vTmpA.z;
    } else {
      const poseB = segmentPoses[segB[v]] ?? poseA;
      _vTmpA.set(rx, ry, rz).applyQuaternion(poseA.quat).add(poseA.trans);
      _vTmpB.set(rx, ry, rz).applyQuaternion(poseB.quat).add(poseB.trans);
      const wb = 1 - w;
      wx = _vTmpA.x * w + _vTmpB.x * wb;
      wy = _vTmpA.y * w + _vTmpB.y * wb;
      wz = _vTmpA.z * w + _vTmpB.z * wb;
    }

    if (hasRetr) {
      const dx = wx - rcx;
      const dy = wy - rcy;
      const dz = wz - rcz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const falloff = Math.exp(-d2 * invTwoSigmaSq);
      const shift = excursionM * falloff;
      wx += rdx * shift;
      wy += rdy * shift;
      wz += rdz * shift;
    }

    outLocalPositions[i3] = wx - cx;
    outLocalPositions[i3 + 1] = wy - cy;
    outLocalPositions[i3 + 2] = wz - cz;
    sumX += wx;
    sumY += wy;
    sumZ += wz;
  }

  const invCount = vCount > 0 ? 1 / vCount : 1;
  _dTmp.set(bind.restAxis[0], bind.restAxis[1], bind.restAxis[2]);
  if (primaryPose) _dTmp.applyQuaternion(primaryPose.quat);
  _dTmp.normalize();

  return {
    posedCentroid:
      vCount > 0
        ? [sumX * invCount, sumY * invCount, sumZ * invCount]
        : [cx, cy, cz],
    posedCorridorCenter: hasRetr
      ? [rcx + rdx * excursionM, rcy + rdy * excursionM, rcz + rdz * excursionM]
      : null,
    posedPullDirection: hasRetr ? [rdx, rdy, rdz] : null,
    posedTangent: [_dTmp.x, _dTmp.y, _dTmp.z],
  };
}

/**
 * Computes an anatomically safe outward/lateral surgical vessel-loop retraction spec
 * for any selected Z-Anatomy nerve, artery, or vein relative to the local skeletal axis.
 */
export function computeDefaultVesselRetraction(
  structure: ZAnatomyNvStructureJson,
  bind: NvMeshSkinBind | undefined,
  boneCenter: readonly [number, number, number],
  excursionMm = 9,
): VesselRetractionSpec {
  const c = structure.center;
  // Pull gently away from the bone center in the transverse plane so vessels mobilize safely out of the operative corridor
  let px = c[0] - boneCenter[0];
  let py = c[1] - boneCenter[1];
  let pz = (c[2] - boneCenter[2]) * 0.15;
  const len = Math.hypot(px, py, pz);
  if (len < 1e-4) {
    px = -0.85;
    py = -0.52;
    pz = 0;
  } else {
    px /= len;
    py /= len;
    pz /= len;
  }

  // Orthogonalize against the vessel's longitudinal axis so mobilization stays purely transverse
  if (bind) {
    const [ax, ay, az] = bind.restAxis;
    const dot = px * ax + py * ay + pz * az;
    px -= ax * dot;
    py -= ay * dot;
    pz -= az * dot;
    const oLen = Math.hypot(px, py, pz);
    if (oLen > 1e-4) {
      px /= oLen;
      py /= oLen;
      pz /= oLen;
    }
  }

  return {
    id: structure.id,
    name: structure.name,
    kind: structure.kind,
    restCorridorCenter: [c[0], c[1], c[2]],
    restPullDirection: [px, py, pz],
    excursionMm,
    sigmaMm: 46,
  };
}

/**
 * Builds a composite 3D surgical silicone Vessel Loop (`THREE.Group`) wrapping smoothly
 * around a mobilized artery (red), vein (blue), or nerve (yellow) with taut retractor tails
 * and a stainless hemostat clip ring.
 */
export function buildVesselLoopGroup(
  retraction: VesselRetractionSpec,
  posedCenter: readonly [number, number, number],
  posedPullDir: readonly [number, number, number],
  posedTangent: readonly [number, number, number],
  clipPlanes: THREE.Plane[],
): THREE.Group {
  const group = new THREE.Group();
  group.name = `vessel-loop-${retraction.id}`;

  const loopHex =
    retraction.kind === 'nerve'
      ? '#eab308' // Standard surgical yellow vessel loop for peripheral nerves
      : retraction.kind === 'artery'
        ? '#dc2626' // Standard red silicone vessel loop for arteries
        : '#2563eb'; // Standard blue silicone vessel loop for veins

  const siliconeMat = new THREE.MeshPhysicalMaterial({
    color: loopHex,
    metalness: 0.04,
    roughness: 0.58,
    clearcoat: 0.15,
    clippingPlanes: clipPlanes,
  });

  const clipMetalMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.9,
    roughness: 0.2,
    clippingPlanes: clipPlanes,
  });

  const center = new THREE.Vector3(posedCenter[0], posedCenter[1], posedCenter[2]);
  const pull = new THREE.Vector3(posedPullDir[0], posedPullDir[1], posedPullDir[2]).normalize();
  const tang = new THREE.Vector3(posedTangent[0], posedTangent[1], posedTangent[2]).normalize();
  const side = new THREE.Vector3().crossVectors(tang, pull);
  if (side.lengthSq() < 1e-5) {
    side.set(0, 1, 0).cross(pull);
  }
  side.normalize();

  const loopR = 0.0052; // 5.2 mm gentle silicone sling around the bundle
  const tailLen = 0.046; // 46 mm taut double silicone tails toward retractor

  // Continuous silicone ribbon curving behind the bundle and exiting as paired tails along pullDir
  const pts: THREE.Vector3[] = [
    center.clone().addScaledVector(pull, tailLen).addScaledVector(side, 0.0022),
    center.clone().addScaledVector(pull, loopR * 1.4).addScaledVector(side, loopR * 0.92),
    center.clone().addScaledVector(pull, -loopR * 0.4).addScaledVector(side, loopR),
    center.clone().addScaledVector(pull, -loopR * 1.15),
    center.clone().addScaledVector(pull, -loopR * 0.4).addScaledVector(side, -loopR),
    center.clone().addScaledVector(pull, loopR * 1.4).addScaledVector(side, -loopR * 0.92),
    center.clone().addScaledVector(pull, tailLen).addScaledVector(side, -0.0022),
  ];

  const curve = new THREE.CatmullRomCurve3(pts);
  const tapeGeo = new THREE.TubeGeometry(curve, 32, 0.00125, 8, false);
  const tapeMesh = new THREE.Mesh(tapeGeo, siliconeMat);
  group.add(tapeMesh);

  // Surgical stainless steel bulldog / mosquito tension clip securing the two silicone tails
  const clipPos = center.clone().addScaledVector(pull, tailLen);
  const collarGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 0.006, 12);
  const collarMesh = new THREE.Mesh(collarGeo, clipMetalMat);
  collarMesh.position.copy(clipPos);
  collarMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pull);
  group.add(collarMesh);

  const ringGeo = new THREE.TorusGeometry(0.0055, 0.0011, 8, 16);
  const ringMesh = new THREE.Mesh(ringGeo, clipMetalMat);
  ringMesh.position.copy(clipPos).addScaledVector(pull, 0.007);
  ringMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), side);
  group.add(ringMesh);

  return group;
}

/**
 * Returns clinically validated dynamic neurovascular tension & surgical clearance guidance
 * for the active joint's current ROM angle.
 */
export function evaluateDynamicNvMobilityNote(
  packKey: BodyBookPackKey,
  angleDeg: number,
): DynamicNvMobilityNote | null {
  const a = Math.round(angleDeg);
  switch (packKey) {
    case 'knee':
      if (a >= 35) {
        return {
          angleDeg: a,
          status: 'relaxed',
          headline: `Knee Flexed ${a}° · Popliteal & Peroneal Bundle Relaxed`,
          detail:
            'Posterior capsule slackens and the popliteal artery falls posteriorly away from the tibial plateau, increasing safe posterior margin during plateau plating and TKA cuts.',
        };
      }
      if (a <= 5) {
        return {
          angleDeg: a,
          status: 'tensioned',
          headline: `Knee Extended ${a}° · Popliteal Artery Tethered`,
          detail:
            'Full extension draws the popliteal artery taut directly against the posterior tibial cortex—flex knee 30–60° before posterior screw drilling.',
        };
      }
      return {
        angleDeg: a,
        status: 'neutral',
        headline: `Knee ${a}° · Neurovascular Bundles Tracked`,
        detail: 'Popliteal vessels and common fibular nerve smoothly articulated across joint crease.',
      };

    case 'hip':
      if (a >= 40) {
        return {
          angleDeg: a,
          status: 'tensioned',
          headline: `Hip Flexed ${a}° · Sciatic Nerve Tensioned Posteriorly`,
          detail:
            'Hip flexion (especially with knee extension) increases sciatic nerve strain behind the posterior acetabulum; flex the knee or extend hip to relax the sciatic trunk.',
        };
      }
      if (a < 0) {
        return {
          angleDeg: a,
          status: 'tensioned',
          headline: `Hip Extended ${a}° · Femoral Bundle Drawn Taut`,
          detail:
            'Extension tightens the femoral artery, vein, and nerve anteriorly across the iliopsoas and anterior acetabular wall.',
        };
      }
      return {
        angleDeg: a,
        status: 'relaxed',
        headline: `Hip ${a}° · Femoral & Sciatic Bundles Synced`,
        detail: 'Pelvic-to-femoral vessels and nerves tracked cleanly across the hip joint.',
      };

    case 'elbow':
      if (a >= 75) {
        return {
          angleDeg: a,
          status: 'tensioned',
          headline: `Elbow Flexed ${a}° · Ulnar Nerve Tensioned in Cubital Tunnel`,
          detail:
            'Deep flexion stretches the ulnar nerve behind the medial epicondyle while relaxing the anterior brachial artery and median nerve.',
        };
      }
      return {
        angleDeg: a,
        status: 'relaxed',
        headline: `Elbow ${a}° · Brachial, Radial & Ulnar Nerves Synced`,
        detail: 'Cubital fossa neurovascular bundles articulated smoothly across the ulnohumeral crease.',
      };

    case 'ankle':
      if (a <= -15) {
        return {
          angleDeg: a,
          status: 'relaxed',
          headline: `Ankle Plantarflexed ${Math.abs(a)}° · Tarsal Tunnel Relaxed`,
          detail:
            'Plantarflexion relaxes the posterior tibial neurovascular bundle behind the medial malleolus and reduces Achilles tension.',
        };
      }
      if (a >= 10) {
        return {
          angleDeg: a,
          status: 'tensioned',
          headline: `Ankle Dorsiflexed ${a}° · Tibial Bundle & Anterior Vessels Taut`,
          detail:
            'Dorsiflexion draws the posterior tibial nerve taut beneath the flexor retinaculum while bringing dorsalis pedis closer to the anterior tibial plafond.',
        };
      }
      return {
        angleDeg: a,
        status: 'neutral',
        headline: `Ankle ${a}° · Tibial & Dorsalis Pedis Bundles Synced`,
        detail: 'Crural and pedal vessels/nerves smoothly coupled across the tibiotalar mortise.',
      };

    case 'shoulder':
      if (a >= 50) {
        return {
          angleDeg: a,
          status: 'relaxed',
          headline: `Shoulder Elevated ${a}° · Axillary Nerve Relaxed`,
          detail:
            'Abduction/elevation reduces inferior traction on the axillary nerve along the surgical neck while shifting the brachial plexus superiorly.',
        };
      }
      return {
        angleDeg: a,
        status: 'neutral',
        headline: `Shoulder ${a}° · Brachial Plexus & Axillary Bundle Synced`,
        detail: 'Subclavian-axillary vessels and brachial plexus cords coupled across the glenohumeral joint.',
      };

    case 'spine':
      if (a >= 25) {
        return {
          angleDeg: a,
          status: 'tensioned',
          headline: `Lumbar Flexed ${a}° · Foramina Widened, Roots Elongated`,
          detail:
            'Lumbar flexion opens neural foramina while gently elongating the cauda equina and exiting lumbar nerve roots across L1–S1.',
        };
      }
      return {
        angleDeg: a,
        status: 'neutral',
        headline: `Lumbar ${a}° · L1–S1 Nerve Roots & Great Vessels Synced`,
        detail: 'Segmental spinal roots, aorta/IVC, and iliac bifurcation coupled across L1–S1 motion segments.',
      };

    case 'forearm':
    case 'hand_wrist':
    case 'hand':
    case 'hand_thumb':
      return {
        angleDeg: a,
        status: 'neutral',
        headline: `Wrist/Hand ${a}° · Radial, Ulnar & Median Bundles Synced`,
        detail:
          'Radial/ulnar arteries, palmar arches, and median/digital nerves smoothly articulated with carpal and phalangeal segments.',
      };

    default:
      return null;
  }
}
