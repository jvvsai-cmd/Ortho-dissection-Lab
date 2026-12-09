import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BodyBookPackJson,
  BodyBookPackKey,
  LoadedBodyBookPack,
  LoadedZAnatomyNvOverlay,
  ZAnatomyNvPackJson,
} from './types';
import { packKeyToNvOverlayKey } from './neurovascularLoader';
import {
  buildPackNvSkinRig,
  buildVesselLoopGroup,
  clearNvSkinRigCache,
  computeDefaultVesselRetraction,
  computeSegmentPoseTransforms,
  deformNvMeshVertices,
  evaluateDynamicNvMobilityNote,
} from './neurovascularKinematics';

const ALL_REGIONAL_PACKS: BodyBookPackKey[] = [
  'hip',
  'knee',
  'ankle',
  'shoulder',
  'elbow',
  'forearm',
  'hand_wrist',
  'hand',
  'spine',
];

function loadRegionFixture(packKey: BodyBookPackKey): {
  pack: LoadedBodyBookPack;
  nvOverlay: LoadedZAnatomyNvOverlay;
} {
  const root = process.cwd();
  const meta = JSON.parse(
    fs.readFileSync(path.join(root, `public/bodybook10/packs/${packKey}.json`), 'utf8'),
  ) as BodyBookPackJson;
  const buf = fs.readFileSync(path.join(root, `public/bodybook10/packs/${packKey}.bin`));
  const bin = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

  const overlayKey = packKeyToNvOverlayKey(packKey);
  const nvMeta = JSON.parse(
    fs.readFileSync(path.join(root, `public/zanatomy-nv/${overlayKey}.json`), 'utf8'),
  ) as ZAnatomyNvPackJson;
  const nvBuf = fs.readFileSync(path.join(root, `public/zanatomy-nv/${overlayKey}.bin`));
  const nvBin = nvBuf.buffer.slice(nvBuf.byteOffset, nvBuf.byteOffset + nvBuf.byteLength);

  return {
    pack: { packKey, meta, bin, sourceLabel: `disk:${packKey}` },
    nvOverlay: { overlayKey, meta: nvMeta, bin: nvBin, sourceLabel: `disk:${overlayKey}` },
  };
}

test('Dual-Segment LBS neurovascular skinning binds and articulates cleanly across ALL 9 regional packs', () => {
  clearNvSkinRigCache();

  for (const packKey of ALL_REGIONAL_PACKS) {
    const { pack, nvOverlay } = loadRegionFixture(packKey);
    const rig = buildPackNvSkinRig(pack, nvOverlay);

    assert.ok(rig.segmentKeys.length >= 2, `${packKey} has >= 2 rigid segments`);
    assert.equal(
      rig.binds.size,
      nvOverlay.meta.structures.length,
      `${packKey} binds every Z-Anatomy neurovascular structure`,
    );

    // Choose a test ROM angle near the far end of the pack's real OpenSim trajectory
    const restAngle = pack.meta.angles.includes(0) ? 0 : (pack.meta.angles[0] ?? 0);
    const minA = pack.meta.angles[0] ?? 0;
    const maxA = pack.meta.angles[pack.meta.angles.length - 1] ?? 0;
    const testAngle = Math.abs(maxA - restAngle) >= Math.abs(minA - restAngle) ? maxA : minA;

    const restPoses = computeSegmentPoseTransforms(pack.meta, restAngle, rig.segmentKeys);
    const flexedPoses = computeSegmentPoseTransforms(pack.meta, testAngle, rig.segmentKeys);

    let maxFlexDisplacementMm = 0;

    for (const s of nvOverlay.meta.structures) {
      const bind = rig.binds.get(s.id);
      assert.ok(bind, `${packKey}:${s.id} has LBS skin bind`);

      const restOut = new Float32Array(bind.vertexCount * 3);
      const restRes = deformNvMeshVertices(bind, s.center, restPoses, null, restOut);
      assert.ok(
        restRes.posedCentroid.every((n) => Number.isFinite(n)),
        `${packKey}:${s.id} rest centroid is finite`,
      );

      // Verify all weights are bounded in [0.5, 1.0] and rest pose stays finite
      for (let v = 0; v < bind.vertexCount; v++) {
        assert.ok(bind.weightA[v] >= 0.499 && bind.weightA[v] <= 1.001);
        assert.ok(Number.isFinite(restOut[v * 3]));
        assert.ok(Number.isFinite(restOut[v * 3 + 1]));
        assert.ok(Number.isFinite(restOut[v * 3 + 2]));
      }

      const flexOut = new Float32Array(bind.vertexCount * 3);
      const flexRes = deformNvMeshVertices(bind, s.center, flexedPoses, null, flexOut);
      const dx = flexRes.posedCentroid[0] - restRes.posedCentroid[0];
      const dy = flexRes.posedCentroid[1] - restRes.posedCentroid[1];
      const dz = flexRes.posedCentroid[2] - restRes.posedCentroid[2];
      const dispMm = Math.hypot(dx, dy, dz) * 1000;
      if (dispMm > maxFlexDisplacementMm) maxFlexDisplacementMm = dispMm;
    }

    assert.ok(
      maxFlexDisplacementMm > 2.0,
      `${packKey} neurovascular bundles genuinely articulate with joint ROM (max disp = ${maxFlexDisplacementMm.toFixed(1)} mm at ${testAngle} deg)`,
    );
  }
});

test('Gaussian surgical vessel-loop retraction mobilizes the operative corridor locally while anchoring distant roots and builds 3D silicone sling CAD', () => {
  const { pack, nvOverlay } = loadRegionFixture('knee');
  const rig = buildPackNvSkinRig(pack, nvOverlay);

  // Pick a long spanning vessel/nerve (e.g. Popliteal artery or Common fibular / Sciatic / Tibial nerve)
  let targetStruct = nvOverlay.meta.structures[0];
  let bestSpan = 0;
  for (const s of nvOverlay.meta.structures) {
    const bind = rig.binds.get(s.id);
    if (!bind || bind.vertexCount < 50) continue;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let v = 0; v < bind.vertexCount; v++) {
      const z = bind.restWorldPositions[v * 3 + 2];
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    if (maxZ - minZ > bestSpan) {
      bestSpan = maxZ - minZ;
      targetStruct = s;
    }
  }

  const bind = rig.binds.get(targetStruct.id)!;
  assert.ok(bestSpan > 0.15, `Found long vessel/nerve ${targetStruct.name} spanning ${(bestSpan * 1000).toFixed(0)} mm`);

  const retraction = computeDefaultVesselRetraction(targetStruct, bind, [0, 0, targetStruct.center[2]], 10);
  assert.equal(retraction.excursionMm, 10);

  const poses = computeSegmentPoseTransforms(pack.meta, 45, rig.segmentKeys);
  const baseOut = new Float32Array(bind.vertexCount * 3);
  const retrOut = new Float32Array(bind.vertexCount * 3);

  deformNvMeshVertices(bind, targetStruct.center, poses, null, baseOut);
  const retrRes = deformNvMeshVertices(bind, targetStruct.center, poses, retraction, retrOut);

  assert.ok(retrRes.posedCorridorCenter && retrRes.posedPullDirection);

  let maxShiftMm = 0;
  let minFarShiftMm = Infinity;
  let foundFarVertex = false;

  for (let v = 0; v < bind.vertexCount; v++) {
    const i3 = v * 3;
    const shiftMm =
      Math.hypot(retrOut[i3] - baseOut[i3], retrOut[i3 + 1] - baseOut[i3 + 1], retrOut[i3 + 2] - baseOut[i3 + 2]) *
      1000;
    if (shiftMm > maxShiftMm) maxShiftMm = shiftMm;

    // Check distance from corridor center in rest pose
    const distFromCenterMm =
      Math.hypot(
        bind.restWorldPositions[i3] - retraction.restCorridorCenter[0],
        bind.restWorldPositions[i3 + 1] - retraction.restCorridorCenter[1],
        bind.restWorldPositions[i3 + 2] - retraction.restCorridorCenter[2],
      ) * 1000;
    if (distFromCenterMm > 140) {
      foundFarVertex = true;
      if (shiftMm < minFarShiftMm) minFarShiftMm = shiftMm;
    }
  }

  assert.ok(
    maxShiftMm >= 7.5 && maxShiftMm <= 10.2,
    `Peak corridor mobilization (~${maxShiftMm.toFixed(2)} mm) matches 10 mm vessel loop`,
  );
  if (foundFarVertex) {
    assert.ok(
      minFarShiftMm < 1.0,
      `Distant vessel roots (>140 mm from loop) stay anchored (${minFarShiftMm.toFixed(2)} mm)`,
    );
  }

  // Verify 3D surgical silicone vessel loop + stainless clip CAD assembly builds multi-part geometry
  const loopGroup = buildVesselLoopGroup(
    retraction,
    retrRes.posedCorridorCenter!,
    retrRes.posedPullDirection!,
    retrRes.posedTangent,
    [],
  );
  assert.equal(loopGroup.children.length, 3, 'Vessel loop builds silicone ribbon + bulldog collar + ring handle');
});

test('Dynamic ROM neurovascular tension telemetry produces clinically specific guidance across major joints', () => {
  const kneeExt = evaluateDynamicNvMobilityNote('knee', 0);
  assert.equal(kneeExt?.status, 'tensioned');
  assert.ok(kneeExt?.headline.toLowerCase().includes('popliteal'));

  const kneeFlex = evaluateDynamicNvMobilityNote('knee', 60);
  assert.equal(kneeFlex?.status, 'relaxed');
  assert.ok(kneeFlex?.headline.toLowerCase().includes('relaxed'));

  const hipFlex = evaluateDynamicNvMobilityNote('hip', 55);
  assert.equal(hipFlex?.status, 'tensioned');
  assert.ok(hipFlex?.headline.toLowerCase().includes('sciatic'));

  const elbowFlex = evaluateDynamicNvMobilityNote('elbow', 90);
  assert.equal(elbowFlex?.status, 'tensioned');
  assert.ok(elbowFlex?.headline.toLowerCase().includes('ulnar'));

  const anklePlantar = evaluateDynamicNvMobilityNote('ankle', -20);
  assert.equal(anklePlantar?.status, 'relaxed');

  const shoulderElev = evaluateDynamicNvMobilityNote('shoulder', 70);
  assert.equal(shoulderElev?.status, 'relaxed');
  assert.ok(shoulderElev?.headline.toLowerCase().includes('axillary'));

  const lumbarFlex = evaluateDynamicNvMobilityNote('spine', 35);
  assert.equal(lumbarFlex?.status, 'tensioned');
});
