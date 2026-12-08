/**
 * Real-Time Orthopaedic Screw Trajectory, Bone Penetration, Joint Breach,
 * Neurovascular Clearance & Hardware Collision Engine (Phase 4).
 *
 * Pure geometric engine operating directly on authentic Z-Anatomy bone triangle meshes
 * (`Tibia`, `Fibula`, `Talus`) and neurovascular binary geometry (`zanatomy-nv/ankle`).
 * 100% deterministic and unit-testable in headless Node (`node:test`).
 */

import type { LoadedZAnatomyNvOverlay } from './types';
import {
  applyPolyaxialOffsets,
  raycastBoneTriangles,
  solveImplantPlacement,
} from './implantGeometry';
import type {
  BoneGeometryData,
  SolvedImplantPlacement,
  Vec3Tuple,
} from './implantGeometry';
import { getImplantDefinitionById } from './implantCatalog';
import type { PlacedImplantInstance } from './implantCatalog';

export type ScrewSafetyStatus =
  | 'safe'
  | 'unicortical'
  | 'overpenetrated'
  | 'joint_breach'
  | 'nv_risk'
  | 'hardware_collision';

export interface NeurovascularSpatialSample {
  id: string;
  label: string;
  kind: 'nerve' | 'artery' | 'vein';
  /** Subsampled world-space (Blender Z-up) points along the nerve/vessel mesh */
  points: Float32Array;
  boundsMin: Vec3Tuple;
  boundsMax: Vec3Tuple;
}

export interface ScrewSafetyReport {
  instanceId: string;
  holeId: string;
  label: string;
  origin: Vec3Tuple;
  direction: Vec3Tuple;
  tipPoint: Vec3Tuple;
  lengthMm: number;
  diameterMm: number;
  /** Near cortex hit point (if screw intersects target bone) */
  nearCortexPoint: Vec3Tuple | null;
  /** Far cortex exit point (if ray traverses far cortex) */
  farCortexPoint: Vec3Tuple | null;
  /** Effective bone purchase depth inside target bone (mm) */
  bicorticalPurchaseMm: number;
  /** Positive mm protruding past far cortex (0 if short/flush) */
  protrusionMm: number;
  /** Minimum clearance from screw shaft/tip to adjacent joint surface (Talus / plafond) in mm */
  jointMarginMm: number | null;
  /** True if screw penetrates joint cartilage / talar dome or drops below plafond margin */
  jointBreach: boolean;
  /** Nearest critical neurovascular structure name & clearance in mm */
  nearestNvName: string | null;
  nearestNvClearanceMm: number | null;
  nearestNvPoint: Vec3Tuple | null;
  /** Colliding screw or nail label if hardware-to-hardware interference occurs */
  collidingWithLabel: string | null;
  collisionPoint: Vec3Tuple | null;
  status: ScrewSafetyStatus;
  statusLabel: string;
  detailMessage: string;
}

export interface ConstructSafetySummary {
  reports: ScrewSafetyReport[];
  totalActiveScrews: number;
  safeCount: number;
  warningCount: number;
  criticalCount: number;
  overallStatus: 'safe' | 'warning' | 'critical';
}

const CRITICAL_NV_FILTER =
  /anterior tibial artery|deep fibular nerve|posterior tibial artery|tibial nerve|saphenous nerve|superficial fibular nerve|fibular artery|sural nerve|dorsalis pedis/i;

/**
 * Extracts lightweight spatial point samples (with tight AABBs) from the real Z-Anatomy
 * neurovascular overlay binary buffer for < 2 ms segment-to-vessel clearance checks.
 */
export function buildNeurovascularSpatialIndex(
  nvOverlay: LoadedZAnatomyNvOverlay | null,
): NeurovascularSpatialSample[] {
  if (!nvOverlay) return [];
  const { meta, bin } = nvOverlay;
  const samples: NeurovascularSpatialSample[] = [];

  for (const s of meta.structures) {
    const rawLabel =
      (s as { name?: string; label?: string }).name ??
      (s as { label?: string }).label ??
      s.id.replace(/^zanv:[^:]+:/, '').replace(/\s*\([^)]+\)\s*$/, '');
    if (!CRITICAL_NV_FILTER.test(rawLabel) && !CRITICAL_NV_FILTER.test(s.id)) continue;
    const [posOff, posBytes] = s.positions;
    if (posOff < 0 || posBytes <= 0 || posOff + posBytes > bin.byteLength) continue;
    const localPos = new Float32Array(bin, posOff, posBytes / 4);
    const vertCount = Math.floor(localPos.length / 3);
    if (vertCount === 0) continue;

    // Uniformly subsample up to 140 representative points per nerve/artery
    const stride = Math.max(1, Math.floor(vertCount / 140));
    const sampledCount = Math.ceil(vertCount / stride);
    const points = new Float32Array(sampledCount * 3);
    const [cx, cy, cz] = s.center;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    let out = 0;
    for (let v = 0; v < vertCount; v += stride) {
      const x = localPos[v * 3] + cx;
      const y = localPos[v * 3 + 1] + cy;
      const z = localPos[v * 3 + 2] + cz;
      points[out++] = x;
      points[out++] = y;
      points[out++] = z;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }

    samples.push({
      id: s.id,
      label: rawLabel,
      kind: s.kind,
      points: points.subarray(0, out),
      boundsMin: [minX, minY, minZ],
      boundsMax: [maxX, maxY, maxZ],
    });
  }

  return samples;
}

/**
 * Closest distance between a 3D point P and a line segment AB.
 */
function pointToSegmentDistanceSq(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): number {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  const t = abLenSq > 1e-12 ? Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / abLenSq)) : 0;
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const cz = az + abz * t;
  const dx = px - cx, dy = py - cy, dz = pz - cz;
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Closest distance and midpoint between two 3D line segments (A1-B1 and A2-B2).
 */
export function segmentToSegmentDistance(
  a1: readonly [number, number, number],
  b1: readonly [number, number, number],
  a2: readonly [number, number, number],
  b2: readonly [number, number, number],
): { distance: number; midpoint: Vec3Tuple } {
  const ux = b1[0] - a1[0], uy = b1[1] - a1[1], uz = b1[2] - a1[2];
  const vx = b2[0] - a2[0], vy = b2[1] - a2[1], vz = b2[2] - a2[2];
  const wx = a1[0] - a2[0], wy = a1[1] - a2[1], wz = a1[2] - a2[2];

  const a = ux * ux + uy * uy + uz * uz;
  const b = ux * vx + uy * vy + uz * vz;
  const c = vx * vx + vy * vy + vz * vz;
  const d = ux * wx + uy * wy + uz * wz;
  const e = vx * wx + vy * wy + vz * wz;
  const D = a * c - b * b;

  let sN = 0, sD = D;
  let tN = 0, tD = D;
  const EPS = 1e-10;

  if (D < EPS) {
    sN = 0; sD = 1;
    tN = e; tD = c;
  } else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) {
      sN = 0; tN = e; tD = c;
    } else if (sN > sD) {
      sN = sD; tN = e + b; tD = c;
    }
  }

  if (tN < 0) {
    tN = 0;
    if (-d < 0) sN = 0;
    else if (-d > a) sN = sD;
    else { sN = -d; sD = a; }
  } else if (tN > tD) {
    tN = tD;
    if (-d + b < 0) sN = 0;
    else if (-d + b > a) sN = sD;
    else { sN = -d + b; sD = a; }
  }

  const sc = Math.abs(sN) < EPS ? 0 : sN / sD;
  const tc = Math.abs(tN) < EPS ? 0 : tN / tD;

  const p1x = a1[0] + sc * ux, p1y = a1[1] + sc * uy, p1z = a1[2] + sc * uz;
  const p2x = a2[0] + tc * vx, p2y = a2[1] + tc * vy, p2z = a2[2] + tc * vz;
  const dx = p1x - p2x, dy = p1y - p2y, dz = p1z - p2z;

  return {
    distance: Math.hypot(dx, dy, dz),
    midpoint: [(p1x + p2x) * 0.5, (p1y + p2y) * 0.5, (p1z + p2z) * 0.5],
  };
}

interface ActiveSegmentRecord {
  key: string;
  instanceId: string;
  holeId: string;
  label: string;
  a: Vec3Tuple;
  b: Vec3Tuple;
  radiusM: number;
  ignoreSameImplantNail?: boolean;
}

/**
 * Evaluates full trajectory, cortical purchase, far-cortex protrusion, joint-space breach,
 * neurovascular proximity, and hardware-to-hardware collision across every active screw, bolt,
 * and K-wire in the current orthopaedic construct.
 */
export function evaluateConstructSafety(params: {
  implants: readonly PlacedImplantInstance[];
  bonesById: ReadonlyMap<string, BoneGeometryData>;
  jointBone?: BoneGeometryData | null; // e.g., Talus for tibiotalar articular breach check
  nvSamples?: readonly NeurovascularSpatialSample[];
  solvedPlacements?: ReadonlyMap<string, SolvedImplantPlacement>;
}): ConstructSafetySummary {
  const { implants, bonesById, jointBone = null, nvSamples = [], solvedPlacements } = params;

  const reports: ScrewSafetyReport[] = [];
  const activeSegments: ActiveSegmentRecord[] = [];
  const nailShaftSegments: { instanceId: string; label: string; a: Vec3Tuple; b: Vec3Tuple; radiusM: number }[] = [];

  // Pass 1: Solve placements and collect all screw/bolt segments + IM nail shaft segments
  for (const inst of implants) {
    if (!inst.visible) continue;
    const def = getImplantDefinitionById(inst.definitionId);
    if (!def) continue;
    const bone = bonesById.get(def.targetBoneId);
    if (!bone) continue;

    const solved = solvedPlacements?.get(inst.instanceId) ?? solveImplantPlacement(bone, inst, def);

    if (def.family === 'im_nail' && solved.spinePoints.length >= 2) {
      const nailR = ((solved.variant.diameterMm ?? 10) / 1000) * 0.5;
      for (let i = 0; i < solved.spinePoints.length - 1; i++) {
        nailShaftSegments.push({
          instanceId: inst.instanceId,
          label: def.shortName,
          a: solved.spinePoints[i],
          b: solved.spinePoints[i + 1],
          radiusM: nailR,
        });
      }
    }

    const holeMap = new Map(solved.holes.map((h) => [h.holeId, h]));

    for (const screw of inst.screws) {
      if (!screw.enabled) continue;
      const hole = holeMap.get(screw.holeId);
      if (!hole) continue;

      const dir = applyPolyaxialOffsets(hole.direction, screw.pitchDeg, screw.yawDeg);
      const lengthM = screw.lengthMm / 1000;
      const tipPoint: Vec3Tuple = [
        hole.origin[0] + dir[0] * lengthM,
        hole.origin[1] + dir[1] * lengthM,
        hole.origin[2] + dir[2] * lengthM,
      ];

      // Raycast against target bone starting 6mm behind screw head to capture both near & far cortex cleanly
      const probeBackM = 0.006;
      const probeOrigin: Vec3Tuple = [
        hole.origin[0] - dir[0] * probeBackM,
        hole.origin[1] - dir[1] * probeBackM,
        hole.origin[2] - dir[2] * probeBackM,
      ];
      const boneHits = raycastBoneTriangles(bone, probeOrigin, dir, lengthM + 0.045);

      let nearCortexDist: number | null = null;
      let farCortexDist: number | null = null;
      let nearCortexPoint: Vec3Tuple | null = null;
      let farCortexPoint: Vec3Tuple | null = null;

      if (boneHits.length >= 1) {
        nearCortexDist = Math.max(0, boneHits[0].distance - probeBackM);
        nearCortexPoint = boneHits[0].point;
      }
      if (boneHits.length >= 2) {
        // Choose the farthest cortex exit along the ray (for hollow/thick metaphyses)
        const exitHit = boneHits[boneHits.length - 1];
        farCortexDist = Math.max(0, exitHit.distance - probeBackM);
        farCortexPoint = exitHit.point;
      }

      let bicorticalPurchaseMm = 0;
      let protrusionMm = 0;
      if (nearCortexDist !== null && farCortexDist !== null) {
        const boneWidthM = Math.max(0, farCortexDist - nearCortexDist);
        bicorticalPurchaseMm = Math.max(0, Math.min(lengthM - nearCortexDist, boneWidthM)) * 1000;
        protrusionMm = Math.max(0, lengthM - farCortexDist) * 1000;
      } else if (nearCortexDist !== null) {
        bicorticalPurchaseMm = Math.max(0, lengthM - nearCortexDist) * 1000;
      }

      // Check intra-articular tibiotalar joint breach against Talus mesh + subchondral plafond line
      let jointBreach = false;
      let jointMarginMm: number | null = null;
      if (jointBone && def.targetBoneId === 'Tibia') {
        const jointHits = raycastBoneTriangles(jointBone, hole.origin, dir, lengthM + 0.002);
        if (jointHits.length > 0 && jointHits[0].distance <= lengthM + 0.0005) {
          jointBreach = true;
          jointMarginMm = 0;
        } else {
          // Compute minimum vertical/3D margin from screw shaft to talar dome top Z
          const talusDomeZ = jointBone.boundsMax[2];
          const minScrewZ = Math.min(hole.origin[2], tipPoint[2]);
          const marginMm = (minScrewZ - talusDomeZ) * 1000;
          jointMarginMm = Number(marginMm.toFixed(1));
          // Also check if tip sits inside Talus AABB
          const tipInsideTalusBox =
            tipPoint[0] >= jointBone.boundsMin[0] &&
            tipPoint[0] <= jointBone.boundsMax[0] &&
            tipPoint[1] >= jointBone.boundsMin[1] &&
            tipPoint[1] <= jointBone.boundsMax[1] &&
            tipPoint[2] <= talusDomeZ + 0.0012;
          if (tipInsideTalusBox || marginMm < 0.8) {
            jointBreach = true;
          }
        }
      }

      // Check real neurovascular clearance against Z-Anatomy nerves & vessels
      let nearestNvName: string | null = null;
      let nearestNvClearanceMm: number | null = null;
      let nearestNvPoint: Vec3Tuple | null = null;
      let bestNvDistSq = Infinity;

      const segMinX = Math.min(hole.origin[0], tipPoint[0]) - 0.018;
      const segMaxX = Math.max(hole.origin[0], tipPoint[0]) + 0.018;
      const segMinY = Math.min(hole.origin[1], tipPoint[1]) - 0.018;
      const segMaxY = Math.max(hole.origin[1], tipPoint[1]) + 0.018;
      const segMinZ = Math.min(hole.origin[2], tipPoint[2]) - 0.018;
      const segMaxZ = Math.max(hole.origin[2], tipPoint[2]) + 0.018;

      for (const nv of nvSamples) {
        if (
          nv.boundsMax[0] < segMinX || nv.boundsMin[0] > segMaxX ||
          nv.boundsMax[1] < segMinY || nv.boundsMin[1] > segMaxY ||
          nv.boundsMax[2] < segMinZ || nv.boundsMin[2] > segMaxZ
        ) {
          continue;
        }
        const pts = nv.points;
        for (let i = 0; i < pts.length; i += 3) {
          const dSq = pointToSegmentDistanceSq(
            pts[i], pts[i + 1], pts[i + 2],
            hole.origin[0], hole.origin[1], hole.origin[2],
            tipPoint[0], tipPoint[1], tipPoint[2],
          );
          if (dSq < bestNvDistSq) {
            bestNvDistSq = dSq;
            nearestNvName = nv.label;
            nearestNvPoint = [pts[i], pts[i + 1], pts[i + 2]];
          }
        }
      }

      if (bestNvDistSq < Infinity) {
        // Subtract screw radius so clearance is surface-to-vessel
        const clearanceM = Math.max(0, Math.sqrt(bestNvDistSq) - (screw.diameterMm / 1000) * 0.5);
        nearestNvClearanceMm = Number((clearanceM * 1000).toFixed(1));
      }

      const report: ScrewSafetyReport = {
        instanceId: inst.instanceId,
        holeId: screw.holeId,
        label: screw.label,
        origin: hole.origin,
        direction: dir,
        tipPoint,
        lengthMm: screw.lengthMm,
        diameterMm: screw.diameterMm,
        nearCortexPoint,
        farCortexPoint,
        bicorticalPurchaseMm: Number(bicorticalPurchaseMm.toFixed(1)),
        protrusionMm: Number(protrusionMm.toFixed(1)),
        jointMarginMm,
        jointBreach,
        nearestNvName,
        nearestNvClearanceMm,
        nearestNvPoint,
        collidingWithLabel: null,
        collisionPoint: null,
        status: 'safe',
        statusLabel: 'Bicortical OK',
        detailMessage: `Bicortical purchase ${bicorticalPurchaseMm.toFixed(1)} mm`,
      };

      reports.push(report);
      activeSegments.push({
        key: `${inst.instanceId}:${screw.holeId}`,
        instanceId: inst.instanceId,
        holeId: screw.holeId,
        label: screw.label,
        a: hole.origin,
        b: tipPoint,
        radiusM: (screw.diameterMm / 1000) * 0.5,
        ignoreSameImplantNail: def.family === 'im_nail',
      });
    }
  }

  // Pass 2: Hardware-to-hardware collision detection (screw-vs-screw & screw-vs-IM nail)
  for (let i = 0; i < reports.length; i++) {
    const segA = activeSegments[i];
    const repA = reports[i];

    // Check against all other active screws
    for (let j = i + 1; j < reports.length; j++) {
      const segB = activeSegments[j];
      const { distance, midpoint } = segmentToSegmentDistance(segA.a, segA.b, segB.a, segB.b);
      const minAllowed = segA.radiusM + segB.radiusM + 0.0004;
      if (distance < minAllowed) {
        if (!repA.collidingWithLabel) {
          repA.collidingWithLabel = segB.label;
          repA.collisionPoint = midpoint;
        }
        if (!reports[j].collidingWithLabel) {
          reports[j].collidingWithLabel = segA.label;
          reports[j].collisionPoint = midpoint;
        }
      }
    }

    // Check against IM nails belonging to OTHER implants (e.g., plate screw hitting IM nail)
    if (!segA.ignoreSameImplantNail) {
      for (const nailSeg of nailShaftSegments) {
        if (nailSeg.instanceId === segA.instanceId) continue;
        const { distance, midpoint } = segmentToSegmentDistance(segA.a, segA.b, nailSeg.a, nailSeg.b);
        if (distance < segA.radiusM + nailSeg.radiusM + 0.0004) {
          repA.collidingWithLabel = nailSeg.label;
          repA.collisionPoint = midpoint;
          break;
        }
      }
    }
  }

  // Pass 3: Classify severity cleanly (prioritizing Joint Breach > Hardware Collision > NV Risk > Over-Penetration > Unicortical > Safe)
  let safeCount = 0;
  let warningCount = 0;
  let criticalCount = 0;

  for (const r of reports) {
    const isKWire = r.diameterMm <= 2.1;
    if (r.jointBreach) {
      r.status = 'joint_breach';
      r.statusLabel = 'Joint Breach';
      r.detailMessage = 'Intra-articular tibiotalar joint penetration — shorten or angle proximally';
      criticalCount++;
    } else if (r.collidingWithLabel) {
      r.status = 'hardware_collision';
      r.statusLabel = 'Hardware Collision';
      r.detailMessage = `Interferes with ${r.collidingWithLabel} — adjust trajectory cone`;
      criticalCount++;
    } else if (r.protrusionMm > 4.5 && !isKWire) {
      r.status = 'overpenetrated';
      r.statusLabel = `Over +${r.protrusionMm.toFixed(1)} mm`;
      r.detailMessage =
        r.nearestNvName && r.nearestNvClearanceMm !== null && r.nearestNvClearanceMm < 6
          ? `Protrudes ${r.protrusionMm.toFixed(1)} mm past far cortex near ${r.nearestNvName}`
          : `Protrudes ${r.protrusionMm.toFixed(1)} mm past far cortex — risk of soft-tissue irritation`;
      if (r.protrusionMm > 8.0) criticalCount++;
      else warningCount++;
    } else if (r.nearestNvClearanceMm !== null && r.nearestNvClearanceMm < 3.5 && r.protrusionMm > 1.5 && !isKWire) {
      r.status = 'nv_risk';
      r.statusLabel = 'NV Risk';
      r.detailMessage = `Within ${r.nearestNvClearanceMm.toFixed(1)} mm of ${r.nearestNvName}`;
      criticalCount++;
    } else if (
      !isKWire &&
      r.farCortexPoint &&
      r.protrusionMm === 0 &&
      Math.hypot(
        r.farCortexPoint[0] - r.tipPoint[0],
        r.farCortexPoint[1] - r.tipPoint[1],
        r.farCortexPoint[2] - r.tipPoint[2],
      ) *
        1000 >
        7.5
    ) {
      r.status = 'unicortical';
      r.statusLabel = 'Short / Unicortical';
      r.detailMessage = `Unicortical purchase (${r.bicorticalPurchaseMm.toFixed(1)} mm) — far cortex not engaged`;
      warningCount++;
    } else {
      r.status = 'safe';
      r.statusLabel = isKWire ? 'K-Wire Seated' : 'Bicortical OK';
      r.detailMessage =
        r.protrusionMm > 0
          ? `Purchase ${r.bicorticalPurchaseMm.toFixed(1)} mm · +${r.protrusionMm.toFixed(1)} mm exit`
          : `Purchase ${r.bicorticalPurchaseMm.toFixed(1)} mm · safe margin`;
      safeCount++;
    }
  }

  const overallStatus =
    criticalCount > 0 ? 'critical' : warningCount > 0 ? 'warning' : 'safe';

  return {
    reports,
    totalActiveScrews: reports.length,
    safeCount,
    warningCount,
    criticalCount,
    overallStatus,
  };
}
