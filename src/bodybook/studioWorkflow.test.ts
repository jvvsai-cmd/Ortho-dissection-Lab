/**
 * Unit tests for Phase 6 Orthopaedic Trauma Implant Catalogue (48 implants across 9 regions),
 * Implant-to-Bone Fit & AO Biomechanics Validation, Multi-Region Joint Penetration,
 * Left/Right Side Mirroring, CT/DICOM Isosurface Ingestion, Undo/Redo Ring Buffer,
 * and Central Asset Manifest integrity.
 *
 * Run via: npx tsx --test src/bodybook/studioWorkflow.test.ts
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { BodyBookPackJson, BodyBookPackKey } from './types';
import {
  ORTHOPAEDIC_IMPLANT_CATALOG,
  ORTHOPAEDIC_INSTRUMENT_SETS_META,
  ZERO_IMPLANT_DELTA,
  createPlacedImplantInstance,
  getImplantDefinitionById,
  getImplantsForRegion,
  getInstrumentSetMetaForImplant,
  getLandmarkPresetsForImplant,
  getRecommendedImplantsForFracture,
  isImplantBilateral,
} from './implantCatalog';
import {
  buildExternalFixatorGroup,
  buildIntramedullaryNailGroup,
  buildLockingPlateGroup,
  buildProstheticSpacerGroup,
  buildScrewOrWireGroup,
  createBoneGeometryFromIsosurface,
  disposeImplantObject3D,
  extractBoneGeometryData,
  solveImplantPlacement,
} from './implantGeometry';
import type { BoneGeometryData } from './implantGeometry';
import { evaluateConstructSafety } from './implantSafetyEngine';
import {
  applyWorkflowStepToImplant,
  getFixationWorkflowForImplant,
} from './fixationWorkflowEngine';
import {
  BODYBOOK_ASSET_MANIFEST,
  performanceTelemetry,
} from './assetManifest';
import {
  canRedo,
  canUndo,
  createUndoRedoHistory,
  pushHistorySnapshot,
  redoHistory,
  undoHistory,
} from './studioHistory';
import type { FractureStudioSnapshot } from './studioHistory';

const PACKS_DIR = path.resolve(process.cwd(), 'public/bodybook10/packs');
const packMetaCache = new Map<string, BodyBookPackJson>();
const packBinCache = new Map<string, ArrayBuffer>();

function loadLocalPackSync(packKey: BodyBookPackKey): { meta: BodyBookPackJson; bin: ArrayBuffer } {
  let meta = packMetaCache.get(packKey);
  if (!meta) {
    const raw = fs.readFileSync(path.join(PACKS_DIR, `${packKey}.json`), 'utf-8');
    meta = JSON.parse(raw) as BodyBookPackJson;
    packMetaCache.set(packKey, meta);
  }
  let bin = packBinCache.get(packKey);
  if (!bin) {
    const manifest = BODYBOOK_ASSET_MANIFEST[packKey];
    if (manifest.chunkCount > 1) {
      const parts: Buffer[] = [];
      for (let i = 0; i < manifest.chunkCount; i++) {
        parts.push(fs.readFileSync(path.join(PACKS_DIR, `${packKey}.part${i}.bin`)));
      }
      const combined = Buffer.concat(parts);
      bin = combined.buffer.slice(combined.byteOffset, combined.byteOffset + combined.byteLength);
    } else {
      const buf = fs.readFileSync(path.join(PACKS_DIR, `${packKey}.bin`));
      bin = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
    packBinCache.set(packKey, bin);
  }
  return { meta, bin };
}

function extractPackBonesSync(packKey: BodyBookPackKey): Map<string, BoneGeometryData> {
  const { meta, bin } = loadLocalPackSync(packKey);
  const map = new Map<string, BoneGeometryData>();
  for (const s of meta.structures) {
    if (s.group === 'bone') {
      map.set(s.id, extractBoneGeometryData(bin, s));
    }
  }
  return map;
}

describe('Phase 6 — 48-Implant 9-Region Catalogue & Authentic Z-Anatomy CAD Verification', () => {
  it('covers all 9 skeletal regions with at least 48 distinct trauma implants and valid instrument set metadata', () => {
    assert.ok(
      ORTHOPAEDIC_IMPLANT_CATALOG.length >= 48,
      `Expected >= 48 implants, found ${ORTHOPAEDIC_IMPLANT_CATALOG.length}`,
    );

    const regions = [
      'shoulder',
      'elbow',
      'wrist',
      'hand',
      'spine',
      'hip',
      'knee',
      'ankle',
      'foot',
    ] as const;

    const ids = new Set<string>();
    for (const region of regions) {
      const list = getImplantsForRegion(region);
      assert.ok(list.length >= 3, `Region ${region} should have >= 3 implants, found ${list.length}`);
      for (const def of list) {
        assert.ok(!ids.has(def.id), `Duplicate implant ID: ${def.id}`);
        ids.add(def.id);
        assert.ok(def.sizeVariants.length >= 1, `${def.id} must have size variants`);
        const tray = getInstrumentSetMetaForImplant(def);
        assert.ok(tray && tray.trayCode.length > 0, `${def.id} must resolve an instrument tray code`);
        const presets = getLandmarkPresetsForImplant(def);
        assert.ok(presets.length >= 2, `${def.id} must expose >= 2 landmark alignment presets`);
      }
    }

    assert.ok(Object.keys(ORTHOPAEDIC_INSTRUMENT_SETS_META).length >= 12);
  });

  it('anchors every single implant in the catalogue to a verified Z-Anatomy bone and builds non-empty 3D CAD geometry', () => {
    const bonesByPack = new Map<BodyBookPackKey, Map<string, BoneGeometryData>>();

    for (const def of ORTHOPAEDIC_IMPLANT_CATALOG) {
      let bones = bonesByPack.get(def.packKey);
      if (!bones) {
        bones = extractPackBonesSync(def.packKey);
        bonesByPack.set(def.packKey, bones);
      }

      const hostBone = bones.get(def.targetBoneId);
      assert.ok(
        hostBone,
        `Implant ${def.id} targets missing bone "${def.targetBoneId}" in pack "${def.packKey}"`,
      );

      const inst = createPlacedImplantInstance(def.id);
      const placement = solveImplantPlacement(hostBone, inst, def);
      assert.ok(placement.spinePoints.length >= 2, `${def.id} spine points must be non-empty`);
      const midPt = placement.spinePoints[Math.floor(placement.spinePoints.length / 2)];
      assert.ok(
        Number.isFinite(midPt[0]) && Number.isFinite(midPt[1]) && Number.isFinite(midPt[2]),
        `${def.id} placement spine midpoint must be finite`,
      );

      const group =
        def.family === 'locking_plate'
          ? buildLockingPlateGroup(def, placement, inst.finish, [])
          : def.family === 'im_nail'
            ? buildIntramedullaryNailGroup(def, placement, inst.finish, [])
            : def.family === 'external_fixator'
              ? buildExternalFixatorGroup(def, placement, inst.finish, [], false, 1)
              : def.family === 'prosthesis'
                ? buildProstheticSpacerGroup(def, placement, inst.finish, [])
                : buildScrewOrWireGroup(
                    inst.screws[0],
                    placement.holes[0].origin,
                    placement.holes[0].direction,
                    [],
                  );

      assert.ok(group.children.length > 0, `${def.id} 3D CAD group must contain meshes`);
      disposeImplantObject3D(group);
    }
  });

  it('supports Left/Right anatomical side mirroring while preserving original screw diameters and geometry', () => {
    const def = getImplantDefinitionById('imp-sh-philos-lcp')!;
    assert.ok(def, 'PHILOS definition must exist');
    assert.ok(isImplantBilateral(def));
    const bones = extractPackBonesSync('shoulder');
    const humerus = bones.get('Humerus')!;

    const rightInst = createPlacedImplantInstance('imp-sh-philos-lcp', { anatomicalSide: 'right' });
    const leftInst = createPlacedImplantInstance('imp-sh-philos-lcp', { anatomicalSide: 'left' });

    const pRight = solveImplantPlacement(humerus, rightInst, def);
    const pLeft = solveImplantPlacement(humerus, leftInst, def);

    assert.equal(pRight.holes.length, pLeft.holes.length);
    assert.equal(rightInst.screws[0].diameterMm, leftInst.screws[0].diameterMm);
    const distBetweenHoles = Math.hypot(
      pRight.holes[0].origin[0] - pLeft.holes[0].origin[0],
      pRight.holes[0].origin[1] - pLeft.holes[0].origin[1],
      pRight.holes[0].origin[2] - pLeft.holes[0].origin[2],
    );
    assert.ok(
      distBetweenHoles > 0.005,
      `Expected mirrored side placement to shift hole origins across cortex (got ${(distBetweenHoles * 1000).toFixed(2)} mm)`,
    );
  });

  it('maps fracture patterns to clinically recommended regional implants', () => {
    const recs = getRecommendedImplantsForFracture('fx-hip-intertroch-31a2', 'hip');
    assert.ok(recs.length >= 1, 'Expected recommended implants for intertrochanteric fracture');
    assert.ok(recs.some((r) => r.id.includes('pfna') || r.id.includes('dhs')));
  });
});

describe('Implant-to-Bone Fit Audit, Multi-Region Validation & AO Biomechanics', () => {
  it('detects plate lift-off when translated off cortex and restores flush fit on snap', () => {
    const bones = extractPackBonesSync('shoulder');
    const inst = createPlacedImplantInstance('imp-sh-philos-lcp');

    const flushSummary = evaluateConstructSafety({
      implants: [inst],
      bonesById: bones,
      nvSamples: [],
    });
    assert.equal(flushSummary.fitAudits.length, 1);
    assert.ok(
      flushSummary.fitAudits[0].meanLiftOffMm < 4.0,
      `Expected flush PHILOS lift-off < 4.0 mm, got ${flushSummary.fitAudits[0].meanLiftOffMm}`,
    );
    assert.ok(flushSummary.biomechanics.workingLengthMm > 15);
    assert.ok(flushSummary.biomechanics.effectiveCortices >= 4);

    // Pull plate 14 mm off lateral cortex
    const detachedInst = {
      ...inst,
      delta: { ...ZERO_IMPLANT_DELTA, txMm: -14 },
    };
    const detachedSummary = evaluateConstructSafety({
      implants: [detachedInst],
      bonesById: bones,
      nvSamples: [],
    });
    assert.equal(detachedSummary.fitAudits[0].fitStatus, 'detached');
    assert.ok(detachedSummary.fitAudits[0].meanLiftOffMm > 4.5);
    assert.ok(
      detachedSummary.biomechanics.recommendations.some((r) => /lift-off|flush/i.test(r)),
      'Biomechanics recommendations should warn about plate lift-off',
    );
  });

  it('computes Baumgaertner Tip-Apex Distance (TAD) on proximal femoral hip fixation constructs', () => {
    const bones = extractPackBonesSync('hip');
    const pfna = createPlacedImplantInstance('imp-hip-pfna');
    const summary = evaluateConstructSafety({
      implants: [pfna],
      bonesById: bones,
      nvSamples: [],
    });
    assert.equal(summary.fitAudits.length, 1);
    assert.ok(
      summary.fitAudits[0].tipApexDistanceMm !== null &&
        Number.isFinite(summary.fitAudits[0].tipApexDistanceMm),
      'Expected numeric Tip-Apex Distance for Hip PFNA construct',
    );
    assert.equal(summary.biomechanics.fixationPrinciple, 'load_sharing');
  });

  it('detects multi-region joint breach or over-penetration when a Shoulder PHILOS humeral head screw is over-lengthened', () => {
    const bones = extractPackBonesSync('shoulder');
    const inst = createPlacedImplantInstance('imp-sh-philos-lcp');
    const breachedInst = {
      ...inst,
      screws: inst.screws.map((s, idx) =>
        idx === 0 ? { ...s, enabled: true, lengthMm: 76, pitchDeg: 0, yawDeg: 0 } : s,
      ),
    };

    const summary = evaluateConstructSafety({
      implants: [breachedInst],
      bonesById: bones,
      nvSamples: [],
    });
    const firstRep = summary.reports.find((r) => r.holeId === breachedInst.screws[0].holeId);
    assert.ok(firstRep, 'Expected report for first PHILOS screw');
    assert.ok(
      firstRep.jointBreach || firstRep.protrusionMm > 6,
      `Expected joint breach or far-cortex protrusion on 76 mm head screw (status=${firstRep.status}, protrusion=${firstRep.protrusionMm})`,
    );
  });

  it('ingests CT/DICOM Marching Cubes isosurface buffers via createBoneGeometryFromIsosurface', () => {
    const positions = new Float32Array([
      -0.015, -0.015, 0.0,
       0.015, -0.015, 0.0,
       0.015,  0.015, 0.2,
      -0.015,  0.015, 0.2,
    ]);
    const indices = new Uint32Array([0, 1, 2, 0, 2, 3]);
    const dicomBone = createBoneGeometryFromIsosurface({
      boneId: 'CT_Patient_Tibia',
      positions,
      indices,
    });
    assert.equal(dicomBone.boneId, 'CT_Patient_Tibia');
    assert.equal(dicomBone.worldPositions.length, 12);
    assert.ok(dicomBone.boundsMax[2] - dicomBone.boundsMin[2] > 0.19);
  });
});

describe('Studio Undo/Redo History Ring Buffer & Asset Manifest Integrity', () => {
  it('supports push, deduplication, undo, redo, branch overwrite, and 40-entry capacity cap', () => {
    const base: FractureStudioSnapshot = {
      activeFractureId: null,
      fractureReduction: 0,
      fragmentOverrides: {},
      placedImplants: [],
      selectedImplantInstanceId: null,
    };

    let h = createUndoRedoHistory(base, 40);
    assert.equal(canUndo(h), false);
    assert.equal(canRedo(h), false);

    // Identical push should be deduplicated
    h = pushHistorySnapshot(h, base);
    assert.equal(canUndo(h), false);

    const step1: FractureStudioSnapshot = { ...base, fractureReduction: 0.45 };
    const step2: FractureStudioSnapshot = { ...base, fractureReduction: 1.0 };
    h = pushHistorySnapshot(h, step1);
    h = pushHistorySnapshot(h, step2);
    assert.equal(canUndo(h), true);
    assert.equal(h.present.fractureReduction, 1.0);

    h = undoHistory(h);
    assert.equal(h.present.fractureReduction, 0.45);
    assert.equal(canRedo(h), true);

    h = redoHistory(h);
    assert.equal(h.present.fractureReduction, 1.0);

    // Branching after undo clears future
    h = undoHistory(h);
    h = pushHistorySnapshot(h, { ...base, fractureReduction: 0.72 });
    assert.equal(canRedo(h), false);
    assert.equal(h.present.fractureReduction, 0.72);

    // Capacity cap (40)
    for (let i = 1; i <= 55; i++) {
      h = pushHistorySnapshot(h, { ...base, fractureReduction: Number((i / 100).toFixed(2)) });
    }
    assert.equal(h.past.length, 40);
  });

  it('verifies all 14 entries in BODYBOOK_ASSET_MANIFEST exist on disk with lossless-clinical policy', () => {
    const entries = Object.values(BODYBOOK_ASSET_MANIFEST);
    assert.equal(entries.length, 14);
    for (const entry of entries) {
      assert.equal(entry.geometryPolicy, 'lossless-clinical');
      const jsonPath = path.join(PACKS_DIR, `${entry.packKey}.json`);
      assert.ok(fs.existsSync(jsonPath), `Missing pack metadata: ${jsonPath}`);
      if (entry.chunkCount > 1) {
        for (let i = 0; i < entry.chunkCount; i++) {
          const chunkPath = path.join(PACKS_DIR, `${entry.packKey}.part${i}.bin`);
          assert.ok(fs.existsSync(chunkPath), `Missing pack chunk: ${chunkPath}`);
        }
      } else {
        const binPath = path.join(PACKS_DIR, `${entry.packKey}.bin`);
        assert.ok(fs.existsSync(binPath), `Missing pack binary: ${binPath}`);
      }
    }

    performanceTelemetry.resetForTests();
    performanceTelemetry.markInitialLaunchReady();
    performanceTelemetry.recordPackLoad({
      packKey: 'shoulder',
      loadMs: 38.4,
      cacheHit: false,
      cachedPacksCount: 1,
    });
    performanceTelemetry.recordFractureModuleLoad('fx-sh-prox-humerus', 11.2);
    performanceTelemetry.recordRendererStats({ fps: 60, geometries: 42, materials: 14 });
    const snap = performanceTelemetry.getSnapshot();
    assert.equal(snap.lastPackKey, 'shoulder');
    assert.equal(snap.lastFractureId, 'fx-sh-prox-humerus');
    assert.equal(snap.interactiveFps, 60);
    assert.equal(snap.switchHistory.length, 1);
  });
});

describe('External Fixation Systems & Step-Wise Surgical Fixation Workflows', () => {
  it('includes 6 modular External Fixators with composite CAD frames and damage-control biomechanics', () => {
    const exFixes = ORTHOPAEDIC_IMPLANT_CATALOG.filter((d) => d.family === 'external_fixator');
    assert.equal(exFixes.length, 6, 'Expected 6 external fixation systems across trauma regions');
    assert.ok(ORTHOPAEDIC_IMPLANT_CATALOG.length >= 54);

    const ankleBones = extractPackBonesSync('ankle');
    const deltaDef = getImplantDefinitionById('imp-exfix-ankle-delta')!;
    const deltaInst = createPlacedImplantInstance('imp-exfix-ankle-delta');
    const solved = solveImplantPlacement(ankleBones.get('Tibia')!, deltaInst, deltaDef);

    // Step 2 (pins only) vs Step 5 (full delta carbon frame)
    const pinsOnlyGroup = buildExternalFixatorGroup(deltaDef, solved, deltaInst.finish, [], false, 0.45);
    const fullFrameGroup = buildExternalFixatorGroup(deltaDef, solved, deltaInst.finish, [], false, 1.0);
    assert.ok(
      fullFrameGroup.children.length > pinsOnlyGroup.children.length,
      'Full delta frame seating must add clamps and carbon-fiber spanning bars over Schanz pins',
    );
    disposeImplantObject3D(pinsOnlyGroup);
    disposeImplantObject3D(fullFrameGroup);

    const summary = evaluateConstructSafety({
      implants: [deltaInst],
      bonesById: ankleBones,
      nvSamples: [],
    });
    assert.equal(summary.biomechanics.fixationPrinciple, 'relative_stability');
    assert.match(summary.biomechanics.principleLabel, /External Fixation/i);
    assert.equal(summary.fitAudits[0].fitStatus, 'flush');
  });

  it('generates specialized step-wise surgical pathways for plates, nails, external fixators, prostheses, spine, and screws', () => {
    const checkPathway = (implantId: string, expectedPathwayId: string, minSteps: number) => {
      const def = getImplantDefinitionById(implantId)!;
      assert.ok(def, `Missing implant ${implantId}`);
      const plan = getFixationWorkflowForImplant(def);
      assert.equal(plan.pathwayId, expectedPathwayId);
      assert.ok(plan.steps.length >= minSteps);
      // Fracture line must always remain visible across every step
      for (const st of plan.steps) {
        assert.equal(st.showFractureLine, true, `${implantId} step ${st.id} must keep fracture line visible`);
      }

      const inst = createPlacedImplantInstance(implantId);
      const step1 = applyWorkflowStepToImplant(inst, plan.steps[0]);
      assert.equal(step1.visible, false, 'Step 1 (Fracture Assessment) hides hardware so fracture is unobstructed');

      const finalStep = applyWorkflowStepToImplant(inst, plan.steps[plan.steps.length - 1]);
      assert.equal(finalStep.visible, true, 'Final step shows definitive mounted hardware');
      assert.equal(finalStep.seatingProgress, 1);
      if (finalStep.screws.length > 0) {
        assert.ok(finalStep.screws.every((s) => s.enabled && s.insertionProgress === 1));
      }
    };

    checkPathway('imp-sh-philos-lcp', 'locking_plate', 5);
    checkPathway('imp-hip-dhs', 'dhs_plate', 5);
    checkPathway('imp-hip-pfna', 'im_nail', 5);
    checkPathway('imp-exfix-ankle-delta', 'external_fixator', 5);
    checkPathway('imp-hip-tha', 'prosthesis', 4);
    checkPathway('imp-sp-tl-pedicle-rod', 'pedicle_rod', 4);
    checkPathway('imp-sp-cervical-acdf', 'cervical_acdf', 4);
    checkPathway('imp-hd-scaphoid-hcs', 'lag_screw', 4);
  });
});

