/** Measures DHS placement against the femur landmarks. Read-only. */
import fs from 'node:fs';
import path from 'node:path';
import type { BodyBookPackJson } from '../src/bodybook/types';
import { getImplantDefinitionById, createPlacedImplantInstance } from '../src/bodybook/implantCatalog';
import { extractBoneGeometryData, solveImplantPlacement, raycastBoneTriangles } from '../src/bodybook/implantGeometry';
import { computeFemurLandmarks } from '../src/bodybook/anatomicalLandmarks';

const root = process.cwd();
const meta = JSON.parse(fs.readFileSync(path.join(root, 'public/bodybook10/packs/hip.json'), 'utf8')) as BodyBookPackJson;
const buf = fs.readFileSync(path.join(root, 'public/bodybook10/packs/hip.bin'));
const bin = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const bone = extractBoneGeometryData(bin, meta.structures.find((x) => x.id === 'Femur' && x.group === 'bone')!);
const lm = computeFemurLandmarks(bone)!;
const def = getImplantDefinitionById('imp-hip-dhs')!;
const mm = (x: number) => (x * 1000).toFixed(1);
const sub = (a: readonly number[], b: readonly number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: number[]) => Math.hypot(a[0], a[1], a[2]);
const dot = (a: number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

console.log(`Femur landmarks: head Ø ${mm(lm.headRadiusM * 2)} mm, neck-shaft angle ${lm.neckShaftAngleDeg.toFixed(1)}°, warnings: ${lm.warnings.join('; ') || 'none'}`);
for (const side of ['right', 'left'] as const) {
  for (const variantId of ['dhs-4h', 'dhs-6h']) {
    const inst = createPlacedImplantInstance(def.id, { variantId })!;
    inst.anatomicalSide = side;
    const p = solveImplantPlacement(bone, inst, def);
    const lag = p.holes.find((h) => h.holeId === 'dhs-lag')!;
    const D = 0.095; // default 95 mm lag screw
    const tip = [lag.origin[0] + lag.direction[0] * D, lag.origin[1] + lag.direction[1] * D, lag.origin[2] + lag.direction[2] * D];
    // distance from head centre to the lag-screw LINE, and tip position relative to head centre
    const toHead = sub(lm.headCentre, lag.origin);
    const along = dot(toHead, lag.direction);
    const perp = len([toHead[0] - lag.direction[0] * along, toHead[1] - lag.direction[1] * along, toHead[2] - lag.direction[2] * along]);
    const tipToHead = len(sub(tip, lm.headCentre));
    const angleToNeck = (Math.acos(Math.max(-1, Math.min(1, -dot([...lm.neckDirOut], lag.direction)))) * 180) / Math.PI;
    // nearest plate spine point to the lag seat (flange should sit on the plate)
    let best = Infinity;
    for (const s of p.spinePoints) best = Math.min(best, len(sub(s, lag.origin)));
    // plate-to-bone gap along -normal at spine mid
    const mid = p.spinePoints[Math.floor(p.spinePoints.length / 2)];
    const n = p.spineNormals[Math.floor(p.spineNormals.length / 2)];
    const hit = raycastBoneTriangles(bone, mid, [-n[0], -n[1], -n[2]], 0.06)[0];
    // other screws: direction goes medially (towards the shaft interior)?
    const shaftScrews = p.holes.filter((h) => h.holeId !== 'dhs-lag');
    const medialOk = shaftScrews.every((h) => h.direction[0] * lm.medialSignX > 0.5);
    // old behaviour for comparison: hard-coded catalog direction from the same seat
    const od = def.holes[0].defaultDir;
    const oldTip = [lag.origin[0] + od[0] * D, lag.origin[1] + od[1] * D, lag.origin[2] + od[2] * D];
    console.log(
      `${side.padEnd(5)} ${variantId}: lag axis off head centre by ${mm(perp)} mm | angle to neck axis ${angleToNeck.toFixed(1)}° | ` +
      `tip→head centre ${mm(tipToHead)} mm (head r ${mm(lm.headRadiusM)}) | seat→plate ${mm(best)} mm | plate gap ${hit ? mm(hit.distance) : 'miss'} mm | shaft screws point medially: ${medialOk} | ` +
      `OLD fixed-direction tip→head ${mm(len(sub(oldTip, lm.headCentre)))} mm`,
    );
  }
}
