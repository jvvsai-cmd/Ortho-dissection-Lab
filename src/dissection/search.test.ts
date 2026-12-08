import assert from 'node:assert/strict';
import test from 'node:test';
import { DISSECTION_CATEGORIES, DISSECTION_REGION_ORDER, DISSECTION_REGIONS } from './anatomyData';
import {
  computeArticulationRadians,
  computeExplodedPosition,
  searchDissectionAtlas,
} from './search';

test('All 9 requested anatomical regions exist with all 6 dissection lab categories populated', () => {
  assert.equal(DISSECTION_REGION_ORDER.length, 9);
  assert.equal(DISSECTION_CATEGORIES.length, 6);

  for (const regionId of DISSECTION_REGION_ORDER) {
    const r = DISSECTION_REGIONS[regionId];
    assert.ok(r, `Missing region ${regionId}`);
    assert.ok(r.structures.length >= 5, `${regionId} should have layered 3D structures`);
    assert.ok(r.boneLandmarks.length >= 2, `${regionId} should have bone landmarks`);
    assert.ok(r.softTissues.length >= 2, `${regionId} should have ligaments/muscles`);
    assert.ok(r.approaches.length >= 2, `${regionId} should have surgical approaches`);
    assert.ok(r.biomechanics.movements.length >= 2, `${regionId} should have biomechanics`);
    assert.ok(r.clinicalCorrelations.length >= 2, `${regionId} should have clinical correlations`);
  }
});

test('Requested key surgical approaches (Henry, Thompson, Kocher, Hardinge, Posterior Hip) are searchable', () => {
  const queries = [
    { q: 'Henry', expectedRegion: 'wrist' },
    { q: 'Thompson', expectedRegion: 'wrist' },
    { q: 'Kocher', expectedRegion: 'elbow' },
    { q: 'Hardinge', expectedRegion: 'hip' },
    { q: 'Posterior Hip', expectedRegion: 'hip' },
  ] as const;

  for (const { q, expectedRegion } of queries) {
    const matches = searchDissectionAtlas(q);
    assert.ok(matches.length > 0, `Expected search match for ${q}`);
    assert.equal(matches[0].category, 'approaches');
    assert.equal(matches[0].regionId, expectedRegion);
  }
});

test('Empty or unmatched queries return empty search results', () => {
  assert.deepEqual(searchDissectionAtlas('   '), []);
  assert.deepEqual(searchDissectionAtlas('nonexistent_xyz_structure'), []);
});

test('Exploded-view vector and joint articulation radians clamp cleanly', () => {
  const p0 = computeExplodedPosition([1, 2, 3], [1, 0, -1], 0);
  assert.deepEqual(p0, [1, 2, 3]);

  const p100 = computeExplodedPosition([1, 2, 3], [1, 0, -1], 100, 1.0);
  assert.deepEqual(p100, [2, 2, 2]);

  // Over-range degree input clamps to physiological max
  const kneeMaxRad = computeArticulationRadians('knee', 999);
  assert.ok(Math.abs(kneeMaxRad - (125 * Math.PI) / 180) < 1e-6);
});
