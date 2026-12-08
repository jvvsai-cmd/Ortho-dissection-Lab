import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ORTHOPAEDIC_FRACTURE_CATALOG,
  deleteFractureCase,
  getAllFragmentsForFracture,
  getFracturesForRegion,
  loadSavedFractureCases,
  saveFractureCase,
} from './fractureCatalog';
import {
  REDUCTION_MANEUVER_PRESETS,
  buildFragmentThreeGeometry,
  computeEffectiveFragmentDelta,
  evaluateReductionManeuverAtTime,
  evaluateReductionTelemetry,
  splitBoneMeshForFracture,
} from './fractureMeshSplitter';
import type { BodyBookPackJson } from './types';
import { DISSECTION_REGION_ORDER } from '../dissection/anatomyData';

const PACKS_DIR = path.resolve(process.cwd(), 'public/bodybook10/packs');
const packCache = new Map<string, { meta: BodyBookPackJson; bin: ArrayBuffer }>();

function loadDiskPack(packKey: string): { meta: BodyBookPackJson; bin: ArrayBuffer } {
  const cached = packCache.get(packKey);
  if (cached) return cached;
  const meta = JSON.parse(
    fs.readFileSync(path.join(PACKS_DIR, `${packKey}.json`), 'utf8'),
  ) as BodyBookPackJson;
  const buf = fs.readFileSync(path.join(PACKS_DIR, `${packKey}.bin`));
  const bin = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const entry = { meta, bin };
  packCache.set(packKey, entry);
  return entry;
}

test('All 9 orthopaedic regions have curated 3D fracture patterns with unique IDs', () => {
  assert.ok(ORTHOPAEDIC_FRACTURE_CATALOG.length >= 50, 'Expected >= 50 fracture patterns');

  const ids = new Set<string>();
  for (const fx of ORTHOPAEDIC_FRACTURE_CATALOG) {
    assert.ok(!ids.has(fx.id), `Duplicate fracture ID: ${fx.id}`);
    ids.add(fx.id);
  }

  for (const regionId of DISSECTION_REGION_ORDER) {
    const regionFx = getFracturesForRegion(regionId);
    assert.ok(regionFx.length >= 5, `Region ${regionId} should have at least 5 fracture patterns`);
  }
});

test('Every fracture pattern splits authentic Z-Anatomy bone meshes cleanly into non-empty fragments, cancellous caps, and fracture loops', () => {
  for (const fx of ORTHOPAEDIC_FRACTURE_CATALOG) {
    const { meta, bin } = loadDiskPack(fx.packKey);
    const byId = new Map(meta.structures.map((s) => [s.id, s]));

    assert.ok(
      byId.has(fx.focusBoneId),
      `${fx.id}: focusBoneId "${fx.focusBoneId}" missing in pack "${fx.packKey}"`,
    );

    for (const bonePlan of fx.bonePlans) {
      const struct = byId.get(bonePlan.boneId);
      assert.ok(
        struct && struct.group === 'bone',
        `${fx.id}: target bone "${bonePlan.boneId}" missing or not a bone in pack "${fx.packKey}"`,
      );

      const result = splitBoneMeshForFracture(bin, struct, bonePlan);
      assert.equal(
        result.fragments.length,
        bonePlan.fragments.length,
        `${fx.id} (${bonePlan.boneId}): expected ${bonePlan.fragments.length} non-empty fragments, got ${result.fragments.length}`,
      );
      assert.ok(
        result.fractureLoops.length >= 1,
        `${fx.id} (${bonePlan.boneId}): expected at least 1 cortical fracture perimeter loop`,
      );

      for (const frag of result.fragments) {
        assert.ok(
          frag.triangleCount >= 12,
          `${fx.id} (${bonePlan.boneId} -> ${frag.id}): fragment too small (${frag.triangleCount} tris)`,
        );
        assert.ok(
          frag.cancellousPositions.length >= 9,
          `${fx.id} (${bonePlan.boneId} -> ${frag.id}): expected exposed cancellous cap triangles`,
        );
        for (const c of frag.centroid) {
          assert.ok(Number.isFinite(c), `${fx.id} (${frag.id}): non-finite centroid`);
        }

        // Verify Three.js multi-material BufferGeometry assembly
        const geo = buildFragmentThreeGeometry(frag);
        assert.ok(geo.attributes.position.count > 0);
        assert.ok(geo.groups.length >= 2);
        geo.dispose();
      }
    }
  }
});

test('Reduction progress and alignment telemetry converge cleanly to 0 mm / 0 deg Anatomic at 100% reduction', () => {
  const pilon = ORTHOPAEDIC_FRACTURE_CATALOG.find((f) => f.id === 'fx-ankle-pilon-43c3');
  assert.ok(pilon);
  const frags = getAllFragmentsForFracture(pilon);

  const preOp = evaluateReductionTelemetry(frags, 0, {}, pilon.articular);
  assert.equal(preOp.status, 'Displaced');
  assert.ok(preOp.maxDisplacementMm > 5);
  assert.ok(preOp.maxAngulationDeg > 5);

  const mid = evaluateReductionTelemetry(frags, 0.5, {}, pilon.articular);
  assert.ok(mid.maxDisplacementMm < preOp.maxDisplacementMm);

  const reduced = evaluateReductionTelemetry(frags, 1, {}, pilon.articular);
  assert.equal(reduced.status, 'Anatomic');
  assert.equal(reduced.maxDisplacementMm, 0);
  assert.equal(reduced.maxAngulationDeg, 0);

  // Manual surgeon override still registers accurately even at 100% master reduction
  const withManual = evaluateReductionTelemetry(
    frags,
    1,
    { 'pil-medial': { txMm: 4.0, ryDeg: 5.0 } },
    pilon.articular,
  );
  assert.equal(withManual.status, 'Displaced');
  assert.equal(withManual.maxDisplacementMm, 4.0);
  assert.equal(withManual.maxAngulationDeg, 5.0);

  const delta = computeEffectiveFragmentDelta(frags[1].defaultDisplacement, 1, { tzMm: 3 });
  assert.equal(delta.tzMm, 3);
  assert.equal(delta.txMm, 0);
});

test('Local browser fracture case preset storage saves, reloads, and deletes cleanly', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };

  assert.deepEqual(loadSavedFractureCases(mockStorage), []);

  const afterSave = saveFractureCase(
    {
      name: 'Pilon Pre-Reduction Teaching Case',
      regionId: 'ankle',
      packKey: 'ankle',
      fractureId: 'fx-ankle-pilon-43c3',
      reductionProgress: 0.35,
      reductionLocked: true,
      fragmentOverrides: { 'pil-chaput': { txMm: -2.5, ryDeg: -4 } },
      showFractureLines: true,
      compareGhost: true,
      ghostSoftTissue: true,
    },
    mockStorage,
  );

  assert.equal(afterSave.length, 1);
  const reloaded = loadSavedFractureCases(mockStorage);
  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0].name, 'Pilon Pre-Reduction Teaching Case');
  assert.equal(reloaded[0].reductionProgress, 0.35);
  assert.equal(reloaded[0].reductionLocked, true);
  assert.equal(reloaded[0].fragmentOverrides['pil-chaput']?.txMm, -2.5);

  const afterDelete = deleteFractureCase(reloaded[0].id, mockStorage);
  assert.equal(afterDelete.length, 0);
  assert.equal(loadSavedFractureCases(mockStorage).length, 0);
});

test('Predefined reduction demonstrations progress cleanly through staged phases to 0 mm / 0 deg Anatomic alignment', () => {
  const pilon = ORTHOPAEDIC_FRACTURE_CATALOG.find((f) => f.id === 'fx-ankle-pilon-43c3');
  assert.ok(pilon);
  const frags = getAllFragmentsForFracture(pilon);
  assert.equal(REDUCTION_MANEUVER_PRESETS.length, 2);

  for (const preset of REDUCTION_MANEUVER_PRESETS) {
    const start = evaluateReductionManeuverAtTime(frags, preset.id, 0);
    assert.equal(start.reductionProgress, 0);
    assert.equal(start.activePhaseIndex, 0);

    const mid1 = evaluateReductionManeuverAtTime(frags, preset.id, 0.35);
    const mid1Tel = evaluateReductionTelemetry(
      frags,
      mid1.reductionProgress,
      mid1.fragmentOverrides,
      pilon.articular,
    );
    const startTel = evaluateReductionTelemetry(frags, 0, {}, pilon.articular);
    assert.ok(
      mid1Tel.shorteningMm < startTel.shorteningMm,
      `${preset.id} reduces axial shortening in Phase 1`,
    );

    const end = evaluateReductionManeuverAtTime(frags, preset.id, 1);
    assert.equal(end.reductionProgress, 1);
    assert.equal(end.activePhaseIndex, preset.phases.length - 1);
    const endTel = evaluateReductionTelemetry(
      frags,
      end.reductionProgress,
      end.fragmentOverrides,
      pilon.articular,
    );
    assert.equal(endTel.status, 'Anatomic');
    assert.equal(endTel.maxDisplacementMm, 0);
    assert.equal(endTel.maxAngulationDeg, 0);
  }
});
