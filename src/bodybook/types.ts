import type { DissectionRegionId } from '../dissection/types';

export type BodyBookPackKey =
  | 'shoulder'
  | 'elbow'
  | 'forearm'
  | 'hand_wrist'
  | 'hand'
  | 'hand_thumb'
  | 'hip'
  | 'knee'
  | 'ankle'
  | 'spine'
  | 'neck'
  | 'neck_rot'
  | 'neck_bend'
  | 'body';

export type BodyBookMaterialKind =
  | 'bone'
  | 'cartilage'
  | 'joint'
  | 'ligament'
  | 'muscle'
  | 'tendon';

export type TissueFilterKey =
  | 'bone'
  | 'joint'
  | 'muscle'
  | 'nerve'
  | 'vessel';

export interface BodyBookMaterialPart {
  material: BodyBookMaterialKind | string;
  start: number;
  count: number;
}

export interface BodyBookStructureJson {
  id: string;
  group: 'bone' | 'joint' | 'muscle';
  segment: string;
  vertexCount: number;
  center: [number, number, number];
  parts: BodyBookMaterialPart[];
  positions: [number, number];
  uvs: [number, number];
  indices: [number, number];
  /** Optional Float16 deformed vertex frames for segment === 'cross' */
  frames?: [number, number];
  /** Optional per-angle physiological muscle stretch ratios */
  stretch?: number[];
}

export interface BodyBookPackJson {
  format: number;
  region: string;
  angles: number[];
  jointCenter: [number, number, number];
  range: [number, number];
  structures: BodyBookStructureJson[];
  /** Per-segment array of row-major 3x4 affine transforms [r00..r22, tx, ty, tz] for each angle index */
  pieces: Record<string, number[][]>;
}

export interface LoadedBodyBookPack {
  packKey: BodyBookPackKey;
  sourceLabel: string;
  meta: BodyBookPackJson;
  bin: ArrayBuffer;
}

export type ZAnatomyNvKind = 'nerve' | 'artery' | 'vein';

export type ZAnatomyNvOverlayKey =
  | 'hip'
  | 'shoulder'
  | 'elbow'
  | 'forearm'
  | 'hand'
  | 'knee'
  | 'ankle'
  | 'spine'
  | 'neck'
  | 'body';

export interface ZAnatomyNvStructureJson {
  id: string;
  name: string;
  kind: ZAnatomyNvKind;
  side: 'r' | 'l' | 'mid';
  vertexCount: number;
  center: [number, number, number];
  positions: [number, number];
  indices: [number, number];
}

export interface ZAnatomyNvPackJson {
  format: number;
  source: string;
  overlayKey: ZAnatomyNvOverlayKey;
  bilateral: boolean;
  structures: ZAnatomyNvStructureJson[];
}

export interface LoadedZAnatomyNvOverlay {
  overlayKey: ZAnatomyNvOverlayKey;
  sourceLabel: string;
  meta: ZAnatomyNvPackJson;
  bin: ArrayBuffer;
}

export interface NeurovascularPathway {
  id: string;
  name: string;
  kind: ZAnatomyNvKind;
  /** Waypoints in Blender Z-up meters matching BodyBook10 world space (clinical reference metadata only) */
  points: [number, number, number][];
  /** Optional secondary branch splines in Blender Z-up meters */
  branches?: [number, number, number][][];
  radiusMeters: number;
  clearanceNote: string;
  clinicalSummary: string;
}

export interface MuscleRetractionSpec {
  id: string;
  /** Direction vector in Blender Z-up coordinates (-X right, +X left, -Y anterior, +Y posterior, +Z superior) */
  direction: [number, number, number];
  /** Retraction displacement in meters (e.g., 0.025 = 2.5 cm) */
  distanceMeters: number;
}

export interface SurgicalDissectionStage {
  stageNumber: number;
  title: string;
  operativeAction: string;
  surgeonNote: string;
  /** Exact BodyBook10 structure IDs peeled/hidden at this depth */
  peeledIds: string[];
  /** Exact BodyBook10 structure IDs rendered semi-transparent (e.g. intramuscular split window) */
  ghostedIds: string[];
  /** Interval muscles gently retracted apart to open the surgical corridor */
  retracted: MuscleRetractionSpec[];
  /** Structures highlighted as primary interval / deep target */
  highlightIds: string[];
  /** Neurovascular structures highlighted as active surgical danger zones */
  dangerNeurovascularIds: string[];
  /** Optional operative joint angle in degrees (applied via live OpenSim kinematics) */
  recommendedAngleDeg?: number;
  /** Camera offset relative to the region's jointCenter in Three.js Y-up meters */
  cameraOffset?: {
    offset: [number, number, number];
    targetOffset?: [number, number, number];
  };
}

export interface SurgicalApproachPlan {
  approachId: string;
  regionId: DissectionRegionId;
  packKey: BodyBookPackKey;
  name: string;
  corridorSummary: string;
  internervousPlane: string;
  stages: SurgicalDissectionStage[];
}

export interface ImplantPlacementStep {
  step: number;
  phase: string;
  action: string;
  fluoroscopyCheck: string;
}

export interface SurgicalProcedureProtocol {
  procedureId: string;
  title: string;
  category:
    | 'Trauma ORIF'
    | 'Arthroplasty'
    | 'Sports & Reconstruction'
    | 'Spine Instrumentation'
    | 'Decompression & Soft Tissue';
  classificationTarget: string;
  implantInventory: string[];
  reductionStrategy: string[];
  implantPlacementSteps: ImplantPlacementStep[];
  radiographicTargets: { metric: string; target: string }[];
  bailoutsAndPitfalls: string[];
  postOpProtocol: string;
}

export interface ApproachOperativeReference {
  approachId: string;
  indications: string[];
  positioning: {
    patientPosition: string;
    tableAndImaging: string;
    tourniquet: string;
    drapingNote: string;
  };
  landmarksAndIncision: {
    landmarks: string[];
    incisionGeometry: string;
    superficialDissection: string;
    deepDissection: string;
  };
  internervousAnatomy: {
    superficialPlane: string;
    deepPlane: string;
    anatomicalPearl: string;
  };
  dangersAndSafeZones: {
    structure: string;
    location: string;
    protection: string;
  }[];
  extensileExposure: {
    proximal: string;
    distal: string;
  };
  closureProtocol: string;
  procedures: SurgicalProcedureProtocol[];
}

export interface ClippingAxisState {
  enabled: boolean;
  /** Normalized position in [-1, 1] across the region bounding box */
  position: number;
  invert: boolean;
}

export interface ClippingPlanesState {
  axial: ClippingAxisState;
  coronal: ClippingAxisState;
  sagittal: ClippingAxisState;
}

export interface RegionPackMapping {
  regionId: DissectionRegionId;
  defaultPackKey: BodyBookPackKey;
  alternatePacks?: { key: BodyBookPackKey; label: string }[];
  motionLabel: string;
  /** Default camera offset relative to jointCenter in Three.js Y-up meters */
  defaultCameraOffset: [number, number, number];
}

export interface OrthoDesktopApi {
  isDesktop: boolean;
  selectPacksFolder: () => Promise<{ folderPath: string; packs: string[] } | null>;
  getSavedPacksFolder: () => Promise<{ folderPath: string; packs: string[] } | null>;
  readPackFile: (fileName: string) => Promise<ArrayBuffer | null>;
  saveBlenderScript: (scriptContent: string) => Promise<string | null>;
}

declare global {
  interface Window {
    orthoDesktop?: OrthoDesktopApi;
  }
}
