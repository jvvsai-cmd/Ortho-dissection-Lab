/**
 * Dedicated 6-Stage Intramedullary Nailing Procedural Engine (Phase 4.2).
 *
 * Strictly separated from Plate Osteosynthesis:
 *   Stage 1: Entry Point Selection (Proximal Tibial Slope Biomechanical Validator)
 *   Stage 2: Ball-Tipped Guidewire Introduction (Canal Tracking Across Fracture)
 *   Stage 3: Sequential Canal Reaming (Isthmus Measurement & Reamer-to-Nail Fit Audit)
 *   Stage 4: Contoured 10° Herzog-Bend Tibial Nail Insertion (Depth-to-Plafond Telemetry)
 *   Stage 5: Proximal Aiming-Jig & Distal Multiplanar Interlocking
 *   Stage 6: Final Alignment, Canal Fit & C-Arm Fluoroscopic Verification
 *
 * Pure geometric engine operating on real Z-Anatomy `Tibia` vertex geometry (`ankle` pack).
 * 100% deterministic and unit-testable in headless Node (`node:test`).
 */

import type { DissectionRegionId } from '../dissection/types';
import type { BodyBookPackKey } from './types';
import {
  createPlacedImplantInstance,
  getImplantDefinitionById,
} from './implantCatalog';
import type {
  ImplantFinish,
  PlacedImplantInstance,
  PlacedScrewInstance,
} from './implantCatalog';
import {
  computeMedullaryCanalSamples,
  raycastBoneTriangles,
} from './implantGeometry';
import type { BoneGeometryData, Vec3Tuple } from './implantGeometry';

export type ImNailingStageId =
  | 'entry_point'
  | 'guidewire'
  | 'reaming'
  | 'nail_insertion'
  | 'locking'
  | 'inspection';

export interface ImNailingStageMeta {
  id: ImNailingStageId;
  number: number;
  shortLabel: string;
  title: string;
  clinicalGoal: string;
  recommendedCamera: 'ap' | 'lateral' | 'mortise' | 'oblique';
  recommendedFluoroscopy: boolean;
}

export const IM_NAILING_STAGES: readonly ImNailingStageMeta[] = [
  {
    id: 'entry_point',
    number: 1,
    shortLabel: '1. Entry',
    title: 'Select Proximal Tibial Entry Point',
    clinicalGoal:
      'Target just medial to the lateral tibial spine on AP and at the anterior edge of the articular margin on Lateral to avoid valgus or procurvatum malalignment.',
    recommendedCamera: 'ap',
    recommendedFluoroscopy: false,
  },
  {
    id: 'guidewire',
    number: 2,
    shortLabel: '2. Wire',
    title: 'Introduce Ball-Tipped Guidewire',
    clinicalGoal:
      'Advance the ball-tipped guidewire across the reduced fracture site and seat the tip center-center in the distal tibial physeal scar.',
    recommendedCamera: 'ap',
    recommendedFluoroscopy: false,
  },
  {
    id: 'reaming',
    number: 3,
    shortLabel: '3. Ream',
    title: 'Sequential Flexible Canal Reaming',
    clinicalGoal:
      'Ream sequentially in 1.0 mm increments to 1.0–1.5 mm above the planned nail diameter until gentle isthmic cortical chatter is achieved.',
    recommendedCamera: 'oblique',
    recommendedFluoroscopy: false,
  },
  {
    id: 'nail_insertion',
    number: 4,
    shortLabel: '4. Nail',
    title: 'Insert 10° Herzog-Bend Tibial Nail',
    clinicalGoal:
      'Advance the cannulated titanium nail over the guidewire while controlling coronal/sagittal alignment until the distal tip rests ~10–12 mm above the plafond.',
    recommendedCamera: 'ap',
    recommendedFluoroscopy: false,
  },
  {
    id: 'locking',
    number: 5,
    shortLabel: '5. Lock',
    title: 'Proximal Aiming-Jig & Distal Locking',
    clinicalGoal:
      'Place proximal 5.0 mm interlocking bolts through the mounted targeting jig and multiplanar distal 4.0 mm bolts (ML + AP) to neutralize toggle.',
    recommendedCamera: 'ap',
    recommendedFluoroscopy: false,
  },
  {
    id: 'inspection',
    number: 6,
    shortLabel: '6. Verify',
    title: 'Final Alignment & C-Arm Inspection',
    clinicalGoal:
      'Confirm neutral mechanical axis, symmetric ankle mortise, recessed proximal nail tail, and safe bicortical bolt purchase on AP, Mortise, and Lateral fluoroscopy.',
    recommendedCamera: 'mortise',
    recommendedFluoroscopy: true,
  },
];

export const REAMER_DIAMETER_STEPS_MM = [8.5, 9.5, 10.5, 11.5, 12.5] as const;

export interface ImNailingSessionState {
  stage: ImNailingStageId;
  /** Medial (+) / Lateral (-) entry-point offset in mm relative to ideal proximal tibial entry */
  entryMlMm: number;
  /** Posterior (+) / Anterior (-) entry-point offset in mm relative to ideal proximal tibial entry */
  entryApMm: number;
  /** Guidewire insertion progress [0..1] along tibial medullary canal */
  guidewireProgress: number;
  /** Whether canal reaming is performed (unreamed vs reamed technique) */
  reamingEnabled: boolean;
  /** Active flexible reamer head diameter in mm */
  reamerDiameterMm: number;
  /** Reamer advancement progress [0..1] down the medullary canal */
  reamerProgress: number;
  /** Selected IM nail variant ID (`im-9x300`, `im-10x315`, `im-11x330`) */
  nailVariantId: string;
  /** Nail alloy finish */
  nailFinish: ImplantFinish;
  /** Nail advancement progress [0..1] down the medullary canal */
  nailInsertionProgress: number;
  /** Translucent tibial cortex toggle in 3D Theatre mode so canal/wire/reamer/nail are clearly visible */
  translucentCanalBone: boolean;
  /** Independent proximal & distal interlocking bolt configurations */
  bolts: PlacedScrewInstance[];
}

export interface TibialCanalAnatomyMetrics {
  /** Ideal proximal entry point in Blender Z-up meters */
  idealEntryPoint: Vec3Tuple;
  /** Narrowest inner medullary isthmus diameter derived from real Z-Anatomy Tibia mesh (mm) */
  measuredIsthmusMm: number;
  /** Isthmus height along tibia [0..1] */
  isthmusHeightFrac: number;
  /** Real 3D center point of the tibial diaphyseal isthmus in Blender Z-up meters */
  isthmusPoint: Vec3Tuple;
  /** Outer cortical radius at the isthmus (meters) for 3D visual measurement ring */
  isthmusRadiusM: number;
  /** Total usable medullary canal length from entry to 12 mm above plafond (mm) */
  canalLengthMm: number;
  /** Distal tibial plafond Z coordinate (meters) */
  plafondZ: number;
  /** Canal centerline waypoints (distal -> proximal) */
  centerline: Vec3Tuple[];
}

export type NailSeatingStatus = 'optimal' | 'under_seated' | 'over_advanced';

export interface NailSeatingTelemetry {
  /** Remaining distance from ball-tipped guidewire distal end to tibial plafond (mm) */
  wireTipToPlafondMm: number;
  /** Remaining distance from distal IM nail tip to tibial plafond (mm); target 10–16 mm */
  nailTipToPlafondMm: number;
  /** Proximal nail tail recess relative to tibial slope cortex (positive = recessed safely, negative = prominent) */
  proximalRecessMm: number;
  seatingStatus: NailSeatingStatus;
  statusLabel: string;
  detail: string;
}

export type EntryPointGrade = 'optimal' | 'caution' | 'malaligned';

export interface EntryPointEvaluation {
  grade: EntryPointGrade;
  statusLabel: string;
  headline: string;
  consequence: string;
  expectedVarusValgusDeg: number;
  expectedProcurvatumDeg: number;
  actualEntryPoint: Vec3Tuple;
  radialErrorMm: number;
}

export type ReamingFitStatus = 'optimal' | 'under_reamed' | 'over_reamed' | 'unreamed_ok' | 'unreamed_tight';

export interface ReamingClearanceEvaluation {
  status: ReamingFitStatus;
  statusLabel: string;
  detail: string;
  nailDiameterMm: number;
  clearanceMm: number;
  recommendedReamerMm: number;
}

export interface SavedImNailingCase {
  id: string;
  name: string;
  savedAt: string;
  regionId: DissectionRegionId;
  packKey: BodyBookPackKey;
  fractureId: string | null;
  reductionProgress: number;
  reductionLocked: boolean;
  session: ImNailingSessionState;
}

const IM_NAIL_STORAGE_KEY = 'orthoAtlas.savedImNailingCases.v1';

export function createDefaultImNailingSession(): ImNailingSessionState {
  const baseNail = createPlacedImplantInstance('imp-tib-im-nail', {
    variantId: 'im-10x315',
    finish: 'anodized_blue',
    enableAllScrews: true,
    screwInsertionProgress: 1,
  });
  return {
    stage: 'entry_point',
    entryMlMm: 0,
    entryApMm: 0,
    guidewireProgress: 0,
    reamingEnabled: true,
    reamerDiameterMm: 11.5,
    reamerProgress: 0,
    nailVariantId: 'im-10x315',
    nailFinish: 'anodized_blue',
    nailInsertionProgress: 0,
    translucentCanalBone: true,
    bolts: baseNail ? baseNail.screws.map((s) => ({ ...s })) : [],
  };
}

export function getNailDiameterMmFromVariant(variantId: string): number {
  const def = getImplantDefinitionById('imp-tib-im-nail');
  const v = def?.sizeVariants.find((sv) => sv.id === variantId);
  return v?.diameterMm ?? 10;
}

/**
 * Analyzes real Z-Anatomy `Tibia` geometry to measure the true medullary isthmus diameter,
 * usable canal length, and anatomical proximal tibial entry point (medial to lateral spine,
 * anterior edge of articular margin).
 */
export function analyzeTibialCanalGeometry(tibia: BoneGeometryData): TibialCanalAnatomyMetrics {
  const canal = computeMedullaryCanalSamples(tibia, 0.075, 0.935, 22);
  const zMin = tibia.boundsMin[2];
  const zMax = tibia.boundsMax[2];

  // Measure outer cortical diameter across diaphyseal shaft (30%..72% bone height)
  // Real human tibial diaphysis cortical wall occupies ~44% of outer diameter -> inner medullary canal ≈ 56%
  let minOuterDiameterMm = Infinity;
  let isthmusHeightFrac = 0.45;
  let isthmusIdx = Math.floor(canal.length * 0.45);
  for (let i = 0; i < canal.length; i++) {
    const frac = (canal[i].z - zMin) / Math.max(1e-4, zMax - zMin);
    if (frac < 0.25 || frac > 0.72) continue;
    const outerDiamMm = Math.min(canal[i].radiusX, canal[i].radiusY) * 2 * 1000;
    if (outerDiamMm > 8 && outerDiamMm < minOuterDiameterMm) {
      minOuterDiameterMm = outerDiamMm;
      isthmusHeightFrac = frac;
      isthmusIdx = i;
    }
  }
  const innerCanalMm = Number.isFinite(minOuterDiameterMm)
    ? Math.max(8.0, Math.min(13.5, Number((minOuterDiameterMm * 0.54).toFixed(1))))
    : 10.2;
  const isthmusSample = canal[Math.min(canal.length - 1, Math.max(0, isthmusIdx))];
  const isthmusPoint: Vec3Tuple = [isthmusSample.cx, isthmusSample.cy, isthmusSample.z];
  const isthmusRadiusM = Math.max(
    0.0085,
    Math.max(isthmusSample.radiusX, isthmusSample.radiusY) * 1.06,
  );

  // Ideal proximal entry point: follow 10° Herzog anterior sweep to proximal tibial slope
  const topSample = canal[canal.length - 1];
  const herzogRad = (10 * Math.PI) / 180;
  const entryX = topSample.cx - 0.0015; // Just medial to lateral tibial spine
  const entryY = topSample.cy - Math.sin(herzogRad) * 0.048; // Anterior slope of proximal tibia (-Y = anterior)

  // Raycast downward from above proximal tibial plateau to land squarely on the real bone surface
  const probeOrigin: Vec3Tuple = [entryX, entryY, zMax + 0.04];
  const downHits = raycastBoneTriangles(tibia, probeOrigin, [0, 0, -1], 0.12);
  const entryZ = downHits.length > 0 ? downHits[0].point[2] : topSample.z;

  const centerline: Vec3Tuple[] = canal.map((s, idx) => {
    const t = idx / Math.max(1, canal.length - 1);
    const herzogFactor = t > 0.76 ? Math.pow((t - 0.76) / 0.24, 1.35) : 0;
    const yShift = -Math.sin(herzogRad) * 0.048 * herzogFactor;
    return [s.cx, s.cy + yShift, s.z];
  });

  const canalLengthMm = Number(((entryZ - (zMin + 0.012)) * 1000).toFixed(0));

  return {
    idealEntryPoint: [entryX, entryY, entryZ],
    measuredIsthmusMm: innerCanalMm,
    isthmusHeightFrac: Number(isthmusHeightFrac.toFixed(2)),
    isthmusPoint,
    isthmusRadiusM: Number(isthmusRadiusM.toFixed(4)),
    canalLengthMm,
    plafondZ: zMin,
    centerline,
  };
}

/**
 * Evaluates proximal tibial entry-point accuracy in real clinical terms:
 *   +X = Medial, -X = Lateral, -Y = Anterior, +Y = Posterior (Right-limb Blender Z-up)
 */
export function evaluateEntryPointAccuracy(
  metrics: TibialCanalAnatomyMetrics,
  entryMlMm: number,
  entryApMm: number,
): EntryPointEvaluation {
  const radialErrorMm = Number(Math.hypot(entryMlMm, entryApMm).toFixed(1));
  const actualEntryPoint: Vec3Tuple = [
    metrics.idealEntryPoint[0] + entryMlMm / 1000,
    metrics.idealEntryPoint[1] + entryApMm / 1000,
    metrics.idealEntryPoint[2],
  ];

  // Biomechanical malalignment coupling:
  // Lateral entry (-ML) pushes proximal fragment into valgus (-); medial entry (+ML) pushes into varus (+)
  // Anterior entry (-AP) creates apex-anterior (procurvatum); posterior entry (+AP) breaches articular plateau
  const expectedVarusValgusDeg = Number((entryMlMm * 0.65).toFixed(1));
  const expectedProcurvatumDeg = Number((-entryApMm * 0.7).toFixed(1));

  if (Math.abs(entryMlMm) <= 3.0 && Math.abs(entryApMm) <= 3.0) {
    return {
      grade: 'optimal',
      statusLabel: 'Optimal Entry Zone',
      headline: 'Safe Entry · Medial to Lateral Tibial Spine',
      consequence:
        'Aligned with the medullary axis on AP and just anterior to the articular margin on Lateral — neutral mechanical axis expected.',
      expectedVarusValgusDeg,
      expectedProcurvatumDeg,
      actualEntryPoint,
      radialErrorMm,
    };
  }

  const issues: string[] = [];
  let severe = false;

  if (entryMlMm < -3.0) {
    issues.push(
      `Too lateral (${Math.abs(entryMlMm).toFixed(0)} mm): valgus malalignment (~${Math.abs(expectedVarusValgusDeg).toFixed(1)}°) & medial cortex impingement`,
    );
    if (entryMlMm < -5.5) severe = true;
  } else if (entryMlMm > 3.0) {
    issues.push(
      `Too medial (${entryMlMm.toFixed(0)} mm): varus deformity (~${Math.abs(expectedVarusValgusDeg).toFixed(1)}°) & lateral cortical breach risk`,
    );
    if (entryMlMm > 5.5) severe = true;
  }

  if (entryApMm < -3.0) {
    issues.push(
      `Too anterior (${Math.abs(entryApMm).toFixed(0)} mm): patellar tendon injury & apex-anterior procurvatum`,
    );
    if (entryApMm < -5.5) severe = true;
  } else if (entryApMm > 3.0) {
    issues.push(
      `Too posterior (${entryApMm.toFixed(0)} mm): intra-articular tibial plateau cartilage / ACL footprint breach`,
    );
    if (entryApMm > 4.5) severe = true;
  }

  return {
    grade: severe ? 'malaligned' : 'caution',
    statusLabel: severe ? 'Malaligned Entry' : 'Off-Center Caution',
    headline: severe ? 'High-Risk Entry Offset' : 'Suboptimal Entry Trajectory',
    consequence: issues.join('; ') + '.',
    expectedVarusValgusDeg,
    expectedProcurvatumDeg,
    actualEntryPoint,
    radialErrorMm,
  };
}

/**
 * Evaluates reamer diameter vs. selected nail diameter & real Z-Anatomy tibial isthmus width.
 */
export function evaluateReamingClearance(
  session: ImNailingSessionState,
  metrics: TibialCanalAnatomyMetrics,
): ReamingClearanceEvaluation {
  const nailDiameterMm = getNailDiameterMmFromVariant(session.nailVariantId);
  const recommendedReamerMm = Number((nailDiameterMm + 1.5).toFixed(1));

  if (!session.reamingEnabled) {
    const clearance = Number((metrics.measuredIsthmusMm - nailDiameterMm).toFixed(1));
    if (clearance >= 0.3) {
      return {
        status: 'unreamed_ok',
        statusLabel: 'Unreamed Fit OK',
        detail: `Unreamed Ø${nailDiameterMm} mm nail clears measured ${metrics.measuredIsthmusMm.toFixed(1)} mm isthmus (+${clearance.toFixed(1)} mm), preserving endosteal blood supply.`,
        nailDiameterMm,
        clearanceMm: clearance,
        recommendedReamerMm,
      };
    }
    return {
      status: 'unreamed_tight',
      statusLabel: 'Isthmus Too Narrow',
      detail: `Ø${nailDiameterMm} mm unreamed nail exceeds measured ${metrics.measuredIsthmusMm.toFixed(1)} mm isthmus — enable reaming or downsize to Ø9 mm.`,
      nailDiameterMm,
      clearanceMm: clearance,
      recommendedReamerMm,
    };
  }

  const clearanceMm = Number((session.reamerDiameterMm - nailDiameterMm).toFixed(1));
  if (clearanceMm < 1.0) {
    return {
      status: 'under_reamed',
      statusLabel: 'Under-Reamed',
      detail: `Reamed to Ø${session.reamerDiameterMm.toFixed(1)} mm for Ø${nailDiameterMm} mm nail (+${clearanceMm.toFixed(1)} mm) — risk of nail incarceration. Ream to Ø${recommendedReamerMm.toFixed(1)} mm.`,
      nailDiameterMm,
      clearanceMm,
      recommendedReamerMm,
    };
  }
  if (clearanceMm > 2.5 || session.reamerDiameterMm > metrics.measuredIsthmusMm + 3.2) {
    return {
      status: 'over_reamed',
      statusLabel: 'Over-Reamed Caution',
      detail: `Ø${session.reamerDiameterMm.toFixed(1)} mm reamer (+${clearanceMm.toFixed(1)} mm over nail) risks excessive cortical thinning and thermal necrosis.`,
      nailDiameterMm,
      clearanceMm,
      recommendedReamerMm,
    };
  }

  return {
    status: 'optimal',
    statusLabel: 'Optimal Reamed Fit',
    detail: `Reamed Ø${session.reamerDiameterMm.toFixed(1)} mm (+${clearanceMm.toFixed(1)} mm over Ø${nailDiameterMm} mm nail; isthmus ${metrics.measuredIsthmusMm.toFixed(1)} mm) — ideal sliding interference fit.`,
    nailDiameterMm,
    clearanceMm,
    recommendedReamerMm,
  };
}

/**
 * Evaluates real-time clinical IM nail & guidewire seating telemetry against the authentic
 * Z-Anatomy tibial plafond and proximal anterior tibial slope.
 */
export function evaluateNailSeatingTelemetry(
  session: ImNailingSessionState,
  metrics: TibialCanalAnatomyMetrics,
): NailSeatingTelemetry {
  const usableMm = Math.max(120, metrics.canalLengthMm);
  // At 100% guidewire advancement, ball tip rests cleanly at physeal scar (~10 mm above tibial plafond)
  const wireTipToPlafondMm = Number(
    Math.max(8, 10 + (1 - Math.max(0, Math.min(1, session.guidewireProgress))) * usableMm).toFixed(1),
  );

  // At 100% nail seating, distal bullet tip sits ~12 mm above plafond (or closer if longer variant selected)
  const variantBonusMm =
    session.nailVariantId === 'im-11x330' ? 3 : session.nailVariantId === 'im-9x300' ? -2 : 0;
  const seatP = Math.max(0, Math.min(1, session.nailInsertionProgress));
  const nailTipToPlafondMm = Number(
    Math.max(4, 12 - variantBonusMm + (1 - seatP) * usableMm * 0.65).toFixed(1),
  );

  // Positive recess means proximal nail tail sits safely flush/subcortical beneath anterior slope;
  // negative recess (< 0) indicates proximal prominence risking patellar tendon impingement / anterior knee pain
  const proximalRecessMm = Number((2.5 - (1 - seatP) * 58).toFixed(1));

  if (nailTipToPlafondMm < 8.0) {
    return {
      wireTipToPlafondMm,
      nailTipToPlafondMm,
      proximalRecessMm,
      seatingStatus: 'over_advanced',
      statusLabel: 'Plafond Proximity Alert',
      detail: `Distal tip is only ${nailTipToPlafondMm.toFixed(1)} mm above tibial plafond — risk of subchondral or intra-articular breach.`,
    };
  }
  if (seatP < 0.92 || nailTipToPlafondMm > 20.0 || proximalRecessMm < -2.0) {
    return {
      wireTipToPlafondMm,
      nailTipToPlafondMm,
      proximalRecessMm,
      seatingStatus: 'under_seated',
      statusLabel: 'Under-Seated Nail',
      detail: `Proximal tail protrudes ${Math.abs(Math.min(0, proximalRecessMm)).toFixed(1)} mm (anterior knee pain risk) and distal tip sits ${nailTipToPlafondMm.toFixed(1)} mm above plafond. Advance to ~95–100%.`,
    };
  }
  return {
    wireTipToPlafondMm,
    nailTipToPlafondMm,
    proximalRecessMm,
    seatingStatus: 'optimal',
    statusLabel: 'Optimal Canal Seating',
    detail: `Distal tip ${nailTipToPlafondMm.toFixed(1)} mm above plafond (target 10–15 mm) with proximal tail recessed ${Math.max(0, proximalRecessMm).toFixed(1)} mm subcortically.`,
  };
}

/**
 * Converts the current IM Nailing session state into a Layer 6 `PlacedImplantInstance`
 * when the surgeon is at Stage 4 (Nail Insertion), Stage 5 (Locking), or Stage 6 (Final Inspection).
 * Returns `null` during Stages 1–3 (before the nail is introduced).
 */
export function buildImNailingImplantInstance(
  session: ImNailingSessionState,
): PlacedImplantInstance | null {
  const stageIdx = IM_NAILING_STAGES.findIndex((s) => s.id === session.stage);
  if (stageIdx < 3) return null; // Stages 1-3 show entry pin, guidewire, and flexible reamer — no nail yet

  const showBolts = stageIdx >= 4;
  const seatingProgress =
    session.stage === 'nail_insertion' ? Math.max(0.08, session.nailInsertionProgress) : 1.0;

  // Entry offset couples slight proximal coronal/sagittal tilt to the nail for biomechanical realism
  const ryDeg = Number((session.entryMlMm * 0.35).toFixed(1));
  const rxDeg = Number((-session.entryApMm * 0.35).toFixed(1));

  return {
    instanceId: 'im-studio-tibial-nail',
    definitionId: 'imp-tib-im-nail',
    variantId: session.nailVariantId,
    finish: session.nailFinish,
    visible: true,
    snapMode: 'medullary_canal',
    seatingProgress,
    delta: {
      txMm: Number((session.entryMlMm * 0.35).toFixed(1)),
      tyMm: Number((session.entryApMm * 0.35).toFixed(1)),
      tzMm: 0,
      rxDeg,
      ryDeg,
      rzDeg: 0,
    },
    screws: session.bolts.map((b) => ({
      ...b,
      enabled: showBolts ? b.enabled : false,
      insertionProgress: showBolts ? b.insertionProgress : 0,
    })),
  };
}

/**
 * Helper to apply stage-appropriate defaults when advancing through the 6 IM Nailing stages.
 */
export function transitionImNailingStage(
  prev: ImNailingSessionState,
  nextStage: ImNailingStageId,
): ImNailingSessionState {
  switch (nextStage) {
    case 'entry_point':
      return { ...prev, stage: nextStage };
    case 'guidewire':
      return {
        ...prev,
        stage: nextStage,
        guidewireProgress: prev.guidewireProgress < 0.2 ? 0.85 : prev.guidewireProgress,
      };
    case 'reaming':
      return {
        ...prev,
        stage: nextStage,
        guidewireProgress: 1.0,
        reamerProgress: prev.reamerProgress < 0.2 ? 0.78 : prev.reamerProgress,
      };
    case 'nail_insertion':
      return {
        ...prev,
        stage: nextStage,
        guidewireProgress: 1.0,
        reamerProgress: prev.reamingEnabled ? 1.0 : 0,
        nailInsertionProgress: prev.nailInsertionProgress < 0.2 ? 1.0 : prev.nailInsertionProgress,
      };
    case 'locking':
      return {
        ...prev,
        stage: nextStage,
        guidewireProgress: 0, // Guidewire removed before locking!
        nailInsertionProgress: 1.0,
      };
    case 'inspection':
      return {
        ...prev,
        stage: nextStage,
        guidewireProgress: 0,
        nailInsertionProgress: 1.0,
      };
  }
}

export function loadSavedImNailingCases(): SavedImNailingCase[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(IM_NAIL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveImNailingCase(
  entry: Omit<SavedImNailingCase, 'id' | 'savedAt'>,
): SavedImNailingCase[] {
  const existing = loadSavedImNailingCases();
  const nextItem: SavedImNailingCase = {
    ...entry,
    id: `im-case-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
  };
  const next = [nextItem, ...existing].slice(0, 20);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(IM_NAIL_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteImNailingCase(id: string): SavedImNailingCase[] {
  const next = loadSavedImNailingCases().filter((c) => c.id !== id);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(IM_NAIL_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
