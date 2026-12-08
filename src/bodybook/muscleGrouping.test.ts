import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { groupMusclesByFunction } from './muscleGrouping';
import type { BodyBookPackJson, BodyBookPackKey } from './types';

function loadPackMuscles(packKey: BodyBookPackKey): { id: string; ratio: number | null }[] {
  const filePath = path.resolve(process.cwd(), 'public/bodybook10/packs', `${packKey}.json`);
  const json = JSON.parse(fs.readFileSync(filePath, 'utf8')) as BodyBookPackJson;
  const seen = new Set<string>();
  const out: { id: string; ratio: number | null }[] = [];
  for (const s of json.structures) {
    if (s.group !== 'muscle' || seen.has(s.id)) continue;
    seen.add(s.id);
    out.push({ id: s.id, ratio: 1.0 });
  }
  return out;
}

test('Hip Short External Rotators and Hip Adductors are segregated in exact anatomical sequence', () => {
  const hipMuscles = loadPackMuscles('hip');
  const groups = groupMusclesByFunction(hipMuscles, 'hip');

  const rotators = groups.find((g) => g.key === 'hip-rotators');
  assert.ok(rotators, 'Expected hip-rotators group');
  assert.deepEqual(
    rotators.items.map((m) => m.id),
    [
      'Piriformis muscle',
      'Superior gemellus muscle',
      'Obturator internus',
      'Inferior gemellus muscle',
      'Obturator externus',
      'Quadratus femoris muscle',
    ],
  );

  const adductors = groups.find((g) => g.key === 'hip-adductors');
  assert.ok(adductors, 'Expected hip-adductors group');
  assert.deepEqual(
    adductors.items.map((m) => m.id),
    [
      'Adductor longus',
      'Adductor brevis',
      'Adductor magnus',
      '(Adductor minimus)',
      'Gracilis muscle',
    ],
  );

  const gluteals = groups.find((g) => g.key === 'hip-gluteals');
  assert.ok(gluteals, 'Expected hip-gluteals group');
  assert.deepEqual(
    gluteals.items.map((m) => m.id),
    [
      'Gluteus maximus muscle',
      'Gluteus medius muscle',
      'Gluteus minimus muscle',
      'Tensor fasciae latae',
      'Iliotibial tract',
    ],
  );
});

test('Shoulder Rotator Cuff appears first in SITS sequence', () => {
  const shoulderMuscles = loadPackMuscles('shoulder');
  const groups = groupMusclesByFunction(shoulderMuscles, 'shoulder');
  assert.equal(groups[0]?.key, 'shoulder-rotator-cuff');
  assert.deepEqual(
    groups[0]?.items.map((m) => m.id),
    [
      'Supraspinatus muscle',
      'Infraspinatus muscle',
      'Teres minor muscle',
      'Subscapularis muscle',
    ],
  );
});

test('All regional BodyBook10 packs classify 100% of muscles with zero fallback "other" entries', () => {
  const packs: BodyBookPackKey[] = [
    'hip',
    'knee',
    'ankle',
    'shoulder',
    'elbow',
    'forearm',
    'hand',
    'hand_wrist',
    'hand_thumb',
    'spine',
    'neck',
    'neck_rot',
    'body',
  ];

  for (const packKey of packs) {
    const muscles = loadPackMuscles(packKey);
    const groups = groupMusclesByFunction(muscles, packKey);
    const other = groups.find((g) => g.key === 'other');
    assert.equal(
      other,
      undefined,
      `Pack "${packKey}" had unclassified muscles in "other": ${other?.items.map((i) => i.id).join(', ')}`,
    );
    const totalOut = groups.reduce((acc, g) => acc + g.items.length, 0);
    assert.equal(totalOut, muscles.length, `Pack "${packKey}" lost or duplicated muscles`);
  }
});
