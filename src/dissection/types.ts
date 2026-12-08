import type { RegionId } from '../orthopedics/types';

export type DissectionRegionId =
  | 'shoulder'
  | 'elbow'
  | 'wrist'
  | 'hip'
  | 'knee'
  | 'ankle'
  | 'spine'
  | 'hand'
  | 'foot';

export type DissectionCategoryId =
  | 'regional'
  | 'bone'
  | 'soft-tissue'
  | 'approaches'
  | 'biomechanics'
  | 'clinical';

export type AnatomyLayer =
  | 'bone'
  | 'cartilage'
  | 'ligament'
  | 'muscle'
  | 'neurovascular'
  | 'approach'
  | 'biomechanics';

export type CameraPresetId = 'anterior' | 'posterior' | 'lateral' | 'medial' | 'superior' | 'reset';

export type StageTheme = 'clinical' | 'theatre';

export interface DissectionStructureMeta {
  id: string;
  name: string;
  layer: Exclude<AnatomyLayer, 'approach' | 'biomechanics'>;
  subtitle: string;
  summary: string;
  attachmentsOrRelations?: string;
}

export interface BoneLandmarkEntry {
  id: string;
  name: string;
  bone: string;
  surface: string;
  attachments: string;
  clinicalNote: string;
  structureId: string;
}

export interface SoftTissueEntry {
  id: string;
  name: string;
  kind: 'Muscle' | 'Ligament';
  origin: string;
  insertion: string;
  action: string;
  innervation: string;
  functionNote: string;
  structureId: string;
}

export interface SurgicalApproachEntry {
  id: string;
  name: string;
  corridor: string;
  internervousPlane: string;
  superficialDissection: string;
  deepDissection: string;
  atRiskStructures: string[];
  indications: string;
  highlightStructureIds: string[];
  /** Plane position, Euler rotation (radians), and scale in local 3D specimen space */
  planeTransform: {
    position: [number, number, number];
    rotation: [number, number, number];
    size: [number, number];
  };
  cameraPreset: CameraPresetId;
}

export interface BiomechanicsProfile {
  jointType: string;
  articulationLabel: string;
  minDeg: number;
  maxDeg: number;
  defaultDeg: number;
  movements: { motion: string; rom: string; primaryPlane: string }[];
  axes: string[];
  forcesAndLoad: string;
  staticStabilizers: string[];
  dynamicStabilizers: string[];
  axisVisual: {
    origin: [number, number, number];
    direction: [number, number, number];
    length: number;
  };
}

export interface ClinicalCorrelationEntry {
  id: string;
  title: string;
  kind: 'Nerve Injury' | 'Fracture Pattern' | 'Clinical Pearl';
  mechanism: string;
  presentation: string;
  fractureStudioRegion?: RegionId;
  structureId?: string;
}

export interface DissectionRegionData {
  id: DissectionRegionId;
  name: string;
  shortName: string;
  subtitle: string;
  fractureStudioRegion: RegionId;
  regionalOverview: {
    summary: string;
    compartments: string[];
    dissectionSteps: string[];
    keyRelations: string[];
  };
  structures: DissectionStructureMeta[];
  boneLandmarks: BoneLandmarkEntry[];
  softTissues: SoftTissueEntry[];
  approaches: SurgicalApproachEntry[];
  biomechanics: BiomechanicsProfile;
  clinicalCorrelations: ClinicalCorrelationEntry[];
}

export interface ImportedMeshEntry {
  uuid: string;
  name: string;
  visible: boolean;
}

export interface DissectionSearchResult {
  id: string;
  regionId: DissectionRegionId;
  regionName: string;
  category: DissectionCategoryId;
  title: string;
  subtitle: string;
  structureId?: string;
  approachId?: string;
}
