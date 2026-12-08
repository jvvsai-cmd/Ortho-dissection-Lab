export type RegionId =
  // Axial Spine & Pelvis
  | 'cervical-spine'
  | 'spine'
  | 'pelvis'
  // Total Upper Limb
  | 'clavicle'
  | 'shoulder'
  | 'humeral-shaft'
  | 'elbow'
  | 'forearm'
  | 'distal-radius'
  | 'wrist'
  | 'hand'
  // Total Lower Limb
  | 'hip'
  | 'femoral-shaft'
  | 'distal-femur'
  | 'patella'
  | 'tibial-plateau'
  | 'tibial-shaft'
  | 'pilon'
  | 'ankle'
  | 'foot';

export type RegionCategory = 'Axial Spine' | 'Upper Limb' | 'Lower Limb';

export type ViewProjection = 'ap' | 'pa' | 'lateral';

export type DisplayMode = 'bone' | 'xray';

export type AppSection = 'studio' | 'skeleton' | 'dissection' | 'operative' | 'reference';

export type MetricStatus = 'normal' | 'disrupted' | 'abnormal';

export type AnnotationTool = 'select' | 'draw' | 'ruler' | 'angle';

export interface Point2D {
  x: number;
  y: number;
}

export interface FreehandStroke {
  id: string;
  type: 'draw';
  color: string;
  points: Point2D[];
}

export interface RulerMeasurement {
  id: string;
  type: 'ruler';
  color: string;
  start: Point2D;
  end: Point2D;
}

export interface AngleMeasurement {
  id: string;
  type: 'angle';
  color: string;
  a: Point2D;
  vertex: Point2D;
  b: Point2D;
}

export type CanvasAnnotation = FreehandStroke | RulerMeasurement | AngleMeasurement;

export interface FracturePreset {
  id: string;
  name: string;
  shortName: string;
  classification: string;
  summary: string;
  defaultDisplacement: number; // 0 to 100
  defaultSecondary: number; // region-specific secondary parameter
  recommendedView?: ViewProjection;
}

export interface RadiologicalMetric {
  id: string;
  lineKey: string;
  name: string;
  valueLabel: string;
  normalRange: string;
  status: MetricStatus;
  statusText: string;
  clinicalNote: string;
  color: string;
  applicableViews?: ViewProjection[];
}

export interface RegionParams {
  presetId: string;
  view: ViewProjection;
  displacement: number; // 0 - 100
  secondary: number; // region-specific parameter
}

export interface RegionDefinition {
  id: RegionId;
  name: string;
  aoCode: string;
  anatomicalSubtitle: string;
  category: RegionCategory;
  availableViews: { id: ViewProjection; label: string }[];
  defaultView: ViewProjection;
  pxPerMm: number;
  displacementLabel: string;
  displacementUnit: string;
  secondaryLabel: string;
  secondaryMin: number;
  secondaryMax: number;
  secondaryStep: number;
  secondaryUnit: string;
  presets: FracturePreset[];
  hotspot: { x: number; y: number; side: 'left' | 'right' | 'center' };
  overviewSummary: string;
}

export interface ReferenceLineEntry {
  id: string;
  regionId: RegionId;
  regionName: string;
  category: RegionCategory;
  name: string;
  projection: string;
  normalValue: string;
  pathologyMeaning: string;
  recommendedPresetId: string;
  recommendedView: ViewProjection;
}
