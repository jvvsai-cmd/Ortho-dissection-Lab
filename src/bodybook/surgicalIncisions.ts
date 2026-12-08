/**
 * Pure 3D surgical skin-incision marking specifications and spline generator
 * for all OrthoAtlas surgical approaches.
 *
 * Coordinate convention: Three.js Y-up meters relative to pack `jointCenter`
 * (+Y superior, -Y inferior, +Z anterior, -Z posterior, -X right-lateral, +X right-medial).
 * The viewer raycasts each generated curve point along `-outwardDir` onto the intact
 * BodyBook10 surface so every incision drapes seamlessly over the 3D anatomy.
 */

import type { DissectionRegionId } from '../dissection/types';
import type { SurgicalApproachPlan } from './types';

export type IncisionCurveShape =
  | 'straight'
  | 'curved'
  | 'hockey-stick'
  | 'lazy-s'
  | 'zigzag';

export interface ApproachIncisionSpec {
  approachId: string;
  /** Short clinical marking label shown in the approach card & legend */
  markingLabel: string;
  /** Anatomical shape of the skin incision */
  shape: IncisionCurveShape;
  /** Total incision length in meters (realistic surgical scale) */
  lengthMeters: number;
  /** Outward surface normal direction (Three.js Y-up, normalized at sample time) */
  outwardDir: [number, number, number];
  /** Primary proximal-to-distal (or medial-to-lateral) axis of the incision */
  axisDir: [number, number, number];
  /** Center offset from pack jointCenter in Three.js Y-up meters */
  centerOffset: [number, number, number];
  /** Optional transverse bow vector for curved / hockey-stick / lazy-s incisions */
  bowDir?: [number, number, number];
  /** Magnitude of bow/curve deviation in meters */
  bowMeters?: number;
  /** Optional proximal/distal ratio (0.5 = centered; >0.5 extends more proximally) */
  proximalFraction?: number;
}

export interface SampledIncisionPoint {
  point: [number, number, number];
  /** Normalized tangent along the incision curve */
  tangent: [number, number, number];
  /** Outward raycast direction (from inside limb toward skin surface) */
  outwardDir: [number, number, number];
}

function normalize3(v: readonly [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len < 1e-6) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

const REGION_DEFAULT_LENGTH_M: Record<DissectionRegionId, number> = {
  hip: 0.17,
  shoulder: 0.14,
  knee: 0.16,
  elbow: 0.11,
  wrist: 0.1,
  ankle: 0.11,
  foot: 0.09,
  spine: 0.14,
  hand: 0.065,
};

/**
 * Curated textbook surgical incision markings for flagship orthopaedic approaches.
 */
const CURATED_INCISIONS: Record<string, Omit<ApproachIncisionSpec, 'approachId'>> = {
  // === HIP & PROXIMAL FEMUR ===
  'hp-app-hardinge': {
    markingLabel: 'Longitudinal lateral incision centered over Greater Trochanter (5 cm prox / 8 cm dist)',
    shape: 'straight',
    lengthMeters: 0.18,
    outwardDir: [-0.98, 0.0, 0.18],
    axisDir: [0.0, 1.0, 0.04],
    centerOffset: [-0.04, -0.02, 0.0],
    proximalFraction: 0.42,
  },
  'hp-app-posterior': {
    markingLabel: 'Curved posterolateral incision: 5 cm dist to GT → post edge of GT → curved toward PSIS',
    shape: 'curved',
    lengthMeters: 0.19,
    outwardDir: [-0.66, 0.05, -0.75],
    axisDir: [0.08, 0.96, -0.24],
    centerOffset: [-0.03, 0.0, -0.03],
    bowDir: [0.55, 0.0, -0.83],
    bowMeters: 0.038,
    proximalFraction: 0.55,
  },
  'hp-app-anterior': {
    markingLabel: 'Oblique Hueter incision: 2 cm distal & lateral to ASIS directed toward fibular head',
    shape: 'straight',
    lengthMeters: 0.15,
    outwardDir: [-0.45, 0.0, 0.89],
    axisDir: [0.18, 0.98, 0.0],
    centerOffset: [-0.02, -0.02, 0.04],
    proximalFraction: 0.45,
  },
  'hp-app-watson-jones': {
    markingLabel: 'Anterolateral curved incision: 2.5 cm post-dist to ASIS → anterior border of GT → shaft',
    shape: 'curved',
    lengthMeters: 0.17,
    outwardDir: [-0.84, 0.04, 0.54],
    axisDir: [0.06, 0.99, 0.12],
    centerOffset: [-0.03, -0.01, 0.02],
    bowDir: [-0.45, 0.0, 0.89],
    bowMeters: 0.022,
  },
  'hp-app-lateral-subvastus': {
    markingLabel: 'Straight direct lateral incision from GT base distally along lateral femoral shaft',
    shape: 'straight',
    lengthMeters: 0.2,
    outwardDir: [-0.98, 0.0, 0.15],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.04, -0.1, 0.0],
    proximalFraction: 0.35,
  },
  'hp-app-ilioinguinal-stoppa': {
    markingLabel: 'Curved intrapelvic / Pfannenstiel incision 2 cm proximal to pubic symphysis',
    shape: 'curved',
    lengthMeters: 0.15,
    outwardDir: [-0.28, 0.1, 0.95],
    axisDir: [0.92, 0.26, -0.28],
    centerOffset: [0.04, 0.06, 0.05],
    bowDir: [0.0, -0.95, 0.3],
    bowMeters: 0.022,
  },

  // === SHOULDER & CLAVICLE ===
  'sh-app-deltopectoral': {
    markingLabel: 'Oblique deltopectoral groove: coracoid process → anterior deltoid tuberosity',
    shape: 'straight',
    lengthMeters: 0.15,
    outwardDir: [-0.42, 0.06, 0.9],
    axisDir: [0.24, 0.96, 0.12],
    centerOffset: [0.0, -0.03, 0.04],
    proximalFraction: 0.45,
  },
  'sh-app-lateral': {
    markingLabel: 'Anterolateral MacKenzie incision: anterolateral acromion → 5 cm distal (axillary n. safe limit)',
    shape: 'straight',
    lengthMeters: 0.095,
    outwardDir: [-0.94, 0.1, 0.32],
    axisDir: [0.04, 0.99, 0.06],
    centerOffset: [-0.03, -0.02, 0.01],
    proximalFraction: 0.45,
  },
  'sh-app-posterior': {
    markingLabel: 'Vertical/curved posterior incision: 2 cm medial to posterolateral acromion corner',
    shape: 'curved',
    lengthMeters: 0.12,
    outwardDir: [-0.42, 0.06, -0.9],
    axisDir: [0.1, 0.99, 0.0],
    centerOffset: [0.01, -0.02, -0.04],
    bowDir: [-0.9, 0.0, 0.42],
    bowMeters: 0.016,
  },
  'sh-app-clavicle': {
    markingLabel: 'Transverse subcutaneous incision centered directly along anterior-superior clavicle',
    shape: 'curved',
    lengthMeters: 0.13,
    outwardDir: [-0.15, 0.38, 0.91],
    axisDir: [0.96, -0.18, 0.18],
    centerOffset: [0.06, 0.065, 0.03],
    bowDir: [0.0, 0.92, -0.38],
    bowMeters: 0.012,
  },
  'sh-app-anterolateral-humeral': {
    markingLabel: 'Extended anterolateral incision: coracoid → lateral biceps border down humeral shaft',
    shape: 'straight',
    lengthMeters: 0.19,
    outwardDir: [-0.55, 0.0, 0.83],
    axisDir: [0.12, 0.99, 0.06],
    centerOffset: [-0.02, -0.1, 0.03],
    proximalFraction: 0.4,
  },

  // === KNEE ===
  'kn-app-mpp': {
    markingLabel: 'Anterior midline incision (5 cm prox patella → tibial tubercle) with medial parapatellar arthrotomy',
    shape: 'curved',
    lengthMeters: 0.18,
    outwardDir: [0.24, 0.0, 0.97],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.01, 0.0, 0.04],
    bowDir: [0.96, 0.0, -0.24],
    bowMeters: 0.022,
  },
  'kn-app-anlat': {
    markingLabel: 'Hockey-stick anterolateral incision: lateral epicondyle → Gerdy tubercle → ant crest tibia',
    shape: 'hockey-stick',
    lengthMeters: 0.16,
    outwardDir: [-0.84, 0.0, 0.54],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.02, -0.05, 0.02],
    bowDir: [0.45, 0.0, 0.89],
    bowMeters: 0.026,
  },
  'kn-app-swashbuckler': {
    markingLabel: 'Lateral parapatellar incision curving gently lateral to patella toward tibial tubercle',
    shape: 'curved',
    lengthMeters: 0.18,
    outwardDir: [-0.66, 0.0, 0.75],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.02, 0.02, 0.03],
    bowDir: [-0.75, 0.0, -0.66],
    bowMeters: 0.022,
  },
  'kn-app-posteromedial': {
    markingLabel: 'Posteromedial longitudinal incision along posteromedial tibial crest',
    shape: 'straight',
    lengthMeters: 0.15,
    outwardDir: [0.85, 0.0, -0.52],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.02, -0.04, -0.02],
  },
  'kn-app-plc': {
    markingLabel: 'Curved lateral hockey-stick: lateral epicondyle → midway between Gerdy tubercle & fibular head',
    shape: 'curved',
    lengthMeters: 0.15,
    outwardDir: [-0.93, 0.0, -0.36],
    axisDir: [0.0, 1.0, 0.05],
    centerOffset: [-0.03, -0.02, -0.01],
    bowDir: [0.36, 0.0, -0.93],
    bowMeters: 0.018,
  },
  'kn-app-burks-schaffer': {
    markingLabel: 'Inverted L-shaped posterior incision: horizontal flexion crease → medial gastroc border',
    shape: 'hockey-stick',
    lengthMeters: 0.14,
    outwardDir: [0.28, 0.0, -0.96],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.01, -0.02, -0.04],
    bowDir: [-0.95, 0.0, -0.28],
    bowMeters: 0.028,
  },

  // === ELBOW & FOREARM ===
  'el-app-kocher': {
    markingLabel: 'Oblique lateral Kocher incision: lateral supracondylar ridge → radial head → prox ulna',
    shape: 'curved',
    lengthMeters: 0.11,
    outwardDir: [-0.89, 0.0, -0.45],
    axisDir: [0.08, 0.99, -0.12],
    centerOffset: [-0.02, -0.01, -0.01],
    bowDir: [0.45, 0.0, -0.89],
    bowMeters: 0.014,
  },
  'el-app-kaplan': {
    markingLabel: 'Straight lateral Kaplan incision: lateral epicondyle directed toward Lister tubercle',
    shape: 'straight',
    lengthMeters: 0.1,
    outwardDir: [-0.91, 0.0, 0.41],
    axisDir: [0.0, 1.0, 0.08],
    centerOffset: [-0.02, -0.01, 0.01],
  },
  'el-app-posterior': {
    markingLabel: 'Posterior midline incision curving gently radially around the olecranon tip',
    shape: 'curved',
    lengthMeters: 0.14,
    outwardDir: [-0.2, 0.0, -0.98],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.0, 0.0, -0.03],
    bowDir: [-0.98, 0.0, 0.2],
    bowMeters: 0.016,
  },
  'el-app-medial-hotchkiss': {
    markingLabel: 'Medial incision centered over medial epicondyle (anterior to ulnar nerve)',
    shape: 'curved',
    lengthMeters: 0.11,
    outwardDir: [0.95, 0.0, 0.3],
    axisDir: [0.0, 1.0, 0.06],
    centerOffset: [0.02, 0.0, 0.01],
    bowDir: [-0.3, 0.0, 0.95],
    bowMeters: 0.012,
  },
  'el-app-anterior-henry': {
    markingLabel: 'Lazy-S anterior cubital incision crossing flexion crease obliquely',
    shape: 'lazy-s',
    lengthMeters: 0.12,
    outwardDir: [-0.1, 0.0, 0.99],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.0, 0.0, 0.03],
    bowDir: [-0.99, 0.0, -0.1],
    bowMeters: 0.018,
  },
  'wr-app-henry': {
    markingLabel: 'Volar Henry incision along radial border of FCR tendon toward radial styloid',
    shape: 'straight',
    lengthMeters: 0.12,
    outwardDir: [-0.28, 0.0, 0.96],
    axisDir: [0.04, 0.99, 0.0],
    centerOffset: [-0.01, -0.07, 0.02],
  },
  'wr-app-thompson': {
    markingLabel: 'Dorsal Thompson line: lateral epicondyle directly to Lister tubercle',
    shape: 'straight',
    lengthMeters: 0.12,
    outwardDir: [-0.28, 0.0, -0.96],
    axisDir: [0.04, 0.99, 0.0],
    centerOffset: [-0.01, -0.06, -0.02],
  },
  'wr-app-ulna-subcut': {
    markingLabel: 'Straight subcutaneous incision along dorsal ulnar border (ECU–FCU interval)',
    shape: 'straight',
    lengthMeters: 0.12,
    outwardDir: [0.74, 0.0, -0.67],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.02, -0.06, -0.02],
  },
  'wr-app-dorsal-wrist': {
    markingLabel: 'Dorsal midline wrist incision centered directly over Lister tubercle',
    shape: 'straight',
    lengthMeters: 0.085,
    outwardDir: [-0.2, 0.0, -0.98],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.01, -0.13, -0.02],
  },
  'wr-app-volar-ulnar': {
    markingLabel: 'Volar ulnar incision along radial border of FCU curving across Guyon canal',
    shape: 'curved',
    lengthMeters: 0.095,
    outwardDir: [0.28, 0.0, 0.96],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.015, -0.12, 0.02],
    bowDir: [0.96, 0.0, -0.28],
    bowMeters: 0.01,
  },

  // === ANKLE & FOOT ===
  'an-app-lateral': {
    markingLabel: 'Direct lateral incision centered over distal fibula & lateral malleolus',
    shape: 'straight',
    lengthMeters: 0.12,
    outwardDir: [-0.95, 0.0, 0.3],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.02, 0.03, 0.0],
  },
  'an-app-posterolateral': {
    markingLabel: 'Posterolateral incision midway between posterior fibular border & lateral Achilles',
    shape: 'straight',
    lengthMeters: 0.12,
    outwardDir: [-0.62, 0.0, -0.78],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.02, 0.03, -0.02],
  },
  'an-app-anteromedial': {
    markingLabel: 'Anteromedial pilon incision 1 cm lateral to tibial crest curving over medial malleolus',
    shape: 'curved',
    lengthMeters: 0.12,
    outwardDir: [0.82, 0.0, 0.57],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.02, 0.03, 0.02],
    bowDir: [-0.57, 0.0, 0.82],
    bowMeters: 0.014,
  },
  'an-app-anterolateral-pilon': {
    markingLabel: 'Anterolateral Böhler incision aligned with 4th metatarsal over Chaput tubercle',
    shape: 'straight',
    lengthMeters: 0.12,
    outwardDir: [-0.56, 0.0, 0.83],
    axisDir: [0.0, 0.98, 0.2],
    centerOffset: [-0.02, 0.03, 0.03],
  },
  'an-app-posteromedial': {
    markingLabel: 'Posteromedial incision midway between medial malleolus & Achilles tendon',
    shape: 'curved',
    lengthMeters: 0.11,
    outwardDir: [0.76, 0.0, -0.65],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.02, 0.02, -0.02],
    bowDir: [0.65, 0.0, 0.76],
    bowMeters: 0.014,
  },
  'ft-app-extensile': {
    markingLabel: 'Full-thickness L-shaped extensile lateral calcaneal incision (rounded 90° corner)',
    shape: 'hockey-stick',
    lengthMeters: 0.11,
    outwardDir: [-0.99, 0.0, -0.06],
    axisDir: [0.0, 0.76, 0.65],
    centerOffset: [-0.03, -0.02, 0.0],
    bowDir: [0.0, -0.65, 0.76],
    bowMeters: 0.026,
  },
  'ft-app-lisfranc': {
    markingLabel: 'Dorsal longitudinal incision over 1st–2nd intermetatarsal interval',
    shape: 'straight',
    lengthMeters: 0.085,
    outwardDir: [-0.15, 0.92, 0.36],
    axisDir: [0.05, -0.34, 0.94],
    centerOffset: [0.0, -0.03, 0.08],
  },
  'ft-app-sinus-tarsi': {
    markingLabel: 'Oblique 4 cm sinus tarsi incision from lateral malleolus tip toward 4th MT base',
    shape: 'straight',
    lengthMeters: 0.065,
    outwardDir: [-0.94, 0.2, 0.28],
    axisDir: [0.0, -0.36, 0.93],
    centerOffset: [-0.03, -0.02, 0.03],
  },
  'ft-app-talar-neck-dual': {
    markingLabel: 'Anteromedial talar neck incision (medial malleolus → navicular tuberosity)',
    shape: 'straight',
    lengthMeters: 0.08,
    outwardDir: [0.74, 0.35, 0.57],
    axisDir: [0.0, -0.38, 0.92],
    centerOffset: [0.02, -0.01, 0.04],
  },
  'ft-app-medial-navicular': {
    markingLabel: 'Medial utility incision from medial malleolus tip to 1st tarsometatarsal joint',
    shape: 'straight',
    lengthMeters: 0.085,
    outwardDir: [0.95, 0.15, 0.28],
    axisDir: [0.0, -0.3, 0.95],
    centerOffset: [0.03, -0.02, 0.05],
  },

  // === SPINE & CERVICAL ===
  'sp-app-midline': {
    markingLabel: 'Posterior midline incision directly over lumbar spinous processes',
    shape: 'straight',
    lengthMeters: 0.16,
    outwardDir: [0.0, 0.0, -1.0],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.0, 0.01, -0.04],
  },
  'sp-app-wiltse': {
    markingLabel: 'Paraspinal Wiltse incision 3–4 cm lateral to midline (Multifidus–Longissimus plane)',
    shape: 'straight',
    lengthMeters: 0.14,
    outwardDir: [-0.35, 0.0, -0.94],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.038, 0.01, -0.04],
  },
  'sp-app-smith-robinson': {
    markingLabel: 'Transverse anterior cervical crease incision (midline to anterior border of SCM)',
    shape: 'curved',
    lengthMeters: 0.075,
    outwardDir: [-0.35, 0.0, 0.94],
    axisDir: [0.94, 0.0, 0.35],
    centerOffset: [-0.02, -0.01, 0.04],
    bowDir: [0.0, -1.0, 0.0],
    bowMeters: 0.008,
  },
  'sp-app-post-cervical': {
    markingLabel: 'Posterior cervical midline incision: external occipital protuberance → C7 spinous process',
    shape: 'straight',
    lengthMeters: 0.11,
    outwardDir: [0.0, 0.0, -1.0],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.0, 0.0, -0.04],
  },

  // === HAND ===
  'ha-app-bruner': {
    markingLabel: 'Volar carpal tunnel / Bruner zig-zag incision ulnar to thenar crease',
    shape: 'zigzag',
    lengthMeters: 0.075,
    outwardDir: [0.0, 0.0, 1.0],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.0, -0.01, 0.02],
    bowDir: [1.0, 0.0, 0.0],
    bowMeters: 0.009,
  },
  'ha-app-dorsal': {
    markingLabel: 'Dorsal longitudinal metacarpal incision between extensor tendons',
    shape: 'straight',
    lengthMeters: 0.065,
    outwardDir: [0.0, 0.0, -1.0],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [0.0, 0.0, -0.02],
  },
  'ha-app-wagner-cmc': {
    markingLabel: 'Curved radial Wagner incision along glabrous-nonglabrous border of 1st metacarpal',
    shape: 'curved',
    lengthMeters: 0.06,
    outwardDir: [-0.82, 0.0, 0.57],
    axisDir: [0.28, 0.96, 0.0],
    centerOffset: [-0.03, 0.0, 0.02],
    bowDir: [0.57, 0.0, 0.82],
    bowMeters: 0.01,
  },
  'ha-app-midaxial': {
    markingLabel: 'Mid-axial digital incision connecting dorsal apices of DIP / PIP flexion creases',
    shape: 'straight',
    lengthMeters: 0.055,
    outwardDir: [-0.62, 0.0, 0.78],
    axisDir: [0.0, 1.0, 0.0],
    centerOffset: [-0.02, -0.04, 0.01],
  },
};

/**
 * Resolves the 3D surgical skin-incision specification for any SurgicalApproachPlan.
 */
export function getApproachIncisionSpec(plan: SurgicalApproachPlan): ApproachIncisionSpec {
  const curated = CURATED_INCISIONS[plan.approachId];
  if (curated) {
    return { approachId: plan.approachId, ...curated };
  }

  // Deterministic anatomical fallback derived from Stage 1 camera vector
  const camOff = plan.stages[0]?.cameraOffset?.offset ?? [-0.4, 0.05, 0.25];
  const outwardDir = normalize3([camOff[0], camOff[1] * 0.25, camOff[2]]);
  const axisDir: [number, number, number] = [0, 1, 0];
  const lengthMeters = REGION_DEFAULT_LENGTH_M[plan.regionId] ?? 0.13;

  return {
    approachId: plan.approachId,
    markingLabel: plan.stages[0]?.operativeAction ?? plan.name,
    shape: 'straight',
    lengthMeters,
    outwardDir,
    axisDir,
    centerOffset: [0, 0, 0],
  };
}

/**
 * Samples smooth 3D curve waypoints (in Three.js Y-up meters around `jointCenterThree`)
 * for an approach's skin incision marking line prior to surface raycast draping.
 */
export function sampleIncisionCurve(
  spec: ApproachIncisionSpec,
  jointCenterThree: readonly [number, number, number],
  sampleCount = 25,
): SampledIncisionPoint[] {
  const count = Math.max(5, sampleCount);
  const outward = normalize3(spec.outwardDir);
  const axis = normalize3(spec.axisDir);
  const bow = spec.bowDir
    ? normalize3(spec.bowDir)
    : normalize3(cross3(axis, outward));
  const bowMag = spec.bowMeters ?? 0;
  const proxFrac = spec.proximalFraction ?? 0.5;

  const cx = jointCenterThree[0] + spec.centerOffset[0];
  const cy = jointCenterThree[1] + spec.centerOffset[1];
  const cz = jointCenterThree[2] + spec.centerOffset[2];

  const rawPoints: [number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1); // 0 = distal, 1 = proximal
    const s = (u - (1 - proxFrac)) * spec.lengthMeters;

    let b = 0;
    if (spec.shape === 'curved') {
      // Smooth single-arch surgical curve (peaks cleanly near mid-incision or proximal limb)
      b = Math.sin(Math.PI * u) * bowMag;
    } else if (spec.shape === 'hockey-stick') {
      // Straight proximal limb bending smoothly into an angled distal/horizontal limb
      const bend = u < 0.35 ? Math.pow((0.35 - u) / 0.35, 1.65) : 0;
      b = bend * bowMag;
    } else if (spec.shape === 'lazy-s') {
      b = Math.sin(2 * Math.PI * u) * bowMag;
    } else if (spec.shape === 'zigzag') {
      // Bruner zig-zag: 3 crisp angular limbs
      const phase = (u * 3) % 1;
      const tri = phase < 0.5 ? phase * 4 - 1 : 3 - phase * 4;
      b = tri * bowMag;
    }

    rawPoints.push([
      cx + axis[0] * s + bow[0] * b,
      cy + axis[1] * s + bow[1] * b,
      cz + axis[2] * s + bow[2] * b,
    ]);
  }

  return rawPoints.map((pt, idx) => {
    const prev = rawPoints[Math.max(0, idx - 1)];
    const next = rawPoints[Math.min(rawPoints.length - 1, idx + 1)];
    const tangent = normalize3([
      next[0] - prev[0],
      next[1] - prev[1],
      next[2] - prev[2],
    ]);
    return { point: pt, tangent, outwardDir: outward };
  });
}
