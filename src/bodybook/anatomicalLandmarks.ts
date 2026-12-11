/**
 * Anatomical landmarks derived from the real bone meshes (see PLACEMENT_STANDARDS.md §2).
 *
 * Everything is computed ONCE per bone mesh (cached) from geometry — not from bounding-box
 * fractions — in Blender Z-up metres (same space as `BoneGeometryData.worldPositions`).
 * Laterality comes from the mesh itself (which side the femoral head lies on), never from a
 * hard-coded axis sign, so it is correct regardless of the limb the mesh represents.
 *
 * STATUS: `source: 'computed-from-geometry'`, `reviewed: false`. Each landmark exposes quality
 * numbers (head diameter, neck-shaft angle) so an orthopaedic surgeon can sanity-check them.
 * They are educational geometry, not clinical measurements.
 */
import { getBoneVolume, boneKey } from './boneVolume';
import bakedVertebraJson from './data/vertebraLandmarks.json';
import { raycastBoneTriangles } from './implantGeometry';
import type { BoneGeometryData } from './implantGeometry';

type V3 = [number, number, number];

export interface FemurLandmarks {
  source: 'computed-from-geometry';
  reviewed: false;
  /** Femoral head sphere centre (fitted) */
  headCentre: V3;
  headRadiusM: number;
  /** Unit shaft axis pointing proximal (towards the hip) */
  shaftDir: V3;
  /** A point on the shaft axis (mid-shaft) */
  shaftPoint: V3;
  /** Unit neck axis pointing from the head centre LATERALLY/DISTALLY towards the lateral cortex */
  neckDirOut: V3;
  /** Point where the neck axis leaves the bone through the lateral proximal cortex */
  lateralEntry: V3;
  /** +1 if medial is +X in the mesh, −1 if medial is −X (head side relative to shaft) */
  medialSignX: 1 | -1;
  /** Clinical neck–shaft angle in degrees (inside angle between neck axis and distal shaft axis) */
  neckShaftAngleDeg: number;
  /** Plain-language problems; empty = looks sane */
  warnings: string[];
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Least-squares sphere through points (algebraic fit). Returns null if degenerate. */
function fitSphere(pts: V3[]): { c: V3; r: number } | null {
  const n = pts.length;
  if (n < 12) return null;
  // Solve [2x 2y 2z 1] · [cx cy cz d]^T = x²+y²+z²  with normal equations (4x4).
  const A = Array.from({ length: 4 }, () => new Array(4).fill(0));
  const b = new Array(4).fill(0);
  for (const p of pts) {
    const row = [2 * p[0], 2 * p[1], 2 * p[2], 1];
    const y = p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
    for (let i = 0; i < 4; i++) {
      b[i] += row[i] * y;
      for (let j = 0; j < 4; j++) A[i][j] += row[i] * row[j];
    }
  }
  // Gaussian elimination with partial pivoting
  for (let i = 0; i < 4; i++) {
    let piv = i;
    for (let r = i + 1; r < 4; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
    if (Math.abs(A[piv][i]) < 1e-18) return null;
    [A[i], A[piv]] = [A[piv], A[i]];
    [b[i], b[piv]] = [b[piv], b[i]];
    for (let r = i + 1; r < 4; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c < 4; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const x = new Array(4).fill(0);
  for (let i = 3; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < 4; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  const c: V3 = [x[0], x[1], x[2]];
  const r2 = x[3] + c[0] * c[0] + c[1] * c[1] + c[2] * c[2];
  if (r2 <= 0) return null;
  return { c, r: Math.sqrt(r2) };
}

const femurCache = new Map<string, FemurLandmarks | null>();

/**
 * Femur: head centre, shaft axis, neck axis and lateral cortex entry of the neck axis.
 * Returns null when the geometry is not recognisable as a proximal femur.
 */
export function computeFemurLandmarks(bone: BoneGeometryData): FemurLandmarks | null {
  if (femurCache.has(boneKey(bone))) return femurCache.get(boneKey(bone))!;
  const result = computeFemurLandmarksUncached(bone);
  femurCache.set(boneKey(bone), result);
  return result;
}

function computeFemurLandmarksUncached(bone: BoneGeometryData): FemurLandmarks | null {
  const warnings: string[] = [];
  const pos = bone.worldPositions;
  const zMin = bone.boundsMin[2];
  const zMax = bone.boundsMax[2];
  const H = zMax - zMin;
  if (H < 0.2) return null;

  // 1) Shaft axis: slice centroids between 35 % and 60 % of the bone height
  const slices: V3[] = [];
  for (let k = 0; k < 6; k++) {
    const zc = zMin + H * (0.35 + 0.05 * k);
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < pos.length; i += 3) {
      if (Math.abs(pos[i + 2] - zc) < 0.004) { sx += pos[i]; sy += pos[i + 1]; n++; }
    }
    if (n) slices.push([sx / n, sy / n, zc]);
  }
  if (slices.length < 3) return null;
  const first = slices[0];
  const last = slices[slices.length - 1];
  let shaftDir = norm(sub(last, first)); // proximal-pointing (z increasing)
  if (shaftDir[2] < 0) shaftDir = mul(shaftDir, -1) as V3;
  const shaftPoint: V3 = mul(add(first, last), 0.5);
  const axisAt = (z: number): V3 => {
    const t = (z - shaftPoint[2]) / (shaftDir[2] || 1);
    return add(shaftPoint, mul(shaftDir, t));
  };

  // 2) Which side is medial? The femoral head lies medial to the shaft axis near the top.
  let sumOff = 0, nTop = 0;
  for (let i = 0; i < pos.length; i += 3) {
    if (pos[i + 2] > zMax - 0.04) { sumOff += pos[i] - axisAt(pos[i + 2])[0]; nTop++; }
  }
  // Use extremes (head sticks out far medially, greater trochanter only slightly laterally)
  let maxOff = -Infinity, minOff = Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    if (pos[i + 2] > zMax - 0.09) {
      const off = pos[i] - axisAt(pos[i + 2])[0];
      if (off > maxOff) maxOff = off;
      if (off < minOff) minOff = off;
    }
  }
  void sumOff; void nTop;
  const medialSignX: 1 | -1 = maxOff >= -minOff ? 1 : -1;

  // 3) Head sphere: points far on the medial side in the top 14 % of the bone, robust refit
  const medialExtent = medialSignX === 1 ? maxOff : -minOff;
  let cand: V3[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    if (pos[i + 2] < zMax - 0.14 * H) continue;
    const off = (pos[i] - axisAt(pos[i + 2])[0]) * medialSignX;
    if (off > medialExtent * 0.45) cand.push([pos[i], pos[i + 1], pos[i + 2]]);
  }
  let sphere = fitSphere(cand);
  for (let it = 0; it < 4 && sphere; it++) {
    const { c, r } = sphere;
    const kept = cand.filter((p) => Math.abs(len(sub(p, c)) - r) < 0.003);
    const refit = kept.length >= 30 ? fitSphere(kept) : null;
    if (!refit) break;
    sphere = refit;
    cand = kept;
  }
  if (!sphere) return null;
  const headCentre = sphere.c;
  const headRadiusM = sphere.r;
  if (headRadiusM < 0.017 || headRadiusM > 0.032) {
    warnings.push(`Head radius ${(headRadiusM * 1000).toFixed(1)} mm outside 17–32 mm — head fit questionable`);
  }

  // 4) Neck axis: iterate head centre -> centroid of the neck cross-section ~35 mm away
  const shaftAtLT = axisAt(headCentre[2] - 0.07);
  let d = norm(sub(shaftAtLT, headCentre));
  for (let it = 0; it < 6; it++) {
    let cx = 0, cy = 0, cz = 0, n = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const p: V3 = [pos[i], pos[i + 1], pos[i + 2]];
      const rel = sub(p, headCentre);
      const along = dot(rel, d);
      if (Math.abs(along - 0.034) > 0.004) continue;
      const radial = len(sub(rel, mul(d, along)));
      if (radial > 0.026) continue;
      cx += p[0]; cy += p[1]; cz += p[2]; n++;
    }
    if (n < 10) { warnings.push('Neck cross-section not found'); break; }
    d = norm(sub([cx / n, cy / n, cz / n], headCentre));
  }
  const neckDirOut = d;

  // 5) Neck-shaft angle between (neck axis towards head) and (proximal shaft axis)
  const toHead = mul(neckDirOut, -1) as V3;
  // Clinical neck–shaft angle is the inside angle between the neck axis and the DISTAL shaft axis
  // (= 180° − angle between neck-towards-head and proximal shaft axis). Normal ~120–135°.
  const nsa =
    180 - (Math.acos(Math.max(-1, Math.min(1, dot(toHead, shaftDir)))) * 180) / Math.PI;
  if (nsa < 100 || nsa > 150) warnings.push(`Neck–shaft angle ${nsa.toFixed(0)}° outside 100–150° — neck axis questionable`);

  // 6) Lateral cortex entry: the far exit of the neck axis through the proximal lateral cortex
  const hits = raycastBoneTriangles(bone, headCentre, neckDirOut, 0.16).filter((h) => h.distance > 0.045);
  let lateralEntry: V3;
  if (hits.length) {
    lateralEntry = hits[hits.length - 1].point as V3;
  } else {
    warnings.push('Neck axis did not exit through the lateral cortex — using 70 mm estimate');
    lateralEntry = add(headCentre, mul(neckDirOut, 0.07));
  }

  return {
    source: 'computed-from-geometry',
    reviewed: false,
    headCentre,
    headRadiusM,
    shaftDir,
    shaftPoint,
    neckDirOut,
    lateralEntry,
    medialSignX,
    neckShaftAngleDeg: nsa,
    warnings,
  };
}

// ---------------------------------------------------------------------------------------------
// Calcaneus: transfixion-pin line (used by the ankle-spanning delta frame)
// ---------------------------------------------------------------------------------------------

export interface CalcaneusLandmarks {
  source: 'computed-from-geometry';
  reviewed: false;
  /** Centre of the calcaneal body cross-section where a transfixion pin passes (mid-body) */
  pinCentre: V3;
  /** Unit pin axis, medial–lateral (mesh X axis) */
  pinAxis: V3;
  /** Half the bone's medial–lateral width at the pin level */
  boneHalfWidthM: number;
  /** Anterior–posterior length of the calcaneus (mm check) */
  lengthM: number;
  warnings: string[];
}

const calcCache = new Map<string, CalcaneusLandmarks | null>();

/**
 * Calcaneus long axis is the mesh Y axis (−Y anterior → +Y posterior). A transfixion pin passes
 * medial→lateral through the body ~28 mm anterior to the posterior tuberosity, in the middle
 * (vertically) of the body at that level. Position is geometry-derived, NOT surgeon-reviewed.
 */
export function computeCalcaneusLandmarks(bone: BoneGeometryData): CalcaneusLandmarks | null {
  if (calcCache.has(boneKey(bone))) return calcCache.get(boneKey(bone))!;
  const warnings: string[] = [];
  const pos = bone.worldPositions;
  const yMin = bone.boundsMin[1];
  const yMax = bone.boundsMax[1];
  const length = yMax - yMin;
  let result: CalcaneusLandmarks | null = null;
  if (length > 0.04 && length < 0.12) {
    const yPin = yMax - 0.028;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, n = 0;
    for (let i = 0; i < pos.length; i += 3) {
      if (Math.abs(pos[i + 1] - yPin) < 0.003) {
        n++;
        if (pos[i] < minX) minX = pos[i];
        if (pos[i] > maxX) maxX = pos[i];
        if (pos[i + 2] < minZ) minZ = pos[i + 2];
        if (pos[i + 2] > maxZ) maxZ = pos[i + 2];
      }
    }
    if (n > 20) {
      result = {
        source: 'computed-from-geometry',
        reviewed: false,
        pinCentre: [(minX + maxX) / 2, yPin, (minZ + maxZ) / 2],
        pinAxis: [1, 0, 0],
        boneHalfWidthM: (maxX - minX) / 2,
        lengthM: length,
        warnings,
      };
    }
  }
  calcCache.set(boneKey(bone), result);
  return result;
}

// ---------------------------------------------------------------------------------------------
// Vertebra: pedicle screw trajectories (thoracolumbar)
// ---------------------------------------------------------------------------------------------

export interface PedicleTrajectory {
  /** +1 = +X side of the mesh, −1 = −X side */
  sideSign: 1 | -1;
  /** Where the screw meets the posterior cortex (pars / transverse-process junction) */
  entry: V3;
  /** Tip, in the anterior body */
  target: V3;
  /** Unit direction entry → target */
  dir: V3;
  /** Smallest distance from the path to the bone surface between entry and target (metres) */
  minClearanceM: number;
  /** Width of the pedicle at its narrowest, estimated as 2 × minClearance (metres) */
  pedicleWidthM: number;
}

export interface VertebraLandmarks {
  source: 'computed-from-geometry';
  reviewed: false;
  trajectories: PedicleTrajectory[];
  /** y where the body's posterior wall meets the spinal canal */
  bodyPosteriorY: number;
  warnings: string[];
}

const vertCache = new Map<string, VertebraLandmarks | null>();

/** Position of the voxel with the greatest clearance inside the vertebral body (its centre). */
function findBodyCentre(vol: ReturnType<typeof getBoneVolume>, bone: BoneGeometryData): V3 | null {
  let best = -1;
  let bp: V3 | null = null;
  const [x0, y0, z0] = bone.boundsMin;
  const [x1, y1, z1] = bone.boundsMax;
  const cx = (x0 + x1) / 2;
  for (let z = z0; z <= z1; z += 0.002) {
    for (let y = y0; y <= y0 + (y1 - y0) * 0.65; y += 0.002) {
      for (let x = cx - 0.012; x <= cx + 0.012; x += 0.002) {
        const c = vol.clearance(x, y, z);
        if (c > best) { best = c; bp = [x, y, z]; }
      }
    }
  }
  return bp;
}

/**
 * Finds, for each side, the straight line from the posterior cortex to the anterior vertebral body
 * that runs THROUGH THE PEDICLE and stays deepest inside bone.
 *
 * Works in the vertebra's own proportions so it survives lordotic tilt (L4/L5):
 *  - body centre = the point deepest inside bone; body wall / front / width are measured from it;
 *  - the pedicle lies lateral to the canal: at the body-wall level the path must sit between 0.22 and
 *    0.55 of the body width off the midline (canal half-width is ~0.25 of body width);
 *  - entry is behind the body wall, tip in the anterior third of the body, medial angle <= 40 deg,
 *    vertical slope <= 30 deg (screw roughly parallel to the endplates, which tilt in the lower spine);
 *  - among those, the path with the greatest minimum clearance from the cortex wins.
 * AO Surgery Reference: entry at the pars / transverse-process junction, converging medially.
 * Geometry-derived guidance, not surgeon-reviewed.
 */
export function computeVertebraLandmarks(bone: BoneGeometryData): VertebraLandmarks | null {
  const key = boneKey(bone);
  if (vertCache.has(key)) return vertCache.get(key)!;
  // Baked, reviewable landmarks (scripts/bake_vertebra_landmarks.mts) load instantly; the
  // voxel search below only runs for meshes that are not in the baked file.
  const baked = (bakedVertebraJson as unknown as Record<string, VertebraLandmarks>)[key];
  if (baked) { vertCache.set(key, baked); return baked; }
  const vol = getBoneVolume(bone);
  const warnings: string[] = [];
  const [, , ] = bone.boundsMin;
  const y1 = bone.boundsMax[1];
  const mm = 0.001;

  const centre = findBodyCentre(vol, bone);
  if (!centre) { vertCache.set(key, null); return null; }
  const cy = centre[1], cz = centre[2];
  // use the vertebra's symmetry plane (transverse-process span) as the midline, not the deepest voxel
  const cx = (bone.boundsMin[0] + bone.boundsMax[0]) / 2;
  const walk = (dx: number, dy: number): number => {
    let t = 0;
    while (t < 0.08 && vol.isSolid(cx + dx * t, cy + dy * t, cz)) t += 0.5 * mm;
    return t;
  };
  const halfDepthBack = walk(0, 1);
  const halfDepthFront = walk(0, -1);
  const halfWidth = Math.min(walk(1, 0), walk(-1, 0));
  const BW0 = Math.min(walk(1, 0), walk(-1, 0)) * 2;
  // the arch can fuse with the body at low lumbar levels, so cap AP depth at ~0.85 x body width
  const bodyWallY = Math.min(cy + halfDepthBack, cy - halfDepthFront + 0.85 * BW0);
  const bodyFrontY = cy - halfDepthFront;
  const BW = halfWidth * 2;
  if (BW < 0.02 || bodyWallY - bodyFrontY < 0.02) { vertCache.set(key, null); return null; }
  const yTarget = bodyFrontY + (bodyWallY - bodyFrontY) * 0.28;
  // Mid-sagittal plane from the vertebra's own symmetry (transverse-process span), not from the
  // body centre. Left and right screws are searched as a MIRROR PAIR: both must be contained, and
  // the pair is scored by the worse of the two. Midline structures (lamina, spinous process) can
  // never satisfy that, and the two sides cannot disagree.
  const xm = (bone.boundsMin[0] + bone.boundsMax[0]) / 2;
  const mirror = (p: V3): V3 => [2 * xm - p[0], p[1], p[2]];
  const out: PedicleTrajectory[] = [];
  let bestPair: { E: V3; T: V3; clr: number } | null = null;
  for (let xeF = 0.26; xeF <= 0.62; xeF += 0.03) {
    const xE = xm + BW * xeF;
    for (let ze = cz - 0.02; ze <= cz + 0.02; ze += 0.0015) {
      let yE = NaN;
      for (let y = y1; y > bodyWallY + 3 * mm; y -= 0.5 * mm) {
        if (vol.isSolid(xE, y, ze) && vol.isSolid(2 * xm - xE, y, ze)) { yE = y; break; }
      }
      if (!Number.isFinite(yE)) continue;
      // tips must stay apart (>= ~0.14 body widths from the midline) so left/right screws never cross
      for (let xtF = 0.14; xtF <= 0.32; xtF += 0.03) {
        for (let dz = -0.012; dz <= 0.012; dz += 0.003) {
          const E: V3 = [xE, yE, ze];
          const T: V3 = [xm + BW * xtF, yTarget, ze + dz];
          const dx = T[0] - E[0], dy = T[1] - E[1], dz2 = T[2] - E[2];
          const len = Math.hypot(dx, dy, dz2);
          if (len < 0.035 || len > 0.11) continue;
          if ((Math.atan2(Math.abs(dx), Math.abs(dy)) * 180) / Math.PI > 40) continue;
          if ((Math.asin(Math.abs(dz2) / len) * 180) / Math.PI > 30) continue;
          // a standard 50 mm screw continues past the planned tip: left and right must not meet
          if ((E[0] - xm) + (dx / len) * 0.05 < 0.0075) continue;
          const u = (E[1] - (bodyWallY + 2 * mm)) / (E[1] - T[1]);
          const xAt = Math.abs(E[0] + (T[0] - E[0]) * u - xm);
          if (xAt < BW * 0.26 || xAt > BW * 0.42) continue;
          const a: V3 = [E[0] + (dx / len) * 0.004, E[1] + (dy / len) * 0.004, E[2] + (dz2 / len) * 0.004];
          // judge the path out to the standard 48 mm screw the app draws (not just the planned tip)
          const reach = Math.max(len - 0.002, 0.049);
          const bb: V3 = [E[0] + (dx / len) * reach, E[1] + (dy / len) * reach, E[2] + (dz2 / len) * reach];
          const r1 = vol.samplePath(a, bb, 0.0008);
          if (r1.insideFraction < 0.999) continue;
          const r2 = vol.samplePath(mirror(a), mirror(bb), 0.0008);
          if (r2.insideFraction < 0.999) continue;
          const clr = Math.min(r1.minClearance, r2.minClearance);
          if (!bestPair || clr > bestPair.clr + 1e-6) bestPair = { E, T, clr };
        }
      }
    }
  }
  if (bestPair) {
    for (const sideSign of [1, -1] as const) {
      const E = sideSign === 1 ? bestPair.E : mirror(bestPair.E);
      const T = sideSign === 1 ? bestPair.T : mirror(bestPair.T);
      const dx = T[0] - E[0], dy = T[1] - E[1], dz2 = T[2] - E[2];
      const len = Math.hypot(dx, dy, dz2);
      out.push({
        sideSign, entry: E, target: T, dir: [dx / len, dy / len, dz2 / len],
        minClearanceM: bestPair.clr, pedicleWidthM: bestPair.clr * 2,
      });
    }
  } else {
    warnings.push("No contained, symmetric pedicle trajectory found");
  }
  const result: VertebraLandmarks | null = out.length
    ? { source: "computed-from-geometry", reviewed: false, trajectories: out, bodyPosteriorY: bodyWallY, warnings }
    : null;
  vertCache.set(key, result);
  return result;
}
