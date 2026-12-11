/** Do pedicle screws stay INSIDE their vertebra? Uses the filled bone volume (not ray hits). */
import fs from 'node:fs';
import path from 'node:path';
import { getImplantDefinitionById, createPlacedImplantInstance } from '../src/bodybook/implantCatalog';
import { extractBoneGeometryData, solveImplantPlacement } from '../src/bodybook/implantGeometry';
import { getBoneVolume } from '../src/bodybook/boneVolume';
const root = process.cwd();
const m = JSON.parse(fs.readFileSync(path.join(root, 'public/bodybook10/packs/spine.json'), 'utf8'));
const b = fs.readFileSync(path.join(root, 'public/bodybook10/packs/spine.bin'));
const bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const bones = new Map<string, any>();
for (const s of m.structures) if (s.group === 'bone' && /Vertebra/.test(s.id)) bones.set(s.id, extractBoneGeometryData(bin, s));
const mm = (v: number) => (v * 1000).toFixed(1);
for (const id of ['imp-sp-tl-pedicle-rod', 'imp-sp-lumbar-pedicle-rod']) {
  const def = getImplantDefinitionById(id)!;
  const p = solveImplantPlacement(bones.get(def.targetBoneId), createPlacedImplantInstance(def.id, {})!, def, (x) => bones.get(x) ?? null);
  console.log(id);
  for (const h of p.holes) {
    const len = (h.spec.defaultLengthMm ?? 45) / 1000;
    const start = [h.origin[0] + h.direction[0] * 0.004, h.origin[1] + h.direction[1] * 0.004, h.origin[2] + h.direction[2] * 0.004] as const;
    const tip = [start[0] + h.direction[0] * len, start[1] + h.direction[1] * len, start[2] + h.direction[2] * len] as const;
    let best = { name: '-', inside: 0, clr: 0 };
    for (const [name, bone] of bones) {
      const r = getBoneVolume(bone).samplePath([start[0] + h.direction[0] * 0.004, start[1] + h.direction[1] * 0.004, start[2] + h.direction[2] * 0.004], tip, 0.001);
      if (r.insideFraction > best.inside) best = { name, inside: r.insideFraction, clr: r.minClearance };
    }
    console.log(`  ${h.holeId.padEnd(10)} best host ${best.name.padEnd(12)} inside ${(best.inside * 100).toFixed(0)}%  min clearance ${mm(best.clr)} mm`);
  }
}

// Screw-vs-screw clearance (same test the safety engine uses: segment distance vs radii + 0.4 mm)
{
  const { segmentToSegmentDistance } = await import('../src/bodybook/implantSafetyEngine');
  for (const id of ['imp-sp-tl-pedicle-rod', 'imp-sp-lumbar-pedicle-rod']) {
    const def = getImplantDefinitionById(id)!;
    const p = solveImplantPlacement(bones.get(def.targetBoneId), createPlacedImplantInstance(def.id, {})!, def, (x) => bones.get(x) ?? null);
    const segs = p.holes.map((h) => {
      const L = (h.spec.defaultLengthMm ?? 45) / 1000;
      return { id: String(h.spec.label ?? h.spec.holeId ?? "?"), a: h.origin as [number, number, number], b: [h.origin[0] + h.direction[0] * L, h.origin[1] + h.direction[1] * L, h.origin[2] + h.direction[2] * L] as [number, number, number], r: 6.5 / 2000 };
    });
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
      const d = segmentToSegmentDistance(segs[i].a, segs[i].b, segs[j].a, segs[j].b).distance;
      const need = segs[i].r + segs[j].r + 0.0004;
      console.log(`${id} ${segs[i].id} vs ${segs[j].id}: gap ${((d - need) * 1000).toFixed(1)} mm ${d < need ? 'COLLIDE' : ''}`);
    }
  }
}
