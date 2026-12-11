/**
 * Real-Time Orthopaedic Screw Trajectory, Bone Penetration, Joint Breach,
 * Neurovascular Clearance & Hardware Collision Engine (Phase 4).
 *
 * Pure geometric engine operating directly on authentic Z-Anatomy bone triangle meshes
 * (`Tibia`, `Fibula`, `Talus`) and neurovascular binary geometry (`zanatomy-nv/ankle`).
 * 100% deterministic and unit-testable in headless Node (`node:test`).
 */

import { getBoneVolume } from './boneVolume';
import { computeVertebraLandmarks } from './anatomicalLandmarks';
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
  /** Minimum clearance from screw shaft/tip to adjacent joint surface in mm */
  jointMarginMm: number | null;
  /** True if screw penetrates adjacent joint cartilage / articular bone */
  jointBreach: boolean;
  /** Name of the breached adjacent articular bone, if any */
  breachedJointBoneName?: string | null;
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

export interface ImplantFitAudit {
  instanceId: string;
  definitionId: string;
  shortName: string;
  targetBoneId: string;
  /** Mean undersurface plate-to-cortex lift-off gap in mm (0 for medullary implants) */
  meanLiftOffMm: number;
  /** Percentage of sampled implant spine points within 2.8 mm of native cortex */
  cortexContactPct: number;
  /** Angular deviation from nominal anatomical long axis in degrees */
  axisAlignmentDeg: number;
  /** Baumgaertner Tip-Apex Distance (mm) for proximal femoral hip fixation constructs */
  tipApexDistanceMm: number | null;
  orientationStatus: 'aligned' | 'warning' | 'malrotated';
  fitStatus: 'flush' | 'elevated' | 'detached';
  fitMessage: string;
}

export type FixationPrinciple =
  | 'none'
  | 'absolute_stability'
  | 'relative_stability'
  | 'load_sharing'
  | 'arthroplasty';

export interface ConstructBiomechanicsMetrics {
  fixationPrinciple: FixationPrinciple;
  principleLabel: string;
  /** Axial span (mm) across active fixation points (working length / load transfer span) */
  workingLengthMm: number;
  /** Active screws divided by total available plate/nail holes */
  screwDensityRatio: number;
  /** Total cortical purchase count (2 per bicortical screw, 1 per unicortical/subchondral lock) */
  effectiveCortices: number;
  /** Overall AO construct biomechanics stability rating */
  stabilityGrade: 'optimal' | 'adequate' | 'suboptimal';
  /** Short clinical headline summarizing construct biomechanics */
  headline: string;
  /** Actionable biomechanics notes (lift-off bending moment, TAD, working length, joint clearance) */
  recommendations: string[];
}

export interface ConstructSafetySummary {
  reports: ScrewSafetyReport[];
  fitAudits: ImplantFitAudit[];
  biomechanics: ConstructBiomechanicsMetrics;
  totalActiveScrews: number;
  safeCount: number;
  warningCount: number;
  criticalCount: number;
  overallStatus: 'safe' | 'warning' | 'critical';
}

const REGION_ARTICULAR_NEIGHBORS: Record<string, readonly string[]> = {
  Humerus: ['Scapula', 'Ulna', 'Radius'],
  Clavicle: ['Scapula', 'Manubrium of sternum'],
  Ulna: ['Humerus', 'Radius'],
  Radius: ['Humerus', 'Scaphoid bone', 'Lunate bone'],
  'Scaphoid bone': ['Radius', 'Lunate bone', 'Capitate bone'],
  'First metacarpal bone': ['Trapezium bone'],
  'Fifth metacarpal bone': ['Hamate bone', 'Proximal phalanx of fifth finger of hand'],
  Femur: ['Hip bone', 'Tibia', 'Patella'],
  'Hip bone': ['Femur'],
  Patella: ['Femur'],
  Tibia: ['Talus', 'Femur'],
  Fibula: ['Talus', 'Tibia'],
  Talus: ['Tibia', 'Calcaneus', 'Navicular bone'],
  Calcaneus: ['Talus', 'Cuboid bone'],
};

const CRITICAL_NV_FILTER =
  /anterior tibial artery|deep fibular nerve|posterior tibial artery|tibial nerve|saphenous nerve|superficial fibular nerve|fibular artery|sural nerve|dorsalis pedis|femoral artery|femoral vein|femoral nerve|profunda femoris|sciatic nerve|obturator|gluteal|popliteal|common fibular|peroneal|plantar|brachial|radial|ulnar|median|axillary|subclavian|aorta|iliac|vena cava|spinal/i;

/**
 * Extracts lightweight spatial point samples (with tight AABBs) from the real Z-Anatomy
 * neurovascular overlay binary buffer for < 2 ms segment-to-vessel clearance checks.
 * Accepts optional `deformedNvWorldPoints` (world Blender Z-up coordinates) so live ROM
 * articulation and surgical vessel-loop retraction dynamically update screw clearances.
 */
export function buildNeurovascularSpatialIndex(
  nvOverlay: LoadedZAnatomyNvOverlay | null,
  deformedNvWorldPoints?: ReadonlyMap<string, Float32Array>,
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

    const liveWorld = deformedNvWorldPoints?.get(s.id);
    let sourcePos: Float32Array;
    let isWorldCoords = false;

    if (liveWorld && liveWorld.length >= 3) {
      sourcePos = liveWorld;
      isWorldCoords = true;
    } else {
      const [posOff, posBytes] = s.positions;
      if (posOff < 0 || posBytes <= 0 || posOff + posBytes > bin.byteLength) continue;
      sourcePos = new Float32Array(bin, posOff, posBytes / 4);
    }

    const vertCount = Math.floor(sourcePos.length / 3);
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
      const x = isWorldCoords ? sourcePos[v * 3] : sourcePos[v * 3] + cx;
      const y = isWorldCoords ? sourcePos[v * 3 + 1] : sourcePos[v * 3 + 1] + cy;
      const z = isWorldCoords ? sourcePos[v * 3 + 2] : sourcePos[v * 3 + 2] + cz;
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
 * Evaluates implant-to-bone fit, undersurface lift-off gap, angular orientation, and hip TAD.
 */
function evaluateImplantFit(
  inst: PlacedImplantInstance,
  bone: BoneGeometryData,
  solved: SolvedImplantPlacement,
  activeReportsForImplant: readonly ScrewSafetyReport[],
): ImplantFitAudit {
  const def = getImplantDefinitionById(inst.definitionId)!;
  const isPlate = def.family === 'locking_plate' && def.plateStyle !== 'pedicle_rod';
  const halfThickM = (solved.variant.thicknessMm / 1000) * 0.5;

  let meanLiftOffMm = 0;
  let cortexContactPct = 100;

  if (isPlate && solved.spinePoints.length >= 2) {
    let totalGapMm = 0;
    let inContact = 0;
    const sampleStep = Math.max(1, Math.floor(solved.spinePoints.length / 8));
    let sampleCount = 0;

    for (let i = 0; i < solved.spinePoints.length; i += sampleStep) {
      const pt = solved.spinePoints[i];
      const n = solved.spineNormals[i];
      const nLen = Math.hypot(n[0], n[1], n[2]) || 1;
      const inDir: Vec3Tuple = [-n[0] / nLen, -n[1] / nLen, -n[2] / nLen];
      // Probe slightly from outside plate surface inward toward host cortex
      const probeStart: Vec3Tuple = [
        pt[0] - inDir[0] * 0.004,
        pt[1] - inDir[1] * 0.004,
        pt[2] - inDir[2] * 0.004,
      ];
      const hits = raycastBoneTriangles(bone, probeStart, inDir, 0.045);
      sampleCount++;
      if (hits.length > 0) {
        const undersurfaceDistM = Math.max(0, hits[0].distance - 0.004 - halfThickM);
        const gapMm = undersurfaceDistM * 1000;
        totalGapMm += gapMm;
        if (gapMm <= 2.8) inContact++;
      } else {
        // Plate drifted past cortical silhouette
        totalGapMm += 8.0;
      }
    }

    meanLiftOffMm = sampleCount > 0 ? Number((totalGapMm / sampleCount).toFixed(1)) : 0;
    cortexContactPct = sampleCount > 0 ? Math.round((inContact / sampleCount) * 100) : 100;
  }

  // Axis alignment against host bone primary anatomical axis
  const axisDeviationDeg = Number(
    Math.hypot(inst.delta.rxDeg, inst.delta.ryDeg, inst.delta.rzDeg * 0.5).toFixed(1),
  );
  const orientationStatus: ImplantFitAudit['orientationStatus'] =
    axisDeviationDeg > 18 ? 'malrotated' : axisDeviationDeg > 9 ? 'warning' : 'aligned';

  // Baumgaertner Tip-Apex Distance (TAD) for hip cephalomedullary / DHS / cannulated neck constructs
  let tipApexDistanceMm: number | null = null;
  if (
    def.targetBoneId === 'Femur' &&
    (def.id.includes('pfna') || def.id.includes('dhs') || def.id.includes('cannulated'))
  ) {
    // Superior-medial femoral head apex on Z-Anatomy right Femur
    const headApex: Vec3Tuple = [
      bone.boundsMax[0] - 0.006,
      (bone.boundsMin[1] + bone.boundsMax[1]) * 0.5,
      bone.boundsMax[2] - 0.012,
    ];
    const headScrews = activeReportsForImplant.filter(
      (r) =>
        r.diameterMm >= 7.0 ||
        r.label.toLowerCase().includes('blade') ||
        r.label.toLowerCase().includes('lag') ||
        r.label.toLowerCase().includes('neck'),
    );
    if (headScrews.length > 0) {
      // Closest head lag/blade tip to femoral head apex (AP + Lateral combined TAD ≈ 1.45 × 3D Euclidean distance)
      let minDistMm = Infinity;
      for (const s of headScrews) {
        const d3d =
          Math.hypot(
            s.tipPoint[0] - headApex[0],
            s.tipPoint[1] - headApex[1],
            s.tipPoint[2] - headApex[2],
          ) * 1000;
        if (d3d < minDistMm) minDistMm = d3d;
      }
      tipApexDistanceMm = Number((minDistMm * 1.38).toFixed(1));
    }
  }

  const fitStatus: ImplantFitAudit['fitStatus'] =
    !isPlate
      ? 'flush'
      : meanLiftOffMm > 4.5 || cortexContactPct < 45
        ? 'detached'
        : meanLiftOffMm > 2.2 || cortexContactPct < 75
          ? 'elevated'
          : 'flush';

  let fitMessage = 'Anatomic cortex contour seated';
  if (def.family === 'external_fixator') {
    fitMessage =
      orientationStatus === 'aligned'
        ? 'Safe-corridor Schanz pins · ~44 mm carbon-bar clearance'
        : `Frame axis deviation ${axisDeviationDeg}° — align spanning bar to limb axis`;
  } else if (!isPlate) {
    fitMessage =
      tipApexDistanceMm !== null
        ? tipApexDistanceMm <= 25
          ? `Canal aligned · TAD ${tipApexDistanceMm} mm (<25 mm optimal)`
          : `Canal aligned · TAD ${tipApexDistanceMm} mm (>25 mm cut-out risk)`
        : orientationStatus === 'aligned'
          ? 'Aligned to medullary/anatomical axis'
          : `Axis deviation ${axisDeviationDeg}° — re-center to anatomical axis`;
  } else if (fitStatus === 'detached') {
    fitMessage = `Elevated ${meanLiftOffMm} mm off cortex (${cortexContactPct}% contact) — snap flush to reduce screw bending`;
  } else if (fitStatus === 'elevated') {
    fitMessage = `Moderate lift-off ${meanLiftOffMm} mm (${cortexContactPct}% contact) — acceptable for bridge LCP`;
  } else if (orientationStatus === 'malrotated') {
    fitMessage = `Flush fit but ${axisDeviationDeg}° off longitudinal axis`;
  } else {
    fitMessage = `Flush cortical seating (${meanLiftOffMm} mm gap · ${cortexContactPct}% contact)`;
  }

  return {
    instanceId: inst.instanceId,
    definitionId: def.id,
    shortName: def.shortName,
    targetBoneId: def.targetBoneId,
    meanLiftOffMm,
    cortexContactPct,
    axisAlignmentDeg: axisDeviationDeg,
    tipApexDistanceMm,
    orientationStatus,
    fitStatus,
    fitMessage,
  };
}

/**
 * Evaluates AO construct biomechanics stability metrics (working length, screw density,
 * cortical purchase count, stability mode, and actionable surgical recommendations).
 */
export function computeConstructBiomechanicsMetrics(params: {
  implants: readonly PlacedImplantInstance[];
  reports: readonly ScrewSafetyReport[];
  fitAudits: readonly ImplantFitAudit[];
}): ConstructBiomechanicsMetrics {
  const { implants, reports, fitAudits } = params;
  const visible = implants.filter((i) => i.visible);
  if (visible.length === 0) {
    return {
      fixationPrinciple: 'none',
      principleLabel: 'No Active Fixation',
      workingLengthMm: 0,
      screwDensityRatio: 0,
      effectiveCortices: 0,
      stabilityGrade: 'suboptimal',
      headline: 'Place an implant from the catalogue to evaluate fixation biomechanics.',
      recommendations: [],
    };
  }

  let hasNail = false;
  let hasPlate = false;
  let hasExFix = false;
  let hasProsthesis = false;
  let hasLagScrew = false;
  let totalHoles = 0;

  for (const inst of visible) {
    const def = getImplantDefinitionById(inst.definitionId);
    if (!def) continue;
    totalHoles += inst.screws.length;
    if (def.family === 'im_nail') hasNail = true;
    else if (def.family === 'external_fixator') hasExFix = true;
    else if (def.family === 'locking_plate') hasPlate = true;
    else if (def.family === 'prosthesis') hasProsthesis = true;
    else if (def.family === 'screw') hasLagScrew = true;
  }

  let fixationPrinciple: FixationPrinciple = 'relative_stability';
  let principleLabel = 'Relative Stability (Bridge Construct)';

  if (hasProsthesis && !hasPlate && !hasNail) {
    fixationPrinciple = 'arthroplasty';
    principleLabel = 'Prosthetic Joint Reconstruction';
  } else if (hasExFix && !hasPlate && !hasNail) {
    fixationPrinciple = 'relative_stability';
    principleLabel = 'External Fixation (Damage-Control Spanning Frame)';
  } else if (hasNail) {
    fixationPrinciple = 'load_sharing';
    principleLabel = 'Load-Sharing (Intramedullary Nail)';
  } else if (hasLagScrew && !hasPlate) {
    fixationPrinciple = 'absolute_stability';
    principleLabel = 'Absolute Stability (Lag Compression)';
  } else if (hasPlate) {
    const density = totalHoles > 0 ? reports.length / totalHoles : 0;
    if (density >= 0.72) {
      fixationPrinciple = 'absolute_stability';
      principleLabel = 'Absolute / Rigid Plate Fixation';
    } else {
      fixationPrinciple = 'relative_stability';
      principleLabel = 'Relative Stability (Bridge LCP)';
    }
  }

  // Compute working length (axial span across active screw origins)
  let workingLengthMm = 0;
  if (reports.length >= 2) {
    let maxSpanM = 0;
    for (let i = 0; i < reports.length; i++) {
      for (let j = i + 1; j < reports.length; j++) {
        const d = Math.hypot(
          reports[i].origin[0] - reports[j].origin[0],
          reports[i].origin[1] - reports[j].origin[1],
          reports[i].origin[2] - reports[j].origin[2],
        );
        if (d > maxSpanM) maxSpanM = d;
      }
    }
    workingLengthMm = Number((maxSpanM * 1000).toFixed(1));
  }

  const screwDensityRatio =
    totalHoles > 0 ? Number((reports.length / totalHoles).toFixed(2)) : 0;

  let effectiveCortices = 0;
  for (const r of reports) {
    if (r.status === 'joint_breach' || r.status === 'hardware_collision') continue;
    if (r.status === 'unicortical' || r.bicorticalPurchaseMm < 10) {
      effectiveCortices += 1;
    } else {
      effectiveCortices += 2;
    }
  }

  const recommendations: string[] = [];
  const jointBreaches = reports.filter((r) => r.jointBreach).length;
  const collisions = reports.filter((r) => Boolean(r.collidingWithLabel)).length;
  const overPen = reports.filter((r) => r.status === 'overpenetrated').length;
  const detachedPlates = fitAudits.filter((f) => f.fitStatus === 'detached');
  const highTad = fitAudits.find((f) => f.tipApexDistanceMm !== null && f.tipApexDistanceMm > 25);
  const goodTad = fitAudits.find((f) => f.tipApexDistanceMm !== null && f.tipApexDistanceMm <= 25);

  if (jointBreaches > 0) {
    recommendations.push(
      `${jointBreaches} screw(s) penetrate adjacent joint space — shorten or redirect away from articular cartilage.`,
    );
  }
  if (collisions > 0) {
    recommendations.push(
      `Hardware trajectory conflict detected — adjust polyaxial pitch/yaw cone by 5°–10°.`,
    );
  }
  if (highTad) {
    recommendations.push(
      `Hip Tip-Apex Distance is ${highTad.tipApexDistanceMm} mm (>25 mm threshold) — deepen blade/lag into center-center femoral head.`,
    );
  } else if (goodTad) {
    recommendations.push(
      `Hip Tip-Apex Distance ${goodTad.tipApexDistanceMm} mm (<25 mm benchmark) — favorable resistance to varus cut-out.`,
    );
  }
  if (detachedPlates.length > 0) {
    recommendations.push(
      `${detachedPlates[0].shortName} lifted ${detachedPlates[0].meanLiftOffMm} mm off cortex — snap flush to minimize screw cantilever bending.`,
    );
  }
  if (overPen > 0 && recommendations.length < 3) {
    recommendations.push(
      `${overPen} screw(s) protrude >4.5 mm past far cortex — downsize by 2–4 mm to protect soft tissues.`,
    );
  }
  if (hasPlate && reports.length < 4 && totalHoles >= 4 && recommendations.length < 3) {
    recommendations.push(
      `Only ${reports.length} active screws (${effectiveCortices} cortices) — aim for ≥6 cortices per main fragment.`,
    );
  }
  if (recommendations.length === 0) {
    if (hasProsthesis) {
      recommendations.push('Component stem alignment and joint-line seating are within target tolerances.');
    } else {
      recommendations.push(
        `${effectiveCortices} effective cortices across ${workingLengthMm.toFixed(0)} mm span with safe articular & cortical clearance.`,
      );
    }
  }

  let stabilityGrade: ConstructBiomechanicsMetrics['stabilityGrade'] = 'optimal';
  if (jointBreaches > 0 || collisions > 0 || detachedPlates.length > 0 || Boolean(highTad)) {
    stabilityGrade = 'suboptimal';
  } else if (
    overPen > 0 ||
    (!hasProsthesis && reports.length < 2 && totalHoles >= 2) ||
    fitAudits.some((f) => f.orientationStatus === 'malrotated')
  ) {
    stabilityGrade = 'adequate';
  }

  const headline =
    stabilityGrade === 'optimal'
      ? `${principleLabel} · ${effectiveCortices} cortices · ${workingLengthMm.toFixed(0)} mm span`
      : stabilityGrade === 'adequate'
        ? `${principleLabel} · Minor length/alignment refinement recommended`
        : `${principleLabel} · Geometric or biomechanical risk requires correction`;

  return {
    fixationPrinciple,
    principleLabel,
    workingLengthMm,
    screwDensityRatio,
    effectiveCortices,
    stabilityGrade,
    headline,
    recommendations: recommendations.slice(0, 3),
  };
}

/**
 * Evaluates full trajectory, cortical purchase, far-cortex protrusion, multi-region joint-space breach,
 * neurovascular proximity, hardware collision, implant-to-bone fit, and construct biomechanics
 * across all 9 anatomical regions.
 */
export function evaluateConstructSafety(params: {
  implants: readonly PlacedImplantInstance[];
  bonesById: ReadonlyMap<string, BoneGeometryData>;
  jointBone?: BoneGeometryData | null; // Optional explicit joint bone (e.g., Talus in legacy tests)
  nvSamples?: readonly NeurovascularSpatialSample[];
  solvedPlacements?: ReadonlyMap<string, SolvedImplantPlacement>;
}): ConstructSafetySummary {
  const { implants, bonesById, jointBone = null, nvSamples = [], solvedPlacements } = params;

  const reports: ScrewSafetyReport[] = [];
  const fitAudits: ImplantFitAudit[] = [];
  const activeSegments: ActiveSegmentRecord[] = [];
  const nailShaftSegments: { instanceId: string; label: string; a: Vec3Tuple; b: Vec3Tuple; radiusM: number }[] = [];

  // Pass 1: Solve placements and collect all screw/bolt segments + IM nail shaft segments
  for (const inst of implants) {
    if (!inst.visible) continue;
    const def = getImplantDefinitionById(inst.definitionId);
    if (!def) continue;
    const bone = bonesById.get(def.targetBoneId);
    if (!bone) continue;

    const solved = solvedPlacements?.get(inst.instanceId) ?? solveImplantPlacement(bone, inst, def, (id) => bonesById.get(id) ?? null);
    const reportsStartIdx = reports.length;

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

    // Resolve adjacent articular bones for multi-region joint penetration validation
    const neighborIds = new Set<string>(
      def.articularNeighborBoneIds ?? REGION_ARTICULAR_NEIGHBORS[def.targetBoneId] ?? [],
    );
    const neighborBones: BoneGeometryData[] = [];
    if (jointBone && jointBone.boneId !== def.targetBoneId) {
      neighborBones.push(jointBone);
      neighborIds.delete(jointBone.boneId);
    }
    for (const nId of neighborIds) {
      const nb = bonesById.get(nId);
      if (nb && nb.boneId !== def.targetBoneId) neighborBones.push(nb);
    }

    const isSpanningSpineConstruct =
      def.plateStyle === 'pedicle_rod' || def.plateStyle === 'cervical_acdf';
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

      // Multi-region intra-articular joint penetration check across adjacent articular bones
      let jointBreach = false;
      let jointMarginMm: number | null = null;
      let breachedJointBoneName: string | null = null;
      const isIntentionalTransArticular =
        screw.kind === 'kwire_16' ||
        def.id === 'imp-foot-lisfranc-screws' ||
        def.id === 'imp-hip-si-screw' ||
        isSpanningSpineConstruct;

      if (!isIntentionalTransArticular && neighborBones.length > 0) {
        for (const nb of neighborBones) {
          const jointHits = raycastBoneTriangles(nb, hole.origin, dir, lengthM + 0.002);
          if (jointHits.length > 0 && jointHits[0].distance <= lengthM + 0.0005) {
            jointBreach = true;
            jointMarginMm = 0;
            breachedJointBoneName = nb.boneId;
            break;
          }
          // Special high-sensitivity subchondral plafond margin check for distal Tibia → Talus
          if (def.targetBoneId === 'Tibia' && nb.boneId === 'Talus') {
            const talusDomeZ = nb.boundsMax[2];
            const minScrewZ = Math.min(hole.origin[2], tipPoint[2]);
            const marginMm = Number(((minScrewZ - talusDomeZ) * 1000).toFixed(1));
            if (jointMarginMm === null || marginMm < jointMarginMm) {
              jointMarginMm = marginMm;
            }
            const tipInsideTalusBox =
              tipPoint[0] >= nb.boundsMin[0] &&
              tipPoint[0] <= nb.boundsMax[0] &&
              tipPoint[1] >= nb.boundsMin[1] &&
              tipPoint[1] <= nb.boundsMax[1] &&
              tipPoint[2] <= talusDomeZ + 0.0012;
            if (tipInsideTalusBox || marginMm < 0.8) {
              jointBreach = true;
              breachedJointBoneName = 'Talus';
              break;
            }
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
        breachedJointBoneName,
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

    const fit = evaluateImplantFit(inst, bone, solved, reports.slice(reportsStartIdx));
    // Spine pedicle screws: verify each screw path really lies inside a vertebra (filled bone
    // volume, not ray hits). Anything not verified is surfaced instead of being drawn as "fine".
    if (def.plateStyle === 'pedicle_rod') {
      const hosts = [bone, ...(def.articularNeighborBoneIds ?? []).map((id) => bonesById.get(id)).filter((b): b is typeof bone => !!b)];
      let bad = 0;
      for (const h of solved.holes) {
        const lenM = (h.spec.defaultLengthMm ?? 45) / 1000;
        const a: Vec3Tuple = [h.origin[0] + h.direction[0] * 0.008, h.origin[1] + h.direction[1] * 0.008, h.origin[2] + h.direction[2] * 0.008];
        const t: Vec3Tuple = [h.origin[0] + h.direction[0] * (0.004 + lenM), h.origin[1] + h.direction[1] * (0.004 + lenM), h.origin[2] + h.direction[2] * (0.004 + lenM)];
        // Fast path: the screw is exactly a baked, contained pedicle trajectory (no volume build).
        const entry: Vec3Tuple = [h.origin[0] + h.direction[0] * 0.004, h.origin[1] + h.direction[1] * 0.004, h.origin[2] + h.direction[2] * 0.004];
        const matchesBaked = hosts.some((hb) =>
          computeVertebraLandmarks(hb)?.trajectories.some(
            (tr) =>
              tr.minClearanceM >= 0.003 &&
              Math.hypot(tr.entry[0] - entry[0], tr.entry[1] - entry[1], tr.entry[2] - entry[2]) < 0.0015 &&
              tr.dir[0] * h.direction[0] + tr.dir[1] * h.direction[1] + tr.dir[2] * h.direction[2] > 0.998,
          ),
        );
        // Otherwise (screw moved by hand): measure it in the filled bone volume.
        const ok = matchesBaked || hosts.some((hb) => getBoneVolume(hb).samplePath(a, t, 0.001).insideFraction >= 0.9);
        if (!ok) bad++;
      }
      if (bad > 0) {
        fit.fitStatus = 'elevated';
        fit.fitMessage = `${bad} of ${solved.holes.length} pedicle screws could not be verified inside a vertebra — adjust manually before relying on this construct.`;
      } else {
        fit.fitMessage = `All ${solved.holes.length} pedicle screws verified inside bone (geometry check, not clinical).`;
      }
    }
    fitAudits.push(fit);
  }

  // Pass 2: Hardware-to-hardware collision detection (screw-vs-screw & screw-vs-IM nail)
  for (let i = 0; i < reports.length; i++) {
    const segA = activeSegments[i];
    const repA = reports[i];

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
    const isKWire = r.diameterMm <= 1.7;
    if (r.jointBreach) {
      r.status = 'joint_breach';
      r.statusLabel = 'Joint Breach';
      r.detailMessage = r.breachedJointBoneName
        ? `Intra-articular penetration into ${r.breachedJointBoneName} — shorten or redirect`
        : 'Intra-articular joint penetration — shorten or angle away from joint';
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

  const biomechanics = computeConstructBiomechanicsMetrics({
    implants,
    reports,
    fitAudits,
  });

  const hasFitCritical = fitAudits.some(
    (f) => f.fitStatus === 'detached' || (f.tipApexDistanceMm !== null && f.tipApexDistanceMm > 25),
  );
  const overallStatus =
    criticalCount > 0 || hasFitCritical ? 'critical' : warningCount > 0 ? 'warning' : 'safe';

  return {
    reports,
    fitAudits,
    biomechanics,
    totalActiveScrews: reports.length,
    safeCount,
    warningCount,
    criticalCount,
    overallStatus,
  };
}

