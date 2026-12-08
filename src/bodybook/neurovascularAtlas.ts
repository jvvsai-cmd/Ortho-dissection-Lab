/**
 * Anatomically anchored 3D peripheral nerve and limb vascular pathways
 * calibrated in Blender Z-up meters to BodyBook10 (Z-Anatomy) bony & muscular landmarks.
 *
 * Coordinate convention (right side anatomical standard):
 *  -X = anatomical right (lateral on right limb)
 *  +X = anatomical left (medial on right limb)
 *  -Y = anterior
 *  +Y = posterior
 *  +Z = superior
 */

import type { BodyBookPackKey, NeurovascularPathway } from './types';

export const NEUROVASCULAR_ATLAS: Partial<Record<BodyBookPackKey, NeurovascularPathway[]>> = {
  hip: [
    {
      id: 'nv-sciatic-nerve',
      name: 'Sciatic Nerve (L4–S3)',
      kind: 'nerve',
      points: [
        [-0.048, 0.036, 0.905], // Greater sciatic notch anterior to Piriformis
        [-0.068, 0.043, 0.876], // Emerging inferior to Piriformis
        [-0.078, 0.045, 0.848], // Posterior to Superior Gemellus & Obturator Internus
        [-0.088, 0.043, 0.808], // Posterior to Quadratus Femoris
        [-0.094, 0.039, 0.725], // Mid-posterior thigh deep to long head of biceps femoris
        [-0.092, 0.038, 0.595],
      ],
      radiusMeters: 0.0055,
      clearanceNote: 'Courses ~1.5–2 cm posterior to posterior acetabular wall; protect with hip extended & knee flexed',
      clinicalSummary: 'Primary nerve at risk during Posterior Hip (Moore/Southern) and Kocher-Langenbeck approaches.',
    },
    {
      id: 'nv-superior-gluteal-nerve',
      name: 'Superior Gluteal Nerve (L4–S1)',
      kind: 'nerve',
      points: [
        [-0.062, 0.031, 0.914], // Suprapiriform foramen
        [-0.092, 0.025, 0.928], // Between Gluteus Medius & Gluteus Minimus
        [-0.118, 0.017, 0.922], // 3–5 cm superior to Greater Trochanter tip
        [-0.134, -0.012, 0.904], // Terminal branch into Tensor Fasciae Latae
      ],
      branches: [
        [
          [-0.092, 0.025, 0.928],
          [-0.106, 0.024, 0.946],
        ],
      ],
      radiusMeters: 0.0032,
      clearanceNote: 'SAFE ZONE: Keep Hardinge gluteus medius split < 3–5 cm proximal to greater trochanter tip',
      clinicalSummary: 'Innervates gluteus medius, minimus, and TFL; injury causes Trendelenburg gait.',
    },
    {
      id: 'nv-mfca',
      name: 'Medial Femoral Circumflex Artery (MFCA)',
      kind: 'artery',
      points: [
        [-0.072, -0.024, 0.855], // Origin from profunda femoris anteriorly
        [-0.074, 0.005, 0.842], // Between pectineus & iliopsoas
        [-0.086, 0.028, 0.846], // Deep branch crossing obturator externus
        [-0.095, 0.024, 0.866], // Ascending along posterosuperior femoral neck (retinacular vessels)
        [-0.089, 0.012, 0.874],
      ],
      radiusMeters: 0.0028,
      clearanceNote: 'Supplies >80% of femoral head perfusion; avoid deep dissection medial to obturator externus',
      clinicalSummary: 'Critical blood supply to femoral head; disrupted in displaced femoral neck fractures and deep posterior capsular stripping.',
    },
    {
      id: 'nv-femoral-bundle',
      name: 'Femoral Nerve & Artery',
      kind: 'artery',
      points: [
        [-0.068, -0.036, 0.918], // Under inguinal ligament
        [-0.071, -0.038, 0.862], // Anterior to iliopsoas / hip capsule
        [-0.074, -0.034, 0.785], // Femoral triangle
        [-0.072, -0.022, 0.675],
      ],
      radiusMeters: 0.0048,
      clearanceNote: 'Medial to anterior acetabular wall; avoid plunging medial retractors through iliopsoas',
      clinicalSummary: 'Anterior neurovascular bundle at risk from errant anterior acetabular retractors.',
    },
    {
      id: 'nv-lfcn',
      name: 'Lateral Femoral Cutaneous Nerve (L2–L3)',
      kind: 'nerve',
      points: [
        [-0.108, -0.044, 0.922], // ~1.5 cm medial/inferior to ASIS
        [-0.118, -0.046, 0.872], // Overlying sartorius / TFL interval
        [-0.124, -0.044, 0.802],
        [-0.126, -0.041, 0.725],
      ],
      radiusMeters: 0.0022,
      clearanceNote: 'Stay within TFL fascial sheath (lateral to Sartorius–TFL interval) in Direct Anterior approach',
      clinicalSummary: 'Pure sensory nerve to anterolateral thigh; most common nerve irritation after Smith-Petersen / DAA.',
    },
  ],

  forearm: [
    {
      id: 'nv-radial-artery',
      name: 'Radial Artery',
      kind: 'artery',
      points: [
        [-0.228, -0.006, 1.072], // Cubital fossa bifurcation
        [-0.242, -0.014, 1.028], // Deep to Brachioradialis along Pronator Teres
        [-0.246, -0.022, 0.962], // Henry interval: between Brachioradialis & FCR
        [-0.252, -0.025, 0.892], // Volar distal radius radial to FCR tendon
        [-0.264, -0.024, 0.858], // Radial pulse at wrist
      ],
      radiusMeters: 0.0024,
      clearanceNote: 'Retract radially with Brachioradialis in Henry approach; ligate radial recurrent leash proximally',
      clinicalSummary: 'Runs directly down the Volar Henry (FCR–Brachioradialis) interval.',
    },
    {
      id: 'nv-superficial-radial-nerve',
      name: 'Superficial Branch of Radial Nerve',
      kind: 'nerve',
      points: [
        [-0.244, -0.005, 1.076], // Bifurcation near lateral epicondyle / radial head
        [-0.256, -0.01, 1.025], // Directly beneath Brachioradialis
        [-0.264, -0.012, 0.955],
        [-0.272, -0.004, 0.902], // Pierces fascia ~8 cm proximal to radial styloid
        [-0.279, -0.008, 0.858], // Dorsal radial hand sensation
      ],
      radiusMeters: 0.002,
      clearanceNote: 'Tethered on undersurface of Brachioradialis — avoid over-retraction laterally',
      clinicalSummary: 'Sensory branch at risk in Henry approach and dorsal radial wrist fixation (Wartenberg cheiralgia).',
    },
    {
      id: 'nv-pin',
      name: 'Posterior Interosseous Nerve (PIN)',
      kind: 'nerve',
      points: [
        [-0.246, -0.002, 1.074], // Enters Arcade of Frohse (Supinator)
        [-0.258, 0.014, 1.052], // Winds around lateral/posterior radial neck inside Supinator
        [-0.256, 0.026, 1.028], // Exits distal Supinator into dorsal compartment
        [-0.254, 0.025, 0.978], // Deep to EDC/ECRB in Thompson dorsal approach
        [-0.256, 0.019, 0.922],
      ],
      radiusMeters: 0.0024,
      clearanceNote: 'HENRY: Fully SUPINATE forearm to sweep PIN posteriorly; THOMPSON: PRONATE and identify PIN exiting Supinator',
      clinicalSummary: 'Pure motor nerve to finger/thumb extensors; injury causes finger drop without wrist drop.',
    },
    {
      id: 'nv-median-nerve',
      name: 'Median Nerve',
      kind: 'nerve',
      points: [
        [-0.214, -0.006, 1.088], // Medial to brachial artery in cubital fossa
        [-0.226, -0.008, 1.032], // Between two heads of Pronator Teres
        [-0.238, -0.015, 0.956], // Deep to FDS, radial to palmaris longus
        [-0.252, -0.025, 0.885], // Enters carpal tunnel ulnar to FCR
        [-0.26, -0.032, 0.848],
      ],
      radiusMeters: 0.003,
      clearanceNote: 'Stay radial to FCR tendon sheath during volar distal radius approach to protect palmar cutaneous branch',
      clinicalSummary: 'Palmar cutaneous branch arises ~5 cm proximal to wrist crease and runs radial to median nerve.',
    },
  ],

  elbow: [
    {
      id: 'nv-elbow-pin',
      name: 'Posterior Interosseous Nerve (PIN)',
      kind: 'nerve',
      points: [
        [-0.242, 0.006, 1.118], // Radial nerve anterior to lateral epicondyle
        [-0.25, 0.004, 1.086], // Bifurcation over radiocapitellar joint
        [-0.258, 0.016, 1.062], // Winding around radial neck through Supinator
        [-0.256, 0.028, 1.032],
        [-0.254, 0.026, 0.992],
      ],
      radiusMeters: 0.0025,
      clearanceNote: 'KOCHER & KAPLAN: PRONATE forearm to translate PIN ~1 cm medially/anteriorly away from radial head',
      clinicalSummary: 'Primary motor nerve at risk in lateral elbow approaches; closer to Kaplan than Kocher interval.',
    },
    {
      id: 'nv-ulnar-nerve',
      name: 'Ulnar Nerve (Cubital Tunnel)',
      kind: 'nerve',
      points: [
        [-0.184, 0.032, 1.178], // Posterior to medial intermuscular septum
        [-0.194, 0.044, 1.106], // Cubital tunnel posterior to medial epicondyle
        [-0.204, 0.036, 1.062], // Passing between two heads of FCU (Osborne fascia)
        [-0.214, 0.018, 0.996],
      ],
      radiusMeters: 0.0032,
      clearanceNote: 'Identify and protect ulnar nerve first during every posterior/medial elbow exposure',
      clinicalSummary: 'Vulnerable behind medial epicondyle during distal humerus ORIF and olecranon osteotomy.',
    },
    {
      id: 'nv-brachial-artery',
      name: 'Brachial Artery',
      kind: 'artery',
      points: [
        [-0.196, 0.004, 1.198],
        [-0.214, -0.004, 1.124], // Medial to biceps tendon in cubital fossa
        [-0.226, -0.008, 1.078], // Bifurcation at radial neck level
        [-0.24, -0.012, 1.032],
      ],
      radiusMeters: 0.0034,
      clearanceNote: 'Protected anteriorly by brachialis; avoid anterior retractor plunge across coronoid',
      clinicalSummary: 'Major arterial trunk vulnerable in Gartland III supracondylar fractures and elbow dislocations.',
    },
  ],

  shoulder: [
    {
      id: 'nv-axillary-nerve',
      name: 'Axillary Nerve (C5–C6)',
      kind: 'nerve',
      points: [
        [-0.145, 0.025, 1.352], // Posterior cord inferior to subscapularis
        [-0.168, 0.044, 1.334], // Quadrangular space inferior to Teres Minor
        [-0.196, 0.042, 1.33], // Wrapping posterior surgical neck of humerus
        [-0.208, 0.022, 1.332], // ~5 cm inferior to lateral acromion under Deltoid
        [-0.198, 0.005, 1.336],
      ],
      radiusMeters: 0.0028,
      clearanceNote: 'DANGER ZONE: ~5 cm distal to lateral acromial border; limit anterolateral deltoid split distally',
      clinicalSummary: 'Innervates deltoid & teres minor; at risk in anterior dislocations, proximal humerus fractures, and deltoid-split approaches.',
    },
    {
      id: 'nv-cephalic-vein',
      name: 'Cephalic Vein (Deltopectoral Landmark)',
      kind: 'vein',
      points: [
        [-0.122, -0.01, 1.4], // Clavipectoral fascia / deltopectoral triangle
        [-0.146, -0.012, 1.368], // Running directly in Deltoid–Pectoralis Major groove
        [-0.168, -0.008, 1.326],
        [-0.184, -0.002, 1.275],
      ],
      radiusMeters: 0.0024,
      clearanceNote: 'Retract LATERALLY with Deltoid (more tributaries enter from deltoid side)',
      clinicalSummary: 'Primary anatomical guide to the internervous deltopectoral interval.',
    },
    {
      id: 'nv-musculocutaneous',
      name: 'Musculocutaneous Nerve (C5–C7)',
      kind: 'nerve',
      points: [
        [-0.132, 0.008, 1.372], // Lateral cord medial to coracoid
        [-0.152, 0.012, 1.335], // Piercing Coracobrachialis ~5–8 cm distal to coracoid tip
        [-0.166, 0.016, 1.286],
        [-0.178, 0.014, 1.235],
      ],
      radiusMeters: 0.0026,
      clearanceNote: 'Keep retractors LATERAL to conjoint tendon; never retract aggressively medial to coracoid',
      clinicalSummary: 'Enters coracobrachialis 5–8 cm (sometimes as close as 3 cm) distal to coracoid process.',
    },
  ],

  knee: [
    {
      id: 'nv-common-peroneal',
      name: 'Common Peroneal (Fibular) Nerve',
      kind: 'nerve',
      points: [
        [-0.086, 0.056, 0.515], // Posterior lateral aspect along biceps femoris tendon
        [-0.108, 0.055, 0.456], // Crossing posterior to lateral femoral condyle
        [-0.118, 0.05, 0.408], // Wrapping around fibular neck (~2 cm distal to fibular head)
        [-0.114, 0.036, 0.376], // Bifurcating into deep & superficial peroneal branches
      ],
      radiusMeters: 0.0032,
      clearanceNote: 'Subcutaneous at fibular neck; protect during posterolateral corner & anterolateral tibial plateau approaches',
      clinicalSummary: 'Injury produces foot drop (loss of ankle dorsiflexion and eversion) and first web-space sensory loss.',
    },
    {
      id: 'nv-popliteal-artery',
      name: 'Popliteal Artery & Tibial Nerve',
      kind: 'artery',
      points: [
        [-0.072, 0.056, 0.54], // Adductor hiatus
        [-0.078, 0.058, 0.468], // Directly posterior to PCL / posterior knee capsule
        [-0.08, 0.056, 0.415], // Crossing Popliteus muscle
        [-0.082, 0.054, 0.355], // Trifurcation at soleal arch
      ],
      radiusMeters: 0.0044,
      clearanceNote: 'Tethered at adductor hiatus & soleal arch — flex knee to relax vessel posteriorly before deep drilling/retraction',
      clinicalSummary: 'Critical vascular emergency in knee dislocations (ABI < 0.9 mandates CT angiography).',
    },
    {
      id: 'nv-infrapatellar-saphenous',
      name: 'Infrapatellar Branch of Saphenous Nerve',
      kind: 'nerve',
      points: [
        [-0.044, 0.012, 0.472], // Piercing sartorius medially
        [-0.054, -0.006, 0.436], // Crossing medial parapatellar line inferior to patella
        [-0.076, -0.014, 0.416],
      ],
      radiusMeters: 0.0018,
      clearanceNote: 'Frequently transected during medial parapatellar arthrotomy (counsel patients on lateral skin numbness)',
      clinicalSummary: 'Pure sensory branch supplying anterior infrapatellar skin.',
    },
  ],

  ankle: [
    {
      id: 'nv-sural-nerve',
      name: 'Sural Nerve',
      kind: 'nerve',
      points: [
        [-0.094, 0.078, 0.215], // Lateral border of Achilles tendon
        [-0.104, 0.072, 0.125], // Posterolateral interval (~1–1.5 cm posterior to fibula)
        [-0.108, 0.062, 0.068], // Passing inferior to lateral malleolus
        [-0.105, 0.032, 0.044], // Lateral border of calcaneus/foot (extensile lateral flap)
      ],
      radiusMeters: 0.0022,
      clearanceNote: 'Protect in Posterolateral Ankle & raise full-thickness subperiosteal flap in Extensile Lateral Calcaneus',
      clinicalSummary: 'Primary sensory nerve at risk in posterolateral ankle and lateral calcaneal approaches.',
    },
    {
      id: 'nv-superficial-peroneal',
      name: 'Superficial Peroneal Nerve',
      kind: 'nerve',
      points: [
        [-0.114, 0.034, 0.21], // Lateral compartment
        [-0.11, 0.018, 0.145], // Pierces crural fascia ~10–12 cm proximal to lateral malleolus
        [-0.098, 0.008, 0.088], // Crosses anterior to distal fibula / syndesmosis
        [-0.086, -0.018, 0.055],
      ],
      radiusMeters: 0.0021,
      clearanceNote: 'Crosses anterior border of distal fibula ~7–10 cm above joint line',
      clinicalSummary: 'At risk during anterolateral distal fibula plating and ankle arthroscopy portals.',
    },
    {
      id: 'nv-tibial-tarsal',
      name: 'Posterior Tibial Nerve & Artery',
      kind: 'artery',
      points: [
        [-0.064, 0.056, 0.215], // Deep posterior compartment behind tibia
        [-0.056, 0.054, 0.115], // Posterior to medial malleolus (Tom-Dick-AND-Harry)
        [-0.054, 0.046, 0.062], // Tarsal tunnel under flexor retinaculum
        [-0.058, 0.025, 0.036], // Medial/lateral plantar bifurcation
      ],
      radiusMeters: 0.0032,
      clearanceNote: 'Lies medial to FHL tendon; protected by FHL belly during posterolateral approach',
      clinicalSummary: 'Provides sole sensation and hindfoot/midfoot perfusion; compressed in tarsal tunnel syndrome.',
    },
    {
      id: 'nv-dorsalis-pedis',
      name: 'Dorsalis Pedis Artery & Deep Peroneal Nerve',
      kind: 'artery',
      points: [
        [-0.078, 0.012, 0.165], // Anterior ankle between EHL & EDL
        [-0.076, 0.004, 0.085], // Crossing anterior talar neck
        [-0.075, -0.024, 0.056], // 1st–2nd intermetatarsal interval (Lisfranc dorsal approach)
        [-0.074, -0.058, 0.044],
      ],
      radiusMeters: 0.0024,
      clearanceNote: 'DORSAL LISFRANC: Identify & retract DP artery + Deep Peroneal Nerve laterally in 1st–2nd TMT interval',
      clinicalSummary: 'Directly overlies the Lisfranc (2nd TMT) articulation.',
    },
  ],

  spine: [
    {
      id: 'nv-thecal-sac',
      name: 'Cauda Equina / Thecal Sac',
      kind: 'nerve',
      points: [
        [0, 0.039, 1.145],
        [0, 0.036, 1.095],
        [0, 0.035, 1.045],
        [0, 0.038, 0.992],
        [0, 0.052, 0.942],
      ],
      branches: [
        // Right exiting L3, L4, L5 nerve roots
        [
          [0, 0.035, 1.055],
          [-0.026, 0.034, 1.04],
          [-0.046, 0.026, 1.018],
        ],
        [
          [0, 0.036, 1.022],
          [-0.028, 0.035, 1.006],
          [-0.05, 0.026, 0.984],
        ],
        [
          [0, 0.038, 0.99],
          [-0.028, 0.039, 0.974],
          [-0.052, 0.032, 0.952],
        ],
      ],
      radiusMeters: 0.0055,
      clearanceNote: 'PEDICLE SCREW SAFETY: Medial/inferior pedicle wall breach risks exiting & traversing nerve roots',
      clinicalSummary: 'Protected posteriorly by ligamentum flavum; exiting root hugs inferior border of pedicle.',
    },
    {
      id: 'nv-dorsal-rami',
      name: 'Medial Branch of Dorsal Ramus',
      kind: 'nerve',
      points: [
        [-0.022, 0.038, 1.062],
        [-0.024, 0.048, 1.046], // Crossing junction of SAP & transverse process
        [-0.02, 0.054, 1.024], // Innervating Multifidus
      ],
      radiusMeters: 0.0018,
      clearanceNote: 'WILTSE INTERVAL: Bluntly split between Multifidus & Longissimus to preserve multifidus innervation',
      clinicalSummary: 'Preserved by Wiltse muscle-sparing paraspinal approach.',
    },
  ],

  hand: [
    {
      id: 'nv-carpal-median',
      name: 'Median Nerve & Recurrent Motor Branch',
      kind: 'nerve',
      points: [
        [-0.256, -0.026, 0.892],
        [-0.262, -0.03, 0.862], // Deep to Flexor Retinaculum (Carpal Tunnel)
        [-0.268, -0.034, 0.832], // Palm bifurcation
        [-0.276, -0.038, 0.798],
      ],
      branches: [
        [
          [-0.264, -0.032, 0.848],
          [-0.28, -0.038, 0.846], // Recurrent thenar motor branch (radial side!)
          [-0.288, -0.041, 0.842],
        ],
      ],
      radiusMeters: 0.0026,
      clearanceNote: 'CARPAL TUNNEL RELEASE: Divide Transverse Carpal Ligament on its ULNAR border to spare recurrent thenar motor branch',
      clinicalSummary: 'Recurrent motor branch enters thenar eminence radially (may be transligamentous).',
    },
    {
      id: 'nv-palmar-arch',
      name: 'Superficial Palmar Arterial Arch',
      kind: 'artery',
      points: [
        [-0.246, -0.028, 0.858], // Ulnar artery exiting Guyon canal
        [-0.255, -0.035, 0.824], // Kaplan cardinal line level
        [-0.272, -0.038, 0.818],
        [-0.286, -0.039, 0.826],
      ],
      radiusMeters: 0.0022,
      clearanceNote: 'Lies just distal to transverse carpal ligament at Kaplan cardinal line',
      clinicalSummary: 'Primary arterial landmark limiting distal extent of open carpal tunnel release.',
    },
  ],

  hand_wrist: [
    {
      id: 'nv-wrist-radial-artery',
      name: 'Radial Artery (Anatomical Snuffbox)',
      kind: 'artery',
      points: [
        [-0.254, -0.022, 0.905],
        [-0.268, -0.024, 0.866],
        [-0.282, -0.016, 0.852], // Crossing scaphoid waist inside snuffbox
        [-0.286, -0.012, 0.832], // Entering 1st dorsal interosseous space
      ],
      radiusMeters: 0.0022,
      clearanceNote: 'Dorsal scaphoid ridge branches supply proximal pole retrograde — preserve dorsal capsular attachment',
      clinicalSummary: 'Retrograde blood supply explains high AVN risk of proximal pole scaphoid fractures.',
    },
    {
      id: 'nv-wrist-median',
      name: 'Median Nerve',
      kind: 'nerve',
      points: [
        [-0.254, -0.025, 0.908],
        [-0.262, -0.03, 0.862],
        [-0.268, -0.034, 0.828],
      ],
      radiusMeters: 0.0028,
      clearanceNote: 'Runs immediately ulnar to FCR tendon at distal wrist crease',
      clinicalSummary: 'Vulnerable to compression after displaced distal radius fractures.',
    },
  ],

  neck: [
    {
      id: 'nv-carotid-sheath',
      name: 'Carotid Artery & Internal Jugular Vein',
      kind: 'artery',
      points: [
        [-0.028, 0.002, 1.522],
        [-0.026, -0.002, 1.495],
        [-0.025, -0.004, 1.468],
        [-0.024, -0.002, 1.435],
      ],
      radiusMeters: 0.0038,
      clearanceNote: 'SMITH-ROBINSON: Retract Carotid Sheath LATERALLY with SCM; palpate arterial pulse continuously before self-retaining retractor placement',
      clinicalSummary: 'Primary lateral vascular boundary during anterior cervical discectomy & fusion (ACDF).',
    },
    {
      id: 'nv-vertebral-artery',
      name: 'Vertebral Artery (C6–C1 Foramen Transversarium)',
      kind: 'artery',
      points: [
        [-0.018, 0.024, 1.526],
        [-0.019, 0.021, 1.506],
        [-0.019, 0.019, 1.484],
        [-0.02, 0.022, 1.462],
        [-0.022, 0.024, 1.442],
      ],
      radiusMeters: 0.0026,
      clearanceNote: 'SAFE ZONE: Stay strictly medial to uncovertebral joints anteriorly; aim lateral mass screws 15–25° superolaterally (Magerl/Roy-Camille) posteriorly',
      clinicalSummary: 'Courses through transverse foramina C6–C1; catastrophic hemorrhage risk with lateral decompression or aberrant screw trajectory.',
    },
    {
      id: 'nv-rln',
      name: 'Recurrent Laryngeal Nerve (Tracheoesophageal Groove)',
      kind: 'nerve',
      points: [
        [-0.009, -0.012, 1.432],
        [-0.008, -0.014, 1.454],
        [-0.007, -0.015, 1.478],
        [-0.007, -0.014, 1.498],
      ],
      radiusMeters: 0.0018,
      clearanceNote: 'Deflate & reinflate endotracheal cuff after retractor placement; left-sided approach has a more predictable vertical RLN course in TE groove',
      clinicalSummary: 'Injury causes postoperative hoarseness and vocal cord paresis; most common nerve complication in ACDF.',
    },
  ],
};

export function getNeurovascularForPack(packKey: BodyBookPackKey): NeurovascularPathway[] {
  return NEUROVASCULAR_ATLAS[packKey] ?? [];
}
