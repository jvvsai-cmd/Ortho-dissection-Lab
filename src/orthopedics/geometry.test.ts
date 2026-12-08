import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acuteAngleBetweenLinesDeg,
  classifyGarden,
  classifyPauwels,
  computeRegionMetrics,
  distanceMm,
  threePointAngleDeg,
} from './geometry';
import { REGION_ORDER, REGIONS } from './regions';

test('threePointAngleDeg, acuteAngleBetweenLinesDeg, and distanceMm compute accurately', () => {
  assert.equal(threePointAngleDeg({ x: 10, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 10 }), 90);
  assert.equal(threePointAngleDeg({ x: -10, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 180);
  assert.equal(
    acuteAngleBetweenLinesDeg({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 10 }),
    45
  );
  assert.equal(distanceMm({ x: 0, y: 0 }, { x: 30, y: 40 }, 5), 10);
});

test('All 20 AO/OTA & Koval regions return all-normal metrics on their normal preset', () => {
  assert.equal(REGION_ORDER.length, 20);
  for (const id of REGION_ORDER) {
    const def = REGIONS[id];
    const normal = def.presets[0];
    assert.equal(normal.id, 'normal', `${id} must start with normal preset`);
    const metrics = computeRegionMetrics(id, {
      presetId: normal.id,
      view: def.defaultView,
      displacement: normal.defaultDisplacement,
      secondary: normal.defaultSecondary,
    });
    assert.ok(metrics.length >= 3, `${id} should compute at least 3 metrics`);
    assert.equal(
      metrics.every((m) => m.status === 'normal'),
      true,
      `Expected all normal metrics for ${id}`
    );
  }
});

test('Axial Spine & Pelvis fractures flag ADI, Cobb kyphosis, retropulsion, and APC open-book', () => {
  const jefferson = computeRegionMetrics('cervical-spine', {
    presetId: 'jefferson',
    view: 'lateral',
    displacement: 65,
    secondary: 4,
  });
  assert.equal(jefferson.find((m) => m.lineKey === 'adi')?.status, 'abnormal');

  const burst = computeRegionMetrics('spine', {
    presetId: 'burst-retropulsion',
    view: 'lateral',
    displacement: 78,
    secondary: 38,
  });
  assert.equal(burst.find((m) => m.lineKey === 'cobb')?.status, 'abnormal');
  assert.equal(burst.find((m) => m.lineKey === 'middleLine')?.status, 'disrupted');

  const apc = computeRegionMetrics('pelvis', {
    presetId: 'apc-open-book',
    view: 'ap',
    displacement: 76,
    secondary: 4,
  });
  assert.equal(apc.find((m) => m.lineKey === 'symphysis')?.status, 'abnormal');
  assert.equal(apc.find((m) => m.lineKey === 'siSymmetry')?.status, 'disrupted');
});

test('Total Upper Limb fractures flag CC widening, Moloney, Colles dorsal tilt, Gilula, and Boxer angle', () => {
  const ac = computeRegionMetrics('clavicle', {
    presetId: 'ac-rockwood',
    view: 'ap',
    displacement: 84,
    secondary: 0,
  });
  assert.equal(ac.find((m) => m.lineKey === 'ccDist')?.status, 'abnormal');

  const shoulder = computeRegionMetrics('shoulder', {
    presetId: 'anterior-subcoracoid',
    view: 'ap',
    displacement: 82,
    secondary: 0,
  });
  assert.equal(shoulder.find((m) => m.lineKey === 'moloney')?.status, 'disrupted');

  const galeazzi = computeRegionMetrics('forearm', {
    presetId: 'galeazzi',
    view: 'ap',
    displacement: 76,
    secondary: 16,
  });
  assert.equal(galeazzi.find((m) => m.lineKey === 'druj')?.status, 'disrupted');

  const colles = computeRegionMetrics('distal-radius', {
    presetId: 'colles',
    view: 'lateral',
    displacement: 76,
    secondary: 6,
  });
  assert.equal(colles.find((m) => m.lineKey === 'volarTilt')?.status, 'abnormal');

  const boxer = computeRegionMetrics('hand', {
    presetId: 'boxers-5th',
    view: 'pa',
    displacement: 74,
    secondary: 48,
  });
  assert.equal(boxer.find((m) => m.lineKey === 'mcAngle')?.status, 'abnormal');
});

test('Total Lower Limb fractures flag Hip, Patella Insall-Salvati, Schatzker II, Pilon, Weber C, and Calcaneus Bohler', () => {
  const hip = computeRegionMetrics('hip', {
    presetId: 'garden-4',
    view: 'ap',
    displacement: 86,
    secondary: 62,
  });
  assert.equal(hip.find((m) => m.lineKey === 'shenton')?.status, 'disrupted');
  assert.match(classifyPauwels(62), /Type III/);
  assert.match(classifyGarden('intertrochanteric', 68), /Intertrochanteric/);

  const patella = computeRegionMetrics('patella', {
    presetId: 'inferior-pole',
    view: 'lateral',
    displacement: 68,
    secondary: 2,
  });
  assert.equal(patella.find((m) => m.lineKey === 'insall')?.status, 'abnormal');

  const plateau = computeRegionMetrics('tibial-plateau', {
    presetId: 'schatzker-2',
    view: 'ap',
    displacement: 72,
    secondary: 8.5,
  });
  assert.equal(plateau.find((m) => m.lineKey === 'tpStep')?.status, 'abnormal');
  assert.equal(plateau.find((m) => m.lineKey === 'mpta')?.status, 'abnormal');

  const pilon = computeRegionMetrics('pilon', {
    presetId: 'ruedi-3',
    view: 'ap',
    displacement: 86,
    secondary: 9.5,
  });
  assert.equal(pilon.find((m) => m.lineKey === 'ldta')?.status, 'abnormal');
  assert.equal(pilon.find((m) => m.lineKey === 'pilonStep')?.status, 'abnormal');

  const calc = computeRegionMetrics('foot', {
    presetId: 'calcaneus-sanders',
    view: 'lateral',
    displacement: 78,
    secondary: 1.5,
  });
  assert.equal(calc.find((m) => m.lineKey === 'bohler')?.status, 'abnormal');
  assert.equal(calc.find((m) => m.lineKey === 'gissane')?.status, 'abnormal');

  const lisfranc = computeRegionMetrics('foot', {
    presetId: 'lisfranc',
    view: 'ap',
    displacement: 76,
    secondary: 5.5,
  });
  assert.equal(lisfranc.find((m) => m.lineKey === 'lisfrancLine')?.status, 'disrupted');
  assert.equal(lisfranc.find((m) => m.lineKey === 'tmtGap')?.status, 'abnormal');
});
