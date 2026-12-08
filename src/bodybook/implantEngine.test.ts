import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { BodyBookPackJson, ZAnatomyNvPackJson } from './types';
import {
  ORTHOPAEDIC_IMPLANT_CATALOG,
  createPlacedImplantInstance,
  deleteImplantConstruct,
  loadSavedImplantConstructs,
  saveImplantConstruct,
} from './implantCatalog';
import {
  buildActiveHoleInstrumentGroup,
  buildImNailingStageInstrumentsGroup,
  buildIntramedullaryNailGroup,
  buildLockingPlateGroup,
  buildProstheticSpacerGroup,
  buildScrewOrWireGroup,
  buildSurgicalInstrumentGroup,
  computeMedullaryCanalSamples,
  extractBoneGeometryData,
  measureHoleDepthMm,
  solveImplantPlacement,
} from './implantGeometry';
import {
  buildNeurovascularSpatialIndex,
  evaluateConstructSafety,
} from './implantSafetyEngine';
import {
  SURGICAL_PROCEDURES,
  buildImplantsForProcedureStep,
  getProcedureById,
} from './surgicalProcedureEngine';
import {
  IM_NAILING_STAGES,
  analyzeTibialCanalGeometry,
  buildImNailingImplantInstance,
  createDefaultImNailingSession,
  evaluateEntryPointAccuracy,
  evaluateReamingClearance,
  transitionImNailingStage,
} from './imNailingEngine';

function loadAnkleFixtures() {
  const root = process.cwd();
  const packJson = JSON.parse(
    fs.readFileSync(path.join(root, 'public/bodybook10/packs/ankle.json'), 'utf8'),
  ) as BodyBookPackJson;
  const packBuf = fs.readFileSync(path.join(root, 'public/bodybook10/packs/ankle.bin'));
  const packBin = packBuf.buffer.slice(packBuf.byteOffset, packBuf.byteOffset + packBuf.byteLength);

  const nvJson = JSON.parse(
    fs.readFileSync(path.join(root, 'public/zanatomy-nv/ankle.json'), 'utf8'),
  ) as ZAnatomyNvPackJson;
  const nvBuf = fs.readFileSync(path.join(root, 'public/zanatomy-nv/ankle.bin'));
  const nvBin = nvBuf.buffer.slice(nvBuf.byteOffset, nvBuf.byteOffset + nvBuf.byteLength);

  const tibiaStruct = packJson.structures.find((s) => s.id === 'Tibia');
  const fibulaStruct = packJson.structures.find((s) => s.id === 'Fibula');
  const talusStruct = packJson.structures.find((s) => s.id === 'Talus');
  assert.ok(tibiaStruct && fibulaStruct && talusStruct, 'Tibia, Fibula, and Talus exist in ankle.json');

  const tibia = extractBoneGeometryData(packBin, tibiaStruct);
  const fibula = extractBoneGeometryData(packBin, fibulaStruct);
  const talus = extractBoneGeometryData(packBin, talusStruct);
  const bonesById = new Map([
    ['Tibia', tibia],
    ['Fibula', fibula],
    ['Talus', talus],
  ]);

  const nvSamples = buildNeurovascularSpatialIndex({
    overlayKey: 'ankle',
    meta: nvJson,
    bin: nvBin,
    sourceLabel: 'disk-test',
  });

  return { tibia, fibula, talus, bonesById, nvSamples };
}

test('all 6 modular orthopaedic implant families exist and solve cleanly on authentic Z-Anatomy Tibia & Fibula', () => {
  const { bonesById } = loadAnkleFixtures();
  const families = new Set(ORTHOPAEDIC_IMPLANT_CATALOG.map((d) => d.family));
  assert.ok(families.has('locking_plate'));
  assert.ok(families.has('im_nail'));
  assert.ok(families.has('screw'));
  assert.ok(families.has('k_wire'));
  assert.ok(families.has('prosthesis'));

  for (const def of ORTHOPAEDIC_IMPLANT_CATALOG) {
    const bone = bonesById.get(def.targetBoneId);
    assert.ok(bone, `Target bone ${def.targetBoneId} exists for ${def.id}`);
    const inst = createPlacedImplantInstance(def.id);
    const solved = solveImplantPlacement(bone, inst, def);

    assert.ok(solved.spinePoints.length >= 10, `${def.id} has smooth spine points`);
    for (const p of solved.spinePoints) {
      assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]));
    }

    // Verify procedural Three.js CAD mesh builders create valid non-empty groups
    if (def.family === 'locking_plate') {
      const grp = buildLockingPlateGroup(def, solved, inst.finish, []);
      assert.ok(grp.children.length >= 1 + solved.holes.length * 2);
    } else if (def.family === 'im_nail') {
      const grp = buildIntramedullaryNailGroup(def, solved, inst.finish, []);
      assert.ok(grp.children.length >= 4);
    } else if (def.family === 'prosthesis') {
      const grp = buildProstheticSpacerGroup(def, solved, inst.finish, []);
      assert.equal(grp.children.length, 3);
    }

    for (const sc of inst.screws) {
      const hole = solved.holes.find((h) => h.holeId === sc.holeId);
      assert.ok(hole, `Hole ${sc.holeId} resolved for ${def.id}`);
      const screwGrp = buildScrewOrWireGroup(sc, hole.origin, hole.direction, []);
      assert.ok(screwGrp.children.length >= 2);
    }
  }
});

test('medullary canal solver captures true Tibia canal centerline and Layer 7 instruments build cleanly', () => {
  const { tibia } = loadAnkleFixtures();
  const canal = computeMedullaryCanalSamples(tibia, 0.08, 0.92, 16);
  assert.equal(canal.length, 16);
  // Distal to proximal Z should be strictly ascending
  for (let i = 1; i < canal.length; i++) {
    assert.ok(canal[i].z > canal[i - 1].z);
  }

  for (const instId of [
    'inst-hohmann-medial',
    'inst-hohmann-lateral',
    'inst-weber-clamp',
    'inst-drill-sleeve',
    'inst-nail-jig',
  ] as const) {
    const grp = buildSurgicalInstrumentGroup(instId, tibia, []);
    assert.ok(grp.children.length >= 2, `Instrument ${instId} builds multi-part geometry`);
  }
});

test('safety collision engine detects real bicortical purchase, intentional joint breach, over-penetration, and NV proximity', () => {
  const { bonesById, talus, nvSamples } = loadAnkleFixtures();
  assert.ok(nvSamples.length >= 6, 'Extracts real ankle neurovascular spatial samples');

  // 1) Default Anteromedial Distal Tibia LCP should achieve clean bone purchase with zero joint breaches
  const plate = createPlacedImplantInstance('imp-dt-am-lcp');
  const baseline = evaluateConstructSafety({
    implants: [plate],
    bonesById,
    jointBone: talus,
    nvSamples,
  });
  assert.equal(baseline.totalActiveScrews, plate.screws.filter((s) => s.enabled).length);
  const jointBreachesBaseline = baseline.reports.filter((r) => r.jointBreach);
  assert.equal(jointBreachesBaseline.length, 0, 'Default distal raft screws clear the tibiotalar joint');
  assert.ok(
    baseline.reports.every((r) => r.bicorticalPurchaseMm > 10),
    'All plate screws purchase real Z-Anatomy Tibia bone',
  );

  // 2) Intentionally angle distal raft screw inferiorly (-25 deg) & lengthen -> MUST trigger Joint Breach!
  const breachedPlate = createPlacedImplantInstance('imp-dt-am-lcp');
  breachedPlate.screws[0].pitchDeg = -28;
  breachedPlate.screws[0].lengthMm = 54;
  const breachAudit = evaluateConstructSafety({
    implants: [breachedPlate],
    bonesById,
    jointBone: talus,
    nvSamples,
  });
  assert.equal(breachAudit.reports[0].status, 'joint_breach');
  assert.equal(breachAudit.overallStatus, 'critical');

  // 3) Intentionally over-lengthen a shaft screw to 46mm -> MUST trigger over-penetration!
  const overPlate = createPlacedImplantInstance('imp-dt-am-lcp');
  const shaftScrew = overPlate.screws.find((s) => s.holeId === 'am-s2')!;
  shaftScrew.lengthMm = 46;
  const overAudit = evaluateConstructSafety({
    implants: [overPlate],
    bonesById,
    jointBone: talus,
    nvSamples,
  });
  const shaftReport = overAudit.reports.find((r) => r.holeId === 'am-s2')!;
  assert.ok(shaftReport.protrusionMm > 8, `Expected >8mm far-cortex protrusion, got ${shaftReport.protrusionMm}`);
  assert.equal(shaftReport.status, 'overpenetrated');

  // 4) Tibial IM nail construct evaluates cleanly with all 5 interlocking bolts
  const nail = createPlacedImplantInstance('imp-tib-im-nail');
  const nailAudit = evaluateConstructSafety({
    implants: [nail],
    bonesById,
    jointBone: talus,
    nvSamples,
  });
  assert.equal(nailAudit.totalActiveScrews, 5);
  assert.equal(nailAudit.reports.filter((r) => r.jointBreach).length, 0, 'IM nail distal bolts clear tibiotalar joint');
});

test('Phase 5–6 Surgical Procedure Engine materializes all 7 steps cleanly across Distal Tibia prototypes', () => {
  assert.ok(SURGICAL_PROCEDURES.length >= 3);
  for (const proc of SURGICAL_PROCEDURES) {
    assert.equal(proc.steps.length, 7, `${proc.id} has all 7 structured operative steps`);
    assert.ok(getProcedureById(proc.id));
    // Step 0 (assessment) has 0 implants; Step 6 (final verification) has active implants & fluoroscopy enabled
    assert.equal(buildImplantsForProcedureStep(proc, 0).length, 0);
    const finalImplants = buildImplantsForProcedureStep(proc, 6);
    assert.ok(finalImplants.length >= 1, `${proc.id} final step includes definitive hardware`);
    assert.equal(proc.steps[6].enableFluoroscopy, true);
  }
});

test('localStorage implant construct persistence round-trips cleanly', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const plate = createPlacedImplantInstance('imp-dt-am-lcp');
  const afterSave = saveImplantConstruct(
    {
      name: 'Pilon 43-C3 Medial LCP Test',
      regionId: 'ankle',
      packKey: 'ankle',
      fractureId: 'fx-ankle-pilon-43c3',
      reductionProgress: 1,
      implants: [plate],
      fluoroscopyMode: true,
    },
    mockStorage,
  );
  assert.equal(afterSave.length, 1);

  const loaded = loadSavedImplantConstructs(mockStorage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].name, 'Pilon 43-C3 Medial LCP Test');
  assert.equal(loaded[0].implants[0].definitionId, 'imp-dt-am-lcp');

  const afterDel = deleteImplantConstruct(loaded[0].id, mockStorage);
  assert.equal(afterDel.length, 0);
});

test('Per-hole depth gauge measures real Z-Anatomy far cortex and all 4 composite hole tools build cleanly', () => {
  const { tibia } = loadAnkleFixtures();
  const plate = createPlacedImplantInstance('imp-dt-am-lcp');
  const solved = solveImplantPlacement(tibia, plate);
  const firstHole = solved.holes[0];
  assert.ok(firstHole);

  const depth = measureHoleDepthMm(tibia, firstHole.origin, firstHole.direction);
  assert.ok(depth.rawFarCortexMm !== null && depth.rawFarCortexMm > 20 && depth.rawFarCortexMm < 65);
  assert.ok(depth.recommendedScrewMm !== null && depth.recommendedScrewMm % 2 === 0);

  for (const tool of ['drill_sleeve', 'power_drill', 'depth_gauge', 'screwdriver'] as const) {
    const grp = buildActiveHoleInstrumentGroup({
      tool,
      origin: firstHole.origin,
      direction: firstHole.direction,
      targetDepthMm: depth.recommendedScrewMm!,
      progress: 0.8,
      clipPlanes: [],
    });
    assert.ok(grp && grp.children.length >= 4, `Per-hole tool ${tool} builds composite 3D geometry`);
  }
});

test('Dedicated 6-stage IM Nailing engine analyzes real Tibia canal, grades entry offsets, audits reaming fit, and builds stage hardware', () => {
  const { tibia, bonesById, talus, nvSamples } = loadAnkleFixtures();
  assert.equal(IM_NAILING_STAGES.length, 6);

  const metrics = analyzeTibialCanalGeometry(tibia);
  assert.ok(metrics.measuredIsthmusMm >= 8.0 && metrics.measuredIsthmusMm <= 13.5);
  assert.ok(metrics.canalLengthMm >= 260 && metrics.canalLengthMm <= 420);
  assert.ok(metrics.centerline.length >= 16);

  // Entry-point biomechanical grading
  const ideal = evaluateEntryPointAccuracy(metrics, 0, 0);
  assert.equal(ideal.grade, 'optimal');

  const lateralErr = evaluateEntryPointAccuracy(metrics, -7.0, 0);
  assert.equal(lateralErr.grade, 'malaligned');
  assert.ok(lateralErr.consequence.toLowerCase().includes('valgus'));

  const posteriorErr = evaluateEntryPointAccuracy(metrics, 0, 6.0);
  assert.equal(posteriorErr.grade, 'malaligned');
  assert.ok(posteriorErr.consequence.toLowerCase().includes('intra-articular'));

  // Reaming clearance audit
  const session = createDefaultImNailingSession();
  const optimalReam = evaluateReamingClearance(
    { ...session, nailVariantId: 'im-10x315', reamingEnabled: true, reamerDiameterMm: 11.5 },
    metrics,
  );
  assert.equal(optimalReam.status, 'optimal');

  const underReam = evaluateReamingClearance(
    { ...session, nailVariantId: 'im-10x315', reamingEnabled: true, reamerDiameterMm: 9.5 },
    metrics,
  );
  assert.equal(underReam.status, 'under_reamed');

  const overReam = evaluateReamingClearance(
    { ...session, nailVariantId: 'im-9x300', reamingEnabled: true, reamerDiameterMm: 12.5 },
    metrics,
  );
  assert.equal(overReam.status, 'over_reamed');

  // Stage progression: Stages 1-3 have no nail yet; Stage 5-6 materialize nail + 5 safe interlocking bolts
  let cur = createDefaultImNailingSession();
  assert.equal(buildImNailingImplantInstance(cur), null);

  cur = transitionImNailingStage(cur, 'guidewire');
  assert.equal(buildImNailingImplantInstance(cur), null);
  const gwGrp = buildImNailingStageInstrumentsGroup({
    stage: cur.stage,
    idealEntryPoint: metrics.idealEntryPoint,
    actualEntryPoint: ideal.actualEntryPoint,
    entryGrade: ideal.grade,
    centerline: metrics.centerline,
    guidewireProgress: cur.guidewireProgress,
    reamingEnabled: cur.reamingEnabled,
    reamerDiameterMm: cur.reamerDiameterMm,
    reamerProgress: cur.reamerProgress,
    bone: tibia,
    clipPlanes: [],
  });
  assert.ok(gwGrp.children.length >= 3, 'Guidewire stage builds wire + olive ball tip + T-handle');

  cur = transitionImNailingStage(cur, 'reaming');
  const reamGrp = buildImNailingStageInstrumentsGroup({
    stage: cur.stage,
    idealEntryPoint: metrics.idealEntryPoint,
    actualEntryPoint: ideal.actualEntryPoint,
    entryGrade: ideal.grade,
    centerline: metrics.centerline,
    guidewireProgress: cur.guidewireProgress,
    reamingEnabled: cur.reamingEnabled,
    reamerDiameterMm: cur.reamerDiameterMm,
    reamerProgress: cur.reamerProgress,
    bone: tibia,
    clipPlanes: [],
  });
  assert.ok(reamGrp.children.length >= 6, 'Reaming stage builds guidewire + flexible reamer shaft & cutting head');

  cur = transitionImNailingStage(cur, 'locking');
  const lockedNail = buildImNailingImplantInstance(cur);
  assert.ok(lockedNail, 'Locking stage materializes seated tibial nail');
  assert.equal(lockedNail.screws.filter((s) => s.enabled).length, 5);
  const lockSafety = evaluateConstructSafety({
    implants: [lockedNail],
    bonesById,
    jointBone: talus,
    nvSamples,
  });
  assert.equal(lockSafety.totalActiveScrews, 5);
  assert.equal(lockSafety.criticalCount, 0);
});
