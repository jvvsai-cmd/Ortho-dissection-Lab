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

export type ImplantFamily =
  | 'locking_plate'
  | 'im_nail'
  | 'screw'
  | 'interlocking_bolt'
  | 'k_wire'
  | 'prosthesis';

export type ImplantSurfaceSide = 'anteromedial' | 'anterolateral' | 'lateral' | 'intramedullary' | 'anterior';

export type ScrewKind = 'locking_35' | 'cortical_35' | 'cancellous_40' | 'bolt_40' | 'bolt_50' | 'kwire_16';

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
  defaultSnapMode: BoneSnapMode;
  defaultFinish: ImplantFinish;
  /** Normalized Z span on target bone [0 = distal tip, 1 = proximal tip] */
  zStartFrac: number;
  zEndFrac: number;
  /** Azimuth angle around bone shaft in degrees (0 = +X medial, -90 = -Y anterior, 180 = -X lateral, 90 = +Y posterior) */
  cortexAzimuthDeg: number;
  /** Distal metaphyseal flare width multiplier */
  distalFlareRatio?: number;
  /** Whether the distal plate curves into a medial malleolar / anterolateral Chaput spoon */
  hasAnatomicFlare?: boolean;
  /** Proximal Herzog bend in degrees for tibial IM nails */
  herzogBendDeg?: number;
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
    holes: [],
  },
];

export function getImplantDefinitionById(id: string | null | undefined): ImplantDefinition | null {
  if (!id) return null;
  return ORTHOPAEDIC_IMPLANT_CATALOG.find((d) => d.id === id) ?? null;
}

export function getImplantsForRegion(regionId: DissectionRegionId): ImplantDefinition[] {
  return ORTHOPAEDIC_IMPLANT_CATALOG.filter((d) => d.regionId === regionId);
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
