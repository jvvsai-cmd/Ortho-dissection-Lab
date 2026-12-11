/**
 * Bakes pedicle-screw landmarks for every vertebra in the spine pack into
 * src/bodybook/data/vertebraLandmarks.json, so the app loads them instantly instead of
 * voxelising bones at runtime. Re-run after the bone packs change:
 *   node scripts/... tsx scripts/bake_vertebra_landmarks.mts
 * The JSON is meant to be REVIEWED by a surgeon; edit an entry and set "reviewed": true.
 */
import fs from 'node:fs';
import path from 'node:path';
import { extractBoneGeometryData } from '../src/bodybook/implantGeometry';
import { computeVertebraLandmarks } from '../src/bodybook/anatomicalLandmarks';
import { boneKey } from '../src/bodybook/boneVolume';

const root = process.cwd();
// start from an empty file so stale baked values are never reused
fs.writeFileSync(path.join(root, 'src/bodybook/data/vertebraLandmarks.json'), '{}');
const m = JSON.parse(fs.readFileSync(path.join(root, 'public/bodybook10/packs/spine.json'), 'utf8'));
const b = fs.readFileSync(path.join(root, 'public/bodybook10/packs/spine.bin'));
const bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const out: Record<string, unknown> = {};
for (const s of m.structures) {
  if (s.group !== 'bone' || !/^Vertebra (T|L)\d+$/.test(s.id)) continue;
  const bone = extractBoneGeometryData(bin, s);
  const lm = computeVertebraLandmarks(bone);
  console.log(s.id, lm ? 'baked' : 'NO LANDMARKS');
  if (lm) out[boneKey(bone)] = { boneId: s.id, ...lm };
}
fs.mkdirSync(path.join(root, 'src/bodybook/data'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/bodybook/data/vertebraLandmarks.json'), JSON.stringify(out, null, 1));
console.log('wrote', Object.keys(out).length, 'vertebrae');
