import assert from 'node:assert/strict';
import test from 'node:test';
import { SURGICAL_APPROACH_PLANS } from './surgicalApproaches';
import { getApproachIncisionSpec, sampleIncisionCurve } from './surgicalIncisions';

test('every surgical approach resolves a valid 3D incision spec and smooth finite curve', () => {
  assert.ok(SURGICAL_APPROACH_PLANS.length >= 40);

  for (const plan of SURGICAL_APPROACH_PLANS) {
    const spec = getApproachIncisionSpec(plan);
    assert.equal(spec.approachId, plan.approachId);
    assert.ok(spec.markingLabel.length >= 10, `Short label on ${plan.approachId}`);
    assert.ok(
      spec.lengthMeters >= 0.04 && spec.lengthMeters <= 0.25,
      `Unrealistic incision length ${spec.lengthMeters}m on ${plan.approachId}`,
    );

    const samples = sampleIncisionCurve(spec, [0, 0.85, 0], 21);
    assert.equal(samples.length, 21);

    let arcLen = 0;
    for (let i = 0; i < samples.length; i++) {
      const { point, tangent, outwardDir } = samples[i];
      for (const c of [...point, ...tangent, ...outwardDir]) {
        assert.ok(Number.isFinite(c), `Non-finite coordinate on ${plan.approachId}`);
      }
      const outNorm = Math.hypot(outwardDir[0], outwardDir[1], outwardDir[2]);
      assert.ok(Math.abs(outNorm - 1) < 1e-4, `outwardDir not normalized on ${plan.approachId}`);
      if (i > 0) {
        const prev = samples[i - 1].point;
        arcLen += Math.hypot(point[0] - prev[0], point[1] - prev[1], point[2] - prev[2]);
      }
    }
    assert.ok(
      arcLen >= spec.lengthMeters * 0.9,
      `Arc length ${arcLen}m shorter than spec ${spec.lengthMeters}m on ${plan.approachId}`,
    );
  }
});

test('curved and hockey-stick incisions deviate cleanly from straight axis', () => {
  const moore = SURGICAL_APPROACH_PLANS.find((p) => p.approachId === 'hp-app-posterior');
  assert.ok(moore);
  const spec = getApproachIncisionSpec(moore);
  assert.equal(spec.shape, 'curved');
  const samples = sampleIncisionCurve(spec, [0, 0, 0], 21);
  const start = samples[0].point;
  const mid = samples[10].point;
  const end = samples[20].point;
  const midChord = [
    (start[0] + end[0]) / 2,
    (start[1] + end[1]) / 2,
    (start[2] + end[2]) / 2,
  ];
  const bowDist = Math.hypot(mid[0] - midChord[0], mid[1] - midChord[1], mid[2] - midChord[2]);
  assert.ok(bowDist > 0.02, `Expected visible curved bow on Moore incision, got ${bowDist}`);
});
