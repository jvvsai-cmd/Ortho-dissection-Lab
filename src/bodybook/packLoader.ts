/**
 * Native Three.js decoder & kinematic solver for BodyBook10-data (format: 2)
 * Derived from Z-Anatomy (CC BY-SA 4.0) + OpenSim Rajagopal 2016 kinematics.
 */

import * as THREE from 'three';
import type { DissectionRegionId } from '../dissection/types';
import { BODYBOOK_ASSET_MANIFEST, performanceTelemetry } from './assetManifest';
import type {
  BodyBookPackJson,
  BodyBookPackKey,
  BodyBookStructureJson,
  LoadedBodyBookPack,
  RegionPackMapping,
} from './types';

export const REGION_TO_BODYBOOK_PACK: Record<DissectionRegionId, RegionPackMapping> = {
  hip: {
    regionId: 'hip',
    defaultPackKey: 'hip',
    motionLabel: 'Hip Flexion / Extension',
    defaultCameraOffset: [-0.62, 0.08, 0.56],
  },
  shoulder: {
    regionId: 'shoulder',
    defaultPackKey: 'shoulder',
    motionLabel: 'Shoulder Elevation / Abduction',
    defaultCameraOffset: [-0.55, 0.14, 0.62],
  },
  elbow: {
    regionId: 'elbow',
    defaultPackKey: 'elbow',
    alternatePacks: [{ key: 'forearm', label: 'Pronation / Supination' }],
    motionLabel: 'Elbow Flexion',
    defaultCameraOffset: [-0.52, 0.06, 0.44],
  },
  wrist: {
    regionId: 'wrist',
    defaultPackKey: 'forearm',
    alternatePacks: [{ key: 'hand_wrist', label: 'Wrist Flexion / Extension' }],
    motionLabel: 'Forearm Pronation / Supination',
    defaultCameraOffset: [-0.36, 0.04, 0.46],
  },
  hand: {
    regionId: 'hand',
    defaultPackKey: 'hand',
    alternatePacks: [
      { key: 'hand_thumb', label: 'Thumb Opposition' },
      { key: 'hand_wrist', label: 'Wrist / Carpus' },
    ],
    motionLabel: 'Finger Flexion (Grip)',
    defaultCameraOffset: [-0.24, 0.05, 0.34],
  },
  knee: {
    regionId: 'knee',
    defaultPackKey: 'knee',
    motionLabel: 'Knee Flexion',
    defaultCameraOffset: [-0.56, 0.06, 0.58],
  },
  ankle: {
    regionId: 'ankle',
    defaultPackKey: 'ankle',
    motionLabel: 'Ankle Dorsiflexion / Plantarflexion',
    defaultCameraOffset: [-0.48, 0.08, 0.42],
  },
  foot: {
    regionId: 'foot',
    defaultPackKey: 'ankle',
    motionLabel: 'Ankle & Hindfoot Motion',
    defaultCameraOffset: [-0.46, 0.05, 0.36],
  },
  spine: {
    regionId: 'spine',
    defaultPackKey: 'spine',
    alternatePacks: [
      { key: 'neck', label: 'Cervical Flexion' },
      { key: 'neck_rot', label: 'Cervical Rotation' },
    ],
    motionLabel: 'Lumbar Flexion / Extension',
    defaultCameraOffset: [0.46, 0.1, -0.58],
  },
};

export const ALL_BODYBOOK_PACK_KEYS: readonly BodyBookPackKey[] = [
  'hip',
  'shoulder',
  'elbow',
  'forearm',
  'hand_wrist',
  'hand',
  'hand_thumb',
  'knee',
  'ankle',
  'spine',
  'neck',
  'body',
];

/**
 * IEEE-754 binary16 (Float16) to Float32 decoder used for BodyBook10 `frames`.
 */
export function float16ToFloat32(half: number): number {
  const sign = (half & 0x8000) >> 15;
  const exp = (half & 0x7c00) >> 10;
  const frac = half & 0x03ff;

  if (exp === 0) {
    if (frac === 0) return sign ? -0 : 0;
    return (sign ? -1 : 1) * Math.pow(2, -14) * (frac / 1024);
  }
  if (exp === 31) {
    return frac === 0 ? (sign ? -Infinity : Infinity) : Number.NaN;
  }
  return (sign ? -1 : 1) * Math.pow(2, exp - 15) * (1 + frac / 1024);
}

/**
 * Converts a point in Blender Z-up meters to Three.js Y-up meters
 * corresponding to `root.rotation.x = -Math.PI / 2`.
 */
export function blenderToThreePoint(
  p: readonly [number, number, number],
): [number, number, number] {
  return [p[0], p[2], -p[1]];
}

/**
 * Finds the bracketing angle frame indices and interpolation factor [0..1]
 * for any continuous joint angle in degrees.
 */
export function findAngleBracket(
  angles: readonly number[],
  angleDeg: number,
): { indexA: number; indexB: number; alpha: number } {
  if (angles.length <= 1) return { indexA: 0, indexB: 0, alpha: 0 };
  if (angleDeg <= angles[0]) return { indexA: 0, indexB: 0, alpha: 0 };
  const last = angles.length - 1;
  if (angleDeg >= angles[last]) return { indexA: last, indexB: last, alpha: 0 };

  for (let i = 0; i < last; i++) {
    const a = angles[i];
    const b = angles[i + 1];
    if (angleDeg >= a && angleDeg <= b) {
      const span = b - a;
      return {
        indexA: i,
        indexB: i + 1,
        alpha: span > 1e-6 ? (angleDeg - a) / span : 0,
      };
    }
  }
  return { indexA: 0, indexB: 0, alpha: 0 };
}

/**
 * Computes interpolated physiological stretch ratio for a muscle structure at `angleDeg`.
 */
export function getStructureStretchAtAngle(
  structure: BodyBookStructureJson,
  angles: readonly number[],
  angleDeg: number,
): number | null {
  if (!structure.stretch || structure.stretch.length === 0) return null;
  const { indexA, indexB, alpha } = findAngleBracket(angles, angleDeg);
  const sA = structure.stretch[indexA] ?? 1;
  const sB = structure.stretch[indexB] ?? sA;
  return sA + (sB - sA) * alpha;
}

const _matA = new THREE.Matrix4();
const _matB = new THREE.Matrix4();
const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _quatB = new THREE.Quaternion();
const _scaleA = new THREE.Vector3();
const _scaleB = new THREE.Vector3();
const _centerVec = new THREE.Vector3();

function setMatrixFromRowMajor12(target: THREE.Matrix4, m: readonly number[]): void {
  target.set(
    m[0], m[1], m[2], m[9],
    m[3], m[4], m[5], m[10],
    m[6], m[7], m[8], m[11],
    0, 0, 0, 1,
  );
}

/**
 * Computes the posed local matrix (in Blender Z-up space) for a rigid segment structure
 * whose vertices are stored centered around `structure.center`.
 * Exact world formula: v_world = R * (v_local + center) + t = R * v_local + (R * center + t).
 */
export function computeRigidSegmentTransform(
  pieceFrames: readonly number[][] | undefined,
  center: readonly [number, number, number],
  indexA: number,
  indexB: number,
  alpha: number,
  outPos: THREE.Vector3,
  outQuat: THREE.Quaternion,
): void {
  if (!pieceFrames || pieceFrames.length === 0) {
    outPos.set(center[0], center[1], center[2]);
    outQuat.identity();
    return;
  }

  const fA = pieceFrames[indexA] ?? pieceFrames[0];
  const fB = pieceFrames[indexB] ?? fA;

  setMatrixFromRowMajor12(_matA, fA);
  _matA.decompose(_posA, _quatA, _scaleA);

  if (indexA === indexB || alpha <= 1e-5) {
    _centerVec.set(center[0], center[1], center[2]).applyQuaternion(_quatA).add(_posA);
    outPos.copy(_centerVec);
    outQuat.copy(_quatA);
    return;
  }

  setMatrixFromRowMajor12(_matB, fB);
  _matB.decompose(_posB, _quatB, _scaleB);

  outQuat.copy(_quatA).slerp(_quatB, alpha);
  const pA = new THREE.Vector3(center[0], center[1], center[2])
    .applyQuaternion(_quatA)
    .add(_posA);
  const pB = new THREE.Vector3(center[0], center[1], center[2])
    .applyQuaternion(_quatB)
    .add(_posB);
  outPos.lerpVectors(pA, pB, alpha);
}

/**
 * Decodes & linearly interpolates Float16 deformed vertices for a `cross` muscle/ligament.
 */
export function decodeCrossStructureFrame(
  bin: ArrayBuffer,
  structure: BodyBookStructureJson,
  indexA: number,
  indexB: number,
  alpha: number,
  outPositions: Float32Array,
): boolean {
  if (!structure.frames) return false;
  const [baseOffset, totalBytes] = structure.frames;
  const strideBytes = structure.vertexCount * 6;
  const offA = baseOffset + indexA * strideBytes;
  const offB = baseOffset + indexB * strideBytes;
  if (offA + strideBytes > baseOffset + totalBytes || offB + strideBytes > baseOffset + totalBytes) {
    return false;
  }

  const count3 = structure.vertexCount * 3;
  const viewA = new Uint16Array(bin, offA, count3);

  if (indexA === indexB || alpha <= 1e-5) {
    for (let i = 0; i < count3; i++) {
      outPositions[i] = float16ToFloat32(viewA[i]);
    }
    return true;
  }

  const viewB = new Uint16Array(bin, offB, count3);
  const inv = 1 - alpha;
  for (let i = 0; i < count3; i++) {
    outPositions[i] = float16ToFloat32(viewA[i]) * inv + float16ToFloat32(viewB[i]) * alpha;
  }
  return true;
}

/**
 * Builds a Three.js BufferGeometry with multi-material groups for a BodyBook10 structure.
 */
export function buildStructureGeometry(
  bin: ArrayBuffer,
  structure: BodyBookStructureJson,
): { geometry: THREE.BufferGeometry; materialKinds: string[] } {
  const [posOff, posLen] = structure.positions;
  const [uvOff, uvLen] = structure.uvs;
  const [idxOff, idxLen] = structure.indices;

  if (
    posOff < 0 ||
    posLen < 0 ||
    posOff + posLen > bin.byteLength ||
    uvOff < 0 ||
    uvLen < 0 ||
    uvOff + uvLen > bin.byteLength ||
    idxOff < 0 ||
    idxLen < 0 ||
    idxOff + idxLen > bin.byteLength
  ) {
    throw new Error(
      `Corrupted or incomplete BodyBook10 binary for structure "${structure.id}" (buffer ${bin.byteLength} bytes).`,
    );
  }

  // Copy positions so cross-frame updates can mutate cleanly without altering cached ArrayBuffer
  const posCopy = new Float32Array(posLen / 4);
  posCopy.set(new Float32Array(bin, posOff, posLen / 4));

  const uvCopy = new Float32Array(uvLen / 4);
  uvCopy.set(new Float32Array(bin, uvOff, uvLen / 4));

  const idxCopy = new Uint32Array(idxLen / 4);
  idxCopy.set(new Uint32Array(bin, idxOff, idxLen / 4));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(posCopy, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvCopy, 2));
  geometry.setIndex(new THREE.BufferAttribute(idxCopy, 1));
  geometry.computeVertexNormals();

  const materialKinds: string[] = [];
  if (structure.parts && structure.parts.length > 0) {
    structure.parts.forEach((part, matIdx) => {
      geometry.addGroup(part.start, part.count, matIdx);
      materialKinds.push(part.material || structure.group);
    });
  } else {
    geometry.addGroup(0, idxCopy.length, 0);
    materialKinds.push(structure.group);
  }

  return { geometry, materialKinds };
}

/**
 * Creates calibrated surgical PBR materials matching cortical bone, hyaline cartilage,
 * fibrous ligaments/capsules, striated muscle belly, and glistening tendons.
 */
export function createSurgicalMaterial(
  kind: string,
  clippingPlanes: THREE.Plane[],
): THREE.MeshStandardMaterial {
  switch (kind) {
    case 'bone':
      return new THREE.MeshStandardMaterial({
        color: '#e5ddd0',
        roughness: 0.62,
        metalness: 0.04,
        clippingPlanes,
        clipShadows: false,
      });
    case 'cartilage':
      return new THREE.MeshStandardMaterial({
        color: '#c9d9ea',
        roughness: 0.24,
        metalness: 0.06,
        clippingPlanes,
      });
    case 'joint':
    case 'ligament':
      return new THREE.MeshStandardMaterial({
        color: '#d8ccb2',
        roughness: 0.52,
        metalness: 0.04,
        clippingPlanes,
      });
    case 'tendon':
      return new THREE.MeshStandardMaterial({
        color: '#ebe4d6',
        roughness: 0.3,
        metalness: 0.08,
        clippingPlanes,
      });
    case 'muscle':
      return new THREE.MeshStandardMaterial({
        color: '#a84343',
        roughness: 0.56,
        metalness: 0.05,
        clippingPlanes,
      });
    case 'nerve':
      return new THREE.MeshStandardMaterial({
        color: '#eab308',
        emissive: '#854d0e',
        emissiveIntensity: 0.22,
        roughness: 0.36,
        metalness: 0.06,
        clippingPlanes,
      });
    case 'artery':
      return new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.22,
        roughness: 0.34,
        metalness: 0.08,
        clippingPlanes,
      });
    case 'vein':
      return new THREE.MeshStandardMaterial({
        color: '#2563eb',
        emissive: '#1e3a8a',
        emissiveIntensity: 0.2,
        roughness: 0.36,
        metalness: 0.06,
        clippingPlanes,
      });
    default:
      return new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.55,
        metalness: 0.05,
        clippingPlanes,
      });
  }
}

// True LRU cache of downloaded packs (capped at 6 packs for memory stability during repeated module switching)
const MAX_CACHED_PACKS = 6;
const packCache = new Map<string, LoadedBodyBookPack>();
const inFlightPackLoads = new Map<string, Promise<LoadedBodyBookPack>>();

function touchPackCache(cacheTag: string, loaded: LoadedBodyBookPack): void {
  if (packCache.has(cacheTag)) {
    packCache.delete(cacheTag);
  }
  packCache.set(cacheTag, loaded);
  while (packCache.size > MAX_CACHED_PACKS) {
    const oldestKey = packCache.keys().next().value;
    if (!oldestKey) break;
    packCache.delete(oldestKey);
  }
}

export function clearBodyBookPackCache(): void {
  packCache.clear();
  inFlightPackLoads.clear();
}

export function getCachedPackCount(): number {
  return packCache.size;
}

export function getRequiredPackBinaryBytes(meta: BodyBookPackJson): number {
  let maxEnd = 0;
  for (const s of meta.structures) {
    if (s.positions) maxEnd = Math.max(maxEnd, s.positions[0] + s.positions[1]);
    if (s.uvs) maxEnd = Math.max(maxEnd, s.uvs[0] + s.uvs[1]);
    if (s.indices) maxEnd = Math.max(maxEnd, s.indices[0] + s.indices[1]);
    if (s.frames) maxEnd = Math.max(maxEnd, s.frames[0] + s.frames[1]);
  }
  return maxEnd;
}

function isHtmlFallbackResponse(res: Response): boolean {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return ct.includes('text/html');
}

async function fetchBinaryBuffer(
  url: string,
  onBytes?: (loaded: number, total: number) => void,
): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok || isHtmlFallbackResponse(res)) return null;
    const total = Number(res.headers.get('content-length') || 0);
    if (res.body && typeof res.body.getReader === 'function' && total > 0 && onBytes) {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          onBytes(received, total);
        }
      }
      const merged = new Uint8Array(received);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      return merged.buffer;
    }
    const buf = await res.arrayBuffer();
    onBytes?.(buf.byteLength, Math.max(total, buf.byteLength));
    return buf;
  } catch {
    return null;
  }
}

async function fetchBundledPackBinary(
  packKey: BodyBookPackKey,
  requiredBytes: number,
  onProgress?: (pct: number) => void,
): Promise<ArrayBuffer> {
  const manifest = BODYBOOK_ASSET_MANIFEST[packKey];
  const partCount = manifest?.chunkCount ?? 1;

  // 1) Parallel chunked binary (e.g. body.part0.bin + body.part1.bin)
  if (partCount > 1) {
    const partUrls = Array.from(
      { length: partCount },
      (_, idx) => `/bodybook10/packs/${packKey}.part${idx}.bin`,
    );
    const partLoaded = new Array<number>(partCount).fill(0);
    const partTotals = new Array<number>(partCount).fill(Math.ceil(requiredBytes / partCount));
    const parts = await Promise.all(
      partUrls.map((u, idx) =>
        fetchBinaryBuffer(u, (loaded, total) => {
          partLoaded[idx] = loaded;
          if (total > 0) partTotals[idx] = total;
          const sumLoaded = partLoaded.reduce((a, b) => a + b, 0);
          const sumTotal = Math.max(1, partTotals.reduce((a, b) => a + b, 0));
          onProgress?.(Math.min(98, 22 + Math.round((sumLoaded / sumTotal) * 76)));
        }),
      ),
    );
    if (parts.every((p): p is ArrayBuffer => p !== null)) {
      const total = parts.reduce((sum, p) => sum + p.byteLength, 0);
      if (total >= requiredBytes) {
        const merged = new Uint8Array(total);
        let offset = 0;
        for (const p of parts) {
          merged.set(new Uint8Array(p), offset);
          offset += p.byteLength;
        }
        return merged.buffer;
      }
    }
  }

  // 2) Standard single bundled .bin file with live byte-streaming progress
  const single = await fetchBinaryBuffer(`/bodybook10/packs/${packKey}.bin`, (loaded, total) => {
    const denom = Math.max(1, total || requiredBytes);
    onProgress?.(Math.min(98, 22 + Math.round((loaded / denom) * 76)));
  });
  if (single && single.byteLength >= requiredBytes) {
    return single;
  }

  // 3) Resilient fallback to official BodyBook10-data GitHub raw binary if local file was stripped
  const remote = await fetchBinaryBuffer(
    `https://raw.githubusercontent.com/snorelion/BodyBook10-data/main/packs/${packKey}.bin`,
    (loaded, total) => {
      const denom = Math.max(1, total || requiredBytes);
      onProgress?.(Math.min(98, 22 + Math.round((loaded / denom) * 76)));
    },
  );
  if (remote && remote.byteLength >= requiredBytes) {
    return remote;
  }

  throw new Error(
    `Failed to load valid BodyBook10 binary for "${packKey}" (required ${requiredBytes} bytes).`,
  );
}

export async function loadBodyBookPack(
  packKey: BodyBookPackKey,
  options?: {
    localFiles?: Map<string, File> | null;
    preferDesktopFolder?: boolean;
    onProgress?: (pct: number) => void;
  },
): Promise<LoadedBodyBookPack> {
  const startMs = typeof performance !== 'undefined' ? performance.now() : 0;
  const cacheTag = options?.localFiles
    ? `local:${packKey}`
    : options?.preferDesktopFolder && typeof window !== 'undefined' && window.orthoDesktop?.isDesktop
      ? `desktop:${packKey}`
      : `builtin:${packKey}`;

  const cached = packCache.get(cacheTag);
  if (cached) {
    touchPackCache(cacheTag, cached);
    options?.onProgress?.(100);
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : 0) - startMs;
    performanceTelemetry.recordPackLoad({
      packKey,
      loadMs: Math.max(0.1, elapsed),
      cacheHit: true,
      cachedPacksCount: packCache.size,
    });
    return cached;
  }

  const existingFlight = inFlightPackLoads.get(cacheTag);
  if (existingFlight) {
    const loaded = await existingFlight;
    options?.onProgress?.(100);
    return loaded;
  }

  const loadPromise = (async (): Promise<LoadedBodyBookPack> => {
    // 1) Browser local-folder mount (FileList / webkitdirectory)
    if (options?.localFiles) {
      const jsonFile = options.localFiles.get(`${packKey}.json`);
      const binFile = options.localFiles.get(`${packKey}.bin`);
      if (jsonFile && binFile) {
        options.onProgress?.(25);
        const [jsonText, bin] = await Promise.all([jsonFile.text(), binFile.arrayBuffer()]);
        const meta = JSON.parse(jsonText) as BodyBookPackJson;
        const requiredBytes = getRequiredPackBinaryBytes(meta);
        if (bin.byteLength < requiredBytes) {
          throw new Error(
            `Local "${packKey}.bin" is incomplete (${bin.byteLength} < ${requiredBytes} bytes).`,
          );
        }
        options.onProgress?.(100);
        const loaded: LoadedBodyBookPack = {
          packKey,
          sourceLabel: `Local Folder (${packKey})`,
          meta,
          bin,
        };
        touchPackCache(cacheTag, loaded);
        return loaded;
      }
    }

    // 2) Electron desktop local disk mount
    if (options?.preferDesktopFolder && typeof window !== 'undefined' && window.orthoDesktop?.isDesktop) {
      const [jsonBuf, binBuf] = await Promise.all([
        window.orthoDesktop.readPackFile(`${packKey}.json`),
        window.orthoDesktop.readPackFile(`${packKey}.bin`),
      ]);
      if (jsonBuf && binBuf) {
        const jsonText = new TextDecoder().decode(jsonBuf);
        const meta = JSON.parse(jsonText) as BodyBookPackJson;
        const requiredBytes = getRequiredPackBinaryBytes(meta);
        if (binBuf.byteLength >= requiredBytes) {
          const loaded: LoadedBodyBookPack = {
            packKey,
            sourceLabel: `Desktop Local Disk (${packKey})`,
            meta,
            bin: binBuf,
          };
          touchPackCache(cacheTag, loaded);
          options?.onProgress?.(100);
          return loaded;
        }
      }
    }

    // 3) Bundled public/bodybook10/packs/ via Central Asset Manifest
    const manifestEntry = BODYBOOK_ASSET_MANIFEST[packKey];
    const metaUrl = manifestEntry?.metaUrl ?? `/bodybook10/packs/${packKey}.json`;
    options?.onProgress?.(12);
    const metaRes = await fetch(metaUrl);
    if (!metaRes.ok || isHtmlFallbackResponse(metaRes)) {
      throw new Error(
        `Failed to load BodyBook10 pack metadata "${packKey}" (status: ${metaRes.status}).`,
      );
    }

    const meta = (await metaRes.json()) as BodyBookPackJson;
    const requiredBytes = getRequiredPackBinaryBytes(meta);
    options?.onProgress?.(22);
    const bin = await fetchBundledPackBinary(packKey, requiredBytes, options?.onProgress);
    options?.onProgress?.(100);

    const loaded: LoadedBodyBookPack = {
      packKey,
      sourceLabel: `BodyBook10 Z-Anatomy (${packKey})`,
      meta,
      bin,
    };
    touchPackCache(cacheTag, loaded);
    return loaded;
  })();

  inFlightPackLoads.set(cacheTag, loadPromise);
  try {
    const loaded = await loadPromise;
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : 0) - startMs;
    performanceTelemetry.recordPackLoad({
      packKey,
      loadMs: Math.max(0.1, elapsed),
      cacheHit: false,
      cachedPacksCount: packCache.size,
    });
    return loaded;
  } finally {
    inFlightPackLoads.delete(cacheTag);
  }
}

