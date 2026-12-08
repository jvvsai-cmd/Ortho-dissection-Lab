import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildZAnatomyNvGeometry,
  findPrimaryOverlayIdForDangerId,
  matchDangerIdsToOverlayIds,
  packKeyToNvOverlayKey,
} from './neurovascularLoader';
import { NEUROVASCULAR_ATLAS } from './neurovascularAtlas';
import type { BodyBookPackKey, ZAnatomyNvOverlayKey, ZAnatomyNvPackJson } from './types';

const OVERLAY_KEYS: ZAnatomyNvOverlayKey[] = [
  'hip',
  'shoulder',
  'elbow',
  'forearm',
  'hand',
  'knee',
  'ankle',
  'spine',
  'neck',
  'body',
];

test('packKeyToNvOverlayKey maps shared hand and neck packs cleanly', () => {
  assert.equal(packKeyToNvOverlayKey('hand'), 'hand');
  assert.equal(packKeyToNvOverlayKey('hand_wrist'), 'hand');
  assert.equal(packKeyToNvOverlayKey('hand_thumb'), 'hand');
  assert.equal(packKeyToNvOverlayKey('neck'), 'neck');
  assert.equal(packKeyToNvOverlayKey('neck_rot'), 'neck');
  assert.equal(packKeyToNvOverlayKey('neck_bend'), 'neck');
  assert.equal(packKeyToNvOverlayKey('hip'), 'hip');
  assert.equal(packKeyToNvOverlayKey('body'), 'body');
});

test('all 10 Z-Anatomy neurovascular overlays exist with valid binary offsets and arteries/veins/nerves', () => {
  for (const key of OVERLAY_KEYS) {
    const jsonPath = path.join('public', 'zanatomy-nv', `${key}.json`);
    const binPath = path.join('public', 'zanatomy-nv', `${key}.bin`);
    assert.ok(fs.existsSync(jsonPath), `Missing ${jsonPath}`);
    assert.ok(fs.existsSync(binPath), `Missing ${binPath}`);

    const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as ZAnatomyNvPackJson;
    const binBuf = fs.readFileSync(binPath);
    const ab = binBuf.buffer.slice(binBuf.byteOffset, binBuf.byteOffset + binBuf.byteLength);

    assert.ok(meta.structures.length >= 30, `${key} should have >=30 Z-Anatomy meshes`);
    assert.ok(meta.structures.some((s) => s.kind === 'nerve'), `${key} missing nerves`);
    assert.ok(meta.structures.some((s) => s.kind === 'artery'), `${key} missing arteries`);
    assert.ok(meta.structures.some((s) => s.kind === 'vein'), `${key} missing veins`);

    const idSet = new Set<string>();
    for (const s of meta.structures) {
      assert.ok(!idSet.has(s.id), `Duplicate ID ${s.id} in ${key}`);
      idSet.add(s.id);
      assert.ok(s.positions[0] + s.positions[1] <= ab.byteLength, `Position range overflow in ${key}:${s.id}`);
      assert.ok(s.indices[0] + s.indices[1] <= ab.byteLength, `Index range overflow in ${key}:${s.id}`);
    }

    // Verify Three.js BufferGeometry decoding on the first structure
    const geo = buildZAnatomyNvGeometry(ab, meta.structures[0]);
    assert.ok(geo.getAttribute('position').count === meta.structures[0].vertexCount);
    assert.ok((geo.getIndex()?.count ?? 0) >= 18);
    geo.dispose();
  }
});

test('every surgical approach danger neurovascular ID resolves to real Z-Anatomy mesh(es)', () => {
  for (const [packKey, pathways] of Object.entries(NEUROVASCULAR_ATLAS)) {
    if (!pathways) continue;
    const overlayKey = packKeyToNvOverlayKey(packKey as BodyBookPackKey);
    const meta = JSON.parse(
      fs.readFileSync(path.join('public', 'zanatomy-nv', `${overlayKey}.json`), 'utf8'),
    ) as ZAnatomyNvPackJson;

    for (const nv of pathways) {
      const matched = matchDangerIdsToOverlayIds([nv.id], meta.structures);
      const primary = findPrimaryOverlayIdForDangerId(nv.id, meta.structures);
      assert.ok(
        matched.size > 0 && primary !== null,
        `Danger ID "${nv.id}" (${nv.name}) failed to match any Z-Anatomy mesh in overlay "${overlayKey}"`,
      );
    }
  }
});
