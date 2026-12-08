/**
 * Comprehensive All-Region 3D Orthopaedic Fracture Catalog (54 AO/OTA & Classic Fracture Patterns)
 * + Local Browser Case Preset Storage (Phase 3).
 *
 * Every fracture pattern targets exact verified Z-Anatomy / BodyBook10 bone IDs across all 9 regions
 * (Hip & Pelvis, Knee, Ankle & Distal Tibia, Foot, Shoulder, Elbow, Wrist & Forearm, Hand, Spine & Cervical),
 * with normalized bone-local cut planes, organic cortical ridges / spiral twists, clinical deforming vectors,
 * and AP / Lateral / Oblique radiographic inspection views.
 */

import type { DissectionRegionId } from '../dissection/types';
import type { BodyBookPackKey } from './types';
import type {
  BoneFracturePlan,
  FragmentTransformDelta,
  FractureFragmentMeta,
} from './fractureMeshSplitter';
import { ZERO_FRAGMENT_DELTA } from './fractureMeshSplitter';

export type RadiographicViewKey = 'ap' | 'lateral' | 'oblique';

export interface OrthopaedicFracturePattern {
  id: string;
  regionId: DissectionRegionId;
  packKey: BodyBookPackKey;
  name: string;
  shortName: string;
  aoCode: string;
  classification: string;
  articular: boolean;
  mechanism: string;
  deformingForces: string;
  clinicalPearl: string;
  recommendedApproachId?: string;
  focusBoneId: string;
  /** Focus point along bone height [0..1] (0=distal, 0.5=mid, 1=proximal) for optimal camera framing */
  focusHeightRatio: number;
  /** Camera viewing distance in meters */
  cameraDistance: number;
  /** Clinical radiographic camera direction vectors in Three.js Y-up space */
  views: Record<RadiographicViewKey, readonly [number, number, number]>;
  bonePlans: readonly BoneFracturePlan[];
}

export interface SavedFractureCase {
  id: string;
  name: string;
  savedAt: string;
  regionId: DissectionRegionId;
  packKey: BodyBookPackKey;
  fractureId: string;
  reductionProgress: number;
  fragmentOverrides: Record<string, Partial<FragmentTransformDelta>>;
  showFractureLines: boolean;
  compareGhost: boolean;
  ghostSoftTissue: boolean;
  reductionLocked?: boolean;
}

const DEFAULT_LIMB_VIEWS: Record<RadiographicViewKey, readonly [number, number, number]> = {
  ap: [0.04, 0.04, 1.0],
  lateral: [-1.0, 0.04, 0.06],
  oblique: [-0.72, 0.14, 0.68],
};

const MEDIAL_OBLIQUE_VIEWS: Record<RadiographicViewKey, readonly [number, number, number]> = {
  ap: [0.06, 0.05, 1.0],
  lateral: [-1.0, 0.05, 0.05],
  oblique: [0.68, 0.12, 0.72],
};

const POSTERIOR_VIEWS: Record<RadiographicViewKey, readonly [number, number, number]> = {
  ap: [0.04, 0.06, -1.0],
  lateral: [-1.0, 0.05, -0.05],
  oblique: [-0.72, 0.12, -0.68],
};

const FOOT_VIEWS: Record<RadiographicViewKey, readonly [number, number, number]> = {
  ap: [-0.08, 0.92, 0.38],
  lateral: [-1.0, 0.08, 0.05],
  oblique: [-0.68, 0.58, 0.45],
};

const HAND_VIEWS: Record<RadiographicViewKey, readonly [number, number, number]> = {
  ap: [-0.1, 0.08, 0.99],
  lateral: [-0.98, 0.08, 0.16],
  oblique: [-0.64, 0.2, 0.74],
};

const SPINE_VIEWS: Record<RadiographicViewKey, readonly [number, number, number]> = {
  ap: [0.02, 0.05, 1.0],
  lateral: [-1.0, 0.05, 0.04],
  oblique: [-0.72, 0.14, -0.68],
};

const REF_TINT = '#e6dfd2';
const DIST_TINT = '#f5d0a9';
const ART_TINT = '#fcd34d';
const WEDGE_TINT = '#fda4af';
const THIRD_TINT = '#93c5fd';

function d(
  txMm = 0,
  tyMm = 0,
  tzMm = 0,
  rxDeg = 0,
  ryDeg = 0,
  rzDeg = 0,
): FragmentTransformDelta {
  return { txMm, tyMm, tzMm, rxDeg, ryDeg, rzDeg };
}

export const ORTHOPAEDIC_FRACTURE_CATALOG: readonly OrthopaedicFracturePattern[] = [
  // =========================================================================
  // 1. HIP & PELVIS (10 patterns)
  // =========================================================================
  {
    id: 'fx-hip-fn-garden1',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Femoral Neck — Garden I (Valgus Impacted)',
    shortName: 'Femoral Neck Garden I',
    aoCode: 'AO 31-B1.1',
    classification: 'Garden I · Incomplete / Valgus Impacted',
    articular: true,
    mechanism: 'Low-energy lateral fall onto greater trochanter in osteoporotic bone.',
    deformingForces: 'Impacted superolateral cortex in slight valgus; retinacular vessels often preserved.',
    clinicalPearl: 'Assess lateral view for posterior tilt > 20° (associated with secondary displacement risk).',
    recommendedApproachId: 'hp-app-hardinge',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.88,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'fn-head',
            negativeFragmentId: 'fn-shaft',
            normalizedPoint: [0.68, 0.48, 0.91],
            normal: [0.76, 0.06, 0.65],
            seed: 1.1,
          },
        ],
        fragments: [
          {
            id: 'fn-shaft',
            label: 'Trochanteric & Femoral Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'fn-head',
            label: 'Valgus-Impacted Femoral Head',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-2.5, 2.5, -2.0, 4, -9, 3),
            deformingForce: 'Lateral impaction into slight valgus and mild posterior tilt',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-fn-garden4',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Femoral Neck — Garden IV (Complete Displaced)',
    shortName: 'Femoral Neck Garden IV',
    aoCode: 'AO 31-B2.3',
    classification: 'Garden IV · Complete Displaced Subcapital',
    articular: true,
    mechanism: 'Rotational / axial load fall causing complete cortical separation and capsular retinacular tear.',
    deformingForces: 'Iliopsoas & hip abductors shorten and externally rotate the distal femur; femoral head rotates independently in acetabulum.',
    clinicalPearl: 'High risk of AVN due to disruption of lateral epiphyseal vessels from MFCA; anatomical reduction critical in young patients.',
    recommendedApproachId: 'hp-app-smith-petersen',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.88,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'fn-head',
            negativeFragmentId: 'fn-shaft',
            normalizedPoint: [0.65, 0.48, 0.90],
            normal: [0.74, 0.08, 0.67],
            seed: 2.3,
          },
        ],
        fragments: [
          {
            id: 'fn-head',
            label: 'Femoral Head (Acetabular)',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(4.0, 2.0, 3.0, -5, 10, -8),
            deformingForce: 'Free within acetabulum; retinacular blood supply compromised',
          },
          {
            id: 'fn-shaft',
            label: 'Displaced Proximal Femur & Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-7.0, 4.0, 12.0, 6, 14, -22),
            deformingForce: 'Proximal migration (gluteals) + external rotation (iliopsoas & short ER)',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-fn-pauwels3',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Femoral Neck — Pauwels III (Vertical Shear)',
    shortName: 'Pauwels III Vertical Neck',
    aoCode: 'AO 31-B2.3',
    classification: 'Pauwels Type III (> 50° Shear Angle)',
    articular: true,
    mechanism: 'High-energy axial shear in young adults (MVA / fall from height).',
    deformingForces: 'Steep vertical fracture plane converts axial weight-bearing into high varus shear forces across the neck.',
    clinicalPearl: 'High nonunion and varus collapse risk; requires biomechanically stable fixed-angle / medial buttress construct.',
    recommendedApproachId: 'hp-app-watson-jones',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.87,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'pauwels-head',
            negativeFragmentId: 'pauwels-shaft',
            normalizedPoint: [0.60, 0.49, 0.89],
            normal: [0.92, 0.04, 0.39],
            seed: 3.1,
          },
        ],
        fragments: [
          {
            id: 'pauwels-head',
            label: 'Superomedial Head-Neck Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(2.0, 1.0, -7.0, 3, 16, -6),
            deformingForce: 'Vertical varus shear subsidence along steep >50° plane',
          },
          {
            id: 'pauwels-shaft',
            label: 'Lateral Trochanteric Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-5.0, 3.0, 11.0, 4, 8, -14),
            deformingForce: 'Superior translation by abductors & rectus femoris',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-intertroch-a1',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Intertrochanteric — AO 31-A1 (Stable 2-Part)',
    shortName: 'Intertrochanteric 2-Part',
    aoCode: 'AO 31-A1.2',
    classification: 'AO/OTA 31-A1 · Intact Posteromedial Cortex',
    articular: false,
    mechanism: 'Fall directly onto lateral hip; extracapsular along intertrochanteric line.',
    deformingForces: 'Abductors abduct/elevate greater trochanter while shaft shortens and externally rotates.',
    clinicalPearl: 'Intact lesser trochanter & lateral wall provide inherent stability after closed reduction.',
    recommendedApproachId: 'hp-app-hardinge',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.85,
    cameraDistance: 0.46,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'it-prox',
            negativeFragmentId: 'it-shaft',
            normalizedPoint: [0.45, 0.50, 0.86],
            normal: [0.70, 0.05, 0.71],
            seed: 4.2,
          },
        ],
        fragments: [
          {
            id: 'it-prox',
            label: 'Head-Neck Segment',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(3.0, 0, -2.0, 0, 11, 0),
          },
          {
            id: 'it-shaft',
            label: 'Trochanteric-Diaphyseal Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-6.0, 4.0, 9.0, 4, 12, -18),
            deformingForce: 'Varus collapse + shortening + external rotation',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-intertroch-a2',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Intertrochanteric — AO 31-A2 (Unstable w/ Lesser Trochanter)',
    shortName: 'Intertrochanteric Comminuted',
    aoCode: 'AO 31-A2.2',
    classification: 'AO/OTA 31-A2 · Posteromedial Comminution',
    articular: false,
    mechanism: 'Higher-energy fall fracturing posteromedial calcar and avulsing lesser trochanter.',
    deformingForces: 'Iliopsoas pulls lesser trochanter anteromedially & proximally; loss of medial buttress causes severe varus.',
    clinicalPearl: 'Unstable posteromedial calcar requires careful medial cortical continuity and cephalomedullary load sharing.',
    recommendedApproachId: 'hp-app-lateral-subvastus',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.84,
    cameraDistance: 0.48,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'it2-prox',
            negativeFragmentId: 'it2-dist-all',
            normalizedPoint: [0.43, 0.50, 0.87],
            normal: [0.68, 0.05, 0.73],
            seed: 5.1,
          },
          {
            targetFragmentId: 'it2-dist-all',
            positiveFragmentId: 'it2-lt',
            negativeFragmentId: 'it2-shaft',
            normalizedPoint: [0.54, 0.55, 0.80],
            normal: [0.80, 0.18, 0.57],
            seed: 5.8,
          },
        ],
        fragments: [
          {
            id: 'it2-prox',
            label: 'Head-Neck Segment',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(3.0, 0, -3.0, 0, 14, 0),
          },
          {
            id: 'it2-lt',
            label: 'Lesser Trochanter / Calcar Fragment',
            role: 'avulsion',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(10.0, -7.0, 11.0, 12, -10, 8),
            deformingForce: 'Iliopsoas tendon pulls LT proximally, medially & anteriorly',
          },
          {
            id: 'it2-shaft',
            label: 'Femoral Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-7.0, 5.0, 13.0, 5, 15, -22),
            deformingForce: 'Adductor & hamstring shortening with external rotation',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-intertroch-a3',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Intertrochanteric — AO 31-A3 (Reverse Obliquity)',
    shortName: 'Reverse Obliquity 31-A3',
    aoCode: 'AO 31-A3.1',
    classification: 'AO/OTA 31-A3 · Lateral Wall Compromise',
    articular: false,
    mechanism: 'Oblique fracture line exiting distolaterally below vastus ridge, destroying lateral wall buttress.',
    deformingForces: 'Adductors pull femoral shaft medially; abductors pull proximal head-neck-GT block into abduction & flexion.',
    clinicalPearl: 'Contraindication to sliding hip screw alone (shaft medialization); requires intramedullary buttress.',
    recommendedApproachId: 'hp-app-lateral-subvastus',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.83,
    cameraDistance: 0.48,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'rev-prox',
            negativeFragmentId: 'rev-shaft',
            normalizedPoint: [0.46, 0.50, 0.82],
            normal: [-0.62, 0.05, 0.78],
            seed: 6.4,
          },
        ],
        fragments: [
          {
            id: 'rev-prox',
            label: 'Proximal Head-Neck-GT Block',
            role: 'displaced',
            tintHex: ART_TINT,
            defaultDisplacement: d(-4.0, -5.0, 3.0, 14, -12, -8),
            deformingForce: 'Abductors abduct + iliopsoas flexes proximal segment',
          },
          {
            id: 'rev-shaft',
            label: 'Medialized Femoral Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(12.0, 3.0, 11.0, -4, 8, -14),
            deformingForce: 'Hip adductors pull shaft medially & proximally',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-subtroch',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Subtrochanteric Femur Fracture',
    shortName: 'Subtrochanteric Femur',
    aoCode: 'AO 32-A3 (Subtroch)',
    classification: 'Seinsheimer / Russell-Taylor Subtrochanteric',
    articular: false,
    mechanism: 'High-energy trauma or atypical bisphosphonate stress within 5 cm distal to lesser trochanter.',
    deformingForces: 'Classic triad on proximal fragment: Flexed (iliopsoas), Abducted (gluteus medius/minimus), Externally rotated (short ER). Shaft adducted & shortened.',
    clinicalPearl: 'Avoid varus malreduction! Start entry point slightly medial to trochanteric tip and neutralize flexion.',
    recommendedApproachId: 'hp-app-lateral-subvastus',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.76,
    cameraDistance: 0.50,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'sub-prox',
            negativeFragmentId: 'sub-shaft',
            normalizedPoint: [0.45, 0.50, 0.74],
            normal: [0.16, 0.08, 0.98],
            seed: 7.3,
          },
        ],
        fragments: [
          {
            id: 'sub-prox',
            label: 'Proximal Segment (Flexed/Abducted/ER)',
            role: 'displaced',
            tintHex: ART_TINT,
            defaultDisplacement: d(-5.0, -8.0, 3.0, 18, -14, -12),
            deformingForce: 'Iliopsoas (flexion), Gluteals (abduction), Piriformis/ER (external rotation)',
          },
          {
            id: 'sub-shaft',
            label: 'Adducted Femoral Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(10.0, 4.0, 12.0, -5, 10, 8),
            deformingForce: 'Adductor magnus/longus pull shaft medially & proximally',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-femoral-shaft-wedge',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Femoral Diaphysis — AO 32-B2 (Butterfly Wedge)',
    shortName: 'Femoral Shaft Butterfly',
    aoCode: 'AO 32-B2',
    classification: 'Winquist-Hansen Type II · Bending Wedge',
    articular: false,
    mechanism: 'Direct high-energy lateral bending impact (MVA / dashboard injury).',
    deformingForces: 'Quadriceps and hamstrings create significant axial shortening; adductors pull distal shaft into varus.',
    clinicalPearl: 'Restore length, alignment, and rotation (check lesser trochanter profile vs contralateral side).',
    recommendedApproachId: 'hp-app-lateral-subvastus',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.52,
    cameraDistance: 0.58,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'fs-prox',
            negativeFragmentId: 'fs-lower',
            normalizedPoint: [0.50, 0.50, 0.55],
            normal: [-0.46, 0.05, 0.89],
            seed: 8.1,
          },
          {
            targetFragmentId: 'fs-lower',
            positiveFragmentId: 'fs-wedge',
            negativeFragmentId: 'fs-dist',
            normalizedPoint: [0.52, 0.50, 0.45],
            normal: [0.52, 0.05, 0.85],
            seed: 8.7,
          },
        ],
        fragments: [
          {
            id: 'fs-prox',
            label: 'Proximal Femoral Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(-2.0, -3.0, 0, 6, -4, 0),
          },
          {
            id: 'fs-wedge',
            label: 'Medial Butterfly Wedge',
            role: 'wedge',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(11.0, 6.0, 2.0, 12, -16, 10),
            deformingForce: 'Soft-tissue stripping displaces butterfly wedge medially/posteriorly',
          },
          {
            id: 'fs-dist',
            label: 'Distal Femoral Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(7.0, 5.0, 15.0, -6, 11, -12),
            deformingForce: 'Hamstrings & quadriceps shorten shaft; adductors cause varus',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-acetabulum-postwall',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Acetabulum — Posterior Wall Fracture',
    shortName: 'Acetabular Posterior Wall',
    aoCode: 'AO 62-A1',
    classification: 'Letournel-Judet Elementary Posterior Wall',
    articular: true,
    mechanism: 'Dashboard axial impact on flexed knee driving femoral head posteriorly against acetabular rim.',
    deformingForces: 'Posterior femoral head shear displaces posterosuperior articular wall fragment posteriorly.',
    clinicalPearl: 'Sciatic nerve runs directly over the posterior column/short external rotators—protect via Kocher-Langenbeck exposure with knee flexed.',
    recommendedApproachId: 'hp-app-posterior',
    focusBoneId: 'Hip bone',
    focusHeightRatio: 0.42,
    cameraDistance: 0.44,
    views: POSTERIOR_VIEWS,
    bonePlans: [
      {
        boneId: 'Hip bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'acet-pwall',
            negativeFragmentId: 'acet-pelvis',
            normalizedPoint: [0.46, 0.64, 0.42],
            normal: [-0.36, 0.88, -0.30],
            seed: 9.2,
          },
        ],
        fragments: [
          {
            id: 'acet-pelvis',
            label: 'Intact Innominate / Anterior Column',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'acet-pwall',
            label: 'Posterior Wall Articular Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-6.0, 11.0, 5.0, -10, 12, -8),
            deformingForce: 'Posterior-superior femoral head subluxation shear',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hip-pelvis-transverse',
    regionId: 'hip',
    packKey: 'hip',
    name: 'Acetabulum — Transverse Two-Column Split',
    shortName: 'Transverse Acetabulum',
    aoCode: 'AO 62-B1',
    classification: 'Letournel-Judet Transverse (Juxtatectal)',
    articular: true,
    mechanism: 'Lateral compression onto greater trochanter dividing innominate bone through acetabular roof into upper iliac and lower ischiopubic segments.',
    deformingForces: 'Ischiopubic segment rotates medially/inward around pubic symphysis hinge.',
    clinicalPearl: 'Evaluate roof-arc angles; anatomic congruity of weight-bearing dome (< 2 mm step) predicts joint survival.',
    recommendedApproachId: 'hp-app-ilioinguinal',
    focusBoneId: 'Hip bone',
    focusHeightRatio: 0.46,
    cameraDistance: 0.48,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Hip bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'pelv-iliac',
            negativeFragmentId: 'pelv-ischiopubic',
            normalizedPoint: [0.50, 0.50, 0.44],
            normal: [0.08, 0.14, 0.98],
            seed: 10.4,
          },
        ],
        fragments: [
          {
            id: 'pelv-iliac',
            label: 'Superior Iliac Segment (SI-Anchored)',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'pelv-ischiopubic',
            label: 'Inferior Ischiopubic Segment',
            role: 'articular',
            tintHex: DIST_TINT,
            defaultDisplacement: d(8.0, 4.0, -5.0, 8, -11, 7),
            deformingForce: 'Medial rotation & inward displacement of inferior acetabular hemisphere',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. KNEE (9 patterns)
  // =========================================================================
  {
    id: 'fx-knee-df-supracondylar',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Distal Femur — AO 33-A2 (Supracondylar)',
    shortName: 'Supracondylar Femur',
    aoCode: 'AO 33-A2',
    classification: 'AO/OTA 33-A · Extra-Articular Supracondylar',
    articular: false,
    mechanism: 'Axial load with varus/valgus bending (high energy in young, low-energy fall in elderly).',
    deformingForces: 'Gastrocnemius heads flex the distal articular block posteriorly (recurvatum/apex-posterior deformity) while quadriceps/hamstrings shorten the femur.',
    clinicalPearl: 'Place a radiolucent bump beneath the distal femur to relax the gastrocnemius and restore sagittal alignment.',
    recommendedApproachId: 'kn-app-lateral-parapatellar',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.14,
    cameraDistance: 0.44,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'df-shaft',
            negativeFragmentId: 'df-condyles',
            normalizedPoint: [0.50, 0.50, 0.18],
            normal: [0.12, 0.08, 0.99],
            seed: 11.1,
          },
        ],
        fragments: [
          {
            id: 'df-shaft',
            label: 'Femoral Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'df-condyles',
            label: 'Distal Condylar Block',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(4.0, 7.0, 9.0, -22, 8, -4),
            deformingForce: 'Gastrocnemius flexes distal condyles posteriorly + quadriceps shortening',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-df-intercondylar',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Distal Femur — AO 33-C2 (Intercondylar T/Y)',
    shortName: 'Intercondylar Femur 33-C',
    aoCode: 'AO 33-C2',
    classification: 'AO/OTA 33-C · Complete Articular Intercondylar',
    articular: true,
    mechanism: 'High-energy axial impact driving patella/tibia like a wedge between femoral condyles.',
    deformingForces: 'Medial and lateral condyles splay apart in the coronal plane and flex posteriorly via gastrocnemius heads.',
    clinicalPearl: 'Reconstruct the articular condylar block anatomically first, then bridge-plate to the femoral shaft.',
    recommendedApproachId: 'kn-app-lateral-parapatellar',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.12,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'df3-shaft',
            negativeFragmentId: 'df3-dist-all',
            normalizedPoint: [0.50, 0.50, 0.17],
            normal: [0.06, 0.04, 0.99],
            seed: 12.2,
          },
          {
            targetFragmentId: 'df3-dist-all',
            positiveFragmentId: 'df3-med',
            negativeFragmentId: 'df3-lat',
            normalizedPoint: [0.50, 0.50, 0.08],
            normal: [0.99, 0.05, 0.08],
            seed: 12.9,
          },
        ],
        fragments: [
          {
            id: 'df3-shaft',
            label: 'Femoral Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'df3-med',
            label: 'Medial Femoral Condyle',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(6.0, 6.0, 5.0, -16, -9, 6),
            deformingForce: 'Medial gastrocnemius flexion + coronal splay',
          },
          {
            id: 'df3-lat',
            label: 'Lateral Femoral Condyle',
            role: 'articular',
            tintHex: THIRD_TINT,
            defaultDisplacement: d(-6.5, 7.5, 6.0, -19, 10, -5),
            deformingForce: 'Lateral gastrocnemius flexion + valgus splay',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-df-hoffa',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Distal Femur — Hoffa Coronal Condyle Shear',
    shortName: 'Hoffa Coronal Shear',
    aoCode: 'AO 33-B3.2',
    classification: 'Letenneur Type I · Lateral Posterior Condyle Shear',
    articular: true,
    mechanism: 'Axial shear on a knee flexed > 90° (motorcycle/dashboard trauma).',
    deformingForces: 'Lateral gastrocnemius & axial shear displace posterior lateral condyle proximally and posteriorly.',
    clinicalPearl: 'Often missed on AP radiographs—inspect lateral view carefully; requires AP or PA lag screws countersunk below cartilage.',
    recommendedApproachId: 'kn-app-lateral-parapatellar',
    focusBoneId: 'Femur',
    focusHeightRatio: 0.09,
    cameraDistance: 0.38,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Femur',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'hoffa-post',
            negativeFragmentId: 'hoffa-main',
            normalizedPoint: [0.28, 0.62, 0.08],
            normal: [-0.28, 0.94, -0.18],
            seed: 13.4,
          },
        ],
        fragments: [
          {
            id: 'hoffa-main',
            label: 'Intact Femur & Medial Condyle',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'hoffa-post',
            label: 'Posterior Lateral Hoffa Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-3.0, 8.0, 9.0, -14, 5, -4),
            deformingForce: 'Proximal-posterior shear migration along coronal plane',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-patella-transverse',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Patella — Displaced Transverse Fracture',
    shortName: 'Patella Transverse',
    aoCode: 'AO 34-C1',
    classification: 'AO/OTA 34-C1 · Complete Articular Transverse',
    articular: true,
    mechanism: 'Eccentric quadriceps contraction with knee flexed or direct anterior blow.',
    deformingForces: 'Quadriceps tendon pulls superior pole proximally, creating an extensor mechanism gap and articular step-off.',
    clinicalPearl: 'Palpate medial/lateral retinacular tear; tension-band wiring or plating converts tensile quad pull into compression.',
    recommendedApproachId: 'kn-app-medial-parapatellar',
    focusBoneId: 'Patella',
    focusHeightRatio: 0.50,
    cameraDistance: 0.30,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Patella',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'pat-sup',
            negativeFragmentId: 'pat-inf',
            normalizedPoint: [0.50, 0.50, 0.50],
            normal: [0.04, 0.05, 0.99],
            seed: 14.1,
          },
        ],
        fragments: [
          {
            id: 'pat-inf',
            label: 'Inferior Patellar Pole',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(0, -1.0, -2.0, -6, 0, 0),
          },
          {
            id: 'pat-sup',
            label: 'Superior Patellar Pole',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(0, -3.5, 11.5, 14, 0, 0),
            deformingForce: 'Quadriceps tendon pulls superior fragment proximally',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-patella-stellate',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Patella — Comminuted Stellate Fracture',
    shortName: 'Patella Stellate',
    aoCode: 'AO 34-C3',
    classification: 'AO/OTA 34-C3 · Multifragmentary Stellate',
    articular: true,
    mechanism: 'Direct high-energy anterior dashboard impact onto patella.',
    deformingForces: 'Radiating fragmentation with central articular displacement; preserve patellar bone stock whenever possible.',
    clinicalPearl: 'Avoid patellectomy unless non-reconstructible; low-profile multi-axial locking mesh/plates aid comminuted fixation.',
    recommendedApproachId: 'kn-app-medial-parapatellar',
    focusBoneId: 'Patella',
    focusHeightRatio: 0.50,
    cameraDistance: 0.30,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Patella',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'pats-sup',
            negativeFragmentId: 'pats-inf-all',
            normalizedPoint: [0.50, 0.50, 0.54],
            normal: [0.08, 0.04, 0.99],
            seed: 15.1,
          },
          {
            targetFragmentId: 'pats-inf-all',
            positiveFragmentId: 'pats-med',
            negativeFragmentId: 'pats-lat',
            normalizedPoint: [0.50, 0.50, 0.30],
            normal: [0.99, 0.06, -0.08],
            seed: 15.8,
          },
        ],
        fragments: [
          {
            id: 'pats-sup',
            label: 'Superior Pole Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(0, -3.0, 9.0, 11, 0, 0),
            deformingForce: 'Quadriceps proximal traction',
          },
          {
            id: 'pats-med',
            label: 'Inferomedial Fragment',
            role: 'articular',
            tintHex: DIST_TINT,
            defaultDisplacement: d(3.5, -2.5, -3.0, -7, -8, 4),
          },
          {
            id: 'pats-lat',
            label: 'Inferolateral Fragment',
            role: 'articular',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(-4.0, -2.0, -3.5, -9, 9, -5),
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-tp-schatzker1',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Tibial Plateau — Schatzker I (Lateral Split)',
    shortName: 'Tibial Plateau Schatzker I',
    aoCode: 'AO 41-B1.1',
    classification: 'Schatzker I · Pure Lateral Condyle Split',
    articular: true,
    mechanism: 'Valgus + axial loading in younger patients with dense subchondral bone.',
    deformingForces: 'Lateral femoral condyle drives lateral tibial plateau wedge laterally and distally.',
    clinicalPearl: 'Check for lateral meniscus incarceration inside the split site before percutaneous lag screw fixation.',
    recommendedApproachId: 'kn-app-anterolateral-tibia',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.90,
    cameraDistance: 0.40,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'tp1-lat',
            negativeFragmentId: 'tp1-main',
            normalizedPoint: [0.35, 0.50, 0.89],
            normal: [-0.88, 0.06, 0.47],
            seed: 16.1,
          },
        ],
        fragments: [
          {
            id: 'tp1-main',
            label: 'Medial Plateau & Tibial Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'tp1-lat',
            label: 'Lateral Plateau Split Wedge',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-8.0, 1.5, -7.0, 3, -11, -4),
            deformingForce: 'Valgus impaction from lateral femoral condyle',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-tp-schatzker2',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Tibial Plateau — Schatzker II (Lateral Split-Depression)',
    shortName: 'Tibial Plateau Schatzker II',
    aoCode: 'AO 41-B3.1',
    classification: 'Schatzker II · Lateral Split + Articular Depression',
    articular: true,
    mechanism: 'Most common tibial plateau fracture; valgus + axial load in osteopenic subchondral bone.',
    deformingForces: 'Lateral cortical rim splits outward while central articular fragment depresses into metaphysis.',
    clinicalPearl: 'Elevate depressed articular fragment via metaphyseal window, bone-graft void, and apply lateral raft locking plate.',
    recommendedApproachId: 'kn-app-anterolateral-tibia',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.90,
    cameraDistance: 0.40,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'tp2-lat-block',
            negativeFragmentId: 'tp2-main',
            normalizedPoint: [0.39, 0.50, 0.88],
            normal: [-0.84, 0.04, 0.54],
            seed: 17.2,
          },
          {
            targetFragmentId: 'tp2-lat-block',
            positiveFragmentId: 'tp2-depressed',
            negativeFragmentId: 'tp2-rim',
            normalizedPoint: [0.27, 0.50, 0.93],
            normal: [0.78, 0.08, 0.62],
            seed: 17.8,
          },
        ],
        fragments: [
          {
            id: 'tp2-main',
            label: 'Intact Medial Plateau & Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'tp2-rim',
            label: 'Lateral Cortical Wall',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-7.5, 1.5, -5.0, 2, -10, -4),
            deformingForce: 'Lateral widening of tibial plateau',
          },
          {
            id: 'tp2-depressed',
            label: 'Depressed Central Articular Surface',
            role: 'articular',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(-3.5, 1.0, -11.5, 4, -6, 0),
            deformingForce: 'Subchondral impaction into lateral metaphysis',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-tp-schatzker4',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Tibial Plateau — Schatzker IV (Medial Condyle)',
    shortName: 'Tibial Plateau Schatzker IV',
    aoCode: 'AO 41-B1.2',
    classification: 'Schatzker IV · High-Energy Medial Condyle Shear',
    articular: true,
    mechanism: 'High-energy varus + axial load (fracture-dislocation equivalent).',
    deformingForces: 'Medial femoral condyle shears medial plateau into varus and posteromedial displacement.',
    clinicalPearl: 'High risk of popliteal artery and common peroneal nerve injury; check ABI and apply posteromedial antiglide buttress plate.',
    recommendedApproachId: 'kn-app-posteromedial-tibia',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.89,
    cameraDistance: 0.42,
    views: MEDIAL_OBLIQUE_VIEWS,
    bonePlans: [
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'tp4-med',
            negativeFragmentId: 'tp4-main',
            normalizedPoint: [0.60, 0.50, 0.87],
            normal: [0.85, 0.14, 0.51],
            seed: 18.3,
          },
        ],
        fragments: [
          {
            id: 'tp4-main',
            label: 'Lateral Plateau & Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'tp4-med',
            label: 'Posteromedial Condyle Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(8.0, 5.0, -9.0, -6, 13, 5),
            deformingForce: 'Varus & posteromedial shear instability',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-knee-tp-schatzker6',
    regionId: 'knee',
    packKey: 'knee',
    name: 'Tibial Plateau — Schatzker VI (Bicondylar + Shaft Dissociation)',
    shortName: 'Tibial Plateau Schatzker VI',
    aoCode: 'AO 41-C3',
    classification: 'Schatzker VI · Metaphyseal-Diaphyseal Dissociation',
    articular: true,
    mechanism: 'High-energy axial crush (MVA / fall from height) splitting both condyles off the tibial shaft.',
    deformingForces: 'Bicondylar widening, varus collapse, and severe soft-tissue envelope swelling.',
    clinicalPearl: 'Stage with spanning external fixation until soft-tissue wrinkle sign returns; monitor strictly for compartment syndrome.',
    recommendedApproachId: 'kn-app-anterolateral-tibia',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.86,
    cameraDistance: 0.44,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'tp6-prox',
            negativeFragmentId: 'tp6-shaft',
            normalizedPoint: [0.50, 0.50, 0.78],
            normal: [0.06, 0.08, 0.99],
            seed: 19.1,
          },
          {
            targetFragmentId: 'tp6-prox',
            positiveFragmentId: 'tp6-med',
            negativeFragmentId: 'tp6-lat',
            normalizedPoint: [0.50, 0.50, 0.90],
            normal: [0.99, 0.06, -0.05],
            seed: 19.7,
          },
        ],
        fragments: [
          {
            id: 'tp6-shaft',
            label: 'Tibial Diaphysis',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'tp6-med',
            label: 'Medial Plateau Condyle',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(6.5, 4.0, -7.0, -5, 11, 5),
            deformingForce: 'Medial varus subsidence',
          },
          {
            id: 'tp6-lat',
            label: 'Lateral Plateau Condyle',
            role: 'articular',
            tintHex: THIRD_TINT,
            defaultDisplacement: d(-7.0, 2.5, -8.5, 4, -12, -4),
            deformingForce: 'Lateral plateau widening & depression',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. ANKLE & DISTAL TIBIA (8 patterns — foundation for Phase 6 Distal Tibia Prototype)
  // =========================================================================
  {
    id: 'fx-ankle-pilon-43a',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Distal Tibia — AO 43-A2 (Extra-Articular Metaphyseal + Fibula)',
    shortName: 'Distal Tibia 43-A',
    aoCode: 'AO 43-A2',
    classification: 'AO/OTA 43-A · Extra-Articular Distal Tibia',
    articular: false,
    mechanism: 'Low-to-moderate energy torsion or bending load above the tibial plafond.',
    deformingForces: 'Achilles & anterior tibial tendons produce recurvatum/valgus angulation and shortening.',
    clinicalPearl: 'Intact plafond allows either distal tibia locking plate (MIPO) or multiplanar interlocked intramedullary nail.',
    recommendedApproachId: 'an-app-anteromedial',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.16,
    cameraDistance: 0.38,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'p43a-shaft',
            negativeFragmentId: 'p43a-dist',
            normalizedPoint: [0.50, 0.50, 0.19],
            normal: [0.22, -0.14, 0.96],
            seed: 20.1,
          },
        ],
        fragments: [
          {
            id: 'p43a-shaft',
            label: 'Tibial Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'p43a-dist',
            label: 'Distal Tibia Plafond Block',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-6.5, 4.0, 6.5, -10, -12, -8),
            deformingForce: 'Valgus angulation + shortening across metaphysis',
          },
        ],
      },
      {
        boneId: 'Fibula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'p43a-fib-prox',
            negativeFragmentId: 'p43a-fib-dist',
            normalizedPoint: [0.50, 0.50, 0.22],
            normal: [0.18, 0.12, 0.98],
            seed: 20.6,
          },
        ],
        fragments: [
          {
            id: 'p43a-fib-prox',
            label: 'Proximal Fibula',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'p43a-fib-dist',
            label: 'Distal Fibula',
            role: 'displaced',
            tintHex: THIRD_TINT,
            defaultDisplacement: d(-5.0, 3.0, 5.5, -8, -10, -5),
          },
        ],
      },
    ],
  },
  {
    id: 'fx-ankle-pilon-43c3',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Distal Tibia Pilon — AO 43-C3 (Complete Articular Plafond)',
    shortName: 'Distal Tibia Pilon 43-C3',
    aoCode: 'AO 43-C3',
    classification: 'Rüedi-Allgöwer Type III · Complete Articular Pilon',
    articular: true,
    mechanism: 'High-energy axial crush driving talus vertically into tibial plafond (fall from height / MVA).',
    deformingForces: 'Explosion of plafond into 3 classic articular columns: Medial Malleolus, Anterolateral Tillaux-Chaput, and Posterior Volkmann fragments + associated distal fibula break.',
    clinicalPearl: 'Respect the tenuous distal tibia soft-tissue envelope (Span–Scan–Plan): restore fibular length, reconstruct articular columns anatomically, then bridge metaphysis.',
    recommendedApproachId: 'an-app-anterolateral-pilon',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.13,
    cameraDistance: 0.36,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'pil-shaft',
            negativeFragmentId: 'pil-plafond',
            normalizedPoint: [0.50, 0.50, 0.19],
            normal: [0.06, -0.08, 0.99],
            seed: 21.1,
          },
          {
            targetFragmentId: 'pil-plafond',
            positiveFragmentId: 'pil-medial',
            negativeFragmentId: 'pil-lat-half',
            normalizedPoint: [0.54, 0.50, 0.09],
            normal: [0.98, 0.06, -0.14],
            seed: 21.5,
          },
          {
            targetFragmentId: 'pil-lat-half',
            positiveFragmentId: 'pil-volkmann',
            negativeFragmentId: 'pil-chaput',
            normalizedPoint: [0.36, 0.56, 0.09],
            normal: [0.08, 0.98, -0.16],
            seed: 21.9,
          },
        ],
        fragments: [
          {
            id: 'pil-shaft',
            label: 'Tibial Diaphysis',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'pil-medial',
            label: 'Medial Malleolus / Medial Column',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(6.5, -2.0, 5.5, 5, 11, 6),
            deformingForce: 'Medial splay & proximal impaction',
          },
          {
            id: 'pil-chaput',
            label: 'Anterolateral Chaput Fragment',
            role: 'articular',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-6.5, -5.0, 6.0, -9, -11, -7),
            deformingForce: 'AITFL tether with anterolateral splay',
          },
          {
            id: 'pil-volkmann',
            label: 'Posterior Volkmann Fragment',
            role: 'articular',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(-2.0, 7.5, 7.5, 12, -5, 4),
            deformingForce: 'PITFL tether & posterior-superior talar impaction',
          },
        ],
      },
      {
        boneId: 'Fibula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'pil-fib-prox',
            negativeFragmentId: 'pil-fib-dist',
            normalizedPoint: [0.50, 0.50, 0.21],
            normal: [0.15, -0.25, 0.95],
            seed: 22.2,
          },
        ],
        fragments: [
          {
            id: 'pil-fib-prox',
            label: 'Proximal Fibula',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'pil-fib-dist',
            label: 'Distal Fibula Fragment',
            role: 'displaced',
            tintHex: THIRD_TINT,
            defaultDisplacement: d(-5.5, 3.0, 6.0, -7, -11, -6),
          },
        ],
      },
    ],
  },
  {
    id: 'fx-ankle-weber-a',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Ankle — Weber A (Infrasyndesmotic Lateral Malleolus)',
    shortName: 'Ankle Weber A',
    aoCode: 'AO 44-A1',
    classification: 'Danis-Weber A · Lauge-Hansen Supination-Adduction',
    articular: true,
    mechanism: 'Inversion / adduction of supinated foot avulsing lateral malleolus below tibial plafond.',
    deformingForces: 'ATFL & CFL pull distal fibular tip inferiorly and slightly medially; syndesmosis stays intact.',
    clinicalPearl: 'Stable when isolated and undisplaced; always check medial tibial plafond for vertical shear impaction.',
    recommendedApproachId: 'an-app-lateral-fibula',
    focusBoneId: 'Fibula',
    focusHeightRatio: 0.08,
    cameraDistance: 0.32,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Fibula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'wa-prox',
            negativeFragmentId: 'wa-dist',
            normalizedPoint: [0.50, 0.50, 0.08],
            normal: [0.06, 0.04, 0.99],
            seed: 23.1,
          },
        ],
        fragments: [
          {
            id: 'wa-prox',
            label: 'Intact Fibula',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'wa-dist',
            label: 'Infrasyndesmotic Lateral Malleolus Tip',
            role: 'avulsion',
            tintHex: ART_TINT,
            defaultDisplacement: d(-3.0, 2.0, -5.5, 5, 11, -4),
            deformingForce: 'Lateral collateral ligament inversion avulsion',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-ankle-weber-b',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Ankle — Weber B (Transsyndesmotic Oblique Fibula)',
    shortName: 'Ankle Weber B',
    aoCode: 'AO 44-B1',
    classification: 'Danis-Weber B · Supination-External Rotation (SER)',
    articular: true,
    mechanism: 'Most common ankle fracture; external rotation of supinated foot creates oblique fibular break at syndesmosis level (anteroinferior to posterosuperior).',
    deformingForces: 'Lateral malleolus externally rotates, shortens, and translates posteriorly.',
    clinicalPearl: 'Assess medial clear space on gravity-stress mortise view (> 4 mm indicates deltoid tear / unstable SER-IV equivalent).',
    recommendedApproachId: 'an-app-lateral-fibula',
    focusBoneId: 'Fibula',
    focusHeightRatio: 0.14,
    cameraDistance: 0.34,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Fibula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'wb-prox',
            negativeFragmentId: 'wb-dist',
            normalizedPoint: [0.50, 0.50, 0.14],
            normal: [0.08, -0.52, 0.85],
            seed: 24.1,
          },
        ],
        fragments: [
          {
            id: 'wb-prox',
            label: 'Proximal Fibular Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'wb-dist',
            label: 'Lateral Malleolus (SER Oblique)',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-4.5, 5.5, 4.5, -7, -8, -14),
            deformingForce: 'External rotation, posterior shift & slight shortening',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-ankle-weber-c',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Ankle — Weber C (Suprasyndesmotic + Syndesmosis)',
    shortName: 'Ankle Weber C',
    aoCode: 'AO 44-C1',
    classification: 'Danis-Weber C · Pronation-External Rotation (PER)',
    articular: true,
    mechanism: 'External rotation of pronated foot tearing medial structures, syndesmosis, interosseous membrane, and fracturing fibula above syndesmosis.',
    deformingForces: 'Lateral & external-rotation widening of ankle mortise with syndesmotic diastasis.',
    clinicalPearl: 'Must restore fibular length/rotation AND stabilize the tibiofibular syndesmosis (check incisura fibularis congruity).',
    recommendedApproachId: 'an-app-lateral-fibula',
    focusBoneId: 'Fibula',
    focusHeightRatio: 0.28,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Fibula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'wc-prox',
            negativeFragmentId: 'wc-dist',
            normalizedPoint: [0.50, 0.50, 0.30],
            normal: [0.16, 0.36, 0.92],
            seed: 25.1,
          },
        ],
        fragments: [
          {
            id: 'wc-prox',
            label: 'Proximal Fibula',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'wc-dist',
            label: 'Suprasyndesmotic Distal Fibula',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-6.5, 4.0, 5.0, -5, -10, -15),
            deformingForce: 'Syndesmotic diastasis & lateral mortise shift',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-ankle-bimalleolar',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Ankle — Bimalleolar Fracture',
    shortName: 'Bimalleolar Ankle',
    aoCode: 'AO 44-B2',
    classification: 'SER-IV · Medial & Lateral Malleoli',
    articular: true,
    mechanism: 'External rotation injury fracturing lateral malleolus at syndesmosis and avulsing medial malleolus via deltoid ligament.',
    deformingForces: 'Complete loss of medial and lateral mortise buttress allows lateral talar shift.',
    clinicalPearl: '1 mm of lateral talar shift reduces tibiotalar contact area by ~42%; anatomical mortise restoration is essential.',
    recommendedApproachId: 'an-app-lateral-fibula',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.08,
    cameraDistance: 0.34,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Fibula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'bim-fib-prox',
            negativeFragmentId: 'bim-lat-mal',
            normalizedPoint: [0.50, 0.50, 0.14],
            normal: [0.06, -0.50, 0.86],
            seed: 26.1,
          },
        ],
        fragments: [
          {
            id: 'bim-fib-prox',
            label: 'Proximal Fibula',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'bim-lat-mal',
            label: 'Lateral Malleolus',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-5.0, 5.0, 4.5, -6, -9, -12),
          },
        ],
      },
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'bim-med-mal',
            negativeFragmentId: 'bim-tib-main',
            normalizedPoint: [0.72, 0.48, 0.08],
            normal: [0.78, 0.04, -0.62],
            seed: 26.7,
          },
        ],
        fragments: [
          {
            id: 'bim-tib-main',
            label: 'Tibia & Plafond',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'bim-med-mal',
            label: 'Medial Malleolus',
            role: 'avulsion',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-4.5, 2.5, -5.0, 4, -10, -5),
            deformingForce: 'Deltoid ligament pulls medial malleolus distally & laterally with talus',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-ankle-trimalleolar',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Ankle — Trimalleolar Fracture (w/ Posterior Malleolus)',
    shortName: 'Trimalleolar Ankle',
    aoCode: 'AO 44-B3',
    classification: 'SER-IV Trimalleolar · Lateral + Medial + Volkmann',
    articular: true,
    mechanism: 'Supination-external rotation tearing PITFL to avulse posterolateral tibial rim alongside medial & lateral malleoli.',
    deformingForces: 'Posterior malleolar incompetence allows posterior talar subluxation and syndesmotic instability.',
    clinicalPearl: 'Fixing the posterior malleolus via posterolateral approach restores PITFL tension and incisura anatomy.',
    recommendedApproachId: 'an-app-posterolateral',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.09,
    cameraDistance: 0.34,
    views: POSTERIOR_VIEWS,
    bonePlans: [
      {
        boneId: 'Fibula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'tri-fib-prox',
            negativeFragmentId: 'tri-lat-mal',
            normalizedPoint: [0.50, 0.50, 0.14],
            normal: [0.06, -0.50, 0.86],
            seed: 27.1,
          },
        ],
        fragments: [
          {
            id: 'tri-fib-prox',
            label: 'Proximal Fibula',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'tri-lat-mal',
            label: 'Lateral Malleolus',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-5.0, 5.5, 4.5, -6, -9, -13),
          },
        ],
      },
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'tri-med-mal',
            negativeFragmentId: 'tri-tib-rem',
            normalizedPoint: [0.74, 0.48, 0.08],
            normal: [0.80, 0.04, -0.60],
            seed: 27.4,
          },
          {
            targetFragmentId: 'tri-tib-rem',
            positiveFragmentId: 'tri-post-mal',
            negativeFragmentId: 'tri-tib-main',
            normalizedPoint: [0.46, 0.66, 0.11],
            normal: [-0.14, 0.86, -0.49],
            seed: 27.9,
          },
        ],
        fragments: [
          {
            id: 'tri-tib-main',
            label: 'Tibia & Anterior Plafond',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'tri-med-mal',
            label: 'Medial Malleolus',
            role: 'avulsion',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-4.0, 2.5, -4.5, 3, -9, -4),
          },
          {
            id: 'tri-post-mal',
            label: 'Posterior Malleolus (Volkmann)',
            role: 'articular',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(-2.0, 6.5, 7.0, 10, -4, 3),
            deformingForce: 'Posterior-superior migration with PITFL & talar subluxation',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-ankle-tibial-shaft-spiral',
    regionId: 'ankle',
    packKey: 'ankle',
    name: 'Tibial Shaft — AO 42-A1 (Distal-Third Spiral)',
    shortName: 'Tibial Shaft Spiral',
    aoCode: 'AO 42-A1',
    classification: 'AO/OTA 42-A1 · Low-Energy Torsional Spiral',
    articular: false,
    mechanism: 'Rotational twisting injury with planted foot (skiing / soccer).',
    deformingForces: 'Torsional displacement with external rotation & slight shortening; check carefully for occult posterior malleolus extension.',
    clinicalPearl: 'Distal-third spiral tibia fractures carry a ~40% incidence of associated nondisplaced posterior malleolus fracture—check CT!',
    recommendedApproachId: 'an-app-anteromedial',
    focusBoneId: 'Tibia',
    focusHeightRatio: 0.34,
    cameraDistance: 0.46,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Tibia',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ts-prox',
            negativeFragmentId: 'ts-dist',
            normalizedPoint: [0.50, 0.50, 0.34],
            normal: [0.22, -0.32, 0.92],
            spiralPitchMeters: 0.022,
            seed: 28.2,
          },
        ],
        fragments: [
          {
            id: 'ts-prox',
            label: 'Proximal Tibial Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'ts-dist',
            label: 'Distal Spiral Segment',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-5.5, 3.0, 8.0, -5, -7, -14),
            deformingForce: 'External rotation & axial shortening along spiral cortex',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. FOOT (5 patterns — rendered on authentic ankle/foot pack)
  // =========================================================================
  {
    id: 'fx-foot-calcaneus-sanders2',
    regionId: 'foot',
    packKey: 'ankle',
    name: 'Calcaneus — Sanders II (Joint-Depression)',
    shortName: 'Calcaneus Joint-Depression',
    aoCode: 'AO 82-C2',
    classification: 'Sanders Type II · Intra-Articular Posterior Facet',
    articular: true,
    mechanism: 'Axial fall from height onto heel driving lateral process of talus into Gissane angle.',
    deformingForces: 'Loss of Böhler angle, lateral wall blowout, varus heel malalignment, and heel widening/shortening.',
    clinicalPearl: 'Sustentaculum tali ("constant fragment") remains tethered to talus via interosseous ligaments; reduce lateral posterior facet back to it.',
    recommendedApproachId: 'ft-app-sinus-tarsi',
    focusBoneId: 'Calcaneus',
    focusHeightRatio: 0.50,
    cameraDistance: 0.28,
    views: FOOT_VIEWS,
    bonePlans: [
      {
        boneId: 'Calcaneus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'calc-sust',
            negativeFragmentId: 'calc-lat-all',
            normalizedPoint: [0.56, 0.48, 0.55],
            normal: [0.92, -0.22, 0.32],
            seed: 29.1,
          },
          {
            targetFragmentId: 'calc-lat-all',
            positiveFragmentId: 'calc-tub',
            negativeFragmentId: 'calc-ant',
            normalizedPoint: [0.40, 0.54, 0.52],
            normal: [0.06, 0.88, -0.47],
            seed: 29.7,
          },
        ],
        fragments: [
          {
            id: 'calc-sust',
            label: 'Sustentaculum Tali ("Constant Fragment")',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'calc-ant',
            label: 'Anterior Process & Depressed Facet',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-4.5, -1.5, -5.5, 11, -6, 0),
            deformingForce: 'Posterior facet depression & flattening of Böhler angle',
          },
          {
            id: 'calc-tub',
            label: 'Calcaneal Tuberosity (Varus/Shortened)',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-5.0, -4.0, 5.0, -9, 12, -4),
            deformingForce: 'Achilles tendon elevates tuberosity into varus & lateral blowout',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-foot-calcaneus-tongue',
    regionId: 'foot',
    packKey: 'ankle',
    name: 'Calcaneus — Essex-Lopresti Tongue-Type',
    shortName: 'Calcaneus Tongue-Type',
    aoCode: 'AO 82-C1',
    classification: 'Essex-Lopresti Tongue-Type (Skin Emergency)',
    articular: true,
    mechanism: 'Axial fall splitting posterior facet horizontally out through the posterior tuberosity.',
    deformingForces: 'Achilles tendon tilts superior tongue fragment upward like a seesaw, tenting posterior heel skin.',
    clinicalPearl: 'URGENT reduction required if posterior heel skin is blanched/tented to prevent full-thickness skin necrosis!',
    recommendedApproachId: 'ft-app-extensile-lateral',
    focusBoneId: 'Calcaneus',
    focusHeightRatio: 0.55,
    cameraDistance: 0.28,
    views: FOOT_VIEWS,
    bonePlans: [
      {
        boneId: 'Calcaneus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ct-tongue',
            negativeFragmentId: 'ct-body',
            normalizedPoint: [0.50, 0.56, 0.56],
            normal: [0.04, 0.28, 0.96],
            seed: 30.2,
          },
        ],
        fragments: [
          {
            id: 'ct-body',
            label: 'Inferior Calcaneal Body',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'ct-tongue',
            label: 'Posterior Superior Tongue Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-2.0, 4.5, 5.5, 18, -4, 0),
            deformingForce: 'Achilles pull rotates posterior tongue superiorly toward heel skin',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-foot-talus-hawkins2',
    regionId: 'foot',
    packKey: 'ankle',
    name: 'Talus — Hawkins Type II (Talar Neck)',
    shortName: 'Talar Neck Hawkins II',
    aoCode: 'AO 81-B2',
    classification: 'Hawkins II · Displaced Neck + Subtalar Subluxation',
    articular: true,
    mechanism: 'Forced ankle dorsiflexion driving talar neck against anterior tibial plafond.',
    deformingForces: 'Varus malalignment & medial neck comminution; subtalar joint subluxes while tibiotalar stays reduced.',
    clinicalPearl: 'Retrograde blood supply (artery of tarsal canal) disrupted—20–50% AVN risk; dual anteromedial + anterolateral incisions prevent varus malunion.',
    recommendedApproachId: 'ft-app-dual-talus',
    focusBoneId: 'Talus',
    focusHeightRatio: 0.50,
    cameraDistance: 0.25,
    views: FOOT_VIEWS,
    bonePlans: [
      {
        boneId: 'Talus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'tal-body',
            negativeFragmentId: 'tal-head',
            normalizedPoint: [0.50, 0.46, 0.50],
            normal: [0.10, 0.98, 0.14],
            seed: 31.1,
          },
        ],
        fragments: [
          {
            id: 'tal-body',
            label: 'Talar Body (Dome)',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'tal-head',
            label: 'Talar Head & Neck',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(4.5, -5.0, 2.5, 6, 12, 11),
            deformingForce: 'Dorsomedial & varus shift of talar head/neck',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-foot-5mt-jones',
    regionId: 'foot',
    packKey: 'ankle',
    name: '5th Metatarsal Base — Zone 2 Jones Fracture',
    shortName: '5th MT Jones Fracture',
    aoCode: 'AO 87-A1 (Zone 2)',
    classification: 'Lawrence-Botte Zone 2 · Metaphyseal-Diaphyseal Junction',
    articular: false,
    mechanism: 'Adduction force to forefoot with ankle plantarflexed (cutting/pivoting athletes).',
    deformingForces: 'Peroneus brevis & plantar fascia create tensile distraction across watershed blood supply zone.',
    clinicalPearl: 'Watershed vascular zone carries high nonunion/refracture rate—intramedullary compression screw favored in active athletes.',
    recommendedApproachId: 'ft-app-sinus-tarsi',
    focusBoneId: 'Fifth metatarsal bone',
    focusHeightRatio: 0.50,
    cameraDistance: 0.24,
    views: FOOT_VIEWS,
    bonePlans: [
      {
        boneId: 'Fifth metatarsal bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'mt5-base',
            negativeFragmentId: 'mt5-shaft',
            normalizedPoint: [0.50, 0.72, 0.50],
            normal: [0.12, 0.98, 0.10],
            seed: 32.1,
          },
        ],
        fragments: [
          {
            id: 'mt5-base',
            label: '5th MT Tuberosity Base',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'mt5-shaft',
            label: '5th MT Diaphysis & Head',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-3.0, -3.5, -2.0, -6, 5, -9),
            deformingForce: 'Forefoot adduction & plantar distraction',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-foot-lisfranc',
    regionId: 'foot',
    packKey: 'ankle',
    name: 'Midfoot — Lisfranc 2nd Metatarsal Base Fracture',
    shortName: 'Lisfranc 2nd MT Base',
    aoCode: 'AO 87-B (Lisfranc)',
    classification: 'Myerson Homolateral · Keystone 2nd MT Base',
    articular: true,
    mechanism: 'Axial load through plantarflexed midfoot rupturing Lisfranc ligament and fracturing medial 2nd MT base ("fleck sign").',
    deformingForces: 'Lateral and dorsal subluxation of 2nd metatarsal away from medial cuneiform keystone.',
    clinicalPearl: 'Look for widened 1st–2nd intermetatarsal space (> 2 mm) and medial border alignment of 2nd MT with middle cuneiform.',
    recommendedApproachId: 'ft-app-dorsal-lisfranc',
    focusBoneId: 'Second metatarsal bone',
    focusHeightRatio: 0.55,
    cameraDistance: 0.24,
    views: FOOT_VIEWS,
    bonePlans: [
      {
        boneId: 'Second metatarsal bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'lis-fleck',
            negativeFragmentId: 'lis-shaft',
            normalizedPoint: [0.66, 0.80, 0.50],
            normal: [0.62, 0.76, 0.14],
            seed: 33.3,
          },
        ],
        fragments: [
          {
            id: 'lis-fleck',
            label: 'Medial 2nd MT Base ("Fleck" Fragment)',
            role: 'avulsion',
            tintHex: ART_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'lis-shaft',
            label: 'Laterally Subluxed 2nd Metatarsal',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-5.5, -2.5, 4.0, 6, -4, -8),
            deformingForce: 'Dorsolateral midfoot diastasis across Lisfranc joint',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. SHOULDER & CLAVICLE (7 patterns)
  // =========================================================================
  {
    id: 'fx-sh-neer2-surgneck',
    regionId: 'shoulder',
    packKey: 'shoulder',
    name: 'Proximal Humerus — Neer 2-Part Surgical Neck',
    shortName: 'Proximal Humerus Neer 2-Part',
    aoCode: 'AO 11-A3',
    classification: 'Neer 2-Part Surgical Neck',
    articular: false,
    mechanism: 'FOOSH or direct lateral fall in osteoporotic bone.',
    deformingForces: 'Pectoralis major pulls humeral shaft medially & anteriorly; rotator cuff abducts/externally rotates the head.',
    clinicalPearl: 'Inspect calcar comminution and axillary nerve sensation over lateral deltoid badge.',
    recommendedApproachId: 'sh-app-deltopectoral',
    focusBoneId: 'Humerus',
    focusHeightRatio: 0.84,
    cameraDistance: 0.44,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Humerus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ph2-head',
            negativeFragmentId: 'ph2-shaft',
            normalizedPoint: [0.50, 0.50, 0.82],
            normal: [0.14, 0.08, 0.98],
            seed: 34.1,
          },
        ],
        fragments: [
          {
            id: 'ph2-head',
            label: 'Humeral Head & Tuberosities',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(0, 0, 2.0, 4, -8, 0),
          },
          {
            id: 'ph2-shaft',
            label: 'Medialized Humeral Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(10.0, -7.0, 6.0, 12, 14, 10),
            deformingForce: 'Pectoralis major pulls shaft medially & anteriorly',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sh-neer3-gt',
    regionId: 'shoulder',
    packKey: 'shoulder',
    name: 'Proximal Humerus — Neer 3-Part (Surgical Neck + GT)',
    shortName: 'Proximal Humerus Neer 3-Part',
    aoCode: 'AO 11-B1',
    classification: 'Neer 3-Part · Greater Tuberosity + Surgical Neck',
    articular: false,
    mechanism: 'Fall on outstretched arm with rotator cuff avulsion of greater tuberosity.',
    deformingForces: 'Supraspinatus & infraspinatus retract GT posterosuperiorly; subscapularis internally rotates head; pec major medializes shaft.',
    clinicalPearl: 'GT displacement > 5 mm causes subacromial impingement—reduce GT anatomically with rotator cuff sutures to plate.',
    recommendedApproachId: 'sh-app-deltopectoral',
    focusBoneId: 'Humerus',
    focusHeightRatio: 0.86,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Humerus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ph3-prox',
            negativeFragmentId: 'ph3-shaft',
            normalizedPoint: [0.50, 0.50, 0.81],
            normal: [0.12, 0.06, 0.99],
            seed: 35.1,
          },
          {
            targetFragmentId: 'ph3-prox',
            positiveFragmentId: 'ph3-gt',
            negativeFragmentId: 'ph3-head',
            normalizedPoint: [0.64, 0.46, 0.90],
            normal: [-0.88, 0.25, 0.38],
            seed: 35.8,
          },
        ],
        fragments: [
          {
            id: 'ph3-head',
            label: 'Humeral Head & Lesser Tuberosity',
            role: 'articular',
            tintHex: REF_TINT,
            defaultDisplacement: d(2.0, -2.0, 0, 5, 10, 14),
            deformingForce: 'Subscapularis internally rotates head',
          },
          {
            id: 'ph3-gt',
            label: 'Greater Tuberosity Fragment',
            role: 'avulsion',
            tintHex: ART_TINT,
            defaultDisplacement: d(-6.5, 6.5, 9.5, -12, -16, -10),
            deformingForce: 'Supraspinatus & infraspinatus pull GT posterosuperiorly',
          },
          {
            id: 'ph3-shaft',
            label: 'Humeral Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(9.5, -6.5, 6.5, 10, 12, 8),
            deformingForce: 'Pectoralis major anteromedial pull',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sh-neer4',
    regionId: 'shoulder',
    packKey: 'shoulder',
    name: 'Proximal Humerus — Neer 4-Part Complex',
    shortName: 'Proximal Humerus Neer 4-Part',
    aoCode: 'AO 11-C3',
    classification: 'Neer 4-Part · Head + GT + LT + Shaft',
    articular: true,
    mechanism: 'High-energy axial/rotational trauma separating both tuberosities and anatomic neck.',
    deformingForces: 'Humeral head loses all soft-tissue vascular attachments (high AVN risk); GT pulls posterosuperiorly, LT medially.',
    clinicalPearl: 'Evaluate Hertel criteria (medial calcar hinge < 8 mm) to decide ORIF vs reverse total shoulder arthroplasty.',
    recommendedApproachId: 'sh-app-deltopectoral',
    focusBoneId: 'Humerus',
    focusHeightRatio: 0.87,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Humerus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ph4-prox',
            negativeFragmentId: 'ph4-shaft',
            normalizedPoint: [0.50, 0.50, 0.80],
            normal: [0.10, 0.05, 0.99],
            seed: 36.1,
          },
          {
            targetFragmentId: 'ph4-prox',
            positiveFragmentId: 'ph4-gt',
            negativeFragmentId: 'ph4-med',
            normalizedPoint: [0.64, 0.46, 0.90],
            normal: [-0.88, 0.25, 0.38],
            seed: 36.5,
          },
          {
            targetFragmentId: 'ph4-med',
            positiveFragmentId: 'ph4-lt',
            negativeFragmentId: 'ph4-head',
            normalizedPoint: [0.74, 0.34, 0.88],
            normal: [-0.15, -0.96, -0.22],
            seed: 36.9,
          },
        ],
        fragments: [
          {
            id: 'ph4-head',
            label: 'Articular Humeral Head',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(4.0, 2.0, -5.0, 8, -18, 12),
            deformingForce: 'Valgus-impacted or extruded free articular head',
          },
          {
            id: 'ph4-gt',
            label: 'Greater Tuberosity',
            role: 'avulsion',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(-7.0, 7.0, 10.0, -12, -16, -9),
            deformingForce: 'Supraspinatus / infraspinatus posterosuperior retraction',
          },
          {
            id: 'ph4-lt',
            label: 'Lesser Tuberosity',
            role: 'avulsion',
            tintHex: THIRD_TINT,
            defaultDisplacement: d(8.0, -6.5, 2.0, 10, 6, 14),
            deformingForce: 'Subscapularis medial retraction',
          },
          {
            id: 'ph4-shaft',
            label: 'Humeral Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(9.5, -5.5, 6.0, 8, 12, 8),
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sh-clavicle-midshaft',
    regionId: 'shoulder',
    packKey: 'shoulder',
    name: 'Clavicle — Allman Group I (Midshaft Displaced)',
    shortName: 'Clavicle Midshaft',
    aoCode: 'AO 15-2B',
    classification: 'Allman Group I · Middle-Third Displaced',
    articular: false,
    mechanism: 'Direct fall onto lateral shoulder (80% of all clavicle fractures).',
    deformingForces: 'Sternocleidomastoid (SCM) elevates medial fragment superiorly; arm weight & pectoralis major depress/shorten lateral fragment.',
    clinicalPearl: 'Subclavian artery/vein and brachial plexus pass directly beneath middle third—avoid plunging drill inferiorly!',
    recommendedApproachId: 'sh-app-clavicle-superior',
    focusBoneId: 'Clavicle',
    focusHeightRatio: 0.50,
    cameraDistance: 0.34,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Clavicle',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'cl-med',
            negativeFragmentId: 'cl-lat',
            normalizedPoint: [0.50, 0.50, 0.50],
            normal: [0.92, 0.14, 0.36],
            seed: 37.1,
          },
        ],
        fragments: [
          {
            id: 'cl-med',
            label: 'Medial Clavicle (SCM-Elevated)',
            role: 'displaced',
            tintHex: ART_TINT,
            defaultDisplacement: d(-3.0, 2.0, 9.5, -5, -14, 4),
            deformingForce: 'Sternocleidomastoid elevates medial segment superiorly/posteriorly',
          },
          {
            id: 'cl-lat',
            label: 'Lateral Clavicle (Depressed/Shortened)',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(9.0, -3.5, -8.0, 7, 12, -8),
            deformingForce: 'Arm weight & pectoralis major pull lateral segment inferiorly & medially',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sh-clavicle-distal',
    regionId: 'shoulder',
    packKey: 'shoulder',
    name: 'Clavicle — Neer Type II (Distal Unstable)',
    shortName: 'Distal Clavicle Neer II',
    aoCode: 'AO 15-3A',
    classification: 'Neer Type IIB · Torn Conoid Ligament',
    articular: false,
    mechanism: 'Direct blow to acromion fracturing clavicle medial to coracoclavicular ligaments.',
    deformingForces: 'Trapezius elevates proximal clavicle while arm weight pulls distal fragment + acromion inferiorly.',
    clinicalPearl: 'High nonunion rate (~25–30%) nonoperatively; options include distal locking plate + CC suspensory fixation.',
    recommendedApproachId: 'sh-app-clavicle-superior',
    focusBoneId: 'Clavicle',
    focusHeightRatio: 0.50,
    cameraDistance: 0.32,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Clavicle',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'cld-prox',
            negativeFragmentId: 'cld-dist',
            normalizedPoint: [0.22, 0.50, 0.50],
            normal: [0.96, 0.12, 0.25],
            seed: 38.2,
          },
        ],
        fragments: [
          {
            id: 'cld-prox',
            label: 'Proximal Clavicle Shaft',
            role: 'displaced',
            tintHex: ART_TINT,
            defaultDisplacement: d(-2.0, 3.0, 10.5, -6, -12, 3),
            deformingForce: 'Trapezius superior displacement after CC ligament disruption',
          },
          {
            id: 'cld-dist',
            label: 'Distal Acromial Fragment',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(2.0, -2.0, -4.5, 4, 5, 0),
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sh-scapula-glenoid',
    regionId: 'shoulder',
    packKey: 'shoulder',
    name: 'Scapula — Glenoid Neck & Ideberg Rim Fracture',
    shortName: 'Scapula / Glenoid Neck',
    aoCode: 'AO 14-F1',
    classification: 'Ideberg / Extra-Articular Glenoid Neck',
    articular: true,
    mechanism: 'High-energy posterolateral shoulder impact (often associated with rib/clavicle injury — floating shoulder).',
    deformingForces: 'Arm weight & pectoralis minor medialize and tilt glenoid inferiorly (reduced glenopolar angle).',
    clinicalPearl: 'Assess glenopolar angle (< 22°) and medialization (> 20 mm) via Judet posterior approach.',
    recommendedApproachId: 'sh-app-posterior-brodsky',
    focusBoneId: 'Scapula',
    focusHeightRatio: 0.68,
    cameraDistance: 0.38,
    views: POSTERIOR_VIEWS,
    bonePlans: [
      {
        boneId: 'Scapula',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'sc-body',
            negativeFragmentId: 'sc-glenoid',
            normalizedPoint: [0.28, 0.48, 0.66],
            normal: [0.94, 0.12, -0.32],
            seed: 39.1,
          },
        ],
        fragments: [
          {
            id: 'sc-body',
            label: 'Scapular Body & Spine',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'sc-glenoid',
            label: 'Displaced Glenoid Neck',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(8.0, -4.0, -6.5, 6, 14, -6),
            deformingForce: 'Medialization & inferior glenoid tilt',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sh-humeral-shaft-hl',
    regionId: 'shoulder',
    packKey: 'shoulder',
    name: 'Humeral Shaft — Distal-Third Spiral (Holstein-Lewis)',
    shortName: 'Humeral Shaft Spiral',
    aoCode: 'AO 12-A1',
    classification: 'Holstein-Lewis · Distal-Third Spiral',
    articular: false,
    mechanism: 'Rotational / arm-wrestling torque fracturing distal-third humeral diaphysis.',
    deformingForces: 'Deltoid abducts proximal fragment (if distal to insertion) while radial nerve risks entrapment as it pierces lateral intermuscular septum.',
    clinicalPearl: 'Document radial nerve motor (wrist/finger/thumb extension) and sensory (first dorsal web space) exam before and after any manipulation!',
    recommendedApproachId: 'sh-app-anterolateral-humeral',
    focusBoneId: 'Humerus',
    focusHeightRatio: 0.42,
    cameraDistance: 0.48,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Humerus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'hs-prox',
            negativeFragmentId: 'hs-dist',
            normalizedPoint: [0.50, 0.50, 0.40],
            normal: [-0.28, 0.18, 0.94],
            spiralPitchMeters: 0.018,
            seed: 40.1,
          },
        ],
        fragments: [
          {
            id: 'hs-prox',
            label: 'Proximal Humeral Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(-4.0, 0, 0, 0, -9, 0),
            deformingForce: 'Deltoid abduction of proximal segment',
          },
          {
            id: 'hs-dist',
            label: 'Distal Spiral Fragment',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(6.0, 4.0, 8.5, 6, 12, -12),
            deformingForce: 'Brachialis & triceps shortening + varus angulation',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 6. ELBOW (6 patterns)
  // =========================================================================
  {
    id: 'fx-el-dh-supracondylar',
    regionId: 'elbow',
    packKey: 'elbow',
    name: 'Distal Humerus — AO 13-A2 (Supracondylar Extension)',
    shortName: 'Supracondylar Humerus',
    aoCode: 'AO 13-A2',
    classification: 'Gartland Type III / AO 13-A2',
    articular: false,
    mechanism: 'Fall onto outstretched hand with hyperextended elbow.',
    deformingForces: 'Triceps pulls distal articular condylar block posteriorly and proximally; anterior spike threatens brachial artery & AIN.',
    clinicalPearl: 'Assess radial pulse, pink-pulseless hand perfusion, and Anterior Interosseous Nerve ("OK" sign).',
    recommendedApproachId: 'el-app-posterior-olecranon',
    focusBoneId: 'Humerus',
    focusHeightRatio: 0.12,
    cameraDistance: 0.34,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Humerus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'dh-shaft',
            negativeFragmentId: 'dh-dist',
            normalizedPoint: [0.50, 0.50, 0.14],
            normal: [0.06, -0.22, 0.97],
            seed: 41.1,
          },
        ],
        fragments: [
          {
            id: 'dh-shaft',
            label: 'Humeral Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'dh-dist',
            label: 'Posteriorly Displaced Condyles',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(3.5, 8.5, 6.5, -20, 6, -5),
            deformingForce: 'Triceps extension & posterior translation of distal block',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-el-dh-intercondylar',
    regionId: 'elbow',
    packKey: 'elbow',
    name: 'Distal Humerus — AO 13-C2 (Bicolumnar Intercondylar T/Y)',
    shortName: 'Distal Humerus 13-C',
    aoCode: 'AO 13-C2',
    classification: 'AO/OTA 13-C · Complete Articular Bicolumnar',
    articular: true,
    mechanism: 'Axial impact of olecranon into trochlea splitting medial and lateral columns apart.',
    deformingForces: 'Forearm flexors/extensors rotate medial and lateral columns apart in coronal & sagittal planes.',
    clinicalPearl: 'Protect/transpose ulnar nerve; reconstruct articular spool first, then apply dual parallel or 90-90 column plates.',
    recommendedApproachId: 'el-app-posterior-olecranon',
    focusBoneId: 'Humerus',
    focusHeightRatio: 0.11,
    cameraDistance: 0.34,
    views: POSTERIOR_VIEWS,
    bonePlans: [
      {
        boneId: 'Humerus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'dh3-shaft',
            negativeFragmentId: 'dh3-dist',
            normalizedPoint: [0.50, 0.50, 0.16],
            normal: [0.05, 0.06, 0.99],
            seed: 42.1,
          },
          {
            targetFragmentId: 'dh3-dist',
            positiveFragmentId: 'dh3-med',
            negativeFragmentId: 'dh3-lat',
            normalizedPoint: [0.50, 0.50, 0.08],
            normal: [0.99, 0.05, -0.06],
            seed: 42.8,
          },
        ],
        fragments: [
          {
            id: 'dh3-shaft',
            label: 'Humeral Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'dh3-med',
            label: 'Medial Column & Trochlea',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(6.0, 3.5, 4.0, -10, -11, 7),
            deformingForce: 'Flexor-pronator mass pulls medial column medially & anteriorly',
          },
          {
            id: 'dh3-lat',
            label: 'Lateral Column & Capitellum',
            role: 'articular',
            tintHex: THIRD_TINT,
            defaultDisplacement: d(-6.5, 4.5, 5.0, -12, 10, -6),
            deformingForce: 'Extensor wad pulls lateral column laterally',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-el-capitellum',
    regionId: 'elbow',
    packKey: 'elbow',
    name: 'Distal Humerus — Capitellum Coronal Shear (Bryan-Morrey I)',
    shortName: 'Capitellum Shear',
    aoCode: 'AO 13-B3.1',
    classification: 'Bryan-Morrey Type I (Hahn-Steinthal)',
    articular: true,
    mechanism: 'Axial load through radial head shearing off anterior capitellum in coronal plane.',
    deformingForces: 'Capitellar fragment flips anteriorly and proximally into radial fossa, blocking elbow flexion.',
    clinicalPearl: 'Look for classic "double-arc sign" on lateral elbow X-ray; expose via Kocher/Kaplan lateral approach.',
    recommendedApproachId: 'el-app-kocher',
    focusBoneId: 'Humerus',
    focusHeightRatio: 0.06,
    cameraDistance: 0.28,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Humerus',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'cap-frag',
            negativeFragmentId: 'cap-main',
            normalizedPoint: [0.34, 0.36, 0.06],
            normal: [-0.28, -0.94, -0.18],
            seed: 43.1,
          },
        ],
        fragments: [
          {
            id: 'cap-main',
            label: 'Intact Distal Humerus',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'cap-frag',
            label: 'Anterior Capitellum Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-2.5, -7.5, 7.0, 22, -6, 5),
            deformingForce: 'Proximal-anterior migration into radial fossa',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-el-olecranon',
    regionId: 'elbow',
    packKey: 'elbow',
    name: 'Olecranon — Mayo Type IIA (Displaced Transverse)',
    shortName: 'Olecranon Mayo IIA',
    aoCode: 'AO 2U1-B1',
    classification: 'Mayo Type IIA · Displaced Stable Simple',
    articular: true,
    mechanism: 'Direct fall onto point of elbow or forceful triceps avulsion.',
    deformingForces: 'Triceps brachii pulls proximal olecranon fragment superiorly, disrupting greater sigmoid notch.',
    clinicalPearl: 'Tension-band wire (for simple transverse) or dorsal contoured plate (for comminuted/oblique); avoid AIN/PIN overpenetration anteriorly.',
    recommendedApproachId: 'el-app-posterior-olecranon',
    focusBoneId: 'Ulna',
    focusHeightRatio: 0.90,
    cameraDistance: 0.30,
    views: POSTERIOR_VIEWS,
    bonePlans: [
      {
        boneId: 'Ulna',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ol-prox',
            negativeFragmentId: 'ol-shaft',
            normalizedPoint: [0.50, 0.55, 0.89],
            normal: [0.05, 0.25, 0.97],
            seed: 44.1,
          },
        ],
        fragments: [
          {
            id: 'ol-shaft',
            label: 'Ulnar Shaft & Coronoid',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'ol-prox',
            label: 'Retracted Olecranon Process',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(0, 6.0, 9.5, -18, 0, 0),
            deformingForce: 'Triceps tendon retracts olecranon proximally & posteriorly',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-el-radial-head-mason2',
    regionId: 'elbow',
    packKey: 'elbow',
    name: 'Radial Head — Mason Type II (Partial Articular)',
    shortName: 'Radial Head Mason II',
    aoCode: 'AO 2R1-B1',
    classification: 'Mason Type II · Displaced Marginal Wedge',
    articular: true,
    mechanism: 'Axial load through pronated forearm driving anterolateral radial head against capitellum.',
    deformingForces: 'Anterolateral marginal wedge (> 2 mm step) causes mechanical block to forearm pronation/supination.',
    clinicalPearl: 'Place headless screws or plate strictly within the 90–110° lateral "safe zone" (non-articulating with PRUJ) and protect PIN via pronation.',
    recommendedApproachId: 'el-app-kocher',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.93,
    cameraDistance: 0.28,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'rh-wedge',
            negativeFragmentId: 'rh-main',
            normalizedPoint: [0.76, 0.74, 0.94],
            normal: [-0.74, -0.42, 0.52],
            seed: 45.1,
          },
        ],
        fragments: [
          {
            id: 'rh-main',
            label: 'Intact Radial Head & Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'rh-wedge',
            label: 'Anterolateral Radial Head Wedge',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-4.5, -3.5, -4.0, 8, -14, -6),
            deformingForce: 'Capitellar impaction displaces lateral rim distally',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-el-monteggia',
    regionId: 'elbow',
    packKey: 'elbow',
    name: 'Proximal Ulna — Monteggia Bado Type I',
    shortName: 'Monteggia (Ulna + PRUJ)',
    aoCode: 'AO 2U2-A3 (Monteggia)',
    classification: 'Bado Type I · Proximal Ulna + Anterior Radial Head',
    articular: false,
    mechanism: 'FOOSH with forced hyperpronation fracturing proximal ulna apex-anteriorly.',
    deformingForces: 'Biceps pulls radial head anteriorly once ulnar length/alignment is lost; PIN is vulnerable.',
    clinicalPearl: 'Anatomic restoration of ulnar length and apex alignment almost always reduces the radial head automatically!',
    recommendedApproachId: 'el-app-boyd',
    focusBoneId: 'Ulna',
    focusHeightRatio: 0.72,
    cameraDistance: 0.38,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Ulna',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'mon-prox',
            negativeFragmentId: 'mon-dist',
            normalizedPoint: [0.50, 0.50, 0.72],
            normal: [0.06, -0.24, 0.97],
            seed: 46.1,
          },
        ],
        fragments: [
          {
            id: 'mon-prox',
            label: 'Proximal Ulna',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: d(0, -3.5, 0, -9, 0, 0),
          },
          {
            id: 'mon-dist',
            label: 'Apex-Anterior Ulnar Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-3.0, -5.5, 6.5, 13, -5, 4),
            deformingForce: 'Apex-anterior angulation & ulnar shortening',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 7. WRIST & FOREARM (7 patterns)
  // =========================================================================
  {
    id: 'fx-wr-colles',
    regionId: 'wrist',
    packKey: 'forearm',
    name: 'Distal Radius — Colles Fracture (Dorsal Tilt)',
    shortName: 'Colles Distal Radius',
    aoCode: 'AO 2R3-A2',
    classification: 'Colles · Extra-Articular Dorsally Angulated',
    articular: false,
    mechanism: 'FOOSH with wrist in dorsiflexion ("dinner fork" deformity).',
    deformingForces: 'Brachioradialis & extensors cause dorsal angulation, dorsal displacement, radial shortening, and loss of radial inclination.',
    clinicalPearl: 'Restore volar tilt (~11°), radial inclination (~22°), and radial height (~11 mm); avoid dorsal screw prominence irritating EPL tendon.',
    recommendedApproachId: 'wr-app-volar-henry',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.10,
    cameraDistance: 0.30,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'col-shaft',
            negativeFragmentId: 'col-dist',
            normalizedPoint: [0.50, 0.50, 0.11],
            normal: [0.08, 0.14, 0.99],
            seed: 47.1,
          },
        ],
        fragments: [
          {
            id: 'col-shaft',
            label: 'Radial Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'col-dist',
            label: 'Dorsally Tilted Distal Radius',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-4.0, 6.5, 6.0, -24, -10, -6),
            deformingForce: 'Dorsal angulation ("dinner fork"), dorsal shift & radial shortening',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-wr-smith',
    regionId: 'wrist',
    packKey: 'forearm',
    name: 'Distal Radius — Smith Fracture (Volar Tilt)',
    shortName: 'Smith Distal Radius',
    aoCode: 'AO 2R3-A2.3',
    classification: 'Smith ("Reverse Colles") · Volar Angulation',
    articular: false,
    mechanism: 'Fall onto flexed wrist ("garden spade" deformity).',
    deformingForces: 'Flexor tendons & pronator quadratus pull distal fragment volarly and proximally.',
    clinicalPearl: 'Inherently unstable in cast—volar buttress locking plate resists volar shear effectively.',
    recommendedApproachId: 'wr-app-volar-henry',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.10,
    cameraDistance: 0.30,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'sm-shaft',
            negativeFragmentId: 'sm-dist',
            normalizedPoint: [0.50, 0.50, 0.11],
            normal: [0.06, -0.22, 0.97],
            seed: 48.1,
          },
        ],
        fragments: [
          {
            id: 'sm-shaft',
            label: 'Radial Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'sm-dist',
            label: 'Volarly Displaced Distal Radius',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-3.0, -7.0, 6.0, 22, -8, 5),
            deformingForce: 'Volar flexion & volar translation ("garden spade")',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-wr-volar-barton',
    regionId: 'wrist',
    packKey: 'forearm',
    name: 'Distal Radius — Volar Barton Articular Shear',
    shortName: 'Volar Barton Shear',
    aoCode: 'AO 2R3-B3',
    classification: 'Volar Barton · Partial Articular Shear-Subluxation',
    articular: true,
    mechanism: 'Axial shear on volar rim of distal radius carrying carpus volarly with it.',
    deformingForces: 'Volar radiocarpal ligaments drag volar marginal rim proximally and volarly.',
    clinicalPearl: 'Volar lunate facet fragment is critical for radiocarpal stability—place volar buttress plate flush at watershed line.',
    recommendedApproachId: 'wr-app-volar-henry',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.08,
    cameraDistance: 0.28,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'vb-rim',
            negativeFragmentId: 'vb-main',
            normalizedPoint: [0.50, 0.42, 0.09],
            normal: [0.04, -0.82, -0.57],
            seed: 49.1,
          },
        ],
        fragments: [
          {
            id: 'vb-main',
            label: 'Dorsal Radius & Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'vb-rim',
            label: 'Volar Articular Rim Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(0, -6.5, 6.5, 16, 0, 0),
            deformingForce: 'Volar radiocarpal shear subluxation',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-wr-chauffeur',
    regionId: 'wrist',
    packKey: 'forearm',
    name: 'Distal Radius — Radial Styloid (Chauffeur)',
    shortName: 'Radial Styloid Chauffeur',
    aoCode: 'AO 2R3-B1.1',
    classification: 'Hutchinson / Chauffeur Radial Styloid Avulsion',
    articular: true,
    mechanism: 'Direct radial blow or forced ulnar deviation avulsing radial styloid through radioscaphocapitate ligament.',
    deformingForces: 'Brachioradialis pulls styloid proximally & radially; check for associated scapholunate ligament tear.',
    clinicalPearl: 'Protect superficial branch of radial nerve during percutaneous or radial-column fixation.',
    recommendedApproachId: 'wr-app-volar-henry',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.07,
    cameraDistance: 0.28,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ch-styloid',
            negativeFragmentId: 'ch-main',
            normalizedPoint: [0.34, 0.50, 0.08],
            normal: [-0.78, 0.06, -0.62],
            seed: 50.1,
          },
        ],
        fragments: [
          {
            id: 'ch-main',
            label: 'Medial Radius & Lunate Facet',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'ch-styloid',
            label: 'Radial Styloid Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-5.5, 1.5, 5.0, -5, -14, -4),
            deformingForce: 'Brachioradialis radial-proximal pull',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-wr-diepunch-c2',
    regionId: 'wrist',
    packKey: 'forearm',
    name: 'Distal Radius — AO 2R3-C2 (Intra-Articular Die-Punch)',
    shortName: 'Distal Radius Intra-Articular',
    aoCode: 'AO 2R3-C2',
    classification: 'Melone / AO 23-C · Radial Styloid + Lunate Die-Punch',
    articular: true,
    mechanism: 'Axial compression of lunate into lunate fossa with concomitant radial styloid split.',
    deformingForces: 'Central lunate fossa impacts proximally while radial column widens.',
    clinicalPearl: 'Articular step-off > 2 mm predicts post-traumatic radiocarpal arthritis; address dorsal/volar lunate facet fragments specifically.',
    recommendedApproachId: 'wr-app-volar-henry',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.09,
    cameraDistance: 0.28,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'dp-shaft',
            negativeFragmentId: 'dp-dist',
            normalizedPoint: [0.50, 0.50, 0.12],
            normal: [0.06, 0.08, 0.99],
            seed: 51.1,
          },
          {
            targetFragmentId: 'dp-dist',
            positiveFragmentId: 'dp-lunate',
            negativeFragmentId: 'dp-styloid',
            normalizedPoint: [0.27, 0.20, 0.06],
            normal: [0.98, 0.08, -0.10],
            seed: 51.7,
          },
        ],
        fragments: [
          {
            id: 'dp-shaft',
            label: 'Radial Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'dp-styloid',
            label: 'Radial Styloid Column',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-5.0, 4.0, 4.5, -14, -10, -4),
          },
          {
            id: 'dp-lunate',
            label: 'Impacted Lunate Die-Punch Fragment',
            role: 'articular',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(2.5, 3.5, 7.5, -8, 6, 4),
            deformingForce: 'Axial lunate impaction into metaphysis',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-wr-galeazzi',
    regionId: 'wrist',
    packKey: 'forearm',
    name: 'Distal-Third Radius — Galeazzi Fracture-Dislocation',
    shortName: 'Galeazzi Radius Shaft',
    aoCode: 'AO 2R2-A3 (Galeazzi)',
    classification: 'Galeazzi · Distal-Third Radius + DRUJ Instability',
    articular: false,
    mechanism: 'FOOSH with forearm hyperpronation ("fracture of necessity").',
    deformingForces: 'Pronator quadratus & brachioradialis pull distal radius ulnarly/proximally, disrupting DRUJ.',
    clinicalPearl: 'Always evaluate DRUJ stability in supination after anatomic radial shaft plating; pin DRUJ if unstable.',
    recommendedApproachId: 'wr-app-volar-henry',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.28,
    cameraDistance: 0.36,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'gal-prox',
            negativeFragmentId: 'gal-dist',
            normalizedPoint: [0.50, 0.50, 0.28],
            normal: [0.18, 0.12, 0.98],
            seed: 52.1,
          },
        ],
        fragments: [
          {
            id: 'gal-prox',
            label: 'Proximal Radial Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'gal-dist',
            label: 'Distal Radius Segment',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(6.5, 4.0, 7.5, -9, 12, 11),
            deformingForce: 'Pronator quadratus & brachioradialis ulnar-proximal shortening',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-wr-both-bone-forearm',
    regionId: 'wrist',
    packKey: 'forearm',
    name: 'Forearm — Both-Bone Diaphyseal Fracture',
    shortName: 'Both-Bone Forearm',
    aoCode: 'AO 22-A3',
    classification: 'AO/OTA 22-A3 · Radius & Ulna Midshaft',
    articular: false,
    mechanism: 'Direct trauma ("nightstick"/MVA) or high-energy fall fracturing both forearm shafts.',
    deformingForces: 'Pronator teres & pronator quadratus pull radius toward ulna, threatening radial bow and rotational arc.',
    clinicalPearl: 'Treat forearm diaphysis like an articular joint: anatomic restoration of radial bow & length is essential for pronation/supination.',
    recommendedApproachId: 'wr-app-volar-henry',
    focusBoneId: 'Radius',
    focusHeightRatio: 0.50,
    cameraDistance: 0.42,
    views: DEFAULT_LIMB_VIEWS,
    bonePlans: [
      {
        boneId: 'Radius',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'bb-rad-prox',
            negativeFragmentId: 'bb-rad-dist',
            normalizedPoint: [0.50, 0.50, 0.48],
            normal: [0.14, 0.08, 0.98],
            seed: 53.1,
          },
        ],
        fragments: [
          {
            id: 'bb-rad-prox',
            label: 'Proximal Radius',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'bb-rad-dist',
            label: 'Distal Radius Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(6.0, -3.5, 6.5, 8, 11, 14),
            deformingForce: 'Pronator teres/quadratus medial angulation toward ulna',
          },
        ],
      },
      {
        boneId: 'Ulna',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'bb-uln-prox',
            negativeFragmentId: 'bb-uln-dist',
            normalizedPoint: [0.50, 0.50, 0.44],
            normal: [-0.14, 0.08, 0.98],
            seed: 53.7,
          },
        ],
        fragments: [
          {
            id: 'bb-uln-prox',
            label: 'Proximal Ulna',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'bb-uln-dist',
            label: 'Distal Ulna Shaft',
            role: 'displaced',
            tintHex: THIRD_TINT,
            defaultDisplacement: d(-5.0, 3.0, 6.0, -6, -9, -8),
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 8. HAND (5 patterns)
  // =========================================================================
  {
    id: 'fx-hd-scaphoid-waist',
    regionId: 'hand',
    packKey: 'hand',
    name: 'Scaphoid — Herbert Type B2 (Displaced Waist)',
    shortName: 'Scaphoid Waist',
    aoCode: 'AO 72-B2',
    classification: 'Herbert B2 · Complete Waist Fracture',
    articular: true,
    mechanism: 'FOOSH with > 95° wrist hyperextension and radial deviation (most common carpal fracture).',
    deformingForces: 'Distal pole flexes volarly while proximal pole extends with lunate ("humpback" deformity + DISI).',
    clinicalPearl: 'Retrograde blood supply from dorsal carpal branch of radial artery enters distally—proximal pole AVN & nonunion risk rises with displacement > 1 mm.',
    recommendedApproachId: 'hd-app-volar-scaphoid',
    focusBoneId: 'Scaphoid bone',
    focusHeightRatio: 0.50,
    cameraDistance: 0.16,
    views: HAND_VIEWS,
    bonePlans: [
      {
        boneId: 'Scaphoid bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'scw-prox',
            negativeFragmentId: 'scw-dist',
            normalizedPoint: [0.50, 0.50, 0.52],
            normal: [0.46, 0.14, 0.88],
            seed: 54.1,
          },
        ],
        fragments: [
          {
            id: 'scw-prox',
            label: 'Proximal Scaphoid Pole',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'scw-dist',
            label: 'Distal Scaphoid Pole (Flexed)',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-2.0, -2.5, -1.5, 14, -6, 6),
            deformingForce: 'Volar flexion creating intrascaphoid "humpback" deformity',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hd-bennett',
    regionId: 'hand',
    packKey: 'hand',
    name: '1st Metacarpal Base — Bennett Fracture-Dislocation',
    shortName: 'Bennett 1st MC Base',
    aoCode: 'AO 77.1.1B',
    classification: 'Bennett · 2-Part Intra-Articular Thumb CMC',
    articular: true,
    mechanism: 'Axial blow down flexed thumb metacarpal shaft (punching / fall).',
    deformingForces: 'Anterior oblique ("beak") ligament anchors small volar-ulnar fragment to trapezium; APL pulls main metacarpal shaft proximally, radially & dorsally.',
    clinicalPearl: 'Anatomic reduction of CMC joint (< 1 mm step) prevents post-traumatic thumb basilar arthritis.',
    recommendedApproachId: 'hd-app-wagner-thumb',
    focusBoneId: 'First metacarpal bone',
    focusHeightRatio: 0.78,
    cameraDistance: 0.18,
    views: HAND_VIEWS,
    bonePlans: [
      {
        boneId: 'First metacarpal bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ben-volar',
            negativeFragmentId: 'ben-shaft',
            normalizedPoint: [0.64, 0.45, 0.76],
            normal: [0.76, -0.32, 0.56],
            seed: 55.1,
          },
        ],
        fragments: [
          {
            id: 'ben-volar',
            label: 'Volar-Ulnar "Beak" Fragment (Anchored)',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'ben-shaft',
            label: 'Subluxed 1st Metacarpal Shaft',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-4.5, 3.0, 5.0, -10, -11, 8),
            deformingForce: 'APL pulls shaft proximally/radially; adductor pollicis adducts shaft',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hd-rolando',
    regionId: 'hand',
    packKey: 'hand',
    name: '1st Metacarpal Base — Rolando 3-Part Y/T',
    shortName: 'Rolando 1st MC Base',
    aoCode: 'AO 77.1.1C',
    classification: 'Rolando · 3-Part Intra-Articular Y/T',
    articular: true,
    mechanism: 'Higher-energy axial impaction splitting both volar and dorsal articular bases off 1st metacarpal shaft.',
    deformingForces: 'APL retracts shaft proximally while dorsal and volar articular fragments splay apart.',
    clinicalPearl: 'More comminuted than Bennett with guarded prognosis; requires T-plate or external fixator + K-wire reconstruction.',
    recommendedApproachId: 'hd-app-wagner-thumb',
    focusBoneId: 'First metacarpal bone',
    focusHeightRatio: 0.78,
    cameraDistance: 0.18,
    views: HAND_VIEWS,
    bonePlans: [
      {
        boneId: 'First metacarpal bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'rol-base',
            negativeFragmentId: 'rol-shaft',
            normalizedPoint: [0.50, 0.50, 0.72],
            normal: [0.12, 0.08, 0.99],
            seed: 56.1,
          },
          {
            targetFragmentId: 'rol-base',
            positiveFragmentId: 'rol-dorsal',
            negativeFragmentId: 'rol-volar',
            normalizedPoint: [0.50, 0.52, 0.85],
            normal: [-0.22, 0.96, -0.14],
            seed: 56.7,
          },
        ],
        fragments: [
          {
            id: 'rol-volar',
            label: 'Volar Articular Fragment',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'rol-dorsal',
            label: 'Dorsal Articular Fragment',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-2.5, 4.0, 2.5, -12, -6, 0),
          },
          {
            id: 'rol-shaft',
            label: '1st Metacarpal Shaft',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(-4.0, 2.5, 5.0, -8, -10, 6),
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hd-boxers',
    regionId: 'hand',
    packKey: 'hand',
    name: '5th Metacarpal Neck — Boxer’s Fracture',
    shortName: 'Boxer’s (5th MC Neck)',
    aoCode: 'AO 77.5.3A',
    classification: '5th Metacarpal Neck · Apex-Dorsal Angulation',
    articular: false,
    mechanism: 'Axial punch impact with clenched fist onto solid object.',
    deformingForces: 'Intrinsic interossei flex metacarpal head volarly (apex-dorsal angulation).',
    clinicalPearl: 'Up to 30–40° apex-dorsal angulation is tolerated in mobile 5th CMC, but ANY rotational scissoring deformity requires reduction!',
    recommendedApproachId: 'hd-app-dorsal-mc',
    focusBoneId: 'Fifth metacarpal bone',
    focusHeightRatio: 0.24,
    cameraDistance: 0.18,
    views: HAND_VIEWS,
    bonePlans: [
      {
        boneId: 'Fifth metacarpal bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'bx-shaft',
            negativeFragmentId: 'bx-head',
            normalizedPoint: [0.50, 0.50, 0.24],
            normal: [0.06, -0.14, 0.99],
            seed: 57.1,
          },
        ],
        fragments: [
          {
            id: 'bx-shaft',
            label: '5th Metacarpal Shaft',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'bx-head',
            label: 'Volarly Angulated 5th MC Head',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(0.5, -4.5, 2.5, 34, 0, -5),
            deformingForce: 'Interosseous muscles flex metacarpal head volarly (apex dorsal)',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-hd-mc-shaft-oblique',
    regionId: 'hand',
    packKey: 'hand',
    name: '3rd Metacarpal — Oblique Diaphyseal Fracture',
    shortName: 'Metacarpal Shaft Oblique',
    aoCode: 'AO 77.3.2A',
    classification: 'AO/OTA 77.3.2A · Spiral/Oblique Shaft',
    articular: false,
    mechanism: 'Torsional load to central finger creating oblique shortening and malrotation.',
    deformingForces: 'Interossei cause shortening, apex-dorsal angulation, and digital scissoring on flexion.',
    clinicalPearl: 'Check finger cascade in flexion—5° of metacarpal malrotation causes ~1.5 cm of fingertip overlap!',
    recommendedApproachId: 'hd-app-dorsal-mc',
    focusBoneId: 'Third metacarpal bone',
    focusHeightRatio: 0.50,
    cameraDistance: 0.20,
    views: HAND_VIEWS,
    bonePlans: [
      {
        boneId: 'Third metacarpal bone',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'mc3-prox',
            negativeFragmentId: 'mc3-dist',
            normalizedPoint: [0.50, 0.50, 0.50],
            normal: [0.46, -0.18, 0.87],
            seed: 58.1,
          },
        ],
        fragments: [
          {
            id: 'mc3-prox',
            label: 'Proximal 3rd Metacarpal',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'mc3-dist',
            label: 'Distal 3rd Metacarpal',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(2.0, -3.5, 4.0, 14, -4, 10),
            deformingForce: 'Shortening & rotational scissoring via intrinsic tendons',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 9. SPINE & CERVICAL (6 patterns — Lumbar in `spine` pack + Cervical in `neck` pack)
  // =========================================================================
  {
    id: 'fx-sp-tl-wedge',
    regionId: 'spine',
    packKey: 'spine',
    name: 'Thoracolumbar L1 — AO Type A1 (Wedge Compression)',
    shortName: 'L1 Wedge Compression',
    aoCode: 'AO A1',
    classification: 'AO Spine A1 · Anterior Column Wedge Compression',
    articular: false,
    mechanism: 'Axial + flexion load compressing superior anterior endplate while posterior vertebral wall stays intact.',
    deformingForces: 'Focal kyphotic wedging of anterior vertebral body; spinal canal remains uncompromised.',
    clinicalPearl: 'Verify posterior ligamentous complex (PLC) integrity on MRI—intact PLC + intact posterior wall indicates stable A1 injury.',
    recommendedApproachId: 'sp-app-posterior-midline',
    focusBoneId: 'Vertebra L1',
    focusHeightRatio: 0.50,
    cameraDistance: 0.30,
    views: SPINE_VIEWS,
    bonePlans: [
      {
        boneId: 'Vertebra L1',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'l1w-sup',
            negativeFragmentId: 'l1w-inf',
            normalizedPoint: [0.50, 0.30, 0.62],
            normal: [0.02, -0.34, 0.94],
            seed: 59.1,
          },
        ],
        fragments: [
          {
            id: 'l1w-inf',
            label: 'Inferior L1 Body & Posterior Elements',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'l1w-sup',
            label: 'Compressed Anterior Superior Endplate',
            role: 'displaced',
            tintHex: ART_TINT,
            defaultDisplacement: d(0, -2.5, -5.5, 14, 0, 0),
            deformingForce: 'Anterior column axial collapse into local kyphosis',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sp-tl-burst',
    regionId: 'spine',
    packKey: 'spine',
    name: 'Thoracolumbar L1 — AO Type A4 (Complete Burst + Retropulsion)',
    shortName: 'L1 Burst Fracture (A4)',
    aoCode: 'AO A4',
    classification: 'AO Spine A4 · Complete Burst w/ Canal Retropulsion',
    articular: false,
    mechanism: 'High-energy pure axial load shattering both endplates and posterior vertebral wall.',
    deformingForces: 'Posterior wall bone fragment retropulses posteriorly into the spinal canal, threatening conus medullaris / cauda equina.',
    clinicalPearl: 'Evaluate TLICS score (neurologic status, PLC integrity, morphology); distraction/ligamentotaxis via pedicle screws can indirectly reduce retropulsed fragment.',
    recommendedApproachId: 'sp-app-posterior-midline',
    focusBoneId: 'Vertebra L1',
    focusHeightRatio: 0.50,
    cameraDistance: 0.30,
    views: SPINE_VIEWS,
    bonePlans: [
      {
        boneId: 'Vertebra L1',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'l1b-retrop',
            negativeFragmentId: 'l1b-rem',
            normalizedPoint: [0.50, 0.44, 0.55],
            normal: [0.02, 0.96, 0.28],
            seed: 60.1,
          },
          {
            targetFragmentId: 'l1b-rem',
            positiveFragmentId: 'l1b-ant-sup',
            negativeFragmentId: 'l1b-base',
            normalizedPoint: [0.50, 0.25, 0.52],
            normal: [0.04, -0.25, 0.97],
            seed: 60.6,
          },
        ],
        fragments: [
          {
            id: 'l1b-base',
            label: 'Inferior L1 Body Base',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'l1b-ant-sup',
            label: 'Anterior-Superior Burst Fragment',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(0, -4.5, -5.0, 12, 0, 0),
            deformingForce: 'Anterior burst expansion & height loss',
          },
          {
            id: 'l1b-retrop',
            label: 'Retropulsed Posterior Wall & Pedicles',
            role: 'wedge',
            tintHex: WEDGE_TINT,
            defaultDisplacement: d(0, 7.0, -2.5, -6, 0, 0),
            deformingForce: 'Posterior wall retropulsion into spinal canal',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sp-tl-chance',
    regionId: 'spine',
    packKey: 'spine',
    name: 'Thoracolumbar L1 — AO Type B1 (Chance Flexion-Distraction)',
    shortName: 'L1 Chance Fracture (B1)',
    aoCode: 'AO B1',
    classification: 'AO Spine B1 · Transosseous Flexion-Distraction',
    articular: false,
    mechanism: 'Lap-belt deceleration flexing spine over an anterior fulcrum, splitting posterior elements and vertebral body horizontally.',
    deformingForces: 'Posterior tension failure opens posterior spinous/pedicle gap in kyphosis.',
    clinicalPearl: 'High association (~50%) with hollow viscus / mesenteric abdominal injury—always obtain trauma abdomen/pelvis CT!',
    recommendedApproachId: 'sp-app-posterior-midline',
    focusBoneId: 'Vertebra L1',
    focusHeightRatio: 0.50,
    cameraDistance: 0.30,
    views: SPINE_VIEWS,
    bonePlans: [
      {
        boneId: 'Vertebra L1',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'ch-sup',
            negativeFragmentId: 'ch-inf',
            normalizedPoint: [0.50, 0.50, 0.52],
            normal: [0.02, 0.08, 0.99],
            seed: 61.1,
          },
        ],
        fragments: [
          {
            id: 'ch-inf',
            label: 'Inferior L1 Body & Pedicles',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'ch-sup',
            label: 'Superior Distracted L1 Half',
            role: 'displaced',
            tintHex: ART_TINT,
            defaultDisplacement: d(0, -3.0, 6.5, 16, 0, 0),
            deformingForce: 'Flexion-distraction opening posterior tension band',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sp-c1-jefferson',
    regionId: 'spine',
    packKey: 'neck',
    name: 'Cervical C1 — Jefferson Atlas Burst Fracture',
    shortName: 'C1 Jefferson Burst',
    aoCode: 'AO 51-C1 (Jefferson)',
    classification: 'Jefferson · Anterior & Posterior Ring Burst',
    articular: true,
    mechanism: 'Pure axial load onto vertex of skull (diving / overhead impact) wedging occipital condyles into C1 lateral masses.',
    deformingForces: 'Lateral masses spread centrifugally outward; transverse atlantal ligament (TAL) rupture if combined overhang > 6.9 mm ("Rule of Spence").',
    clinicalPearl: 'Assess TAL integrity on MRI—Rule of Spence > 6.9–8.1 mm indicates unstable C1-C2 dissociation.',
    recommendedApproachId: 'sp-app-anterior-cervical',
    focusBoneId: 'Atlas (C1)',
    focusHeightRatio: 0.50,
    cameraDistance: 0.22,
    views: SPINE_VIEWS,
    bonePlans: [
      {
        boneId: 'Atlas (C1)',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'c1-left',
            negativeFragmentId: 'c1-right',
            normalizedPoint: [0.50, 0.50, 0.50],
            normal: [0.99, 0.04, 0.02],
            seed: 62.1,
          },
        ],
        fragments: [
          {
            id: 'c1-right',
            label: 'Right C1 Lateral Mass & Hemiring',
            role: 'articular',
            tintHex: ART_TINT,
            defaultDisplacement: d(-4.5, 0.5, 0, 0, 4, -5),
            deformingForce: 'Lateral centrifugal splay of C1 lateral mass',
          },
          {
            id: 'c1-left',
            label: 'Left C1 Lateral Mass & Hemiring',
            role: 'articular',
            tintHex: DIST_TINT,
            defaultDisplacement: d(4.5, 0.5, 0, 0, -4, 5),
            deformingForce: 'Lateral centrifugal splay of C1 lateral mass',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sp-c2-odontoid2',
    regionId: 'spine',
    packKey: 'neck',
    name: 'Cervical C2 — Odontoid Type II (Dens Waist)',
    shortName: 'C2 Odontoid Type II',
    aoCode: 'AO 51-C2 (Dens II)',
    classification: 'Anderson-D’Alonzo Type II · Base of Odontoid',
    articular: false,
    mechanism: 'Hyperflexion or hyperextension fall (most common geriatric C-spine fracture).',
    deformingForces: 'Dens translates posteriorly (extension) or anteriorly (flexion) with C1 ring across watershed vascular waist.',
    clinicalPearl: 'Highest nonunion rate among dens fractures (especially if displacement > 5 mm, age > 50, or posterior displacement).',
    recommendedApproachId: 'sp-app-anterior-cervical',
    focusBoneId: 'Axis (C2)',
    focusHeightRatio: 0.72,
    cameraDistance: 0.22,
    views: SPINE_VIEWS,
    bonePlans: [
      {
        boneId: 'Axis (C2)',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'c2-dens',
            negativeFragmentId: 'c2-body',
            normalizedPoint: [0.50, 0.36, 0.62],
            normal: [0.02, 0.14, 0.99],
            seed: 63.1,
          },
        ],
        fragments: [
          {
            id: 'c2-body',
            label: 'C2 Vertebral Body & Posterior Arch',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'c2-dens',
            label: 'Displaced Odontoid Process (Dens)',
            role: 'displaced',
            tintHex: ART_TINT,
            defaultDisplacement: d(0, 5.5, 1.5, -14, 0, 0),
            deformingForce: 'Posterior translation & angulation across dens waist',
          },
        ],
      },
    ],
  },
  {
    id: 'fx-sp-c2-hangman',
    regionId: 'spine',
    packKey: 'neck',
    name: 'Cervical C2 — Hangman Fracture (Pars Interarticularis)',
    shortName: 'C2 Hangman (Pars)',
    aoCode: 'AO 51-C2 (Hangman)',
    classification: 'Levine-Edwards Type II · Traumatic Spondylolisthesis',
    articular: false,
    mechanism: 'Hyperextension + axial load (MVA windshield impact) fracturing bilateral C2 pars interarticularis.',
    deformingForces: 'C2 vertebral body translates anteriorly over C3 while posterior neural arch remains behind (auto-decompressing canal).',
    clinicalPearl: 'Type IIA (severe angulation with minimal translation) is worsened by axial traction—avoid traction!',
    recommendedApproachId: 'sp-app-anterior-cervical',
    focusBoneId: 'Axis (C2)',
    focusHeightRatio: 0.50,
    cameraDistance: 0.22,
    views: SPINE_VIEWS,
    bonePlans: [
      {
        boneId: 'Axis (C2)',
        cuts: [
          {
            targetFragmentId: 'root',
            positiveFragmentId: 'hm-post',
            negativeFragmentId: 'hm-ant',
            normalizedPoint: [0.50, 0.54, 0.45],
            normal: [0.02, 0.96, 0.28],
            seed: 64.1,
          },
        ],
        fragments: [
          {
            id: 'hm-post',
            label: 'Posterior C2 Lamina & Spinous Arch',
            role: 'reference',
            tintHex: REF_TINT,
            defaultDisplacement: ZERO_FRAGMENT_DELTA,
          },
          {
            id: 'hm-ant',
            label: 'Anteriorly Subluxed C2 Body & Dens',
            role: 'displaced',
            tintHex: DIST_TINT,
            defaultDisplacement: d(0, -6.0, -1.5, 14, 0, 0),
            deformingForce: 'Anterior spondylolisthesis of C2 body over C3',
          },
        ],
      },
    ],
  },
];

const FRACTURE_BY_ID = new Map<string, OrthopaedicFracturePattern>(
  ORTHOPAEDIC_FRACTURE_CATALOG.map((fx) => [fx.id, fx]),
);

export function getFractureById(id: string | null | undefined): OrthopaedicFracturePattern | null {
  if (!id) return null;
  return FRACTURE_BY_ID.get(id) ?? null;
}

export function getFracturesForRegion(
  regionId: DissectionRegionId,
): OrthopaedicFracturePattern[] {
  return ORTHOPAEDIC_FRACTURE_CATALOG.filter((fx) => fx.regionId === regionId);
}

export function getAllFragmentsForFracture(
  pattern: OrthopaedicFracturePattern,
): (FractureFragmentMeta & { boneId: string })[] {
  const list: (FractureFragmentMeta & { boneId: string })[] = [];
  for (const bp of pattern.bonePlans) {
    for (const f of bp.fragments) {
      list.push({ ...f, boneId: bp.boneId });
    }
  }
  return list;
}

// ---------------------------------------------------------------------------
// Local Browser Case Preset Storage (`localStorage`)
// ---------------------------------------------------------------------------

export const SAVED_FRACTURE_CASES_KEY = 'orthoatlas-saved-fracture-cases-v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadSavedFractureCases(storage?: StorageLike): SavedFractureCase[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(SAVED_FRACTURE_CASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedFractureCase =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.fractureId === 'string' &&
            typeof item.reductionProgress === 'number',
        ),
    );
  } catch {
    return [];
  }
}

export function saveFractureCase(
  entry: Omit<SavedFractureCase, 'id' | 'savedAt'> & { id?: string },
  storage?: StorageLike,
): SavedFractureCase[] {
  const store = resolveStorage(storage);
  const existing = loadSavedFractureCases(store ?? undefined);
  const record: SavedFractureCase = {
    ...entry,
    id: entry.id ?? `case-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
  };
  const next = [record, ...existing.filter((c) => c.id !== record.id)].slice(0, 24);
  if (store) {
    try {
      store.setItem(SAVED_FRACTURE_CASES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return next;
}

export function deleteFractureCase(caseId: string, storage?: StorageLike): SavedFractureCase[] {
  const store = resolveStorage(storage);
  const next = loadSavedFractureCases(store ?? undefined).filter((c) => c.id !== caseId);
  if (store) {
    try {
      store.setItem(SAVED_FRACTURE_CASES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return next;
}
