/**
 * Functional & anatomical grouping + sequential ordering for Biomechanics muscles.
 * Ensures muscles belonging to the same functional unit (e.g., Short External Rotators:
 * Piriformis -> Superior Gemellus -> Obturator Internus -> Inferior Gemellus ->
 * Obturator Externus -> Quadratus Femoris; or Hip Adductors: Adductor Longus -> Brevis ->
 * Magnus -> Minimus -> Gracilis) always appear grouped together in exact anatomical sequence.
 */

import type { BodyBookPackKey } from './types';

export interface BiomechanicsMuscleItem {
  id: string;
  ratio: number | null;
}

export interface MuscleFunctionalGroup {
  key: string;
  title: string;
  subtitle: string;
  items: BiomechanicsMuscleItem[];
}

interface MuscleRule {
  pattern: RegExp;
  groupKey: string;
  /** Sequential order within the group (lower appears first). */
  order: number;
}

interface GroupDefinition {
  key: string;
  title: string;
  subtitle: string;
  defaultPriority: number;
}

const GROUP_DEFS: Record<string, GroupDefinition> = {
  // Hip & Pelvis
  'hip-gluteals': {
    key: 'hip-gluteals',
    title: 'Gluteals & Hip Abductors',
    subtitle: 'Abduction · Extension · Pelvic stabilization',
    defaultPriority: 10,
  },
  'hip-rotators': {
    key: 'hip-rotators',
    title: 'Short External Rotators',
    subtitle: 'External rotation · Posterior hip stability',
    defaultPriority: 11,
  },
  'hip-flexors': {
    key: 'hip-flexors',
    title: 'Hip Flexors (Anterior)',
    subtitle: 'Hip flexion · Anterior stabilization',
    defaultPriority: 12,
  },
  'hip-adductors': {
    key: 'hip-adductors',
    title: 'Hip Adductors (Medial Thigh)',
    subtitle: 'Adduction · Medial stabilization',
    defaultPriority: 13,
  },
  'thigh-quadriceps': {
    key: 'thigh-quadriceps',
    title: 'Quadriceps & Extensor Mechanism',
    subtitle: 'Knee extension · Rectus femoris flexes hip',
    defaultPriority: 14,
  },
  'thigh-hamstrings': {
    key: 'thigh-hamstrings',
    title: 'Hamstrings & Knee Flexors',
    subtitle: 'Hip extension · Knee flexion',
    defaultPriority: 15,
  },

  // Leg, Ankle & Foot
  'leg-posterior-superficial': {
    key: 'leg-posterior-superficial',
    title: 'Posterior Leg — Superficial (Plantarflexors)',
    subtitle: 'Ankle plantarflexion · Push-off',
    defaultPriority: 20,
  },
  'leg-posterior-deep': {
    key: 'leg-posterior-deep',
    title: 'Posterior Leg — Deep (Inverters & Flexors)',
    subtitle: 'Inversion · Toe flexion · Arch support',
    defaultPriority: 21,
  },
  'leg-anterior': {
    key: 'leg-anterior',
    title: 'Anterior Leg (Dorsiflexors)',
    subtitle: 'Ankle dorsiflexion · Toe extension',
    defaultPriority: 22,
  },
  'leg-lateral': {
    key: 'leg-lateral',
    title: 'Lateral Leg (Everters)',
    subtitle: 'Foot eversion · Lateral stability',
    defaultPriority: 23,
  },
  'foot-intrinsics': {
    key: 'foot-intrinsics',
    title: 'Intrinsic Foot Muscles',
    subtitle: 'Arch control · Intrinsic toe motion',
    defaultPriority: 24,
  },
  'ankle-retinacula': {
    key: 'ankle-retinacula',
    title: 'Ankle Retinacula & Tendon Sheaths',
    subtitle: 'Tendon restraint · Pulley support',
    defaultPriority: 25,
  },

  // Shoulder & Scapula
  'shoulder-rotator-cuff': {
    key: 'shoulder-rotator-cuff',
    title: 'Rotator Cuff (SITS)',
    subtitle: 'Dynamic GH stability · Rotation & abduction',
    defaultPriority: 30,
  },
  'shoulder-deltoid': {
    key: 'shoulder-deltoid',
    title: 'Deltoid & Scapulohumeral',
    subtitle: 'Abduction · Flexion · Adduction',
    defaultPriority: 31,
  },
  'shoulder-axiohumeral': {
    key: 'shoulder-axiohumeral',
    title: 'Axiohumeral Prime Movers',
    subtitle: 'Adduction · Internal rotation · Extension',
    defaultPriority: 32,
  },
  'shoulder-scapular': {
    key: 'shoulder-scapular',
    title: 'Scapular Stabilizers (Axioscapular)',
    subtitle: 'Elevation · Retraction · Protraction',
    defaultPriority: 33,
  },

  // Arm, Elbow & Forearm
  'elbow-flexors': {
    key: 'elbow-flexors',
    title: 'Elbow Flexors (Anterior Arm)',
    subtitle: 'Elbow flexion · Forearm supination',
    defaultPriority: 40,
  },
  'elbow-extensors': {
    key: 'elbow-extensors',
    title: 'Elbow Extensors (Posterior Arm)',
    subtitle: 'Elbow extension',
    defaultPriority: 41,
  },
  'forearm-pronator-supinator': {
    key: 'forearm-pronator-supinator',
    title: 'Pronators & Supinators',
    subtitle: 'Forearm pronation & supination',
    defaultPriority: 42,
  },
  'forearm-flexors': {
    key: 'forearm-flexors',
    title: 'Wrist & Finger Flexors (Volar)',
    subtitle: 'Wrist flexion · Grip & thumb flexion',
    defaultPriority: 43,
  },
  'forearm-extensors': {
    key: 'forearm-extensors',
    title: 'Wrist & Finger Extensors (Dorsal)',
    subtitle: 'Wrist extension · Finger & thumb extension',
    defaultPriority: 44,
  },

  // Hand Intrinsics
  'hand-thenar': {
    key: 'hand-thenar',
    title: 'Thenar & Thumb Intrinsics',
    subtitle: 'Opposition · Abduction · Pinch',
    defaultPriority: 50,
  },
  'hand-hypothenar': {
    key: 'hand-hypothenar',
    title: 'Hypothenar Muscles',
    subtitle: '5th digit abduction, flexion & opposition',
    defaultPriority: 51,
  },
  'hand-intrinsics': {
    key: 'hand-intrinsics',
    title: 'Lumbricals & Interossei',
    subtitle: 'MCP flexion · IP extension · Finger spread',
    defaultPriority: 52,
  },

  // Spine, Trunk & Neck
  'neck-anterior-lateral': {
    key: 'neck-anterior-lateral',
    title: 'Cervical Flexors & Scalenes',
    subtitle: 'Neck flexion · Lateral bending · Rotation',
    defaultPriority: 60,
  },
  'neck-posterior': {
    key: 'neck-posterior',
    title: 'Posterior Neck & Suboccipitals',
    subtitle: 'Neck extension · Ipsilateral rotation',
    defaultPriority: 61,
  },
  'spine-erector-spinae': {
    key: 'spine-erector-spinae',
    title: 'Erector Spinae (Superficial Extensors)',
    subtitle: 'Spinal extension · Lateral flexion',
    defaultPriority: 62,
  },
  'spine-deep-paraspinal': {
    key: 'spine-deep-paraspinal',
    title: 'Deep Segmental Stabilizers',
    subtitle: 'Segmental rotation · Postural stability',
    defaultPriority: 63,
  },
  'trunk-core-abdominal': {
    key: 'trunk-core-abdominal',
    title: 'Core & Abdominal Wall',
    subtitle: 'Trunk flexion · Rotation · Stabilization',
    defaultPriority: 64,
  },
  'thorax-respiratory': {
    key: 'thorax-respiratory',
    title: 'Thoracic Wall & Intercostals',
    subtitle: 'Rib cage mechanics · Respiration',
    defaultPriority: 70,
  },
  'pelvic-floor': {
    key: 'pelvic-floor',
    title: 'Pelvic Floor',
    subtitle: 'Pelvic support',
    defaultPriority: 75,
  },
  'head-neck-facial': {
    key: 'head-neck-facial',
    title: 'Craniofacial, Jaw & Pharyngeal',
    subtitle: 'Mastication · Facial · Swallow',
    defaultPriority: 80,
  },
  other: {
    key: 'other',
    title: 'Additional Regional Muscles',
    subtitle: 'Regional soft-tissue structures',
    defaultPriority: 99,
  },
};

/**
 * Pack-specific group ordering so the primary biomechanical prime movers of the
 * selected joint always appear right at the top of the Biomechanics panel.
 */
const PACK_GROUP_PRIORITY: Partial<Record<BodyBookPackKey, readonly string[]>> = {
  hip: [
    'hip-gluteals',
    'hip-rotators',
    'hip-flexors',
    'hip-adductors',
    'thigh-hamstrings',
    'thigh-quadriceps',
  ],
  knee: [
    'thigh-quadriceps',
    'thigh-hamstrings',
    'hip-flexors',
    'hip-adductors',
    'hip-gluteals',
    'leg-posterior-superficial',
    'leg-posterior-deep',
    'leg-anterior',
    'leg-lateral',
  ],
  ankle: [
    'leg-posterior-superficial',
    'leg-posterior-deep',
    'leg-anterior',
    'leg-lateral',
    'foot-intrinsics',
    'ankle-retinacula',
  ],
  shoulder: [
    'shoulder-rotator-cuff',
    'shoulder-deltoid',
    'shoulder-axiohumeral',
    'shoulder-scapular',
    'elbow-flexors',
    'elbow-extensors',
  ],
  elbow: [
    'elbow-flexors',
    'elbow-extensors',
    'forearm-pronator-supinator',
    'forearm-flexors',
    'forearm-extensors',
    'shoulder-deltoid',
  ],
  forearm: [
    'forearm-pronator-supinator',
    'forearm-flexors',
    'forearm-extensors',
    'elbow-flexors',
    'elbow-extensors',
  ],
  hand: [
    'hand-thenar',
    'hand-hypothenar',
    'hand-intrinsics',
    'forearm-flexors',
    'forearm-extensors',
  ],
  hand_thumb: [
    'hand-thenar',
    'hand-intrinsics',
    'hand-hypothenar',
    'forearm-flexors',
    'forearm-extensors',
  ],
  hand_wrist: [
    'forearm-flexors',
    'forearm-extensors',
    'hand-thenar',
    'hand-hypothenar',
    'hand-intrinsics',
  ],
  spine: [
    'spine-erector-spinae',
    'spine-deep-paraspinal',
    'trunk-core-abdominal',
  ],
  neck: [
    'neck-anterior-lateral',
    'neck-posterior',
    'shoulder-scapular',
    'spine-erector-spinae',
    'spine-deep-paraspinal',
  ],
  neck_rot: [
    'neck-anterior-lateral',
    'neck-posterior',
    'shoulder-scapular',
    'spine-erector-spinae',
    'spine-deep-paraspinal',
  ],
  neck_bend: [
    'neck-anterior-lateral',
    'neck-posterior',
    'shoulder-scapular',
    'spine-erector-spinae',
    'spine-deep-paraspinal',
  ],
};

/**
 * Ordered matching rules. Checked top-to-bottom; first match wins.
 * Order numbers encode exact anatomical sequence within each functional group.
 */
const MUSCLE_RULES: readonly MuscleRule[] = [
  // 1. Gluteals & Hip Abductors (superficial -> deep -> lateral fascial tensor)
  { pattern: /\bgluteus maximus\b/i, groupKey: 'hip-gluteals', order: 1 },
  { pattern: /\bgluteus medius\b/i, groupKey: 'hip-gluteals', order: 2 },
  { pattern: /\bgluteus minimus\b/i, groupKey: 'hip-gluteals', order: 3 },
  { pattern: /\btensor fasciae latae\b/i, groupKey: 'hip-gluteals', order: 4 },
  { pattern: /\biliotibial tract\b/i, groupKey: 'hip-gluteals', order: 5 },

  // 2. Short External Rotators (exact superior-to-inferior sequence)
  { pattern: /\bpiriformis\b/i, groupKey: 'hip-rotators', order: 1 },
  { pattern: /\bsuperior gemellus\b/i, groupKey: 'hip-rotators', order: 2 },
  { pattern: /\bobturator internus\b/i, groupKey: 'hip-rotators', order: 3 },
  { pattern: /\binferior gemellus\b/i, groupKey: 'hip-rotators', order: 4 },
  { pattern: /\bobturator externus\b/i, groupKey: 'hip-rotators', order: 5 },
  { pattern: /\bquadratus femoris\b/i, groupKey: 'hip-rotators', order: 6 },

  // 3. Hip Flexors (Anterior)
  { pattern: /\bpsoas major\b/i, groupKey: 'hip-flexors', order: 1 },
  { pattern: /\bpsoas minor\b/i, groupKey: 'hip-flexors', order: 2 },
  { pattern: /\biliacus\b/i, groupKey: 'hip-flexors', order: 3 },
  { pattern: /\bpectineus\b/i, groupKey: 'hip-flexors', order: 4 },
  { pattern: /\bsartorius\b/i, groupKey: 'hip-flexors', order: 5 },

  // 4. Hip Adductors (superficial -> middle -> deep -> medial strap)
  { pattern: /\badductor longus\b/i, groupKey: 'hip-adductors', order: 1 },
  { pattern: /\badductor brevis\b/i, groupKey: 'hip-adductors', order: 2 },
  { pattern: /\badductor magnus\b/i, groupKey: 'hip-adductors', order: 3 },
  { pattern: /\badductor minimus\b/i, groupKey: 'hip-adductors', order: 4 },
  { pattern: /\bgracilis\b/i, groupKey: 'hip-adductors', order: 5 },

  // 5. Quadriceps & Extensor Mechanism
  { pattern: /\brectus femoris\b/i, groupKey: 'thigh-quadriceps', order: 1 },
  { pattern: /\bvastus lateralis\b/i, groupKey: 'thigh-quadriceps', order: 2 },
  { pattern: /\bvastus intermedius\b/i, groupKey: 'thigh-quadriceps', order: 3 },
  { pattern: /\bvastus medialis\b/i, groupKey: 'thigh-quadriceps', order: 4 },
  { pattern: /\bmedial patellar retinaculum\b/i, groupKey: 'thigh-quadriceps', order: 5 },
  { pattern: /\blateral patellar retinaculum\b/i, groupKey: 'thigh-quadriceps', order: 6 },

  // 6. Hamstrings & Knee Flexors
  { pattern: /\blong head of biceps femoris\b/i, groupKey: 'thigh-hamstrings', order: 1 },
  { pattern: /\bshort head of biceps femoris\b/i, groupKey: 'thigh-hamstrings', order: 2 },
  { pattern: /\bsemitendinosus\b/i, groupKey: 'thigh-hamstrings', order: 3 },
  { pattern: /\bsemimembranosus\b/i, groupKey: 'thigh-hamstrings', order: 4 },
  { pattern: /\bpopliteus\b/i, groupKey: 'thigh-hamstrings', order: 5 },

  // 7. Posterior Leg — Superficial (Plantarflexors)
  { pattern: /\bmedial head of gastrocnemius\b/i, groupKey: 'leg-posterior-superficial', order: 1 },
  { pattern: /\blateral head of gastrocnemius\b/i, groupKey: 'leg-posterior-superficial', order: 2 },
  { pattern: /\bsoleus\b/i, groupKey: 'leg-posterior-superficial', order: 3 },
  { pattern: /\bplantaris\b/i, groupKey: 'leg-posterior-superficial', order: 4 },
  { pattern: /\bcalcaneal tendon\b/i, groupKey: 'leg-posterior-superficial', order: 5 },

  // 8. Posterior Leg — Deep
  { pattern: /\btibialis posterior\b/i, groupKey: 'leg-posterior-deep', order: 1 },
  { pattern: /\bflexor digitorum longus\b/i, groupKey: 'leg-posterior-deep', order: 2 },
  { pattern: /\bflexor hallucis longus\b/i, groupKey: 'leg-posterior-deep', order: 3 },

  // 9. Anterior Leg (Dorsiflexors)
  { pattern: /\btibialis anterior\b/i, groupKey: 'leg-anterior', order: 1 },
  { pattern: /\bextensor hallucis longus\b/i, groupKey: 'leg-anterior', order: 2 },
  { pattern: /\btendon of extensor digitorum longus\b/i, groupKey: 'leg-anterior', order: 4 },
  { pattern: /\bextensor digitorum longus\b/i, groupKey: 'leg-anterior', order: 3 },
  { pattern: /\bfibularis tertius\b/i, groupKey: 'leg-anterior', order: 5 },

  // 10. Lateral Leg (Everters)
  { pattern: /\bfibularis longus\b/i, groupKey: 'leg-lateral', order: 1 },
  { pattern: /\bfibularis brevis\b/i, groupKey: 'leg-lateral', order: 2 },

  // 11. Intrinsic Foot Muscles (dorsal -> plantar layers 1-4)
  { pattern: /\bextensor digitorum brevis\b/i, groupKey: 'foot-intrinsics', order: 1 },
  { pattern: /\bextensor hallucis brevis\b/i, groupKey: 'foot-intrinsics', order: 2 },
  { pattern: /\babductor hallucis\b/i, groupKey: 'foot-intrinsics', order: 3 },
  { pattern: /\bflexor digitorum brevis\b/i, groupKey: 'foot-intrinsics', order: 4 },
  { pattern: /\babductor digiti minimi of foot\b/i, groupKey: 'foot-intrinsics', order: 5 },
  { pattern: /\bquadratus plantae\b/i, groupKey: 'foot-intrinsics', order: 6 },
  { pattern: /\blumbrical muscles of foot\b/i, groupKey: 'foot-intrinsics', order: 7 },
  { pattern: /\bmedial head of flexor hallucis brevis\b/i, groupKey: 'foot-intrinsics', order: 8 },
  { pattern: /\blateral head of flexor hallucis brevis\b/i, groupKey: 'foot-intrinsics', order: 9 },
  { pattern: /\boblique head of adductor hallucis\b/i, groupKey: 'foot-intrinsics', order: 10 },
  { pattern: /\btransverse head of adductor hallucis\b/i, groupKey: 'foot-intrinsics', order: 11 },
  { pattern: /\bflexor digiti minimi of foot\b/i, groupKey: 'foot-intrinsics', order: 12 },
  { pattern: /\bopponens digiti minimi muscle of foot\b/i, groupKey: 'foot-intrinsics', order: 13 },
  { pattern: /\bdorsal interossei muscles of foot\b/i, groupKey: 'foot-intrinsics', order: 14 },
  { pattern: /\bplantar interossei muscles\b/i, groupKey: 'foot-intrinsics', order: 15 },

  // 12. Ankle Retinacula
  { pattern: /\bsuperior extensor retinaculum\b/i, groupKey: 'ankle-retinacula', order: 1 },
  { pattern: /\binferior extensor retinaculum\b/i, groupKey: 'ankle-retinacula', order: 2 },
  { pattern: /\bsuperior fibular retinaculum\b/i, groupKey: 'ankle-retinacula', order: 3 },
  { pattern: /\binferior fibular retinaculum\b/i, groupKey: 'ankle-retinacula', order: 4 },
  { pattern: /\bflexor retinaculum of ankle\b/i, groupKey: 'ankle-retinacula', order: 5 },
  { pattern: /\bsuperficial transverse metatarsal ligament\b/i, groupKey: 'ankle-retinacula', order: 6 },

  // 13. Rotator Cuff (SITS order)
  { pattern: /\bsupraspinatus\b/i, groupKey: 'shoulder-rotator-cuff', order: 1 },
  { pattern: /\binfraspinatus\b/i, groupKey: 'shoulder-rotator-cuff', order: 2 },
  { pattern: /\bteres minor\b/i, groupKey: 'shoulder-rotator-cuff', order: 3 },
  { pattern: /\bsubscapularis\b/i, groupKey: 'shoulder-rotator-cuff', order: 4 },

  // 14. Deltoid & Scapulohumeral
  { pattern: /\bclavicular part of deltoid\b/i, groupKey: 'shoulder-deltoid', order: 1 },
  { pattern: /\bacromial part of deltoid\b/i, groupKey: 'shoulder-deltoid', order: 2 },
  { pattern: /\bscapular spinal part of deltoid\b/i, groupKey: 'shoulder-deltoid', order: 3 },
  { pattern: /\bteres major\b/i, groupKey: 'shoulder-deltoid', order: 4 },
  { pattern: /\bcoracobrachialis\b/i, groupKey: 'shoulder-deltoid', order: 5 },

  // 15. Axiohumeral Prime Movers
  { pattern: /\bclavicular head of pectoralis major\b/i, groupKey: 'shoulder-axiohumeral', order: 1 },
  { pattern: /\bsternocostal head of pectoralis major\b/i, groupKey: 'shoulder-axiohumeral', order: 2 },
  { pattern: /\babdominal part of pectoralis major\b/i, groupKey: 'shoulder-axiohumeral', order: 3 },
  { pattern: /\blatissimus dorsi\b/i, groupKey: 'shoulder-axiohumeral', order: 4 },

  // 16. Scapular Stabilizers
  { pattern: /\bdescending part of trapezius\b/i, groupKey: 'shoulder-scapular', order: 1 },
  { pattern: /\btransverse part of trapezius\b/i, groupKey: 'shoulder-scapular', order: 2 },
  { pattern: /\bascending part of trapezius\b/i, groupKey: 'shoulder-scapular', order: 3 },
  { pattern: /\blevator scapulae\b/i, groupKey: 'shoulder-scapular', order: 4 },
  { pattern: /\brhomboid minor\b/i, groupKey: 'shoulder-scapular', order: 5 },
  { pattern: /\brhomboid major\b/i, groupKey: 'shoulder-scapular', order: 6 },
  { pattern: /\bserratus anterior\b/i, groupKey: 'shoulder-scapular', order: 7 },
  { pattern: /\bpectoralis minor\b/i, groupKey: 'shoulder-scapular', order: 8 },
  { pattern: /\bsubclavius\b/i, groupKey: 'shoulder-scapular', order: 9 },
  { pattern: /\bserratus posterior superior\b/i, groupKey: 'shoulder-scapular', order: 10 },

  // 17. Elbow Flexors (Anterior Arm)
  { pattern: /\blong head of biceps brachii\b/i, groupKey: 'elbow-flexors', order: 1 },
  { pattern: /\bshort head of biceps brachii\b/i, groupKey: 'elbow-flexors', order: 2 },
  { pattern: /\bbrachialis\b/i, groupKey: 'elbow-flexors', order: 3 },
  { pattern: /\bbrachioradialis\b/i, groupKey: 'elbow-flexors', order: 4 },

  // 18. Elbow Extensors (Posterior Arm)
  { pattern: /\blong head of triceps brachii\b/i, groupKey: 'elbow-extensors', order: 1 },
  { pattern: /\blateral head of triceps brachii\b/i, groupKey: 'elbow-extensors', order: 2 },
  { pattern: /\bmedial head of triceps brachii\b/i, groupKey: 'elbow-extensors', order: 3 },
  { pattern: /\banconeus\b/i, groupKey: 'elbow-extensors', order: 4 },

  // 19. Pronators & Supinators
  { pattern: /\bsuperficial head of pronator teres\b/i, groupKey: 'forearm-pronator-supinator', order: 1 },
  { pattern: /\bdeep head of pronator teres\b/i, groupKey: 'forearm-pronator-supinator', order: 2 },
  { pattern: /\bpronator quadratus\b/i, groupKey: 'forearm-pronator-supinator', order: 3 },
  { pattern: /\bsupinator\b/i, groupKey: 'forearm-pronator-supinator', order: 4 },

  // 20. Wrist & Finger Flexors (superficial -> intermediate -> deep)
  { pattern: /\bflexor carpi radialis\b/i, groupKey: 'forearm-flexors', order: 1 },
  { pattern: /\bpalmaris longus\b/i, groupKey: 'forearm-flexors', order: 2 },
  { pattern: /\bhumeral head of flexor carpi ulnaris\b/i, groupKey: 'forearm-flexors', order: 3 },
  { pattern: /\bulnar head of flexor carpi ulnaris\b/i, groupKey: 'forearm-flexors', order: 4 },
  { pattern: /\bhumero-ulnar head of flexor digitorum superficialis\b/i, groupKey: 'forearm-flexors', order: 5 },
  { pattern: /\bradial head of flexor digitorum superficialis\b/i, groupKey: 'forearm-flexors', order: 6 },
  { pattern: /\bflexor digitorum profundus\b/i, groupKey: 'forearm-flexors', order: 7 },
  { pattern: /\bflexor pollicis longus\b/i, groupKey: 'forearm-flexors', order: 8 },

  // 21. Wrist & Finger Extensors (superficial wrist -> fingers -> deep thumb/index)
  { pattern: /\bextensor carpi radialis longus\b/i, groupKey: 'forearm-extensors', order: 1 },
  { pattern: /\bextensor carpi radialis brevis\b/i, groupKey: 'forearm-extensors', order: 2 },
  { pattern: /\bhumeral head of extensor carpi ulnaris\b/i, groupKey: 'forearm-extensors', order: 3 },
  { pattern: /\bulnar head of extensor carpi ulnaris\b/i, groupKey: 'forearm-extensors', order: 4 },
  { pattern: /\bextensor digitorum\b(?!.*(longus|brevis))/i, groupKey: 'forearm-extensors', order: 5 },
  { pattern: /\bextensor digiti minimi\b/i, groupKey: 'forearm-extensors', order: 6 },
  { pattern: /\bextensor indicis\b/i, groupKey: 'forearm-extensors', order: 7 },
  { pattern: /\babductor pollicis longus\b/i, groupKey: 'forearm-extensors', order: 8 },
  { pattern: /\bextensor pollicis brevis\b/i, groupKey: 'forearm-extensors', order: 9 },
  { pattern: /\bextensor pollicis longus\b/i, groupKey: 'forearm-extensors', order: 10 },

  // 22. Thenar & Thumb Intrinsics
  { pattern: /\babductor pollicis brevis\b/i, groupKey: 'hand-thenar', order: 1 },
  { pattern: /\bsuperficial head of flexor pollicis brevis\b/i, groupKey: 'hand-thenar', order: 2 },
  { pattern: /\bdeep head of flexor pollicis brevis\b/i, groupKey: 'hand-thenar', order: 3 },
  { pattern: /\bopponens pollicis\b/i, groupKey: 'hand-thenar', order: 4 },
  { pattern: /\boblique head of adductor pollicis\b/i, groupKey: 'hand-thenar', order: 5 },
  { pattern: /\btransverse head of adductor pollicis\b/i, groupKey: 'hand-thenar', order: 6 },

  // 23. Hypothenar Muscles
  { pattern: /\babductor digiti minimi of hand\b/i, groupKey: 'hand-hypothenar', order: 1 },
  { pattern: /\bflexor digiti minimi of hand\b/i, groupKey: 'hand-hypothenar', order: 2 },
  { pattern: /\bopponens digiti minimi muscle of hand\b/i, groupKey: 'hand-hypothenar', order: 3 },

  // 24. Lumbricals & Interossei (Hand)
  { pattern: /\blumbrical muscles of hand\b/i, groupKey: 'hand-intrinsics', order: 1 },
  { pattern: /\bdorsal interossei muscles of hand\b/i, groupKey: 'hand-intrinsics', order: 2 },
  { pattern: /\bpalmar interossei muscles\b/i, groupKey: 'hand-intrinsics', order: 3 },

  // 25. Cervical Flexors & Scalenes
  { pattern: /\bsternocleidomastoid\b/i, groupKey: 'neck-anterior-lateral', order: 1 },
  { pattern: /\bscalenus anterior\b/i, groupKey: 'neck-anterior-lateral', order: 2 },
  { pattern: /\bscalenus medius\b/i, groupKey: 'neck-anterior-lateral', order: 3 },
  { pattern: /\bscalenus posterior\b/i, groupKey: 'neck-anterior-lateral', order: 4 },
  { pattern: /\blongus colli\b/i, groupKey: 'neck-anterior-lateral', order: 5 },
  { pattern: /\blongus capitis\b/i, groupKey: 'neck-anterior-lateral', order: 6 },
  { pattern: /\brectus anterior capitis\b/i, groupKey: 'neck-anterior-lateral', order: 7 },
  { pattern: /\brectus lateralis capitis\b/i, groupKey: 'neck-anterior-lateral', order: 8 },
  { pattern: /\bomohyoid\b/i, groupKey: 'neck-anterior-lateral', order: 9 },
  { pattern: /\bsternohyoid\b/i, groupKey: 'neck-anterior-lateral', order: 10 },
  { pattern: /\bsternothyroid\b/i, groupKey: 'neck-anterior-lateral', order: 11 },
  { pattern: /\bthyrohyoid\b/i, groupKey: 'neck-anterior-lateral', order: 12 },

  // 26. Posterior Neck & Suboccipitals
  { pattern: /\bsplenius capitis\b/i, groupKey: 'neck-posterior', order: 1 },
  { pattern: /\bsplenius colli\b/i, groupKey: 'neck-posterior', order: 2 },
  { pattern: /\brectus posterior major capitis\b/i, groupKey: 'neck-posterior', order: 3 },
  { pattern: /\brectus posterior minor capitis\b/i, groupKey: 'neck-posterior', order: 4 },
  { pattern: /\bobliquus superior capitis\b/i, groupKey: 'neck-posterior', order: 5 },
  { pattern: /\bobliquus inferior capitis\b/i, groupKey: 'neck-posterior', order: 6 },

  // 27. Erector Spinae (lateral -> medial: Iliocostalis, Longissimus, Spinalis)
  { pattern: /\biliocostalis lumborum\b/i, groupKey: 'spine-erector-spinae', order: 1 },
  { pattern: /\biliocostalis thoracis\b/i, groupKey: 'spine-erector-spinae', order: 2 },
  { pattern: /\biliocostalis colli\b/i, groupKey: 'spine-erector-spinae', order: 3 },
  { pattern: /\blongissimus thoracis\b/i, groupKey: 'spine-erector-spinae', order: 4 },
  { pattern: /\blongissimus colli\b/i, groupKey: 'spine-erector-spinae', order: 5 },
  { pattern: /\blongissimus capitis\b/i, groupKey: 'spine-erector-spinae', order: 6 },
  { pattern: /\bspinalis thoracis\b/i, groupKey: 'spine-erector-spinae', order: 7 },
  { pattern: /\bspinalis colli\b/i, groupKey: 'spine-erector-spinae', order: 8 },
  { pattern: /\bspinalis capitis\b/i, groupKey: 'spine-erector-spinae', order: 9 },

  // 28. Deep Segmental Stabilizers (Transversospinalis)
  { pattern: /\bsemispinalis colli\b/i, groupKey: 'spine-deep-paraspinal', order: 1 },
  { pattern: /\bsemispinalis thoracis\b/i, groupKey: 'spine-deep-paraspinal', order: 2 },
  { pattern: /\bmultifidus lumborum\b/i, groupKey: 'spine-deep-paraspinal', order: 3 },
  { pattern: /\bmultifidus thoracis\b/i, groupKey: 'spine-deep-paraspinal', order: 4 },
  { pattern: /\bmultifidus colli\b/i, groupKey: 'spine-deep-paraspinal', order: 5 },
  { pattern: /\brotatores\b/i, groupKey: 'spine-deep-paraspinal', order: 6 },
  { pattern: /\binterspinales\b/i, groupKey: 'spine-deep-paraspinal', order: 7 },
  { pattern: /\bdorsal parts of lateral intertransversarii\b/i, groupKey: 'spine-deep-paraspinal', order: 8 },
  { pattern: /\bventral parts of lateral intertransversarii\b/i, groupKey: 'spine-deep-paraspinal', order: 9 },
  { pattern: /\bserratus posterior inferior\b/i, groupKey: 'spine-deep-paraspinal', order: 10 },

  // 29. Core & Abdominal Wall
  { pattern: /\bquadratus lumborum\b/i, groupKey: 'trunk-core-abdominal', order: 1 },
  { pattern: /\brectus abdominis\b/i, groupKey: 'trunk-core-abdominal', order: 2 },
  { pattern: /\bpyramidalis\b/i, groupKey: 'trunk-core-abdominal', order: 3 },
  { pattern: /\bexternal abdominal oblique\b/i, groupKey: 'trunk-core-abdominal', order: 4 },
  { pattern: /\binternal abdominal oblique\b/i, groupKey: 'trunk-core-abdominal', order: 5 },
  { pattern: /\btransversus abdominis\b/i, groupKey: 'trunk-core-abdominal', order: 6 },
  { pattern: /\bdiaphragm\b/i, groupKey: 'trunk-core-abdominal', order: 7 },

  // 30. Thoracic Wall & Intercostals (Full Body)
  { pattern: /\b(external|internal|innermost) intercostal|transversus thoracis|levatores (breves|longi) costarum\b/i, groupKey: 'thorax-respiratory', order: 1 },

  // 31. Pelvic Floor (Full Body)
  { pattern: /\b(coccygeus|iliococcygeus|pubococcygeus|pubo-analis|levator ani)\b/i, groupKey: 'pelvic-floor', order: 1 },

  // 32. Craniofacial, Jaw, Eye & Pharyngeal (Full Body)
  {
    pattern: /\b(masseter|temporalis|temporoparietalis|pterygoid|digastric|mylohyoid|geniohyoid|genioglossus|hyoglossus|stylohyoid|stylopharyngeus|palatopharyngeus|platysma|frontalis|occipitalis|orbicularis|zygomaticus|risorius|mentalis|nasalis|procerus|corrugator|depressor|levator (anguli|labii|nasolabialis|palpebrae)|superior rectus|inferior rectus|medial rectus|lateral rectus|superior oblique|inferior oblique|trochlea of superior oblique|arytenoid|crico-arytenoid|cricothyroid|thyro-arytenoid|thyro-epiglottic)\b/i,
    groupKey: 'head-neck-facial',
    order: 1,
  },
];

export function classifyMuscle(muscleId: string): { groupKey: string; order: number } {
  // Normalize `.l` / `.r` side suffixes when classifying full-body meshes
  const clean = muscleId.replace(/\.[lr]$/i, '').trim();
  for (const rule of MUSCLE_RULES) {
    if (rule.pattern.test(clean)) {
      return { groupKey: rule.groupKey, order: rule.order };
    }
  }
  return { groupKey: 'other', order: 999 };
}

/**
 * Segregates muscles into clinically meaningful functional groups and sorts each group
 * in exact anatomical sequence (so muscles never appear scattered or jump around as ROM changes).
 */
export function groupMusclesByFunction(
  items: readonly BiomechanicsMuscleItem[],
  packKey?: BodyBookPackKey,
): MuscleFunctionalGroup[] {
  const buckets = new Map<
    string,
    { item: BiomechanicsMuscleItem; order: number }[]
  >();

  for (const item of items) {
    const { groupKey, order } = classifyMuscle(item.id);
    let bucket = buckets.get(groupKey);
    if (!bucket) {
      bucket = [];
      buckets.set(groupKey, bucket);
    }
    bucket.push({ item, order });
  }

  const priorityList = packKey ? PACK_GROUP_PRIORITY[packKey] : undefined;
  const getGroupRank = (key: string): number => {
    if (priorityList) {
      const idx = priorityList.indexOf(key);
      if (idx !== -1) return idx;
    }
    return 100 + (GROUP_DEFS[key]?.defaultPriority ?? 99);
  };

  const groups: MuscleFunctionalGroup[] = [];
  for (const [key, entries] of buckets.entries()) {
    // Sort sequentially by anatomical order, then clean alphabetical tie-break
    entries.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.item.id.localeCompare(b.item.id);
    });
    const def = GROUP_DEFS[key] ?? GROUP_DEFS.other;
    groups.push({
      key,
      title: def.title,
      subtitle: def.subtitle,
      items: entries.map((e) => e.item),
    });
  }

  groups.sort((a, b) => getGroupRank(a.key) - getGroupRank(b.key));
  return groups;
}
