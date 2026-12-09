/**
 * Central Asset Manifest & Real-Time Performance Telemetry Bus for OrthoAtlas.
 *
 * Catalogs every regional BodyBook10 Z-Anatomy pack (chunk counts, approximate byte sizes,
 * bone counts, format) and tracks real runtime metrics without altering or decimating
 * any clinically important 3D anatomical or implant geometry.
 */

import type { DissectionRegionId } from '../dissection/types';
import type { BodyBookPackKey } from './types';

export interface AssetPackManifestEntry {
  packKey: BodyBookPackKey;
  regionId: DissectionRegionId | 'full_body';
  label: string;
  metaUrl: string;
  chunkCount: number;
  approxKb: number;
  boneCount: number;
  totalStructures: number;
  format: 'bodybook10-v2-float16';
  /** High-fidelity Z-Anatomy meshes preserved at native vertex resolution (zero decimation) */
  geometryPolicy: 'lossless-clinical';
}

export const BODYBOOK_ASSET_MANIFEST: Record<BodyBookPackKey, AssetPackManifestEntry> = {
  shoulder: {
    packKey: 'shoulder',
    regionId: 'shoulder',
    label: 'Shoulder & Clavicle',
    metaUrl: '/bodybook10/packs/shoulder.json',
    chunkCount: 1,
    approxKb: 10001,
    boneCount: 49,
    totalStructures: 88,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  elbow: {
    packKey: 'elbow',
    regionId: 'elbow',
    label: 'Elbow Complex',
    metaUrl: '/bodybook10/packs/elbow.json',
    chunkCount: 1,
    approxKb: 15141,
    boneCount: 31,
    totalStructures: 68,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  forearm: {
    packKey: 'forearm',
    regionId: 'wrist',
    label: 'Forearm & Distal Radius',
    metaUrl: '/bodybook10/packs/forearm.json',
    chunkCount: 1,
    approxKb: 11162,
    boneCount: 30,
    totalStructures: 66,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  hand_wrist: {
    packKey: 'hand_wrist',
    regionId: 'wrist',
    label: 'Wrist & Carpus',
    metaUrl: '/bodybook10/packs/hand_wrist.json',
    chunkCount: 1,
    approxKb: 11897,
    boneCount: 29,
    totalStructures: 110,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  hand: {
    packKey: 'hand',
    regionId: 'hand',
    label: 'Hand & Carpal Skeleton',
    metaUrl: '/bodybook10/packs/hand.json',
    chunkCount: 1,
    approxKb: 30778,
    boneCount: 29,
    totalStructures: 110,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  hand_thumb: {
    packKey: 'hand_thumb',
    regionId: 'hand',
    label: 'Thumb CMC / Opposition',
    metaUrl: '/bodybook10/packs/hand_thumb.json',
    chunkCount: 1,
    approxKb: 8987,
    boneCount: 29,
    totalStructures: 110,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  spine: {
    packKey: 'spine',
    regionId: 'spine',
    label: 'Thoracolumbar Spine',
    metaUrl: '/bodybook10/packs/spine.json',
    chunkCount: 1,
    approxKb: 12105,
    boneCount: 11,
    totalStructures: 40,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  neck: {
    packKey: 'neck',
    regionId: 'spine',
    label: 'Cervical Spine (C1–T2)',
    metaUrl: '/bodybook10/packs/neck.json',
    chunkCount: 1,
    approxKb: 40726,
    boneCount: 36,
    totalStructures: 64,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  neck_bend: {
    packKey: 'neck_bend',
    regionId: 'spine',
    label: 'Cervical Lateral Bending',
    metaUrl: '/bodybook10/packs/neck_bend.json',
    chunkCount: 1,
    approxKb: 12789,
    boneCount: 36,
    totalStructures: 64,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  neck_rot: {
    packKey: 'neck_rot',
    regionId: 'spine',
    label: 'Cervical Axial Rotation',
    metaUrl: '/bodybook10/packs/neck_rot.json',
    chunkCount: 1,
    approxKb: 14638,
    boneCount: 36,
    totalStructures: 64,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  hip: {
    packKey: 'hip',
    regionId: 'hip',
    label: 'Pelvis & Hip',
    metaUrl: '/bodybook10/packs/hip.json',
    chunkCount: 1,
    approxKb: 18989,
    boneCount: 19,
    totalStructures: 58,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  knee: {
    packKey: 'knee',
    regionId: 'knee',
    label: 'Knee & Proximal Tibia',
    metaUrl: '/bodybook10/packs/knee.json',
    chunkCount: 1,
    approxKb: 23498,
    boneCount: 32,
    totalStructures: 166,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  ankle: {
    packKey: 'ankle',
    regionId: 'ankle',
    label: 'Ankle, Pilon & Foot',
    metaUrl: '/bodybook10/packs/ankle.json',
    chunkCount: 1,
    approxKb: 16190,
    boneCount: 31,
    totalStructures: 110,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
  body: {
    packKey: 'body',
    regionId: 'full_body',
    label: 'Full Body Reference Skeleton',
    metaUrl: '/bodybook10/packs/body.json',
    chunkCount: 2,
    approxKb: 36312,
    boneCount: 206,
    totalStructures: 622,
    format: 'bodybook10-v2-float16',
    geometryPolicy: 'lossless-clinical',
  },
};

export const ASSET_DECODER_CAPABILITIES = {
  nativeBinary: 'BodyBook10 Float16 Streaming + LRU Cache (max 6 packs)',
  glbCodecs: ['DRACO', 'Meshopt', 'KTX2-ready'] as const,
  renderingMode: 'On-demand requestRender (zero idle GPU spin)',
};

export interface ModuleSwitchMetric {
  packKey: string;
  loadMs: number;
  cacheHit: boolean;
  heapMb: number | null;
  timestamp: number;
}

export interface PerformanceMetricsSnapshot {
  initialLaunchMs: number | null;
  lastPackKey: string | null;
  lastPackLoadMs: number | null;
  lastPackCacheHit: boolean;
  lastFractureId: string | null;
  lastFractureLoadMs: number | null;
  interactiveFps: number | null;
  jsHeapUsedMb: number | null;
  peakHeapMb: number | null;
  activeGeometries: number;
  activeMaterials: number;
  cachedPacksCount: number;
  moduleSwitchCount: number;
  switchHistory: readonly ModuleSwitchMetric[];
}

type TelemetryListener = (snap: PerformanceMetricsSnapshot) => void;

function readBrowserHeapMb(): number | null {
  if (typeof performance === 'undefined') return null;
  const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  if (!mem || typeof mem.usedJSHeapSize !== 'number') return null;
  return Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(1));
}

class PerformanceTelemetryBus {
  private readonly bootTime = typeof performance !== 'undefined' ? performance.now() : 0;
  private listeners = new Set<TelemetryListener>();
  private snapshot: PerformanceMetricsSnapshot = {
    initialLaunchMs: null,
    lastPackKey: null,
    lastPackLoadMs: null,
    lastPackCacheHit: false,
    lastFractureId: null,
    lastFractureLoadMs: null,
    interactiveFps: null,
    jsHeapUsedMb: readBrowserHeapMb(),
    peakHeapMb: readBrowserHeapMb(),
    activeGeometries: 0,
    activeMaterials: 0,
    cachedPacksCount: 0,
    moduleSwitchCount: 0,
    switchHistory: [],
  };

  getSnapshot(): PerformanceMetricsSnapshot {
    return this.snapshot;
  }

  subscribe(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const l of this.listeners) l(this.snapshot);
  }

  private sampleHeap(): { current: number | null; peak: number | null } {
    const current = readBrowserHeapMb();
    const prevPeak = this.snapshot.peakHeapMb;
    const peak =
      current !== null ? (prevPeak !== null ? Math.max(prevPeak, current) : current) : prevPeak;
    return { current, peak };
  }

  markInitialLaunchReady(): void {
    if (this.snapshot.initialLaunchMs !== null) return;
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const heap = this.sampleHeap();
    this.snapshot = {
      ...this.snapshot,
      initialLaunchMs: Math.max(1, Math.round(now - this.bootTime)),
      jsHeapUsedMb: heap.current,
      peakHeapMb: heap.peak,
    };
    this.emit();
  }

  recordPackLoad(params: {
    packKey: string;
    loadMs: number;
    cacheHit: boolean;
    cachedPacksCount: number;
  }): void {
    const heap = this.sampleHeap();
    const entry: ModuleSwitchMetric = {
      packKey: params.packKey,
      loadMs: Number(params.loadMs.toFixed(1)),
      cacheHit: params.cacheHit,
      heapMb: heap.current,
      timestamp: Date.now(),
    };
    this.snapshot = {
      ...this.snapshot,
      lastPackKey: params.packKey,
      lastPackLoadMs: Number(params.loadMs.toFixed(1)),
      lastPackCacheHit: params.cacheHit,
      cachedPacksCount: params.cachedPacksCount,
      moduleSwitchCount: this.snapshot.moduleSwitchCount + 1,
      jsHeapUsedMb: heap.current,
      peakHeapMb: heap.peak,
      switchHistory: [entry, ...this.snapshot.switchHistory].slice(0, 10),
    };
    this.emit();
  }

  recordFractureModuleLoad(fractureId: string | null, loadMs: number): void {
    const heap = this.sampleHeap();
    this.snapshot = {
      ...this.snapshot,
      lastFractureId: fractureId,
      lastFractureLoadMs: Number(loadMs.toFixed(1)),
      jsHeapUsedMb: heap.current,
      peakHeapMb: heap.peak,
    };
    this.emit();
  }

  recordRendererStats(params: {
    fps?: number | null;
    geometries: number;
    materials: number;
  }): void {
    const heap = this.sampleHeap();
    const nextFps =
      params.fps !== undefined && params.fps !== null
        ? Math.max(1, Math.min(120, Math.round(params.fps)))
        : this.snapshot.interactiveFps;
    if (
      nextFps === this.snapshot.interactiveFps &&
      params.geometries === this.snapshot.activeGeometries &&
      params.materials === this.snapshot.activeMaterials &&
      heap.current === this.snapshot.jsHeapUsedMb
    ) {
      return;
    }
    this.snapshot = {
      ...this.snapshot,
      interactiveFps: nextFps,
      activeGeometries: params.geometries,
      activeMaterials: params.materials,
      jsHeapUsedMb: heap.current,
      peakHeapMb: heap.peak,
    };
    this.emit();
  }

  resetForTests(): void {
    this.snapshot = {
      initialLaunchMs: null,
      lastPackKey: null,
      lastPackLoadMs: null,
      lastPackCacheHit: false,
      lastFractureId: null,
      lastFractureLoadMs: null,
      interactiveFps: null,
      jsHeapUsedMb: null,
      peakHeapMb: null,
      activeGeometries: 0,
      activeMaterials: 0,
      cachedPacksCount: 0,
      moduleSwitchCount: 0,
      switchHistory: [],
    };
  }
}

export const performanceTelemetry = new PerformanceTelemetryBus();

export function getManifestEntry(packKey: BodyBookPackKey): AssetPackManifestEntry {
  return BODYBOOK_ASSET_MANIFEST[packKey];
}
