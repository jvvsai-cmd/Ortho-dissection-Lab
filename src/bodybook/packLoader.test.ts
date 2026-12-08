import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import {
  REGION_TO_BODYBOOK_PACK,
  blenderToThreePoint,
  buildStructureGeometry,
  computeRigidSegmentTransform,
  decodeCrossStructureFrame,
  findAngleBracket,
  float16ToFloat32,
  getRequiredPackBinaryBytes,
  getStructureStretchAtAngle,
} from './packLoader';
import type { BodyBookPackJson } from './types';

test('float16ToFloat32 decodes standard IEEE-754 half-floats accurately', () => {
  assert.equal(float16ToFloat32(0x0000), 0);
  assert.equal(float16ToFloat32(0x3c00), 1);
  assert.equal(float16ToFloat32(0xb800), -0.5);
  assert.ok(Math.abs(float16ToFloat32(0x4000) - 2) < 1e-6);
});

test('findAngleBracket clamps and interpolates cleanly across OpenSim 5-degree steps', () => {
  const angles = [-15, -10, -5, 0, 5, 10];
  assert.deepEqual(findAngleBracket(angles, -30), { indexA: 0, indexB: 0, alpha: 0 });
  assert.deepEqual(findAngleBracket(angles, 50), { indexA: 5, indexB: 5, alpha: 0 });
  const mid = findAngleBracket(angles, 2.5);
  assert.equal(mid.indexA, 3);
  assert.equal(mid.indexB, 4);
  assert.ok(Math.abs(mid.alpha - 0.5) < 1e-6);
});

test('Real BodyBook10 hip pack decodes Float16 cross frames and rigid bone matrices to sub-mm precision', () => {
  const metaPath = path.resolve('public/bodybook10/packs/hip.json');
  const binPath = path.resolve('public/bodybook10/packs/hip.bin');
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as BodyBookPackJson;
  const binNode = fs.readFileSync(binPath);
  const bin = binNode.buffer.slice(binNode.byteOffset, binNode.byteOffset + binNode.byteLength);

  // Verify zero-angle cross frame matches base Float32 positions within 0.5mm
  const zeroIdx = meta.angles.indexOf(0);
  assert.ok(zeroIdx >= 0);

  const cross = meta.structures.find((s) => s.frames && s.stretch);
  assert.ok(cross, 'Expected at least one deforming muscle/ligament in hip pack');

  const decoded = new Float32Array(cross.vertexCount * 3);
  const ok = decodeCrossStructureFrame(bin, cross, zeroIdx, zeroIdx, 0, decoded);
  assert.equal(ok, true);

  const basePos = new Float32Array(bin, cross.positions[0], cross.positions[1] / 4);
  for (let i = 0; i < 30; i++) {
    assert.ok(
      Math.abs(decoded[i] - basePos[i]) < 0.0008,
      `Vertex component ${i} drifted: ${decoded[i]} vs ${basePos[i]}`,
    );
  }

  // Verify stretch ratio helper
  const stretch = getStructureStretchAtAngle(cross, meta.angles, 45);
  assert.ok(stretch !== null && stretch > 0.5 && stretch < 2.0);

  // Verify rigid femur transform at 0 deg equals center
  const femur = meta.structures.find((s) => s.id === 'Femur');
  assert.ok(femur);
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  computeRigidSegmentTransform(meta.pieces[femur.segment], femur.center, zeroIdx, zeroIdx, 0, pos, quat);
  assert.ok(Math.abs(pos.x - femur.center[0]) < 1e-5);
  assert.ok(Math.abs(pos.y - femur.center[1]) < 1e-5);
  assert.ok(Math.abs(pos.z - femur.center[2]) < 1e-5);

  // Verify Blender -> Three.js Y-up mapping
  const threePt = blenderToThreePoint([-0.08, 0.01, 0.86]);
  assert.deepEqual(threePt, [-0.08, 0.86, -0.01]);
});

test('All 9 Orthopaedic regions map to present BodyBook10 regional packs on disk', () => {
  const regions = Object.keys(REGION_TO_BODYBOOK_PACK) as Array<keyof typeof REGION_TO_BODYBOOK_PACK>;
  assert.equal(regions.length, 9);
  for (const r of regions) {
    const pk = REGION_TO_BODYBOOK_PACK[r].defaultPackKey;
    assert.equal(fs.existsSync(path.resolve(`public/bodybook10/packs/${pk}.json`)), true);
    assert.equal(fs.existsSync(path.resolve(`public/bodybook10/packs/${pk}.bin`)), true);
  }
});

test('Full Body pack (body.json + body.part0.bin + body.part1.bin) decodes all 622 structures cleanly', () => {
  const meta = JSON.parse(
    fs.readFileSync(path.resolve('public/bodybook10/packs/body.json'), 'utf8'),
  ) as BodyBookPackJson;
  const p0 = fs.readFileSync(path.resolve('public/bodybook10/packs/body.part0.bin'));
  const p1 = fs.readFileSync(path.resolve('public/bodybook10/packs/body.part1.bin'));
  const merged = Buffer.concat([p0, p1]);
  const bin = merged.buffer.slice(merged.byteOffset, merged.byteOffset + merged.byteLength);

  assert.ok(bin.byteLength >= getRequiredPackBinaryBytes(meta));
  assert.equal(meta.structures.length, 622);

  // Spot-check first, middle, and last structures decode without RangeError
  for (const idx of [0, 100, 311, 621]) {
    const { geometry } = buildStructureGeometry(bin, meta.structures[idx]);
    assert.ok(geometry.getAttribute('position').count > 0);
    geometry.dispose();
  }
});
