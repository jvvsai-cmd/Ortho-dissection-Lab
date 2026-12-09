/**
 * Modular Orthopaedic Implant Catalog & Local Construct Storage (Phase 4 & Phase 6).
 *
 * Covers all 6 orthopaedic hardware families:
 *   1. locking_plate     — Anteromedial Distal Tibia LCP, Anterolateral Distal Tibia LCP, Lateral Fibula LCP
 *   2. im_nail           — Cannulated Tibial Intramedullary Nail (with 10° proximal Herzog bend)
 *   3. screw             — Independent Cortical / Cancellous Lag Screws
 *   4. interlocking_bolt — Multiplanar Proximal & Distal IM Nail Interlocking Bolts
 *   5. k_wire            — Provisional Trocar-Tipped Articular Reduction K-Wires
 *   6. prosthesis        — Modular Distal Tibia / Ankle Articular Spacer Archetype
 *
 * All coordinates are expressed in normalized bone-local anatomy space (meters / millimeters)
 * anchored to authentic Z-Anatomy / BodyBook10 meshes.
 */

import type { DissectionRegionId } from '../dissection/types';
import type { BodyBookPackKey } from './types';
import { EXPANDED_TRAUMA_IMPLANTS } from './implantCatalogExpanded';

export type ImplantFamily =
  | 'locking_plate'
  | 'im_nail'
  | 'external_fixator'
  | 'screw'
  | 'interlocking_bolt'
  | 'k_wire'
  | 'prosthesis';

export type ImplantSurfaceSide =
  | 'anteromedial'
  | 'anterolateral'
  | 'lateral'
  | 'medial'
  | 'intramedullary'
  | 'anterior'
  | 'posterior'
  | 'posterolateral'
  | 'posteromedial'
  | 'superior'
  | 'volar'
  | 'dorsal';

export type AnatomicalSide = 'right' | 'left';

export type OrthopaedicInstrumentSetId =
  | 'inst-small-frag'
  | 'inst-large-frag'
  | 'inst-mini-frag'
  | 'inst-hand-mini'
  | 'inst-femoral-nail'
  | 'inst-tibial-nail'
  | 'inst-humeral-nail'
  | 'inst-pelvic-recon'
  | 'inst-spine-pedicle'
  | 'inst-cervical-spine'
  | 'inst-hip-arthroplasty'
  | 'inst-knee-arthroplasty'
  | 'inst-shoulder-arthroplasty'
  | 'inst-elbow-arthroplasty'
  | 'inst-external-fixator';

export const ORTHOPAEDIC_INSTRUMENT_SETS_META: Record<
  OrthopaedicInstrumentSetId,
  { name: string; trayCode: string }
> = {
  'inst-small-frag': { name: '3.5 mm Small Fragment LCP Set', trayCode: 'AO-SF-35' },
  'inst-large-frag': { name: '4.5 mm Large Fragment LCP Set', trayCode: 'AO-LF-45' },
  'inst-mini-frag': { name: '2.4 mm Variable-Angle Distal Radius Set', trayCode: 'AO-VA-24' },
  'inst-hand-mini': { name: '1.5 / 2.0 mm Hand & Scaphoid HCS Set', trayCode: 'AO-HM-20' },
  'inst-femoral-nail': { name: 'Cephalomedullary / Femoral Nail Set', trayCode: 'IMN-FEM' },
  'inst-tibial-nail': { name: 'Suprapatellar Tibial IM Nail Set', trayCode: 'IMN-TIB' },
  'inst-humeral-nail': { name: 'Antegrade Humeral IM Nail Set', trayCode: 'IMN-HUM' },
  'inst-pelvic-recon': { name: 'Pelvic & Acetabular Recon / SI Set', trayCode: 'PELV-35' },
  'inst-spine-pedicle': { name: 'Thoracolumbar Pedicle Screw-Rod Set', trayCode: 'SPN-PED' },
  'inst-cervical-spine': { name: 'Anterior Cervical ACDF & Odontoid Set', trayCode: 'SPN-CERV' },
  'inst-hip-arthroplasty': { name: 'Primary THA Acetabular & Stem Set', trayCode: 'ARTH-HIP' },
  'inst-knee-arthroplasty': { name: 'Primary TKA Cutting & Trial Set', trayCode: 'ARTH-KNEE' },
  'inst-shoulder-arthroplasty': { name: 'Shoulder Fracture Hemi Instrument Set', trayCode: 'ARTH-SH' },
  'inst-elbow-arthroplasty': { name: 'Radial Head Arthroplasty Set', trayCode: 'ARTH-ELB' },
  'inst-external-fixator': { name: 'Modular Carbon-Fiber External Fixation Set', trayCode: 'EXFIX-MOD' },
};

export interface ImplantLandmarkPreset {
  id: string;
  label: string;
  note: string;
  delta: ImplantTransformDelta;
}

export type ScrewKind =
  | 'locking_15'
  | 'locking_20'
  | 'locking_24'
  | 'headless_30'
  | 'locking_35'
  | 'cortical_35'
  | 'cancellous_40'
  | 'cervical_40'
  | 'locking_45'
  | 'cortical_45'
  | 'pedicle_65'
  | 'cannulated_73'
  | 'helical_blade_105'
  | 'dhs_lag_125'
  | 'bolt_40'
  | 'bolt_50'
  | 'schanz_30'
  | 'schanz_50'
  | 'kwire_16';

export type ImplantFinish = 'titanium' | 'anodized_gold' | 'anodized_blue' | 'stainless';

export type BoneSnapMode = 'surface_cortex' | 'medullary_canal' | 'free';

export interface ImplantTransformDelta {
  txMm: number; // +Medial / -Lateral (right limb Blender X)
  tyMm: number; // +Posterior / -Anterior (Blender Y)
  tzMm: number; // +Proximal / -Distal (Blender Z)
  rxDeg: number; // Sagittal tilt (Flexion / Extension)
  ryDeg: number; // Coronal tilt (Varus / Valgus)
  rzDeg: number; // Axial rotation
}

export const ZERO_IMPLANT_DELTA: ImplantTransformDelta = {
  txMm: 0,
  tyMm: 0,
  tzMm: 0,
  rxDeg: 0,
  ryDeg: 0,
  rzDeg: 0,
};

export interface ImplantSizeVariant {
  id: string;
  label: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  diameterMm?: number;
  holeCount?: number;
}

export interface ImplantHoleSpec {
  holeId: string;
  label: string;
  zone: 'articular_raft' | 'metaphyseal' | 'diaphyseal' | 'proximal_lock' | 'distal_lock' | 'lag' | 'kwire';
  /** Normalized height along the implant from distal end (0) to proximal end (1) */
  tLong: number;
  /** Lateral/transverse offset in mm across the plate head/shaft */
  transverseMm: number;
  /** Default screw travel direction in bone-local Blender Z-up space (unit vector) */
  defaultDir: readonly [number, number, number];
  defaultScrewKind: ScrewKind;
  allowedScrewKinds: readonly ScrewKind[];
  defaultLengthMm: number;
  minLengthMm: number;
  maxLengthMm: number;
  maxPolyaxialDeg: number;
  defaultEnabled: boolean;
  /** Minimum holeCount variant required to expose this hole */
  minHoleCount?: number;
}

export interface ImplantDefinition {
  id: string;
  family: ImplantFamily;
  name: string;
  shortName: string;
  regionId: DissectionRegionId;
  packKey: BodyBookPackKey;
  targetBoneId: string;
  side: ImplantSurfaceSide;
  /** Whether the implant is asymmetric (supports Left/Right anatomical mirroring) or symmetric */
  supportedSides?: 'bilateral' | 'symmetric';
  defaultSnapMode: BoneSnapMode;
  defaultFinish: ImplantFinish;
  /** Normalized span along host bone [0 = distal/lateral tip, 1 = proximal/medial tip] */
  zStartFrac: number;
  zEndFrac: number;
  /** Azimuth angle around bone shaft in degrees (0 = +X medial, -90 = -Y anterior, 180 = -X lateral, 90 = +Y posterior) */
  cortexAzimuthDeg: number;
  /** Longitudinal anatomical axis of host bone ('z' for vertical long bones, 'y' for AP foot bones, 'x' for mediolateral Clavicle) */
  longAxis?: 'z' | 'y' | 'x';
  /** Distal or proximal metaphyseal flare width multiplier */
  distalFlareRatio?: number;
  /** Which end of the plate carries the anatomic metaphyseal flare (defaults to 'distal') */
  flareEnd?: 'distal' | 'proximal';
  /** Whether the plate curves into an anatomic malleolar/condylar/plateau flare */
  hasAnatomicFlare?: boolean;
  /** Specialized CAD plate body geometry style */
  plateStyle?:
    | 'standard'
    | 'dhs_barrel'
    | 'calcaneal_perimeter'
    | 'hook_plate'
    | 'pedicle_rod'
    | 'cervical_acdf'
    | 'patella_mesh';
  /** Specialized CAD intramedullary nail geometry style */
  nailStyle?: 'tibial_antegrade' | 'femoral_cephalomedullary' | 'femoral_retrograde';
  /** Specialized CAD arthroplasty construct style */
  prosthesisStyle?: 'ankle_tray' | 'tha_hip' | 'tka_knee' | 'shoulder_hemi' | 'radial_head';
  /** Specialized CAD external fixator frame architecture */
  exFixStyle?:
    | 'monoplanar'
    | 'delta_ankle'
    | 'spanning_knee'
    | 'pelvic_anterior'
    | 'spanning_wrist'
    | 'spanning_elbow';
  /** Proximal Herzog bend in degrees for tibial/humeral IM nails */
  herzogBendDeg?: number;
  /** Future expansion hook: links this implant to its matching Orthopaedic Instrument Set tray */
  instrumentSetId?: OrthopaedicInstrumentSetId;
  /** Adjacent articular/canal bone IDs for multi-region joint penetration validation */
  articularNeighborBoneIds?: readonly string[];
  /** Curated fracture IDs where this implant is a primary clinical fixation choice */
  recommendedFractureIds?: readonly string[];
  /** One-click clinical landmark snap presets */
  landmarkPresets?: readonly ImplantLandmarkPreset[];
  clinicalNote: string;
  sizeVariants: readonly ImplantSizeVariant[];
  defaultVariantId: string;
  holes: readonly ImplantHoleSpec[];
}

export interface PlacedScrewInstance {
  holeId: string;
  label: string;
  enabled: boolean;
  kind: ScrewKind;
  lengthMm: number;
  diameterMm: number;
  /** Polyaxial pitch offset (proximal/distal tilt) in degrees */
  pitchDeg: number;
  /** Polyaxial yaw offset (anterior/posterior sweep) in degrees */
  yawDeg: number;
  /** Insertion animation progress: 0 = backed out, 1 = fully seated */
  insertionProgress: number;
}

export interface PlacedImplantInstance {
  instanceId: string;
  definitionId: string;
  variantId: string;
  /** Anatomical side orientation ('right' default matching Z-Anatomy right limb; 'left' mirrors asymmetric geometry) */
  anatomicalSide?: AnatomicalSide;
  visible: boolean;
  snapMode: BoneSnapMode;
  finish: ImplantFinish;
  delta: ImplantTransformDelta;
  /** Insertion animation progress for nails/plates/K-wires (0 = staged outside, 1 = fully seated) */
  seatingProgress: number;
  screws: PlacedScrewInstance[];
}

export interface SavedImplantConstruct {
  id: string;
  name: string;
  savedAt: string;
  regionId: DissectionRegionId;
  packKey: BodyBookPackKey;
  fractureId: string | null;
  reductionProgress: number;
  implants: PlacedImplantInstance[];
  fluoroscopyMode: boolean;
}

export const SCREW_KIND_META: Record<
  ScrewKind,
  { label: string; shortLabel: string; diameterMm: number; headColor: string; shaftColor: string }
> = {
  locking_15: {
    label: '1.5 mm Mini Hand Locking Screw',
    shortLabel: '1.5 Lock',
    diameterMm: 1.5,
    headColor: '#38bdf8',
    shaftColor: '#cbd5e1',
  },
  locking_20: {
    label: '2.0 mm Hand Locking Screw',
    shortLabel: '2.0 Lock',
    diameterMm: 2.0,
    headColor: '#0ea5e9',
    shaftColor: '#b8c7d4',
  },
  locking_24: {
    label: '2.4 mm Variable-Angle Locking Screw',
    shortLabel: '2.4 VA Lock',
    diameterMm: 2.4,
    headColor: '#0284c7',
    shaftColor: '#a6bacb',
  },
  headless_30: {
    label: '3.0 mm Headless Compression Screw',
    shortLabel: '3.0 HCS',
    diameterMm: 3.0,
    headColor: '#d4a038',
    shaftColor: '#c9b382',
  },
  locking_35: {
    label: '3.5 mm Locking Screw',
    shortLabel: '3.5 Lock',
    diameterMm: 3.5,
    headColor: '#2c7da0',
    shaftColor: '#9eb2c2',
  },
  cortical_35: {
    label: '3.5 mm Cortical Screw',
    shortLabel: '3.5 Cort',
    diameterMm: 3.5,
    headColor: '#d0dae3',
    shaftColor: '#b7c4d0',
  },
  cancellous_40: {
    label: '4.0 mm Cancellous Lag',
    shortLabel: '4.0 Lag',
    diameterMm: 4.0,
    headColor: '#d4a038',
    shaftColor: '#c9b382',
  },
  cervical_40: {
    label: '4.0 mm Cervical Variable-Angle Screw',
    shortLabel: '4.0 Cerv',
    diameterMm: 4.0,
    headColor: '#cfa963',
    shaftColor: '#b7c4d0',
  },
  locking_45: {
    label: '4.5 mm Locking Screw',
    shortLabel: '4.5 Lock',
    diameterMm: 4.5,
    headColor: '#2563eb',
    shaftColor: '#9fb4c7',
  },
  cortical_45: {
    label: '4.5 mm Cortical Screw',
    shortLabel: '4.5 Cort',
    diameterMm: 4.5,
    headColor: '#cbd5e1',
    shaftColor: '#b0becb',
  },
  pedicle_65: {
    label: '6.5 mm Polyaxial Pedicle Screw',
    shortLabel: '6.5 Pedicle',
    diameterMm: 6.5,
    headColor: '#3b82f6',
    shaftColor: '#9db3c7',
  },
  cannulated_73: {
    label: '7.3 mm Cannulated Hip Screw',
    shortLabel: '7.3 Cann',
    diameterMm: 7.3,
    headColor: '#d4a038',
    shaftColor: '#c7b17e',
  },
  helical_blade_105: {
    label: '10.5 mm PFNA Helical Blade',
    shortLabel: '10.5 Blade',
    diameterMm: 10.5,
    headColor: '#cfa963',
    shaftColor: '#d2b47c',
  },
  dhs_lag_125: {
    label: '12.5 mm DHS Sliding Lag Screw',
    shortLabel: '12.5 DHS',
    diameterMm: 12.5,
    headColor: '#dbe4ed',
    shaftColor: '#bcc8d4',
  },
  bolt_40: {
    label: '4.0 mm Distal Interlocking Bolt',
    shortLabel: '4.0 Bolt',
    diameterMm: 4.0,
    headColor: '#4682b4',
    shaftColor: '#9db3c7',
  },
  bolt_50: {
    label: '5.0 mm Proximal Interlocking Bolt',
    shortLabel: '5.0 Bolt',
    diameterMm: 5.0,
    headColor: '#3b6ea5',
    shaftColor: '#95adc2',
  },
  schanz_30: {
    label: '3.0 mm Schanz Half-Pin',
    shortLabel: '3.0 Schanz',
    diameterMm: 3.0,
    headColor: '#38bdf8',
    shaftColor: '#cbd5e1',
  },
  schanz_50: {
    label: '5.0 mm Schanz Half-Pin',
    shortLabel: '5.0 Schanz',
    diameterMm: 5.0,
    headColor: '#0284c7',
    shaftColor: '#cbd5e1',
  },
  kwire_16: {
    label: '1.6 mm Provisional K-Wire',
    shortLabel: '1.6 K-Wire',
    diameterMm: 1.6,
    headColor: '#e2e8f0',
    shaftColor: '#cbd5e1',
  },
};

export const IMPLANT_FAMILY_LABELS: Record<ImplantFamily, string> = {
  locking_plate: 'Locking Plates',
  im_nail: 'Intramedullary Nails',
  external_fixator: 'External Fixation',
  screw: 'Lag & Cortical Screws',
  interlocking_bolt: 'Interlocking Bolts',
  k_wire: 'Provisional K-Wires',
  prosthesis: 'Prosthetic Archetypes',
};

/**
 * Curated CAD-parameterized Orthopaedic Implant Catalog (Phase 4 & Phase 6 Distal Tibia Prototype).
 * Right-limb Blender Z-up conventions verified against `ankle.json` + `ankle.bin`:
 *   +X = Medial, -X = Lateral, -Y = Anterior, +Y = Posterior, +Z = Proximal, -Z = Distal
 */
export const ORTHOPAEDIC_IMPLANT_CATALOG: readonly ImplantDefinition[] = [
  // =========================================================================
  // 1. ANTEROMEDIAL DISTAL TIBIA 3.5 mm LOCKING PLATE (LCP)
  // =========================================================================
  {
    id: 'imp-dt-am-lcp',
    family: 'locking_plate',
    name: 'Anteromedial Distal Tibia 3.5 mm LCP',
    shortName: 'Anteromedial Distal Tibia LCP',
    regionId: 'ankle',
    packKey: 'ankle',
    targetBoneId: 'Tibia',
    side: 'anteromedial',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'anodized_gold',
    zStartFrac: 0.032,
    zEndFrac: 0.44,
    cortexAzimuthDeg: -22, // Anteromedial tibial subcutaneous surface (+X medial, slightly -Y anterior)
    distalFlareRatio: 1.9,
    hasAnatomicFlare: true,
    clinicalNote:
      'Low-profile anatomic medial distal tibia locking plate conforming to the medial malleolus flare with subchondral raft holes parallel to the tibial plafond and combi shaft slots.',
    sizeVariants: [
      { id: 'am-lcp-6h', label: '6-Hole · 116 mm', lengthMm: 116, widthMm: 11.2, thicknessMm: 2.8, holeCount: 6 },
      { id: 'am-lcp-8h', label: '8-Hole · 144 mm', lengthMm: 144, widthMm: 11.2, thicknessMm: 2.8, holeCount: 8 },
      { id: 'am-lcp-10h', label: '10-Hole · 172 mm', lengthMm: 172, widthMm: 11.4, thicknessMm: 3.0, holeCount: 10 },
    ],
    defaultVariantId: 'am-lcp-8h',
    holes: [
      {
        holeId: 'am-d1',
        label: 'Distal Raft 1 (Ant-Med)',
        zone: 'articular_raft',
        tLong: 0.075,
        transverseMm: -5.4,
        defaultDir: [-0.97, 0.06, 0.14], // Parallel/slightly divergent anteromedial raft screw above plafond
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 44,
        minLengthMm: 20,
        maxLengthMm: 56,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'am-d2',
        label: 'Distal Raft 2 (Post-Med)',
        zone: 'articular_raft',
        tLong: 0.088,
        transverseMm: 5.4,
        defaultDir: [-0.96, 0.24, 0.14],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 46,
        minLengthMm: 20,
        maxLengthMm: 56,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'am-d3',
        label: 'Metaphyseal Flare 3',
        zone: 'metaphyseal',
        tLong: 0.165,
        transverseMm: -3.2,
        defaultDir: [-0.95, 0.28, 0.06],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35', 'cancellous_40'],
        defaultLengthMm: 44,
        minLengthMm: 20,
        maxLengthMm: 54,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'am-d4',
        label: 'Metaphyseal Flare 4',
        zone: 'metaphyseal',
        tLong: 0.245,
        transverseMm: 2.5,
        defaultDir: [-0.95, 0.28, 0.02],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 42,
        minLengthMm: 18,
        maxLengthMm: 50,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'am-s1',
        label: 'Shaft Combi 5',
        zone: 'diaphyseal',
        tLong: 0.44,
        transverseMm: 0,
        defaultDir: [-0.92, 0.38, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 36,
        minLengthMm: 16,
        maxLengthMm: 46,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'am-s2',
        label: 'Shaft Combi 6',
        zone: 'diaphyseal',
        tLong: 0.62,
        transverseMm: 0,
        defaultDir: [-0.92, 0.38, 0.0],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 26,
        minLengthMm: 16,
        maxLengthMm: 46,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'am-s3',
        label: 'Shaft Combi 7',
        zone: 'diaphyseal',
        tLong: 0.78,
        transverseMm: 0,
        defaultDir: [-0.92, 0.38, 0.0],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 22,
        minLengthMm: 16,
        maxLengthMm: 46,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
        minHoleCount: 8,
      },
      {
        holeId: 'am-s4',
        label: 'Proximal Shaft 8',
        zone: 'diaphyseal',
        tLong: 0.92,
        transverseMm: 0,
        defaultDir: [-0.92, 0.38, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 20,
        minLengthMm: 16,
        maxLengthMm: 46,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
        minHoleCount: 8,
      },
      {
        holeId: 'am-s5',
        label: 'Proximal Shaft 9',
        zone: 'diaphyseal',
        tLong: 0.96,
        transverseMm: 0,
        defaultDir: [-0.92, 0.38, 0.0],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 26,
        minLengthMm: 16,
        maxLengthMm: 46,
        maxPolyaxialDeg: 12,
        defaultEnabled: false,
        minHoleCount: 10,
      },
    ],
  },

  // =========================================================================
  // 2. ANTEROLATERAL DISTAL TIBIA 3.5 mm LOCKING PLATE (PILON / CHAPUT)
  // =========================================================================
  {
    id: 'imp-dt-al-lcp',
    family: 'locking_plate',
    name: 'Anterolateral Distal Tibia 3.5 mm LCP',
    shortName: 'Anterolateral Pilon LCP',
    regionId: 'ankle',
    packKey: 'ankle',
    targetBoneId: 'Tibia',
    side: 'anterolateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'titanium',
    zStartFrac: 0.055,
    zEndFrac: 0.42,
    cortexAzimuthDeg: -125, // Anterolateral tibial flare (-X lateral, -Y anterior)
    distalFlareRatio: 1.85,
    hasAnatomicFlare: true,
    clinicalNote:
      'Contoured anterolateral pilon plate engineered to buttress the Chaput tubercle and lateral plafond column under full anterior compartment soft-tissue coverage.',
    sizeVariants: [
      { id: 'al-lcp-6h', label: '6-Hole · 112 mm', lengthMm: 112, widthMm: 11.0, thicknessMm: 2.8, holeCount: 6 },
      { id: 'al-lcp-8h', label: '8-Hole · 138 mm', lengthMm: 138, widthMm: 11.0, thicknessMm: 2.8, holeCount: 8 },
      { id: 'al-lcp-10h', label: '10-Hole · 164 mm', lengthMm: 164, widthMm: 11.2, thicknessMm: 3.0, holeCount: 10 },
    ],
    defaultVariantId: 'al-lcp-8h',
    holes: [
      {
        holeId: 'al-d1',
        label: 'Chaput Raft 1 (Lat)',
        zone: 'articular_raft',
        tLong: 0.08,
        transverseMm: -5.0,
        defaultDir: [0.46, 0.87, 0.08], // Anterior-to-posterior + slightly medial into distal tibia
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 38,
        minLengthMm: 18,
        maxLengthMm: 52,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'al-d2',
        label: 'Chaput Raft 2 (Central)',
        zone: 'articular_raft',
        tLong: 0.09,
        transverseMm: 4.5,
        defaultDir: [0.58, 0.80, 0.08],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 40,
        minLengthMm: 18,
        maxLengthMm: 52,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'al-d3',
        label: 'Metaphyseal Raft 3',
        zone: 'metaphyseal',
        tLong: 0.19,
        transverseMm: 0,
        defaultDir: [0.60, 0.79, 0.04],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 38,
        minLengthMm: 18,
        maxLengthMm: 48,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'al-s1',
        label: 'Shaft Combi 4',
        zone: 'diaphyseal',
        tLong: 0.40,
        transverseMm: 0,
        defaultDir: [0.64, 0.76, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 38,
        minLengthMm: 16,
        maxLengthMm: 48,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'al-s2',
        label: 'Shaft Combi 5',
        zone: 'diaphyseal',
        tLong: 0.62,
        transverseMm: 0,
        defaultDir: [0.64, 0.76, 0.0],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 40,
        minLengthMm: 16,
        maxLengthMm: 48,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'al-s3',
        label: 'Proximal Shaft 6',
        zone: 'diaphyseal',
        tLong: 0.84,
        transverseMm: 0,
        defaultDir: [0.64, 0.76, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 44,
        minLengthMm: 16,
        maxLengthMm: 52,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
        minHoleCount: 8,
      },
    ],
  },

  // =========================================================================
  // 3. LATERAL DISTAL FIBULA 3.5 mm LOCKING PLATE
  // =========================================================================
  {
    id: 'imp-df-lat-lcp',
    family: 'locking_plate',
    name: 'Lateral Distal Fibula 3.5 mm Locking Plate',
    shortName: 'Lateral Fibula LCP',
    regionId: 'ankle',
    packKey: 'ankle',
    targetBoneId: 'Fibula',
    side: 'lateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'titanium',
    zStartFrac: 0.035,
    zEndFrac: 0.30,
    cortexAzimuthDeg: 175, // Direct lateral fibular cortex (-X)
    distalFlareRatio: 1.45,
    hasAnatomicFlare: true,
    clinicalNote:
      'Anatomic lateral malleolus locking plate restoring fibular length, rotation, and lateral column stability in pilon and Weber B/C fractures.',
    sizeVariants: [
      { id: 'fib-lcp-6h', label: '6-Hole · 92 mm', lengthMm: 92, widthMm: 8.6, thicknessMm: 2.2, holeCount: 6 },
      { id: 'fib-lcp-8h', label: '8-Hole · 116 mm', lengthMm: 116, widthMm: 8.6, thicknessMm: 2.2, holeCount: 8 },
    ],
    defaultVariantId: 'fib-lcp-6h',
    holes: [
      {
        holeId: 'fib-d1',
        label: 'Distal Malleolus 1',
        zone: 'articular_raft',
        tLong: 0.10,
        transverseMm: -2.2,
        defaultDir: [0.98, -0.14, 0.08],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 16,
        minLengthMm: 12,
        maxLengthMm: 32,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'fib-d2',
        label: 'Distal Malleolus 2',
        zone: 'metaphyseal',
        tLong: 0.22,
        transverseMm: 2.2,
        defaultDir: [0.98, -0.10, 0.05],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 16,
        minLengthMm: 12,
        maxLengthMm: 34,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'fib-s1',
        label: 'Fibula Shaft 3',
        zone: 'diaphyseal',
        tLong: 0.50,
        transverseMm: 0,
        defaultDir: [0.98, -0.12, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 14,
        minLengthMm: 10,
        maxLengthMm: 36,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'fib-s2',
        label: 'Fibula Shaft 4',
        zone: 'diaphyseal',
        tLong: 0.72,
        transverseMm: 0,
        defaultDir: [0.98, -0.12, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 14,
        minLengthMm: 10,
        maxLengthMm: 30,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'fib-s3',
        label: 'Proximal Fibula 5',
        zone: 'diaphyseal',
        tLong: 0.90,
        transverseMm: 0,
        defaultDir: [0.98, -0.12, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 14,
        minLengthMm: 10,
        maxLengthMm: 30,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 4. CANNULATED TIBIAL INTRAMEDULLARY NAIL (10° HERZOG BEND)
  // =========================================================================
  {
    id: 'imp-tib-im-nail',
    family: 'im_nail',
    name: 'Cannulated Tibial Intramedullary Nail',
    shortName: 'Tibial IM Nail',
    regionId: 'ankle',
    packKey: 'ankle',
    targetBoneId: 'Tibia',
    side: 'intramedullary',
    defaultSnapMode: 'medullary_canal',
    defaultFinish: 'anodized_blue',
    zStartFrac: 0.075, // Distal tip ~12mm above tibial plafond
    zEndFrac: 0.935, // Proximal entry just distal to tibial plateau anterior slope
    cortexAzimuthDeg: 0,
    herzogBendDeg: 10,
    clinicalNote:
      'Load-sharing titanium tibial intramedullary nail with 10° proximal Herzog bend, oblique proximal interlocking options, and multiplanar distal locking bolts for distal third fractures.',
    sizeVariants: [
      { id: 'im-9x300', label: 'Ø9 mm × 300 mm', lengthMm: 300, widthMm: 9, thicknessMm: 9, diameterMm: 9 },
      { id: 'im-10x315', label: 'Ø10 mm × 315 mm', lengthMm: 315, widthMm: 10, thicknessMm: 10, diameterMm: 10 },
      { id: 'im-11x330', label: 'Ø11 mm × 330 mm', lengthMm: 330, widthMm: 11, thicknessMm: 11, diameterMm: 11 },
    ],
    defaultVariantId: 'im-10x315',
    holes: [
      {
        holeId: 'im-p1',
        label: 'Proximal Oblique Bolt 1',
        zone: 'proximal_lock',
        tLong: 0.91,
        transverseMm: 0,
        defaultDir: [-0.94, 0.34, -0.05], // Medial-to-lateral oblique
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50', 'bolt_40'],
        defaultLengthMm: 42,
        minLengthMm: 30,
        maxLengthMm: 68,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'im-p2',
        label: 'Proximal Transverse Bolt 2',
        zone: 'proximal_lock',
        tLong: 0.85,
        transverseMm: 0,
        defaultDir: [-0.98, 0.16, 0.0],
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50', 'bolt_40'],
        defaultLengthMm: 36,
        minLengthMm: 26,
        maxLengthMm: 64,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'im-d1',
        label: 'Distal ML Bolt 1 (Prox)',
        zone: 'distal_lock',
        tLong: 0.125,
        transverseMm: 0,
        defaultDir: [-0.98, 0.16, 0.0], // Medial-to-lateral
        defaultScrewKind: 'bolt_40',
        allowedScrewKinds: ['bolt_40', 'bolt_50'],
        defaultLengthMm: 42,
        minLengthMm: 20,
        maxLengthMm: 52,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'im-d2',
        label: 'Distal AP Bolt 2 (Mid)',
        zone: 'distal_lock',
        tLong: 0.08,
        transverseMm: 0,
        defaultDir: [0.06, 0.99, 0.0], // Anterior-to-posterior
        defaultScrewKind: 'bolt_40',
        allowedScrewKinds: ['bolt_40', 'bolt_50'],
        defaultLengthMm: 36,
        minLengthMm: 20,
        maxLengthMm: 52,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'im-d3',
        label: 'Distal ML Bolt 3 (Subchondral)',
        zone: 'distal_lock',
        tLong: 0.038,
        transverseMm: 0,
        defaultDir: [-0.99, 0.10, 0.03], // Medial-to-lateral above plafond
        defaultScrewKind: 'bolt_40',
        allowedScrewKinds: ['bolt_40', 'bolt_50'],
        defaultLengthMm: 46,
        minLengthMm: 22,
        maxLengthMm: 56,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 5. PROVISIONAL ARTICULAR REDUCTION K-WIRES
  // =========================================================================
  {
    id: 'imp-dt-kwires',
    family: 'k_wire',
    name: 'Provisional Articular Reduction K-Wires',
    shortName: 'Provisional K-Wires',
    regionId: 'ankle',
    packKey: 'ankle',
    targetBoneId: 'Tibia',
    side: 'anterior',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'stainless',
    zStartFrac: 0.045,
    zEndFrac: 0.145,
    cortexAzimuthDeg: -75,
    clinicalNote:
      '1.6 mm / 2.0 mm stainless steel trocar-tipped K-wires stabilizing reduced articular plafond blocks prior to definitive plate or lag screw fixation.',
    sizeVariants: [
      { id: 'kw-16', label: 'Ø1.6 mm × 65 mm (Twin)', lengthMm: 65, widthMm: 1.6, thicknessMm: 1.6, diameterMm: 1.6 },
      { id: 'kw-20', label: 'Ø2.0 mm × 75 mm (Twin)', lengthMm: 75, widthMm: 2.0, thicknessMm: 2.0, diameterMm: 2.0 },
    ],
    defaultVariantId: 'kw-16',
    holes: [
      {
        holeId: 'kw-1',
        label: 'Subchondral K-Wire 1 (Ant-Med → Lat)',
        zone: 'kwire',
        tLong: 0.18,
        transverseMm: -4,
        defaultDir: [-0.90, 0.42, 0.08],
        defaultScrewKind: 'kwire_16',
        allowedScrewKinds: ['kwire_16'],
        defaultLengthMm: 54,
        minLengthMm: 35,
        maxLengthMm: 80,
        maxPolyaxialDeg: 18,
        defaultEnabled: true,
      },
      {
        holeId: 'kw-2',
        label: 'Metaphyseal K-Wire 2 (Ant → Post)',
        zone: 'kwire',
        tLong: 0.65,
        transverseMm: 4,
        defaultDir: [0.18, 0.97, 0.12],
        defaultScrewKind: 'kwire_16',
        allowedScrewKinds: ['kwire_16'],
        defaultLengthMm: 50,
        minLengthMm: 35,
        maxLengthMm: 80,
        maxPolyaxialDeg: 18,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 6. INDEPENDENT 4.0 mm CANNULATED CANCELLOUS LAG SCREW
  // =========================================================================
  {
    id: 'imp-dt-lag-screw',
    family: 'screw',
    name: '4.0 mm Interfragmentary Cancellous Lag Screw',
    shortName: '4.0 mm Lag Screw',
    regionId: 'ankle',
    packKey: 'ankle',
    targetBoneId: 'Tibia',
    side: 'anterolateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'anodized_gold',
    zStartFrac: 0.06,
    zEndFrac: 0.11,
    cortexAzimuthDeg: -108,
    clinicalNote:
      'Independent partially-threaded 4.0 mm cancellous lag screw delivering absolute interfragmentary compression across the Tillaux-Chaput to medial plafond fracture line.',
    sizeVariants: [
      { id: 'lag-40x36', label: 'Ø4.0 mm × 36 mm', lengthMm: 36, widthMm: 4.0, thicknessMm: 4.0, diameterMm: 4.0 },
      { id: 'lag-40x44', label: 'Ø4.0 mm × 44 mm', lengthMm: 44, widthMm: 4.0, thicknessMm: 4.0, diameterMm: 4.0 },
    ],
    defaultVariantId: 'lag-40x36',
    holes: [
      {
        holeId: 'lag-1',
        label: 'Articular Lag Trajectory',
        zone: 'lag',
        tLong: 0.5,
        transverseMm: 0,
        defaultDir: [0.76, 0.64, 0.06],
        defaultScrewKind: 'cancellous_40',
        allowedScrewKinds: ['cancellous_40', 'cortical_35'],
        defaultLengthMm: 36,
        minLengthMm: 22,
        maxLengthMm: 56,
        maxPolyaxialDeg: 20,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 7. MODULAR DISTAL TIBIA ARTICULAR SPACER (PROSTHETIC COMPONENT ARCHETYPE)
  // =========================================================================
  {
    id: 'imp-dt-prosthesis',
    family: 'prosthesis',
    name: 'Modular Tibial Plafond Tray & Stem (Prosthesis)',
    shortName: 'Tibial Plafond Prosthesis',
    regionId: 'ankle',
    packKey: 'ankle',
    targetBoneId: 'Tibia',
    side: 'intramedullary',
    defaultSnapMode: 'medullary_canal',
    defaultFinish: 'titanium',
    zStartFrac: 0.04,
    zEndFrac: 0.22,
    cortexAzimuthDeg: 0,
    clinicalNote:
      'Modular stemmed tibial component archetype (tapered intramedullary stem + anatomic cobalt-chrome plafond tray) establishing Layer 6 prosthetic architecture for total ankle & joint arthroplasty.',
    sizeVariants: [
      { id: 'pros-sm', label: 'Size 2 · 32 mm Tray', lengthMm: 58, widthMm: 32, thicknessMm: 7.5, diameterMm: 10 },
      { id: 'pros-md', label: 'Size 3 · 36 mm Tray', lengthMm: 64, widthMm: 36, thicknessMm: 8.5, diameterMm: 11 },
      { id: 'pros-lg', label: 'Size 4 · 40 mm Tray', lengthMm: 70, widthMm: 40, thicknessMm: 9.0, diameterMm: 12 },
    ],
    defaultVariantId: 'pros-md',
    prosthesisStyle: 'ankle_tray',
    holes: [],
  },

  // =========================================================================
  // 8. HIP — PFNA CEPHALOMEDULLARY NAIL (PROXIMAL FEMORAL NAIL ANTIROTATION)
  // =========================================================================
  {
    id: 'imp-hip-pfna',
    family: 'im_nail',
    nailStyle: 'femoral_cephalomedullary',
    name: 'PFNA Cephalomedullary Nail & Helical Blade',
    shortName: 'PFNA Hip Nail',
    regionId: 'hip',
    packKey: 'hip',
    targetBoneId: 'Femur',
    side: 'intramedullary',
    defaultSnapMode: 'medullary_canal',
    defaultFinish: 'anodized_gold',
    zStartFrac: 0.44,
    zEndFrac: 0.90,
    cortexAzimuthDeg: 180,
    clinicalNote:
      'Trochanteric-entry cephalomedullary nail with 130° antirotation helical blade for unstable intertrochanteric (AO 31-A2/A3) and subtrochanteric femur fractures; target center-center Tip-Apex Distance < 25 mm.',
    sizeVariants: [
      { id: 'pfna-short-200', label: 'Short · Ø10 × 200 mm', lengthMm: 200, widthMm: 10, thicknessMm: 10, diameterMm: 10 },
      { id: 'pfna-std-240', label: 'Standard · Ø11 × 240 mm', lengthMm: 240, widthMm: 11, thicknessMm: 11, diameterMm: 11 },
      { id: 'pfna-long-340', label: 'Long · Ø11 × 340 mm', lengthMm: 340, widthMm: 11, thicknessMm: 11, diameterMm: 11 },
    ],
    defaultVariantId: 'pfna-std-240',
    holes: [
      {
        holeId: 'pfna-blade',
        label: '130° Helical Antirotation Blade',
        zone: 'proximal_lock',
        tLong: 0.80,
        transverseMm: 0,
        defaultDir: [0.80, 0.08, 0.59], // Lateral trochanter → medial-proximal femoral head (130° CCD)
        defaultScrewKind: 'helical_blade_105',
        allowedScrewKinds: ['helical_blade_105', 'dhs_lag_125'],
        defaultLengthMm: 95,
        minLengthMm: 75,
        maxLengthMm: 115,
        maxPolyaxialDeg: 6,
        defaultEnabled: true,
      },
      {
        holeId: 'pfna-dist-static',
        label: 'Distal Static Interlocking Bolt',
        zone: 'distal_lock',
        tLong: 0.16,
        transverseMm: 0,
        defaultDir: [0.98, 0.12, 0.0], // Lateral-to-medial bicortical femoral shaft
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50', 'bolt_40'],
        defaultLengthMm: 30,
        minLengthMm: 24,
        maxLengthMm: 54,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'pfna-dist-dyn',
        label: 'Distal Dynamic Slot Bolt',
        zone: 'distal_lock',
        tLong: 0.08,
        transverseMm: 0,
        defaultDir: [0.98, 0.12, 0.0],
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50', 'bolt_40'],
        defaultLengthMm: 30,
        minLengthMm: 24,
        maxLengthMm: 54,
        maxPolyaxialDeg: 8,
        defaultEnabled: false,
      },
    ],
  },

  // =========================================================================
  // 9. HIP — 135° DYNAMIC HIP SCREW (DHS) & 4-HOLE SIDE PLATE
  // =========================================================================
  {
    id: 'imp-hip-dhs',
    family: 'locking_plate',
    plateStyle: 'dhs_barrel',
    name: '135° Dynamic Hip Screw (DHS) & Side Plate',
    shortName: '135° DHS Plate',
    regionId: 'hip',
    packKey: 'hip',
    targetBoneId: 'Femur',
    side: 'lateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'stainless',
    zStartFrac: 0.54,
    zEndFrac: 0.80,
    cortexAzimuthDeg: 180, // Direct lateral proximal femoral cortex (-X)
    hasAnatomicFlare: false,
    clinicalNote:
      'Extramedullary 135° sliding hip screw with integrated barrel and 4-hole lateral side plate permitting controlled fracture impaction in stable intertrochanteric (AO 31-A1) fractures.',
    sizeVariants: [
      { id: 'dhs-4h', label: '4-Hole · 135° · 92 mm', lengthMm: 92, widthMm: 16.5, thicknessMm: 5.2, holeCount: 4 },
      { id: 'dhs-6h', label: '6-Hole · 135° · 124 mm', lengthMm: 124, widthMm: 16.5, thicknessMm: 5.2, holeCount: 6 },
    ],
    defaultVariantId: 'dhs-4h',
    holes: [
      {
        holeId: 'dhs-lag',
        label: '135° Sliding Lag Screw',
        zone: 'lag',
        tLong: 0.90,
        transverseMm: 0,
        defaultDir: [0.76, 0.08, 0.64], // 135° neck-shaft trajectory into femoral head
        defaultScrewKind: 'dhs_lag_125',
        allowedScrewKinds: ['dhs_lag_125'],
        defaultLengthMm: 95,
        minLengthMm: 75,
        maxLengthMm: 115,
        maxPolyaxialDeg: 6,
        defaultEnabled: true,
      },
      {
        holeId: 'dhs-s1',
        label: 'Side Plate Shaft 1',
        zone: 'diaphyseal',
        tLong: 0.66,
        transverseMm: 0,
        defaultDir: [0.98, 0.10, 0.0],
        defaultScrewKind: 'cortical_45',
        allowedScrewKinds: ['cortical_45', 'locking_45'],
        defaultLengthMm: 38,
        minLengthMm: 26,
        maxLengthMm: 52,
        maxPolyaxialDeg: 10,
        defaultEnabled: true,
      },
      {
        holeId: 'dhs-s2',
        label: 'Side Plate Shaft 2',
        zone: 'diaphyseal',
        tLong: 0.46,
        transverseMm: 0,
        defaultDir: [0.98, 0.10, 0.0],
        defaultScrewKind: 'cortical_45',
        allowedScrewKinds: ['cortical_45', 'locking_45'],
        defaultLengthMm: 36,
        minLengthMm: 26,
        maxLengthMm: 52,
        maxPolyaxialDeg: 10,
        defaultEnabled: true,
      },
      {
        holeId: 'dhs-s3',
        label: 'Side Plate Shaft 3',
        zone: 'diaphyseal',
        tLong: 0.28,
        transverseMm: 0,
        defaultDir: [0.98, 0.10, 0.0],
        defaultScrewKind: 'cortical_45',
        allowedScrewKinds: ['cortical_45', 'locking_45'],
        defaultLengthMm: 34,
        minLengthMm: 26,
        maxLengthMm: 52,
        maxPolyaxialDeg: 10,
        defaultEnabled: true,
      },
      {
        holeId: 'dhs-s4',
        label: 'Side Plate Shaft 4',
        zone: 'diaphyseal',
        tLong: 0.10,
        transverseMm: 0,
        defaultDir: [0.98, 0.10, 0.0],
        defaultScrewKind: 'cortical_45',
        allowedScrewKinds: ['cortical_45', 'locking_45'],
        defaultLengthMm: 34,
        minLengthMm: 26,
        maxLengthMm: 52,
        maxPolyaxialDeg: 10,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 10. HIP — 7.3 mm INVERTED-TRIANGLE CANNULATED HIP SCREWS
  // =========================================================================
  {
    id: 'imp-hip-cannulated',
    family: 'screw',
    name: '7.3 mm Inverted-Triangle Cannulated Hip Screws',
    shortName: '7.3 mm Hip Screws',
    regionId: 'hip',
    packKey: 'hip',
    targetBoneId: 'Femur',
    side: 'lateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'anodized_gold',
    zStartFrac: 0.74,
    zEndFrac: 0.84,
    cortexAzimuthDeg: 180,
    clinicalNote:
      'Three parallel 7.3 mm partially-threaded cannulated screws in an inverted triangle (inferior calcar + anterosuperior + posterosuperior) for Garden I–II / young femoral neck fractures.',
    sizeVariants: [
      { id: 'cann-73-90', label: '3 × Ø7.3 mm · 90 mm', lengthMm: 44, widthMm: 7.3, thicknessMm: 7.3, diameterMm: 7.3 },
      { id: 'cann-73-100', label: '3 × Ø7.3 mm · 100 mm', lengthMm: 46, widthMm: 7.3, thicknessMm: 7.3, diameterMm: 7.3 },
    ],
    defaultVariantId: 'cann-73-90',
    holes: [
      {
        holeId: 'cann-inf',
        label: 'Inferior Calcar Screw (Apex)',
        zone: 'lag',
        tLong: 0.18,
        transverseMm: 0,
        defaultDir: [0.78, 0.06, 0.62],
        defaultScrewKind: 'cannulated_73',
        allowedScrewKinds: ['cannulated_73'],
        defaultLengthMm: 92,
        minLengthMm: 70,
        maxLengthMm: 115,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'cann-ant-sup',
        label: 'Anterosuperior Neck Screw',
        zone: 'lag',
        tLong: 0.78,
        transverseMm: -7.2,
        defaultDir: [0.79, 0.08, 0.60],
        defaultScrewKind: 'cannulated_73',
        allowedScrewKinds: ['cannulated_73'],
        defaultLengthMm: 88,
        minLengthMm: 70,
        maxLengthMm: 115,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'cann-post-sup',
        label: 'Posterosuperior Neck Screw',
        zone: 'lag',
        tLong: 0.78,
        transverseMm: 7.2,
        defaultDir: [0.79, 0.04, 0.60],
        defaultScrewKind: 'cannulated_73',
        allowedScrewKinds: ['cannulated_73'],
        defaultLengthMm: 88,
        minLengthMm: 70,
        maxLengthMm: 115,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 11. HIP — PRIMARY TOTAL HIP ARTHROPLASTY (THA) CONSTRUCT
  // =========================================================================
  {
    id: 'imp-hip-tha',
    family: 'prosthesis',
    prosthesisStyle: 'tha_hip',
    name: 'Primary Total Hip Arthroplasty (THA) Construct',
    shortName: 'Total Hip (THA)',
    regionId: 'hip',
    packKey: 'hip',
    targetBoneId: 'Femur',
    side: 'intramedullary',
    defaultSnapMode: 'medullary_canal',
    defaultFinish: 'titanium',
    zStartFrac: 0.56,
    zEndFrac: 0.84,
    cortexAzimuthDeg: 0,
    clinicalNote:
      'Uncemented porous-coated hemispherical acetabular cup (45° inclination / 15° anteversion), UHMWPE liner, 36 mm Biolox Delta ceramic head, and tapered titanium wedge femoral stem.',
    sizeVariants: [
      { id: 'tha-sm', label: 'Cup 50 mm · Stem Size 2', lengthMm: 126, widthMm: 50, thicknessMm: 12, diameterMm: 12 },
      { id: 'tha-md', label: 'Cup 54 mm · Stem Size 4', lengthMm: 138, widthMm: 54, thicknessMm: 13.5, diameterMm: 13.5 },
      { id: 'tha-lg', label: 'Cup 58 mm · Stem Size 6', lengthMm: 150, widthMm: 58, thicknessMm: 15, diameterMm: 15 },
    ],
    defaultVariantId: 'tha-md',
    holes: [],
  },

  // =========================================================================
  // 12. KNEE — DISTAL FEMUR LATERAL LOCKING PLATE (LISS / DF-LCP)
  // =========================================================================
  {
    id: 'imp-knee-df-liss',
    family: 'locking_plate',
    name: 'Distal Femur Lateral Locking Plate (LISS / DF-LCP)',
    shortName: 'Distal Femur LISS',
    regionId: 'knee',
    packKey: 'knee',
    targetBoneId: 'Femur',
    side: 'lateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'titanium',
    zStartFrac: 0.045,
    zEndFrac: 0.44,
    cortexAzimuthDeg: 180, // Direct lateral femoral condyle & diaphysis (-X)
    distalFlareRatio: 1.92,
    flareEnd: 'distal',
    hasAnatomicFlare: true,
    clinicalNote:
      'Anatomic lateral distal femoral condylar locking plate (4.5/5.0 mm) with converging subchondral condylar screws and combi shaft holes for AO 33-A/C supracondylar and periprosthetic fractures.',
    sizeVariants: [
      { id: 'df-liss-7h', label: '7-Hole · 166 mm', lengthMm: 166, widthMm: 16.5, thicknessMm: 4.4, holeCount: 7 },
      { id: 'df-liss-9h', label: '9-Hole · 204 mm', lengthMm: 204, widthMm: 16.5, thicknessMm: 4.4, holeCount: 9 },
      { id: 'df-liss-11h', label: '11-Hole · 242 mm', lengthMm: 242, widthMm: 16.5, thicknessMm: 4.6, holeCount: 11 },
    ],
    defaultVariantId: 'df-liss-9h',
    holes: [
      {
        holeId: 'df-c1',
        label: 'Distal Condylar 1 (Ant)',
        zone: 'articular_raft',
        tLong: 0.08,
        transverseMm: -7.5,
        defaultDir: [0.98, 0.14, 0.06],
        defaultScrewKind: 'locking_45',
        allowedScrewKinds: ['locking_45', 'cancellous_40'],
        defaultLengthMm: 62,
        minLengthMm: 40,
        maxLengthMm: 82,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'df-c2',
        label: 'Distal Condylar 2 (Post)',
        zone: 'articular_raft',
        tLong: 0.09,
        transverseMm: 7.5,
        defaultDir: [0.98, -0.08, 0.06],
        defaultScrewKind: 'locking_45',
        allowedScrewKinds: ['locking_45', 'cancellous_40'],
        defaultLengthMm: 66,
        minLengthMm: 40,
        maxLengthMm: 82,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'df-c3',
        label: 'Condylar Flare 3 (Central)',
        zone: 'metaphyseal',
        tLong: 0.18,
        transverseMm: 0,
        defaultDir: [0.99, 0.05, 0.02],
        defaultScrewKind: 'locking_45',
        allowedScrewKinds: ['locking_45', 'cortical_45'],
        defaultLengthMm: 60,
        minLengthMm: 36,
        maxLengthMm: 78,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'df-s1',
        label: 'Femoral Shaft 4',
        zone: 'diaphyseal',
        tLong: 0.42,
        transverseMm: 0,
        defaultDir: [0.99, 0.06, 0.0],
        defaultScrewKind: 'cortical_45',
        allowedScrewKinds: ['cortical_45', 'locking_45'],
        defaultLengthMm: 40,
        minLengthMm: 26,
        maxLengthMm: 58,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'df-s2',
        label: 'Femoral Shaft 5',
        zone: 'diaphyseal',
        tLong: 0.62,
        transverseMm: 0,
        defaultDir: [0.99, 0.06, 0.0],
        defaultScrewKind: 'locking_45',
        allowedScrewKinds: ['locking_45', 'cortical_45'],
        defaultLengthMm: 36,
        minLengthMm: 26,
        maxLengthMm: 58,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'df-s3',
        label: 'Proximal Shaft 6',
        zone: 'diaphyseal',
        tLong: 0.80,
        transverseMm: 0,
        defaultDir: [0.99, 0.06, 0.0],
        defaultScrewKind: 'locking_45',
        allowedScrewKinds: ['locking_45', 'cortical_45'],
        defaultLengthMm: 34,
        minLengthMm: 26,
        maxLengthMm: 58,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'df-s4',
        label: 'Proximal Shaft 7',
        zone: 'diaphyseal',
        tLong: 0.93,
        transverseMm: 0,
        defaultDir: [0.99, 0.06, 0.0],
        defaultScrewKind: 'cortical_45',
        allowedScrewKinds: ['cortical_45', 'locking_45'],
        defaultLengthMm: 34,
        minLengthMm: 26,
        maxLengthMm: 58,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
        minHoleCount: 9,
      },
    ],
  },

  // =========================================================================
  // 13. KNEE — PROXIMAL LATERAL TIBIAL RAFT LOCKING PLATE (SCHATZKER I–VI)
  // =========================================================================
  {
    id: 'imp-knee-tp-lat',
    family: 'locking_plate',
    name: 'Proximal Lateral Tibial Raft Locking Plate',
    shortName: 'Lateral Tibial Plateau LCP',
    regionId: 'knee',
    packKey: 'knee',
    targetBoneId: 'Tibia',
    side: 'anterolateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'anodized_blue',
    zStartFrac: 0.56,
    zEndFrac: 0.96,
    cortexAzimuthDeg: -148, // Anterolateral proximal tibial plateau flare
    distalFlareRatio: 1.95,
    flareEnd: 'proximal',
    hasAnatomicFlare: true,
    clinicalNote:
      'Hockey-stick anatomic proximal lateral tibial locking plate with subchondral 3.5 mm raft screws buttressing depressed lateral plateau fragments (Schatzker II/III/V/VI) while clearing the popliteal bundle posteriorly.',
    sizeVariants: [
      { id: 'tp-lat-6h', label: '6-Hole · 122 mm', lengthMm: 122, widthMm: 12.6, thicknessMm: 3.4, holeCount: 6 },
      { id: 'tp-lat-8h', label: '8-Hole · 150 mm', lengthMm: 150, widthMm: 12.6, thicknessMm: 3.4, holeCount: 8 },
      { id: 'tp-lat-10h', label: '10-Hole · 178 mm', lengthMm: 178, widthMm: 12.8, thicknessMm: 3.6, holeCount: 10 },
    ],
    defaultVariantId: 'tp-lat-8h',
    holes: [
      {
        holeId: 'tp-r1',
        label: 'Subchondral Raft 1 (Ant)',
        zone: 'articular_raft',
        tLong: 0.92,
        transverseMm: -6.4,
        defaultDir: [0.94, 0.30, -0.05],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 62,
        minLengthMm: 36,
        maxLengthMm: 78,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'tp-r2',
        label: 'Subchondral Raft 2 (Central)',
        zone: 'articular_raft',
        tLong: 0.91,
        transverseMm: 0,
        defaultDir: [0.95, 0.28, -0.05],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 64,
        minLengthMm: 36,
        maxLengthMm: 78,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'tp-r3',
        label: 'Subchondral Raft 3 (Post)',
        zone: 'articular_raft',
        tLong: 0.89,
        transverseMm: 6.4,
        defaultDir: [0.96, 0.20, -0.05],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cancellous_40'],
        defaultLengthMm: 58,
        minLengthMm: 36,
        maxLengthMm: 76,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'tp-m1',
        label: 'Metaphyseal Kickstand 4',
        zone: 'metaphyseal',
        tLong: 0.74,
        transverseMm: 0,
        defaultDir: [0.90, 0.36, 0.22], // Upward kickstand supporting medial plateau
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 54,
        minLengthMm: 30,
        maxLengthMm: 70,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'tp-s1',
        label: 'Tibial Shaft 5',
        zone: 'diaphyseal',
        tLong: 0.50,
        transverseMm: 0,
        defaultDir: [0.90, 0.42, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 34,
        minLengthMm: 22,
        maxLengthMm: 48,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'tp-s2',
        label: 'Tibial Shaft 6',
        zone: 'diaphyseal',
        tLong: 0.30,
        transverseMm: 0,
        defaultDir: [0.90, 0.42, 0.0],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 32,
        minLengthMm: 22,
        maxLengthMm: 48,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'tp-s3',
        label: 'Distal Shaft 7',
        zone: 'diaphyseal',
        tLong: 0.12,
        transverseMm: 0,
        defaultDir: [0.90, 0.42, 0.0],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 30,
        minLengthMm: 22,
        maxLengthMm: 48,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
        minHoleCount: 8,
      },
    ],
  },

  // =========================================================================
  // 14. KNEE — RETROGRADE FEMORAL INTRAMEDULLARY NAIL
  // =========================================================================
  {
    id: 'imp-knee-retro-nail',
    family: 'im_nail',
    nailStyle: 'femoral_retrograde',
    name: 'Retrograde Femoral Intramedullary Nail',
    shortName: 'Retrograde Femur Nail',
    regionId: 'knee',
    packKey: 'knee',
    targetBoneId: 'Femur',
    side: 'intramedullary',
    defaultSnapMode: 'medullary_canal',
    defaultFinish: 'anodized_blue',
    zStartFrac: 0.045,
    zEndFrac: 0.72,
    cortexAzimuthDeg: 0,
    clinicalNote:
      'Intercondylar-notch retrograde femoral nail with multiplanar distal condylar locking bolts and proximal AP locking screws above the lesser trochanter for supracondylar and floating-knee injuries.',
    sizeVariants: [
      { id: 'rf-10x280', label: 'Ø10 mm × 280 mm', lengthMm: 280, widthMm: 10, thicknessMm: 10, diameterMm: 10 },
      { id: 'rf-11x320', label: 'Ø11 mm × 320 mm', lengthMm: 320, widthMm: 11, thicknessMm: 11, diameterMm: 11 },
      { id: 'rf-12x360', label: 'Ø12 mm × 360 mm', lengthMm: 360, widthMm: 12, thicknessMm: 12, diameterMm: 12 },
    ],
    defaultVariantId: 'rf-11x320',
    holes: [
      {
        holeId: 'rf-d1',
        label: 'Distal Condylar ML Bolt 1',
        zone: 'distal_lock',
        tLong: 0.06,
        transverseMm: 0,
        defaultDir: [0.99, 0.05, 0.0],
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50'],
        defaultLengthMm: 68,
        minLengthMm: 45,
        maxLengthMm: 86,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'rf-d2',
        label: 'Distal Condylar Oblique Bolt 2',
        zone: 'distal_lock',
        tLong: 0.13,
        transverseMm: 0,
        defaultDir: [0.92, -0.38, 0.02],
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50'],
        defaultLengthMm: 62,
        minLengthMm: 42,
        maxLengthMm: 82,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'rf-p1',
        label: 'Proximal AP Locking Bolt 1',
        zone: 'proximal_lock',
        tLong: 0.88,
        transverseMm: 0,
        defaultDir: [0.05, 0.99, 0.0], // Anterior-to-posterior femoral shaft
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50', 'bolt_40'],
        defaultLengthMm: 38,
        minLengthMm: 26,
        maxLengthMm: 56,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
      {
        holeId: 'rf-p2',
        label: 'Proximal AP Locking Bolt 2',
        zone: 'proximal_lock',
        tLong: 0.94,
        transverseMm: 0,
        defaultDir: [0.05, 0.99, 0.0],
        defaultScrewKind: 'bolt_50',
        allowedScrewKinds: ['bolt_50', 'bolt_40'],
        defaultLengthMm: 38,
        minLengthMm: 26,
        maxLengthMm: 56,
        maxPolyaxialDeg: 8,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 15. KNEE — TOTAL KNEE ARTHROPLASTY (TKA) BICONDYLAR PROSTHESIS
  // =========================================================================
  {
    id: 'imp-knee-tka',
    family: 'prosthesis',
    prosthesisStyle: 'tka_knee',
    name: 'Total Knee Arthroplasty (TKA) Prosthesis',
    shortName: 'Total Knee (TKA)',
    regionId: 'knee',
    packKey: 'knee',
    targetBoneId: 'Tibia',
    side: 'intramedullary',
    defaultSnapMode: 'medullary_canal',
    defaultFinish: 'stainless',
    zStartFrac: 0.80,
    zEndFrac: 0.985,
    cortexAzimuthDeg: 0,
    clinicalNote:
      'Posterior-stabilized bicondylar TKA construct featuring mirror-polished CoCr femoral condylar runner, sculpted UHMWPE tibial bearing insert, and finned titanium tibial baseplate tray.',
    sizeVariants: [
      { id: 'tka-sm', label: 'Size 3 · 64 mm Tray', lengthMm: 62, widthMm: 64, thicknessMm: 10, diameterMm: 13 },
      { id: 'tka-md', label: 'Size 5 · 70 mm Tray', lengthMm: 68, widthMm: 70, thicknessMm: 11, diameterMm: 14 },
      { id: 'tka-lg', label: 'Size 7 · 76 mm Tray', lengthMm: 74, widthMm: 76, thicknessMm: 12, diameterMm: 15 },
    ],
    defaultVariantId: 'tka-md',
    holes: [],
  },

  // =========================================================================
  // 16. FOOT — LATERAL CALCANEAL PERIMETER LOCKING PLATE (SANDERS II–IV)
  // =========================================================================
  {
    id: 'imp-foot-calc-plate',
    family: 'locking_plate',
    plateStyle: 'calcaneal_perimeter',
    longAxis: 'y',
    name: 'Lateral Calcaneal Perimeter Locking Plate',
    shortName: 'Calcaneal Perimeter LCP',
    regionId: 'foot',
    packKey: 'ankle',
    targetBoneId: 'Calcaneus',
    side: 'lateral',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'anodized_gold',
    zStartFrac: 0.14, // Anterior process (-Y)
    zEndFrac: 0.88, // Posterior tuberosity (+Y)
    cortexAzimuthDeg: 180, // Direct lateral calcaneal wall (-X)
    hasAnatomicFlare: false,
    clinicalNote:
      'Low-profile 2.7/3.5 mm lateral calcaneal perimeter locking plate restoring Böhler angle and subtalar posterior facet congruence via extensile lateral or sinus tarsi approach; aim thalamic screws into sustentaculum tali.',
    sizeVariants: [
      { id: 'calc-sm', label: 'Small · 52 mm', lengthMm: 52, widthMm: 14.5, thicknessMm: 1.8, holeCount: 6 },
      { id: 'calc-md', label: 'Medium · 58 mm', lengthMm: 58, widthMm: 16.0, thicknessMm: 1.8, holeCount: 6 },
      { id: 'calc-lg', label: 'Large · 64 mm', lengthMm: 64, widthMm: 17.5, thicknessMm: 2.0, holeCount: 6 },
    ],
    defaultVariantId: 'calc-md',
    holes: [
      {
        holeId: 'calc-ant-1',
        label: 'Anterior Process Screw 1',
        zone: 'metaphyseal',
        tLong: 0.10,
        transverseMm: -2.0,
        defaultDir: [0.98, 0.08, 0.08],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 24,
        minLengthMm: 16,
        maxLengthMm: 42,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'calc-thal-1',
        label: 'Thalamic Sustentacular Screw 2',
        zone: 'articular_raft',
        tLong: 0.42,
        transverseMm: -7.5, // Dorsal thalamic arch toward posterior facet
        defaultDir: [0.96, -0.10, 0.24], // Aimed medially & superiorly into sustentaculum tali
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 28,
        minLengthMm: 20,
        maxLengthMm: 46,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'calc-thal-2',
        label: 'Posterior Facet Raft Screw 3',
        zone: 'articular_raft',
        tLong: 0.58,
        transverseMm: -6.8,
        defaultDir: [0.97, 0.04, 0.18],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 28,
        minLengthMm: 20,
        maxLengthMm: 46,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'calc-plant-4',
        label: 'Plantar Body Neutral Screw 4',
        zone: 'diaphyseal',
        tLong: 0.46,
        transverseMm: 5.5,
        defaultDir: [0.99, 0.05, 0.04],
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'locking_35'],
        defaultLengthMm: 26,
        minLengthMm: 18,
        maxLengthMm: 44,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
      {
        holeId: 'calc-tub-5',
        label: 'Tuberosity Superior Screw 5',
        zone: 'diaphyseal',
        tLong: 0.86,
        transverseMm: -4.5,
        defaultDir: [0.98, 0.04, 0.05],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 32,
        minLengthMm: 20,
        maxLengthMm: 46,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
      {
        holeId: 'calc-tub-6',
        label: 'Tuberosity Plantar Screw 6',
        zone: 'diaphyseal',
        tLong: 0.88,
        transverseMm: 5.2,
        defaultDir: [0.98, 0.04, 0.05],
        defaultScrewKind: 'locking_35',
        allowedScrewKinds: ['locking_35', 'cortical_35'],
        defaultLengthMm: 30,
        minLengthMm: 20,
        maxLengthMm: 46,
        maxPolyaxialDeg: 15,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 17. FOOT — LISFRANC TRANSARTICULAR BRIDGE SCREWS (HOME-RUN + TMT)
  // =========================================================================
  {
    id: 'imp-foot-lisfranc',
    family: 'screw',
    longAxis: 'y',
    name: 'Lisfranc Transarticular Bridge Screws',
    shortName: 'Lisfranc Screws',
    regionId: 'foot',
    packKey: 'ankle',
    targetBoneId: 'Second metatarsal bone',
    side: 'anteromedial',
    defaultSnapMode: 'surface_cortex',
    defaultFinish: 'titanium',
    zStartFrac: 0.68,
    zEndFrac: 0.94,
    cortexAzimuthDeg: 25, // Medial-dorsal midfoot entry
    clinicalNote:
      '3.5 mm solid cortical Home-Run screw from the medial cuneiform into the base of the 2nd metatarsal paired with a dorsal 2nd tarsometatarsal stabilization screw.',
    sizeVariants: [
      { id: 'lis-35', label: '2 × Ø3.5 mm Cortical', lengthMm: 20, widthMm: 3.5, thicknessMm: 3.5, diameterMm: 3.5 },
      { id: 'lis-40', label: '2 × Ø4.0 mm Cannulated', lengthMm: 20, widthMm: 4.0, thicknessMm: 4.0, diameterMm: 4.0 },
    ],
    defaultVariantId: 'lis-35',
    holes: [
      {
        holeId: 'lis-homerun',
        label: 'Lisfranc Home-Run Screw (C1 → M2)',
        zone: 'lag',
        tLong: 0.72,
        transverseMm: -2.5,
        defaultDir: [-0.82, -0.52, -0.22], // Medial cuneiform → lateral-anterior 2nd MT base
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'cancellous_40'],
        defaultLengthMm: 32,
        minLengthMm: 20,
        maxLengthMm: 44,
        maxPolyaxialDeg: 18,
        defaultEnabled: true,
      },
      {
        holeId: 'lis-tmt2',
        label: 'Dorsal 2nd TMT Bridge Screw',
        zone: 'lag',
        tLong: 0.28,
        transverseMm: 3.2,
        defaultDir: [-0.14, 0.90, -0.40], // Dorsal 2nd MT shaft → posterior-plantar middle cuneiform
        defaultScrewKind: 'cortical_35',
        allowedScrewKinds: ['cortical_35', 'cancellous_40'],
        defaultLengthMm: 28,
        minLengthMm: 18,
        maxLengthMm: 40,
        maxPolyaxialDeg: 18,
        defaultEnabled: true,
      },
    ],
  },

  // =========================================================================
  // 18. FOOT — 5TH METATARSAL JONES INTRAMEDULLARY COMPRESSION SCREW
  // =========================================================================
  {
    id: 'imp-foot-jones',
    family: 'screw',
    longAxis: 'y',
    name: '5th Metatarsal Jones Intramedullary Screw',
    shortName: 'Jones 5th MT Screw',
    regionId: 'foot',
    packKey: 'ankle',
    targetBoneId: 'Fifth metatarsal bone',
    side: 'intramedullary',
    defaultSnapMode: 'medullary_canal',
    defaultFinish: 'anodized_gold',
    zStartFrac: 0.30,
    zEndFrac: 0.95,
    cortexAzimuthDeg: 180,
    clinicalNote:
      'Solid/cannulated 4.5 mm intramedullary compression screw entering high-and-inside on the 5th metatarsal base tuberosity to compress Zone II/III Jones fractures.',
    sizeVariants: [
      { id: 'jones-45x40', label: 'Ø4.5 mm × 40 mm', lengthMm: 42, widthMm: 4.5, thicknessMm: 4.5, diameterMm: 4.5 },
      { id: 'jones-45x46', label: 'Ø4.5 mm × 46 mm', lengthMm: 48, widthMm: 4.5, thicknessMm: 4.5, diameterMm: 4.5 },
    ],
    defaultVariantId: 'jones-45x40',
    holes: [
      {
        holeId: 'jones-im',
        label: 'Intramedullary 5th MT Axis Screw',
        zone: 'lag',
        tLong: 0.94, // Proximal posterior styloid (+Y)
        transverseMm: 0,
        defaultDir: [0.22, -0.96, -0.15], // Straight down the 5th metatarsal canal anteriorly (-Y)
        defaultScrewKind: 'cortical_45',
        allowedScrewKinds: ['cortical_45', 'cancellous_40'],
        defaultLengthMm: 42,
        minLengthMm: 30,
        maxLengthMm: 56,
        maxPolyaxialDeg: 12,
        defaultEnabled: true,
      },
    ],
  },
  ...EXPANDED_TRAUMA_IMPLANTS,
];

const DEFAULT_INSTRUMENT_SET_BY_FAMILY: Record<ImplantFamily, OrthopaedicInstrumentSetId> = {
  locking_plate: 'inst-small-frag',
  im_nail: 'inst-tibial-nail',
  external_fixator: 'inst-external-fixator',
  screw: 'inst-small-frag',
  interlocking_bolt: 'inst-tibial-nail',
  k_wire: 'inst-small-frag',
  prosthesis: 'inst-hip-arthroplasty',
};

export function getInstrumentSetMetaForImplant(def: ImplantDefinition): {
  id: OrthopaedicInstrumentSetId;
  name: string;
  trayCode: string;
} {
  let id: OrthopaedicInstrumentSetId = def.instrumentSetId ?? DEFAULT_INSTRUMENT_SET_BY_FAMILY[def.family];
  if (!def.instrumentSetId) {
    if (def.family === 'im_nail' && def.targetBoneId === 'Femur') id = 'inst-femoral-nail';
    else if (def.family === 'prosthesis' && def.prosthesisStyle === 'tka_knee') id = 'inst-knee-arthroplasty';
    else if (def.family === 'locking_plate' && (def.regionId === 'knee' || def.regionId === 'hip')) {
      id = 'inst-large-frag';
    }
  }
  return { id, ...ORTHOPAEDIC_INSTRUMENT_SETS_META[id] };
}

export function getLandmarkPresetsForImplant(def: ImplantDefinition): readonly ImplantLandmarkPreset[] {
  if (def.landmarkPresets && def.landmarkPresets.length >= 2) {
    return def.landmarkPresets;
  }
  if (def.landmarkPresets && def.landmarkPresets.length === 1) {
    return [
      def.landmarkPresets[0],
      {
        id: `${def.id}-axial-offset`,
        label: '+4 mm Axial Clearance',
        note: 'Shifts implant 4 mm along host axis to adjust peri-articular clearance',
        delta: { txMm: 0, tyMm: 0, tzMm: 4, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
      },
    ];
  }
  if (def.family === 'external_fixator') {
    return [
      {
        id: 'exfix-safe-corridor',
        label: 'Safe Corridor Neutral',
        note: 'Centers Schanz pins in the subcutaneous safe corridor with 40 mm skin-bar standoff',
        delta: { ...ZERO_IMPLANT_DELTA },
      },
      {
        id: 'exfix-distraction-6mm',
        label: '+6 mm Ligamentotaxis',
        note: 'Applies axial frame distraction to restore limb length and articular alignment',
        delta: { txMm: 0, tyMm: 0, tzMm: 6, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
      },
      {
        id: 'exfix-bar-offset',
        label: '+10 mm Soft-Tissue Clearance',
        note: 'Shifts external frame assembly outward to accommodate severe soft-tissue edema',
        delta: { txMm: 0, tyMm: -10, tzMm: 0, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
      },
    ];
  }
  if (def.family === 'im_nail') {
    return [
      {
        id: 'default-canal-axis',
        label: 'Anatomic Canal Axis',
        note: 'Centers nail along host medullary canal at nominal entry depth',
        delta: { ...ZERO_IMPLANT_DELTA },
      },
      {
        id: 'canal-countersunk-4mm',
        label: 'Countersink 4 mm',
        note: 'Advances nail 4 mm distally to avoid proximal joint prominence',
        delta: { txMm: 0, tyMm: 0, tzMm: -4, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
      },
    ];
  }
  if (def.family === 'prosthesis') {
    return [
      {
        id: 'default-joint-line',
        label: 'Native Joint Line',
        note: 'Restores anatomical center of rotation and limb length',
        delta: { ...ZERO_IMPLANT_DELTA },
      },
      {
        id: 'joint-line-plus-2',
        label: '+2 mm Proud Trial',
        note: 'Tests joint tension with +2 mm axial offset',
        delta: { txMm: 0, tyMm: 0, tzMm: 2, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
      },
    ];
  }
  return [
    {
      id: 'default-anatomic-fit',
      label: 'Anatomic Cortex Fit',
      note: 'Snaps plate flush onto native cortical contour at nominal level',
      delta: { ...ZERO_IMPLANT_DELTA },
    },
    {
      id: 'proximal-shift-5mm',
      label: '+5 mm Proximal Shift',
      note: 'Increases distal subchondral clearance by 5 mm',
      delta: { txMm: 0, tyMm: 0, tzMm: 5, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
    },
    {
      id: 'distal-shift-5mm',
      label: '-5 mm Distal Buttress',
      note: 'Advances plate 5 mm distally for low peri-articular fragments',
      delta: { txMm: 0, tyMm: 0, tzMm: -5, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
    },
  ];
}

export function isImplantBilateral(def: ImplantDefinition): boolean {
  if (def.supportedSides) return def.supportedSides === 'bilateral';
  return def.family === 'locking_plate' || def.family === 'im_nail';
}

export function getImplantDefinitionById(id: string | null | undefined): ImplantDefinition | null {
  if (!id) return null;
  return ORTHOPAEDIC_IMPLANT_CATALOG.find((d) => d.id === id) ?? null;
}

export function getImplantsForRegion(regionId: DissectionRegionId): ImplantDefinition[] {
  return ORTHOPAEDIC_IMPLANT_CATALOG.filter((d) => d.regionId === regionId);
}

export function getRecommendedImplantsForFracture(
  fractureId: string | null | undefined,
  regionId: DissectionRegionId,
): ImplantDefinition[] {
  const regionImplants = getImplantsForRegion(regionId);
  if (!fractureId) return [];
  const direct = regionImplants.filter((d) => d.recommendedFractureIds?.includes(fractureId));
  if (direct.length > 0) return direct;
  // Heuristic fallback for legacy lower-limb fractures
  const fx = fractureId.toLowerCase();
  return regionImplants.filter((d) => {
    if (fx.includes('intertroch') || fx.includes('subtroch')) return d.id.includes('pfna') || d.id.includes('dhs');
    if (fx.includes('fn-garden') || fx.includes('pauwels')) return d.id.includes('cannulated') || d.id.includes('tha') || d.id.includes('dhs');
    if (fx.includes('df-')) return d.id.includes('df-lcp') || d.id.includes('rf-nail');
    if (fx.includes('tp-schatzker')) return d.id.includes('tp-lcp');
    if (fx.includes('pilon')) return d.id.includes('dt-am') || d.id.includes('dt-al');
    if (fx.includes('weber') || fx.includes('bimalleolar') || fx.includes('trimalleolar')) {
      return d.id.includes('fibula') || d.id.includes('malleolar') || d.id.includes('post-mal');
    }
    if (fx.includes('tibial-shaft')) return d.id.includes('im-nail');
    if (fx.includes('calcaneus')) return d.id.includes('calcaneus');
    if (fx.includes('lisfranc')) return d.id.includes('lisfranc');
    if (fx.includes('jones')) return d.id.includes('5mt-jones');
    return false;
  });
}

export function getActiveHolesForVariant(
  def: ImplantDefinition,
  variantId: string,
): ImplantHoleSpec[] {
  const variant = def.sizeVariants.find((v) => v.id === variantId) ?? def.sizeVariants[0];
  const count = variant?.holeCount ?? 99;
  return def.holes.filter((h) => (h.minHoleCount ?? 0) <= count);
}

export function createPlacedImplantInstance(
  definitionId: string,
  options?: {
    instanceId?: string;
    variantId?: string;
    anatomicalSide?: AnatomicalSide;
    finish?: ImplantFinish;
    seatingProgress?: number;
    enableAllScrews?: boolean;
    screwInsertionProgress?: number;
  },
): PlacedImplantInstance {
  const def = getImplantDefinitionById(definitionId);
  if (!def) {
    throw new Error(`Unknown implant definition: ${definitionId}`);
  }
  const variantId = options?.variantId ?? def.defaultVariantId;
  const activeHoles = getActiveHolesForVariant(def, variantId);
  const screwInsertion = options?.screwInsertionProgress ?? 1;

  return {
    instanceId: options?.instanceId ?? `${def.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    definitionId: def.id,
    variantId,
    anatomicalSide: options?.anatomicalSide ?? 'right',
    visible: true,
    snapMode: def.defaultSnapMode,
    finish: options?.finish ?? def.defaultFinish,
    delta: { ...ZERO_IMPLANT_DELTA },
    seatingProgress: options?.seatingProgress ?? 1,
    screws: activeHoles.map((h) => ({
      holeId: h.holeId,
      label: h.label,
      enabled: options?.enableAllScrews !== undefined ? options.enableAllScrews : h.defaultEnabled,
      kind: h.defaultScrewKind,
      lengthMm: h.defaultLengthMm,
      diameterMm: SCREW_KIND_META[h.defaultScrewKind].diameterMm,
      pitchDeg: 0,
      yawDeg: 0,
      insertionProgress: screwInsertion,
    })),
  };
}

// =========================================================================
// Local Browser Persistence (`localStorage`) for Saved Implant Constructs
// =========================================================================

const SAVED_CONSTRUCTS_KEY = 'orthoAtlas.savedImplantConstructs.v1';

export function loadSavedImplantConstructs(
  storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined' ? window.localStorage : null,
): SavedImplantConstruct[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SAVED_CONSTRUCTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedImplantConstruct =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.regionId === 'string' &&
        Array.isArray(item.implants),
    );
  } catch {
    return [];
  }
}

export function saveImplantConstruct(
  entry: Omit<SavedImplantConstruct, 'id' | 'savedAt'>,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof window !== 'undefined' ? window.localStorage : null,
): SavedImplantConstruct[] {
  const existing = loadSavedImplantConstructs(storage);
  const next: SavedImplantConstruct = {
    ...entry,
    id: `imp-case-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
  };
  const updated = [next, ...existing].slice(0, 24);
  if (storage) {
    try {
      storage.setItem(SAVED_CONSTRUCTS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }
  return updated;
}

export function deleteImplantConstruct(
  id: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof window !== 'undefined' ? window.localStorage : null,
): SavedImplantConstruct[] {
  const updated = loadSavedImplantConstructs(storage).filter((c) => c.id !== id);
  if (storage) {
    try {
      storage.setItem(SAVED_CONSTRUCTS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }
  return updated;
}
