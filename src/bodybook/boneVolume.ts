/**
 * Bone volume engine.
 *
 * The Z-Anatomy bone meshes are surface triangle soups that are NOT watertight, so ray parity
 * cannot say whether a point is inside bone. This module voxelises a mesh into a solid:
 *   1. mark every voxel touched by a triangle,
 *   2. close small gaps (dilate then erode),
 *   3. fill cavities that are sealed off from the outside (hollow shells become solid).
 * Open tunnels (e.g. the spinal canal) stay empty because they connect to the outside.
 *
 * `clearance()` returns how far (metres) a point sits inside the solid, i.e. the distance to the
 * nearest empty voxel. That is the quantity used to judge whether a screw is inside a pedicle.
 *
 * Built once per bone (cached), only when a placement needs it — never per frame.
 * Geometry is advisory; it is not clinical certification.
 */
import type { BoneGeometryData } from './implantGeometry';

type V3 = readonly [number, number, number];

export class BoneVolume {
  readonly cell: number;
  readonly origin: [number, number, number];
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  /** 1 = solid bone, 0 = empty */
  readonly solid: Uint8Array;
  private dist: Float32Array | null = null;

  constructor(bone: BoneGeometryData, cell = 0.0015) {
    this.cell = cell;
    const pad = 3;
    this.origin = [
      bone.boundsMin[0] - pad * cell,
      bone.boundsMin[1] - pad * cell,
      bone.boundsMin[2] - pad * cell,
    ];
    this.nx = Math.ceil((bone.boundsMax[0] - bone.boundsMin[0]) / cell) + 2 * pad + 1;
    this.ny = Math.ceil((bone.boundsMax[1] - bone.boundsMin[1]) / cell) + 2 * pad + 1;
    this.nz = Math.ceil((bone.boundsMax[2] - bone.boundsMin[2]) / cell) + 2 * pad + 1;
    this.solid = new Uint8Array(this.nx * this.ny * this.nz);
    this.voxelise(bone);
    this.close();
    this.fillCavities();
  }

  private idx(i: number, j: number, k: number): number {
    return i + this.nx * (j + this.ny * k);
  }

  private voxelise(bone: BoneGeometryData): void {
    const P = bone.worldPositions;
    const I = bone.indices;
    const c = this.cell;
    const [ox, oy, oz] = this.origin;
    const mark = (x: number, y: number, z: number) => {
      const i = Math.floor((x - ox) / c);
      const j = Math.floor((y - oy) / c);
      const k = Math.floor((z - oz) / c);
      if (i >= 0 && j >= 0 && k >= 0 && i < this.nx && j < this.ny && k < this.nz) {
        this.solid[this.idx(i, j, k)] = 1;
      }
    };
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3;
      const ax = P[a], ay = P[a + 1], az = P[a + 2];
      const bx = P[b], by = P[b + 1], bz = P[b + 2];
      const dx = P[d], dy = P[d + 1], dz = P[d + 2];
      const longest = Math.max(
        Math.hypot(bx - ax, by - ay, bz - az),
        Math.hypot(dx - bx, dy - by, dz - bz),
        Math.hypot(ax - dx, ay - dy, az - dz),
      );
      const n = Math.max(1, Math.ceil(longest / (c * 0.6)));
      for (let u = 0; u <= n; u++) {
        for (let v = 0; v <= n - u; v++) {
          const s = u / n, r = v / n, w = 1 - s - r;
          mark(ax * w + bx * s + dx * r, ay * w + by * s + dy * r, az * w + bz * s + dz * r);
        }
      }
    }
  }

  /** Morphological closing with a 26-neighbourhood, radius 1 (twice) to seal pin-holes. */
  private close(): void {
    this.morph(true);
    this.morph(false);
  }

  private morph(dilate: boolean): void {
    const src = this.solid.slice();
    const { nx, ny, nz } = this;
    for (let k = 1; k < nz - 1; k++) {
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          let any = false;
          let all = true;
          for (let dk = -1; dk <= 1; dk++) {
            for (let dj = -1; dj <= 1; dj++) {
              for (let di = -1; di <= 1; di++) {
                const s = src[this.idx(i + di, j + dj, k + dk)];
                if (s) any = true;
                else all = false;
              }
            }
          }
          this.solid[this.idx(i, j, k)] = dilate ? (any ? 1 : 0) : all ? 1 : 0;
        }
      }
    }
  }

  /** Empty voxels not reachable from the volume's outer boundary are sealed cavities → solid. */
  private fillCavities(): void {
    const { nx, ny, nz } = this;
    const outside = new Uint8Array(this.solid.length);
    const stack: number[] = [];
    const push = (i: number, j: number, k: number) => {
      const id = this.idx(i, j, k);
      if (!this.solid[id] && !outside[id]) {
        outside[id] = 1;
        stack.push(id);
      }
    };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { push(0, j, k); push(nx - 1, j, k); }
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { push(i, 0, k); push(i, ny - 1, k); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { push(i, j, 0); push(i, j, nz - 1); }
    while (stack.length) {
      const id = stack.pop()!;
      const i = id % nx;
      const j = Math.floor(id / nx) % ny;
      const k = Math.floor(id / (nx * ny));
      if (i > 0) push(i - 1, j, k);
      if (i < nx - 1) push(i + 1, j, k);
      if (j > 0) push(i, j - 1, k);
      if (j < ny - 1) push(i, j + 1, k);
      if (k > 0) push(i, j, k - 1);
      if (k < nz - 1) push(i, j, k + 1);
    }
    for (let id = 0; id < this.solid.length; id++) if (!outside[id]) this.solid[id] = 1;
  }

  isSolid(x: number, y: number, z: number): boolean {
    const i = Math.floor((x - this.origin[0]) / this.cell);
    const j = Math.floor((y - this.origin[1]) / this.cell);
    const k = Math.floor((z - this.origin[2]) / this.cell);
    if (i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return false;
    return this.solid[this.idx(i, j, k)] === 1;
  }

  /** Distance transform (chamfer 3-4-5, in voxels×3), computed lazily once. */
  private ensureDistance(): Float32Array {
    if (this.dist) return this.dist;
    const { nx, ny, nz } = this;
    const INF = 1e9;
    const d = new Float32Array(this.solid.length);
    for (let id = 0; id < d.length; id++) d[id] = this.solid[id] ? INF : 0;
    const fwd: [number, number, number, number][] = [];
    const bwd: [number, number, number, number][] = [];
    for (let dk = -1; dk <= 1; dk++) {
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj && !dk) continue;
          const nz0 = Math.abs(di) + Math.abs(dj) + Math.abs(dk);
          const w = nz0 === 1 ? 3 : nz0 === 2 ? 4 : 5;
          const before = dk < 0 || (dk === 0 && (dj < 0 || (dj === 0 && di < 0)));
          (before ? fwd : bwd).push([di, dj, dk, w]);
        }
      }
    }
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const id = this.idx(i, j, k);
      if (d[id] === 0) continue;
      let best = d[id];
      for (const [di, dj, dk, w] of fwd) {
        const a = i + di, b = j + dj, c = k + dk;
        if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) { best = Math.min(best, w); continue; }
        best = Math.min(best, d[this.idx(a, b, c)] + w);
      }
      d[id] = best;
    }
    for (let k = nz - 1; k >= 0; k--) for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
      const id = this.idx(i, j, k);
      if (d[id] === 0) continue;
      let best = d[id];
      for (const [di, dj, dk, w] of bwd) {
        const a = i + di, b = j + dj, c = k + dk;
        if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) { best = Math.min(best, w); continue; }
        best = Math.min(best, d[this.idx(a, b, c)] + w);
      }
      d[id] = best;
    }
    this.dist = d;
    return d;
  }

  /** Metres from this point to the nearest empty voxel; 0 when the point is outside the bone. */
  clearance(x: number, y: number, z: number): number {
    const i = Math.floor((x - this.origin[0]) / this.cell);
    const j = Math.floor((y - this.origin[1]) / this.cell);
    const k = Math.floor((z - this.origin[2]) / this.cell);
    if (i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return 0;
    return (this.ensureDistance()[this.idx(i, j, k)] / 3) * this.cell;
  }

  /**
   * Walks a straight path and reports how well it stays inside bone.
   * `insideFraction`: share of samples in solid bone; `minClearance`: smallest clearance among the
   * samples (metres, 0 if any sample leaves the bone).
   */
  samplePath(from: V3, to: V3, step = 0.001): { insideFraction: number; minClearance: number; length: number } {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    const length = Math.hypot(dx, dy, dz);
    const n = Math.max(1, Math.ceil(length / step));
    let inside = 0;
    let minC = Infinity;
    for (let s = 0; s <= n; s++) {
      const u = s / n;
      const x = from[0] + dx * u, y = from[1] + dy * u, z = from[2] + dz * u;
      const c = this.clearance(x, y, z);
      if (c > 0) inside++;
      minC = Math.min(minC, c);
    }
    return { insideFraction: inside / (n + 1), minClearance: Number.isFinite(minC) ? minC : 0, length };
  }
}

/**
 * Stable identity for a bone mesh. The viewer re-extracts BoneGeometryData objects on every
 * update, so caching by object identity would never hit; this key is the same for the same mesh.
 */
export function boneKey(bone: BoneGeometryData): string {
  const p = bone.worldPositions;
  const n = p.length;
  const mid = Math.floor(n / 6) * 3;
  return [
    bone.boneId, n, bone.indices.length,
    bone.boundsMin.map((v) => v.toFixed(5)).join(","),
    bone.boundsMax.map((v) => v.toFixed(5)).join(","),
    p[0], p[1], p[2], p[mid], p[mid + 1], p[mid + 2], p[n - 3], p[n - 2], p[n - 1],
  ].join("|");
}

const volumeCache = new Map<string, BoneVolume>();

export function getBoneVolume(bone: BoneGeometryData, cell = 0.0015): BoneVolume {
  const key = boneKey(bone);
  let v = volumeCache.get(key);
  if (!v) {
    v = new BoneVolume(bone, cell);
    volumeCache.set(key, v);
    if (volumeCache.size > 12) volumeCache.delete(volumeCache.keys().next().value as string);
  }
  return v;
}
