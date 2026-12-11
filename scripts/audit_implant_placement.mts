/**
 * READ-ONLY audit of implant placement on the real Z-Anatomy bones.
 * Places every catalog implant (right + left) with the app's own solver and measures
 * geometric quality. Changes nothing. Advisory geometry only — not clinical validation.
 *
 * Run (from project root, Node >= 20.19):
 *   node node_modules/tsx/dist/cli.mjs scripts/audit_implant_placement.mts [out.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import type { BodyBookPackJson } from '../src/bodybook/types';
import {
  ORTHOPAEDIC_IMPLANT_CATALOG,
  createPlacedImplantInstance,
} from '../src/bodybook/implantCatalog';
import {
  extractBoneGeometryData,
  raycastBoneTriangles,
  solveImplantPlacement,
} from '../src/bodybook/implantGeometry';
import type { BoneGeometryData } from '../src/bodybook/implantGeometry';

const root = process.cwd();
type V3 = readonly [number, number, number];

const packCache = new Map<string, Map<string, BoneGeometryData> | null>();
function loadBones(packKey: string): Map<string, BoneGeometryData> | null {
  if (packCache.has(packKey)) return packCache.get(packKey)!;
  const jp = path.join(root, `public/bodybook10/packs/${packKey}.json`);
  const bp = path.join(root, `public/bodybook10/packs/${packKey}.bin`);
  if (!fs.existsSync(jp) || !fs.existsSync(bp)) {
    packCache.set(packKey, null);
    return null;
  }
  const meta = JSON.parse(fs.readFileSync(jp, 'utf8')) as BodyBookPackJson;
  const buf = fs.readFileSync(bp);
  const bin = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const m = new Map<string, BoneGeometryData>();
  for (const s of meta.structures) if (s.group === 'bone') m.set(s.id, extractBoneGeometryData(bin, s));
  packCache.set(packKey, m);
  return m;
}

const mm = (m: number) => Math.round(m * 10000) / 10; // metres -> mm, 0.1 precision
const median = (a: number[]) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};
const inBox = (b: BoneGeometryData, p: V3, pad = 0.004) =>
  p[0] >= b.boundsMin[0] - pad && p[0] <= b.boundsMax[0] + pad &&
  p[1] >= b.boundsMin[1] - pad && p[1] <= b.boundsMax[1] + pad &&
  p[2] >= b.boundsMin[2] - pad && p[2] <= b.boundsMax[2] + pad;
const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];

interface Row {
  id: string; name: string; family: string; region: string; bone: string;
  side: string; status: string; flags: string[];
  m: Record<string, number | string>;
}
const rows: Row[] = [];

for (const def of ORTHOPAEDIC_IMPLANT_CATALOG) {
  const sides = def.supportedSides === 'bilateral' ? ['right', 'left'] : ['right'];
  for (const side of sides) {
    const row: Row = {
      id: def.id, name: def.name, family: def.family, region: def.regionId,
      bone: def.targetBoneId, side, status: 'ok', flags: [], m: {},
    };
    rows.push(row);
    const bones = loadBones(def.packKey);
    if (!bones) { row.status = 'pack-missing'; row.flags.push(`pack "${def.packKey}" not found`); continue; }
    const bone = bones.get(def.targetBoneId);
    if (!bone) { row.status = 'bone-missing'; row.flags.push(`bone "${def.targetBoneId}" not in pack`); continue; }

    let placement;
    try {
      const inst = createPlacedImplantInstance(def.id, { variantId: def.defaultVariantId });
      if (!inst) { row.status = 'no-instance'; continue; }
      inst.anatomicalSide = side as 'right' | 'left';
      placement = solveImplantPlacement(bone, inst, def, (id) => bones.get(id) ?? null);
    } catch (e) {
      row.status = 'solve-error'; row.flags.push(String((e as Error).message).slice(0, 120)); continue;
    }

    // Spine constructs span several vertebrae: measure each point against the vertebra at its height
    const spineBones = (def.plateStyle === 'pedicle_rod' || def.plateStyle === 'cervical_acdf')
      ? ([bone, ...(def.articularNeighborBoneIds ?? []).map((id) => bones.get(id)).filter(Boolean)] as (typeof bone)[])
      : [bone];
    const zc = (b: typeof bone) => (b.boundsMin[2] + b.boundsMax[2]) / 2;
    const hostFor = (p: V3) =>
      spineBones.reduce((best, b) => (Math.abs(p[2] - zc(b)) < Math.abs(p[2] - zc(best)) ? b : best), spineBones[0]);
    const pts = placement.spinePoints as V3[];
    const nrm = placement.spineNormals as V3[];
    const isStem = def.family === 'im_nail' || def.family === 'prosthesis' || def.defaultSnapMode === 'medullary_canal';

    // --- Spine (plate body / nail / stem) vs. bone surface ---
    if (pts.length) {
      if (def.plateStyle === 'pedicle_rod') {
        // Rods sit over the pedicles, not on the midline: the centreline has no bone beneath it
        // (spinal canal), so judge pedicle constructs by where their screws enter bone instead.
        row.m.note = 'pedicle rod judged by screw entry (centreline gap not meaningful)';
      } else if (def.family === 'locking_plate') {
        const gaps: number[] = []; let miss = 0, under = 0;
        pts.forEach((p, i) => {
          const n = (nrm[i] ?? [0, 0, 1]) as V3;
          // A plate point is 'under the surface' if an outward ray hits bone within 12 mm.
          const hb = hostFor(p);
          // Spine rods/plates bridge disc spaces where there is no bone below: only judge points
          // that lie within a vertebra's own height.
          if (spineBones.length > 1 && (p[2] < hb.boundsMin[2] || p[2] > hb.boundsMax[2])) return;
          if (raycastBoneTriangles(hb, p, n, 0.012).length) { under++; return; }
          const hits = raycastBoneTriangles(hb, p, neg(n), 0.06);
          if (hits.length) gaps.push(hits[0].distance); else miss++;
        });
        row.m.spinePts = pts.length;
        row.m.gapMedianMm = mm(median(gaps));
        row.m.gapMaxMm = mm(gaps.length ? Math.max(...gaps) : NaN);
        row.m.noSurfaceHitPct = Math.round((miss / pts.length) * 100);
        row.m.underSurfacePct = Math.round((under / pts.length) * 100);
        if (miss / pts.length > 0.2) row.flags.push('NO-SURFACE: >20% of plate misses the bone (likely floating / fallback)');
        if (gaps.length && mm(median(gaps)) > 3.5) row.flags.push(`GAP: median ${mm(median(gaps))} mm off bone`);
        if (gaps.length && mm(Math.max(...gaps)) > 9) row.flags.push(`GAP-MAX: up to ${mm(Math.max(...gaps))} mm off bone`);
        if (under / pts.length > 0.1) row.flags.push(`SUNK: ${Math.round((under / pts.length) * 100)}% of plate beneath bone surface`);
      } else if (isStem) {
        row.m.note = 'nail/stem canal position not measurable yet (bone meshes are not watertight; needs canal model)';
      }
    }

    // --- Holes / screws / pins vs. bone ---
    if (placement.holes.length) {
      let noHit = 0; const entries: number[] = []; let bicortical = 0, tipOutside = 0;
      for (const h of placement.holes) {
        const o = h.origin as V3; const d = h.direction as V3;
        const hits = raycastBoneTriangles(hostFor(o), o, d, 0.09);
        if (!hits.length) { noHit++; continue; }
        entries.push(hits[0].distance);
        if (hits.length >= 2) bicortical++;
        else tipOutside++;
      }
      const n = placement.holes.length;
      row.m.holes = n;
      row.m.holeMissPct = Math.round((noHit / n) * 100);
      row.m.holeEntryMedianMm = mm(median(entries));
      row.m.holeEntryMaxMm = mm(entries.length ? Math.max(...entries) : NaN);
      row.m.holeBicorticalPct = Math.round((bicortical / n) * 100);
      if (noHit / n > 0.25) row.flags.push(`SCREWS-MISS: ${Math.round((noHit / n) * 100)}% of holes/pins never meet bone`);
      if (entries.length && mm(median(entries)) > 12 && def.family !== 'external_fixator')
        row.flags.push(`SCREW-STANDOFF: screws start ${mm(median(entries))} mm from bone`);
      if (def.family === 'external_fixator' && entries.length && mm(median(entries)) > 8)
        row.flags.push(`PIN-STANDOFF: pin entry ${mm(median(entries))} mm from bone`);
      void tipOutside;
    }

    // --- Structural notes (not measurable by distance alone) ---
    if (def.family === 'external_fixator') {
      const style = def.exFixStyle ?? 'monoplanar';
      row.m.exFixStyle = style;
      // delta_ankle is anchored to the calcaneus by a landmark-driven transfixion pin (fixed)
      if (style !== 'monoplanar' && style !== 'delta_ankle')
        row.flags.push(`ASSEMBLY: "${style}" frame built from one bone's holes; other bone(s) not referenced`);
    }
    // DHS lag axis is now landmark-driven (anatomicalLandmarks.ts), so no structural flag remains.
    if (row.flags.length) row.status = 'flagged';
  }
}

const outPath = process.argv[2];
if (outPath) fs.writeFileSync(outPath, JSON.stringify(rows, null, 1));

// ---- Console summary ----
const flagged = rows.filter((r) => r.flags.length || r.status !== 'ok');
console.log(`Audited ${new Set(rows.map((r) => r.id)).size} implants / ${rows.length} placements (right+left).`);
console.log(`Clean: ${rows.length - flagged.length}   Flagged: ${flagged.length}\n`);
for (const r of rows) {
  const tag = r.status === 'ok' ? 'OK  ' : r.status === 'flagged' ? 'FLAG' : r.status.toUpperCase();
  console.log(`[${tag}] ${r.id} (${r.family}, ${r.bone}, ${r.side}) ${JSON.stringify(r.m)}`);
  for (const f of r.flags) console.log(`        - ${f}`);
}
