/** Prints the computed femur landmarks so a clinician can sanity-check them. Read-only. */
import fs from 'node:fs';
import path from 'node:path';
import type { BodyBookPackJson } from '../src/bodybook/types';
import { extractBoneGeometryData } from '../src/bodybook/implantGeometry';
import { computeFemurLandmarks } from '../src/bodybook/anatomicalLandmarks';

const root = process.cwd();
for (const pack of ['hip', 'knee']) {
  const meta = JSON.parse(fs.readFileSync(path.join(root, `public/bodybook10/packs/${pack}.json`), 'utf8')) as BodyBookPackJson;
  const buf = fs.readFileSync(path.join(root, `public/bodybook10/packs/${pack}.bin`));
  const bin = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const s = meta.structures.find((x) => x.id === 'Femur' && x.group === 'bone');
  if (!s) { console.log(pack, 'no Femur'); continue; }
  const bone = extractBoneGeometryData(bin, s);
  const lm = computeFemurLandmarks(bone);
  const f = (v: readonly number[]) => v.map((x) => (x * 1000).toFixed(1)).join(', ');
  console.log(`--- ${pack} pack · Femur · height ${((bone.boundsMax[2] - bone.boundsMin[2]) * 1000).toFixed(0)} mm`);
  if (!lm) { console.log('  landmarks: NONE (partial femur in this pack)'); continue; }
  console.log('  head centre (mm):', f(lm.headCentre), ' head diameter:', (lm.headRadiusM * 2000).toFixed(1), 'mm');
  console.log('  neck-shaft angle:', lm.neckShaftAngleDeg.toFixed(1), '°   medial sign X:', lm.medialSignX);
  console.log('  neck dir (out):', lm.neckDirOut.map((x) => x.toFixed(3)).join(', '));
  console.log('  lateral entry (mm):', f(lm.lateralEntry));
  console.log('  warnings:', lm.warnings.length ? lm.warnings.join(' | ') : 'none');
}
