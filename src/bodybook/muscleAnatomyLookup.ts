/**
 * Comprehensive orthopaedic muscle origin, insertion, primary action, and innervation atlas.
 * Covers 100% of BodyBook10 / Z-Anatomy regional musculature across all 9 orthopaedic regions.
 */

export interface MuscleAnatomyEntry {
  origin: string;
  insertion: string;
  action: string;
  innervation: string;
}

export interface ResolvedMuscleAnatomy extends MuscleAnatomyEntry {
  shortOrigin: string;
  shortInsertion: string;
}

const EXACT_MUSCLE_ATLAS: Record<string, MuscleAnatomyEntry> = {
  // ────────────────────────── HIP & THIGH ──────────────────────────
  'gluteus maximus muscle': {
    origin: 'Posterior gluteal line of ilium, posterior sacrum/coccyx, and sacrotuberous ligament',
    insertion: 'Iliotibial tract (75%) and gluteal tuberosity of proximal femur (25%)',
    action: 'Hip extension, external rotation, and upper-fiber abduction',
    innervation: 'Inferior gluteal nerve (L5–S2)',
  },
  'gluteus medius muscle': {
    origin: 'External ilium between anterior and posterior gluteal lines',
    insertion: 'Lateral and superoposterior facets of greater trochanter of femur',
    action: 'Primary hip abductor; pelvic stabilization in single-leg stance; anterior fibers internally rotate',
    innervation: 'Superior gluteal nerve (L4–S1)',
  },
  'gluteus minimus muscle': {
    origin: 'External ilium between anterior and inferior gluteal lines',
    insertion: 'Anterior facet of greater trochanter of femur',
    action: 'Hip abduction, internal rotation, and anterior pelvic stabilization',
    innervation: 'Superior gluteal nerve (L4–S1)',
  },
  'tensor fasciae latae': {
    origin: 'Anterior superior iliac spine (ASIS) and anterior outer lip of iliac crest',
    insertion: 'Iliotibial tract inserting onto Gerdy tubercle of anterolateral proximal tibia',
    action: 'Hip flexion, abduction, internal rotation; tenses iliotibial band for lateral knee stability',
    innervation: 'Superior gluteal nerve (L4–S1)',
  },
  'iliotibial tract': {
    origin: 'Fascia lata condensation from iliac crest, tensor fasciae latae, and gluteus maximus',
    insertion: 'Gerdy tubercle on anterolateral proximal tibia and lateral patellar retinaculum',
    action: 'Lateral tension band resisting varus stress and stabilizing knee in extension',
    innervation: 'Tensioned via superior & inferior gluteal nerves (TFL & gluteus maximus)',
  },
  'piriformis muscle': {
    origin: 'Anterior surface of sacrum (S2–S4) and sacrotuberous ligament',
    insertion: 'Superior medial border of greater trochanter via greater sciatic foramen',
    action: 'Hip external rotation (in extension) and abduction (in flexion); key sciatic landmark',
    innervation: 'Nerve to piriformis (S1–S2)',
  },
  'superior gemellus muscle': {
    origin: 'Ischial spine',
    insertion: 'Medial surface of greater trochanter (conjoint tendon with obturator internus)',
    action: 'Hip external rotation and stabilization of femoral head in acetabulum',
    innervation: 'Nerve to obturator internus (L5–S2)',
  },
  'obturator internus': {
    origin: 'Pelvic surface of obturator membrane and surrounding margins of obturator foramen',
    insertion: 'Medial surface of greater trochanter (exits via lesser sciatic foramen)',
    action: 'Hip external rotation and abduction of flexed hip',
    innervation: 'Nerve to obturator internus (L5–S2)',
  },
  'inferior gemellus muscle': {
    origin: 'Ischial tuberosity (upper margin)',
    insertion: 'Medial surface of greater trochanter (conjoint tendon with obturator internus)',
    action: 'Hip external rotation and hip capsule reinforcement',
    innervation: 'Nerve to quadratus femoris (L4–S1)',
  },
  'quadratus femoris muscle': {
    origin: 'Lateral border of ischial tuberosity',
    insertion: 'Quadrate tubercle on intertrochanteric crest of femur',
    action: 'Strong hip external rotator; protects medial femoral circumflex artery deep to belly',
    innervation: 'Nerve to quadratus femoris (L4–S1)',
  },
  'obturator externus': {
    origin: 'External surface of obturator membrane and bony margins of obturator foramen',
    insertion: 'Trochanteric fossa of femur',
    action: 'Hip external rotation and femoral head stabilization',
    innervation: 'Posterior branch of obturator nerve (L3–L4)',
  },
  'iliacus muscle': {
    origin: 'Upper two-thirds of iliac fossa, iliac crest, and anterior sacroiliac ligaments',
    insertion: 'Lesser trochanter of femur (via conjoint iliopsoas tendon)',
    action: 'Primary hip flexor; anterior pelvic tilt in closed chain',
    innervation: 'Femoral nerve (L2–L3)',
  },
  'psoas major': {
    origin: 'Transverse processes (L1–L5) and vertebral bodies/discs of T12–L5',
    insertion: 'Lesser trochanter of femur (with iliacus)',
    action: 'Primary hip flexion and lumbar spine stabilization',
    innervation: 'Anterior rami of lumbar nerves (L1–L3)',
  },
  'pectineus muscle': {
    origin: 'Pectineal line (pecten pubis) of superior pubic ramus',
    insertion: 'Pectineal line of posterior proximal femur inferior to lesser trochanter',
    action: 'Hip flexion and adduction',
    innervation: 'Femoral nerve (L2–L3); occasionally accessory obturator nerve',
  },
  'sartorius muscle': {
    origin: 'Anterior superior iliac spine (ASIS)',
    insertion: 'Superior medial shaft of tibia via pes anserinus',
    action: 'Hip flexion, abduction, external rotation; knee flexion (tailor position)',
    innervation: 'Femoral nerve (L2–L3)',
  },
  'rectus femoris muscle': {
    origin: 'Direct head: AIIS; Reflected head: superior acetabular rim groove',
    insertion: 'Base of patella and via patellar tendon to tibial tuberosity',
    action: 'Knee extension and hip flexion (biarticular)',
    innervation: 'Femoral nerve (L2–L4)',
  },
  'vastus lateralis muscle': {
    origin: 'Greater trochanter and lateral lip of linea aspera of femur',
    insertion: 'Lateral border of patella and tibial tuberosity via quadriceps tendon',
    action: 'Knee extension; lateral patellar tracking',
    innervation: 'Femoral nerve (L2–L4)',
  },
  'vastus medialis muscle': {
    origin: 'Intertrochanteric line, medial lip of linea aspera, and adductor magnus tendon (VMO)',
    insertion: 'Medial border of patella and tibial tuberosity via quadriceps tendon',
    action: 'Terminal knee extension; VMO provides dynamic medial patellar restraint',
    innervation: 'Femoral nerve (L2–L4)',
  },
  'vastus intermedius muscle': {
    origin: 'Anterior and lateral surfaces of upper two-thirds of femoral shaft',
    insertion: 'Deep aspect of quadriceps tendon to base of patella and tibial tuberosity',
    action: 'Knee extension',
    innervation: 'Femoral nerve (L2–L4)',
  },
  'adductor longus': {
    origin: 'Anterior body of pubis inferior to pubic crest',
    insertion: 'Middle third of medial lip of linea aspera of femur',
    action: 'Hip adduction and weak flexion',
    innervation: 'Anterior division of obturator nerve (L2–L4)',
  },
  'adductor brevis': {
    origin: 'Body and inferior ramus of pubis',
    insertion: 'Pectineal line and proximal linea aspera of femur',
    action: 'Hip adduction; separates anterior and posterior divisions of obturator nerve',
    innervation: 'Obturator nerve (L2–L4)',
  },
  'adductor magnus': {
    origin: 'Adductor part: inferior pubic & ischial rami; Hamstring part: ischial tuberosity',
    insertion: 'Gluteal tuberosity, linea aspera, medial supracondylar line, and adductor tubercle',
    action: 'Powerful hip adduction; hamstring portion assists hip extension',
    innervation: 'Dual: obturator nerve (adductor part) & tibial division of sciatic nerve (hamstring part)',
  },
  '(adductor minimus)': {
    origin: 'Inferior pubic ramus (proximal-most fibers of adductor magnus)',
    insertion: 'Medial edge of gluteal tuberosity and proximal linea aspera',
    action: 'Hip adduction and external rotation',
    innervation: 'Posterior branch of obturator nerve (L2–L4)',
  },
  'gracilis muscle': {
    origin: 'Inferior margin of pubic body and inferior pubic ramus',
    insertion: 'Superior medial shaft of tibia via pes anserinus',
    action: 'Hip adduction, knee flexion, and tibial internal rotation',
    innervation: 'Obturator nerve (L2–L3)',
  },
  'long head of biceps femoris': {
    origin: 'Ischial tuberosity (shared tendon with semitendinosus)',
    insertion: 'Head of fibula and lateral tibial condyle',
    action: 'Hip extension, knee flexion, and tibial external rotation',
    innervation: 'Tibial division of sciatic nerve (L5–S2)',
  },
  'short head of biceps femoris': {
    origin: 'Lateral lip of linea aspera and lateral supracondylar ridge of femur',
    insertion: 'Head of fibula (joins long head tendon)',
    action: 'Knee flexion and tibial external rotation',
    innervation: 'Common fibular (peroneal) division of sciatic nerve (L5–S2)',
  },
  'semitendinosus muscle': {
    origin: 'Ischial tuberosity (inferomedial impression)',
    insertion: 'Superior medial shaft of tibia via pes anserinus',
    action: 'Hip extension, knee flexion, and tibial internal rotation',
    innervation: 'Tibial division of sciatic nerve (L5–S2)',
  },
  'semimembranosus muscle': {
    origin: 'Superolateral impression of ischial tuberosity',
    insertion: 'Posterior medial tibial condyle, oblique popliteal ligament, and popliteus fascia',
    action: 'Hip extension, knee flexion, tibial internal rotation, and posteromedial corner restraint',
    innervation: 'Tibial division of sciatic nerve (L5–S2)',
  },

  // ────────────────────────── KNEE, LEG, ANKLE & FOOT ──────────────────────────
  'lateral patellar retinaculum': {
    origin: 'Aponeurotic fibers from vastus lateralis and iliotibial band',
    insertion: 'Lateral border of patella and anterolateral proximal tibia',
    action: 'Lateral patellar restraint; released in selected lateral patellar tilt procedures',
    innervation: 'Fibrous aponeurosis (tensioned by vastus lateralis & TFL)',
  },
  'medial patellar retinaculum': {
    origin: 'Aponeurotic fibers of vastus medialis obliquus (VMO) and medial femoral epicondyle (MPFL)',
    insertion: 'Medial border of patella and anteromedial proximal tibia',
    action: 'Primary soft-tissue restraint against lateral patellar dislocation',
    innervation: 'Fibrous aponeurosis (tensioned by vastus medialis)',
  },
  'popliteus muscle': {
    origin: 'Lateral surface of lateral femoral condyle (intracapsular) and lateral meniscus',
    insertion: 'Posterior proximal tibia superior to soleal line',
    action: 'Unlocks extended knee (internally rotates tibia / externally rotates femur); posterolateral stabilizer',
    innervation: 'Tibial nerve (L4–S1)',
  },
  'medial head of gastrocnemius': {
    origin: 'Popliteal surface of femur superior to medial femoral condyle',
    insertion: 'Posterior calcaneal tuberosity via calcaneal (Achilles) tendon',
    action: 'Ankle plantarflexion and knee flexion',
    innervation: 'Tibial nerve (S1–S2)',
  },
  'lateral head of gastrocnemius': {
    origin: 'Lateral aspect of lateral femoral condyle',
    insertion: 'Posterior calcaneal tuberosity via calcaneal (Achilles) tendon',
    action: 'Ankle plantarflexion and knee flexion',
    innervation: 'Tibial nerve (S1–S2)',
  },
  'soleus muscle': {
    origin: 'Posterior head and upper fibula, soleal line of tibia, and tendinous arch',
    insertion: 'Posterior calcaneal tuberosity via calcaneal (Achilles) tendon',
    action: 'Primary ankle plantarflexor independent of knee flexion angle',
    innervation: 'Tibial nerve (S1–S2)',
  },
  'plantaris muscle': {
    origin: 'Inferior lateral supracondylar line of femur and oblique popliteal ligament',
    insertion: 'Medial aspect of posterior calcaneus alongside Achilles tendon',
    action: 'Weak ankle plantarflexion and knee flexion; common tendon graft donor',
    innervation: 'Tibial nerve (S1–S2)',
  },
  'calcaneal tendon': {
    origin: 'Conjoined aponeurosis of gastrocnemius (medial & lateral heads) and soleus',
    insertion: 'Middle facet of posterior calcaneal tuberosity',
    action: 'Transmits triceps surae force for push-off plantarflexion',
    innervation: 'Triceps surae innervated by tibial nerve (S1–S2)',
  },
  'tibialis anterior muscle': {
    origin: 'Lateral tibial condyle, upper two-thirds of lateral tibial shaft, and interosseous membrane',
    insertion: 'Medial and plantar surfaces of medial cuneiform and base of 1st metatarsal',
    action: 'Ankle dorsiflexion and foot inversion',
    innervation: 'Deep fibular (peroneal) nerve (L4–L5)',
  },
  'extensor hallucis longus': {
    origin: 'Middle half of medial fibula and interosseous membrane',
    insertion: 'Dorsal base of distal phalanx of great toe (hallux)',
    action: 'Hallux extension and ankle dorsiflexion',
    innervation: 'Deep fibular (peroneal) nerve (L5)',
  },
  'extensor digitorum longus': {
    origin: 'Lateral tibial condyle, upper three-quarters of medial fibula, and interosseous membrane',
    insertion: 'Middle and distal phalanges of lateral four toes (digits 2–5) via extensor expansion',
    action: 'Extension of toes 2–5 and ankle dorsiflexion',
    innervation: 'Deep fibular (peroneal) nerve (L5–S1)',
  },
  'tendon of extensor digitorum longus': {
    origin: 'Distal musculotendinous junction of extensor digitorum longus beneath extensor retinacula',
    insertion: 'Dorsal digital expansions of middle and distal phalanges of toes 2–5',
    action: 'Transmits EDL force for toe extension and ankle dorsiflexion',
    innervation: 'Deep fibular (peroneal) nerve (L5–S1)',
  },
  'fibularis tertius muscle': {
    origin: 'Distal third of anterior fibula and interosseous membrane',
    insertion: 'Dorsal base of 5th metatarsal',
    action: 'Ankle dorsiflexion and foot eversion',
    innervation: 'Deep fibular (peroneal) nerve (L5–S1)',
  },
  'fibularis longus muscle': {
    origin: 'Head and upper two-thirds of lateral fibula',
    insertion: 'Plantar lateral base of 1st metatarsal and medial cuneiform (passes under cuboid)',
    action: 'Foot eversion, weak plantarflexion, and first-ray plantarflexion / transverse arch support',
    innervation: 'Superficial fibular (peroneal) nerve (L5–S1)',
  },
  'fibularis brevis muscle': {
    origin: 'Distal two-thirds of lateral fibula',
    insertion: 'Tuberosity at base of 5th metatarsal',
    action: 'Foot eversion and dynamic lateral ankle restraint (avulsion site in Zone 1 5th MT fractures)',
    innervation: 'Superficial fibular (peroneal) nerve (L5–S1)',
  },
  'tibialis posterior muscle': {
    origin: 'Posterior interosseous membrane, posterior tibia below soleal line, and posterior fibula',
    insertion: 'Navicular tuberosity, all cuneiforms, cuboid, and bases of metatarsals 2–4',
    action: 'Primary dynamic medial longitudinal arch supporter; foot inversion and plantarflexion',
    innervation: 'Tibial nerve (L4–L5)',
  },
  'flexor digitorum longus': {
    origin: 'Posterior medial tibia inferior to soleal line',
    insertion: 'Plantar bases of distal phalanges of lateral four toes (digits 2–5)',
    action: 'Flexion of lateral four toes and ankle plantarflexion',
    innervation: 'Tibial nerve (S2–S3)',
  },
  'flexor hallucis longus': {
    origin: 'Distal two-thirds of posterior fibula and interosseous membrane',
    insertion: 'Plantar base of distal phalanx of great toe (hallux)',
    action: 'Hallux IP/MTP flexion, ankle plantarflexion, and medial arch support',
    innervation: 'Tibial nerve (S2–S3)',
  },
  'extensor digitorum brevis': {
    origin: 'Superolateral anterior calcaneus and inferior extensor retinaculum',
    insertion: 'Long extensor tendons of toes 2–4',
    action: 'Extension of MTP and IP joints of toes 2–4',
    innervation: 'Deep fibular (peroneal) nerve (S1–S2)',
  },
  'extensor hallucis brevis': {
    origin: 'Superolateral anterior calcaneus',
    insertion: 'Dorsal base of proximal phalanx of great toe',
    action: 'Extension of 1st MTP joint',
    innervation: 'Deep fibular (peroneal) nerve (S1–S2)',
  },
  'abductor hallucis': {
    origin: 'Medial process of calcaneal tuberosity, flexor retinaculum, and plantar aponeurosis',
    insertion: 'Medial base of proximal phalanx of great toe',
    action: 'Hallux abduction and flexion; supports medial longitudinal arch',
    innervation: 'Medial plantar nerve (S2–S3)',
  },
  'flexor digitorum brevis': {
    origin: 'Medial process of calcaneal tuberosity and plantar aponeurosis',
    insertion: 'Both sides of middle phalanges of lateral four toes',
    action: 'PIP flexion of toes 2–5 and longitudinal arch support',
    innervation: 'Medial plantar nerve (S2–S3)',
  },
  'abductor digiti minimi of foot': {
    origin: 'Medial and lateral processes of calcaneal tuberosity and plantar aponeurosis',
    insertion: 'Lateral base of proximal phalanx of 5th toe',
    action: 'Abduction and flexion of 5th toe',
    innervation: 'Lateral plantar nerve (S2–S3)',
  },
  'quadratus plantae muscle': {
    origin: 'Medial surface and lateral border of plantar calcaneus',
    insertion: 'Posterolateral margin of flexor digitorum longus tendon',
    action: 'Redirects oblique pull of FDL along long axis of toes 2–5',
    innervation: 'Lateral plantar nerve (S2–S3)',
  },
  'medial head of flexor hallucis brevis': {
    origin: 'Plantar surface of cuboid and lateral cuneiform, and tibialis posterior slip',
    insertion: 'Medial sesamoid and medial base of proximal phalanx of hallux',
    action: 'Flexion of 1st MTP joint',
    innervation: 'Medial plantar nerve (S2–S3)',
  },
  'lateral head of flexor hallucis brevis': {
    origin: 'Plantar surface of cuboid and lateral cuneiform',
    insertion: 'Lateral sesamoid and lateral base of proximal phalanx of hallux',
    action: 'Flexion of 1st MTP joint',
    innervation: 'Medial plantar nerve (S2–S3)',
  },
  'oblique head of adductor hallucis': {
    origin: 'Plantar bases of metatarsals 2–4 and fibrous sheath of fibularis longus',
    insertion: 'Lateral base of proximal phalanx of hallux and lateral sesamoid',
    action: 'Hallux adduction and transverse arch support',
    innervation: 'Deep branch of lateral plantar nerve (S2–S3)',
  },
  'transverse head of adductor hallucis': {
    origin: 'Plantar MTP ligaments of toes 3–5 and deep transverse metatarsal ligament',
    insertion: 'Lateral base of proximal phalanx of hallux and lateral sesamoid',
    action: 'Hallux adduction and forefoot transverse arch maintenance',
    innervation: 'Deep branch of lateral plantar nerve (S2–S3)',
  },
  'flexor digiti minimi of foot': {
    origin: 'Base of 5th metatarsal and long plantar ligament',
    insertion: 'Lateral base of proximal phalanx of 5th toe',
    action: 'Flexion of 5th MTP joint',
    innervation: 'Superficial branch of lateral plantar nerve (S2–S3)',
  },
  '(opponens digiti minimi muscle of foot)': {
    origin: 'Long plantar ligament and base of 5th metatarsal (deep fibers of flexor digiti minimi)',
    insertion: 'Lateral border of distal 5th metatarsal shaft',
    action: 'Plantarflexes and medially draws 5th metatarsal',
    innervation: 'Superficial branch of lateral plantar nerve (S2–S3)',
  },
  'dorsal interossei muscles of foot': {
    origin: 'Adjacent shafts of metatarsals 1–5 (bipennate)',
    insertion: 'Bases of proximal phalanges (medial side of toe 2; lateral sides of toes 2–4)',
    action: 'Toe abduction relative to 2nd ray; MTP flexion and IP extension',
    innervation: 'Lateral plantar nerve (S2–S3)',
  },
  'plantar interossei muscles': {
    origin: 'Plantar-medial bases and shafts of metatarsals 3–5',
    insertion: 'Medial bases of proximal phalanges of toes 3–5',
    action: 'Toe adduction toward 2nd ray and MTP flexion',
    innervation: 'Deep branch of lateral plantar nerve (S2–S3)',
  },
  'flexor retinaculum of ankle': {
    origin: 'Medial malleolus of tibia',
    insertion: 'Medial calcaneal tuberosity (roof of tarsal tunnel)',
    action: 'Retains TP, FDL, FHL tendons and tibial neurovascular bundle in tarsal tunnel',
    innervation: 'Fibrous fascial band (no contractile innervation)',
  },
  'superior extensor retinaculum of ankle': {
    origin: 'Distal anterior crest of fibula',
    insertion: 'Distal anterior border of tibia',
    action: 'Prevents bowstringing of TA, EHL, EDL, and fibularis tertius tendons',
    innervation: 'Fibrous fascial band (no contractile innervation)',
  },
  'inferior extensor retinaculum of ankle': {
    origin: 'Lateral anterior calcaneus (stem of Y-shaped band)',
    insertion: 'Medial malleolus (superior band) and medial cuneiform/plantar aponeurosis (inferior band)',
    action: 'Retains anterior compartment tendons across anterior ankle joint',
    innervation: 'Fibrous fascial band (no contractile innervation)',
  },
  'superior fibular retinaculum of ankle': {
    origin: 'Posterior border of lateral malleolus',
    insertion: 'Lateral calcaneal wall',
    action: 'Primary restraint against peroneal (fibularis) tendon subluxation',
    innervation: 'Fibrous fascial band (no contractile innervation)',
  },
  'inferior fibular retinaculum of ankle': {
    origin: 'Lateral calcaneus (continuous with inferior extensor retinaculum)',
    insertion: 'Peroneal trochlea and lateral calcaneal wall',
    action: 'Separates and retains fibularis brevis and longus tendons along lateral hindfoot',
    innervation: 'Fibrous fascial band (no contractile innervation)',
  },
  'superficial transverse metatarsal ligament': {
    origin: 'Plantar aponeurosis fascicles across forefoot web spaces',
    insertion: 'Plantar skin and digital sheaths across metatarsal heads 1–5',
    action: 'Stabilizes plantar forefoot pad and prevents splaying of digital slips',
    innervation: 'Fibrous fascial band (no contractile innervation)',
  },

  // ────────────────────────── SHOULDER & ARM ──────────────────────────
  'clavicular part of deltoid muscle': {
    origin: 'Lateral third of anterior clavicle',
    insertion: 'Deltoid tuberosity on lateral humeral shaft',
    action: 'Shoulder flexion, internal rotation, and abduction (lateral border of deltopectoral interval)',
    innervation: 'Axillary nerve (C5–C6)',
  },
  'acromial part of deltoid muscle': {
    origin: 'Lateral margin and superior surface of acromion',
    insertion: 'Deltoid tuberosity on lateral humeral shaft',
    action: 'Primary shoulder abductor (15°–90°)',
    innervation: 'Axillary nerve (C5–C6)',
  },
  'spinal part of deltoid muscle': {
    origin: 'Inferior lip of spine of scapula',
    insertion: 'Deltoid tuberosity on lateral humeral shaft',
    action: 'Shoulder extension, external rotation, and horizontal abduction',
    innervation: 'Axillary nerve (C5–C6)',
  },
  'supraspinatus muscle': {
    origin: 'Supraspinous fossa of scapula',
    insertion: 'Superior facet of greater tuberosity of humerus',
    action: 'Initiates shoulder abduction (0°–15°) and compresses humeral head into glenoid',
    innervation: 'Suprascapular nerve (C5–C6)',
  },
  'infraspinatus muscle': {
    origin: 'Infraspinous fossa of scapula',
    insertion: 'Middle facet of greater tuberosity of humerus',
    action: 'Primary shoulder external rotator and posterior dynamic cuff stabilizer',
    innervation: 'Suprascapular nerve (C5–C6)',
  },
  'teres minor muscle': {
    origin: 'Upper two-thirds of lateral border of scapula',
    insertion: 'Inferior facet of greater tuberosity of humerus',
    action: 'Shoulder external rotation and adduction; superior border of quadrangular space',
    innervation: 'Axillary nerve (C5–C6)',
  },
  'subscapularis muscle': {
    origin: 'Subscapular fossa (anterior surface of scapula)',
    insertion: 'Lesser tuberosity of humerus',
    action: 'Primary shoulder internal rotator and anterior glenohumeral joint stabilizer',
    innervation: 'Upper and lower subscapular nerves (C5–C6)',
  },
  'teres major muscle': {
    origin: 'Inferior angle and lower third of lateral border of scapula',
    insertion: 'Medial lip of intertubercular (bicipital) groove of humerus',
    action: 'Shoulder adduction, internal rotation, and extension',
    innervation: 'Lower subscapular nerve (C5–C6)',
  },
  'clavicular head of pectoralis major muscle': {
    origin: 'Medial half of anterior clavicle',
    insertion: 'Lateral lip of intertubercular groove of humerus',
    action: 'Shoulder flexion, adduction, and internal rotation (medial border of deltopectoral groove)',
    innervation: 'Lateral pectoral nerve (C5–C7)',
  },
  'sternocostal head of pectoralis major muscle': {
    origin: 'Anterior sternum and superior six costal cartilages',
    insertion: 'Lateral lip of intertubercular groove of humerus',
    action: 'Powerful shoulder adduction, internal rotation, and extension from flexed position',
    innervation: 'Lateral and medial pectoral nerves (C6–T1)',
  },
  '(abdominal part of pectoralis major muscle)': {
    origin: 'Anterior layer of rectus sheath (external oblique aponeurosis)',
    insertion: 'Lateral lip of intertubercular groove of humerus (deep lamina)',
    action: 'Shoulder adduction, internal rotation, and depression of shoulder girdle',
    innervation: 'Medial pectoral nerve (C8–T1)',
  },
  'pectoralis minor muscle': {
    origin: 'Anterior surfaces of ribs 3–5 near costochondral junctions',
    insertion: 'Medial border and superior surface of coracoid process of scapula',
    action: 'Scapular protraction and anterior tilt; landmark dividing axillary artery into 3 parts',
    innervation: 'Medial pectoral nerve (C8–T1)',
  },
  'subclavius muscle': {
    origin: 'Junction of 1st rib and its costal cartilage',
    insertion: 'Subclavian groove on inferior middle third of clavicle',
    action: 'Stabilizes clavicle at SC joint and cushions underlying subclavian vessels',
    innervation: 'Nerve to subclavius (C5–C6)',
  },
  'latissimus dorsi muscle': {
    origin: 'Spinous processes T7–L5, thoracolumbar fascia, iliac crest, and lower 3–4 ribs',
    insertion: 'Floor of intertubercular (bicipital) groove of humerus',
    action: 'Shoulder extension, adduction, and internal rotation',
    innervation: 'Thoracodorsal nerve (C6–C8)',
  },
  'serratus anterior muscle': {
    origin: 'External surfaces of lateral ribs 1–8',
    insertion: 'Anterior medial border and inferior angle of scapula',
    action: 'Scapular protraction and upward rotation; prevents medial scapular winging',
    innervation: 'Long thoracic nerve (C5–C7)',
  },
  'descending part of trapezius muscle': {
    origin: 'External occipital protuberance, superior nuchal line, and nuchal ligament',
    insertion: 'Lateral third of clavicle',
    action: 'Scapular elevation and upward rotation; cervical extension/lateral flexion',
    innervation: 'Spinal accessory nerve (CN XI); proprioception C3–C4',
  },
  'transverse part of trapezius muscle': {
    origin: 'Spinous processes and supraspinous ligaments of C7–T3',
    insertion: 'Acromion and superior crest of scapular spine',
    action: 'Scapular retraction',
    innervation: 'Spinal accessory nerve (CN XI); proprioception C3–C4',
  },
  'ascending part of trapezius muscle': {
    origin: 'Spinous processes and supraspinous ligaments of T4–T12',
    insertion: 'Medial tubercle at root of scapular spine',
    action: 'Scapular depression and upward rotation',
    innervation: 'Spinal accessory nerve (CN XI); proprioception C3–C4',
  },
  'levator scapulae': {
    origin: 'Posterior tubercles of transverse processes of C1–C4',
    insertion: 'Superior angle and upper medial border of scapula',
    action: 'Scapular elevation and downward rotation of glenoid',
    innervation: 'Dorsal scapular nerve (C5) and C3–C4 cervical rami',
  },
  'rhomboid minor muscle': {
    origin: 'Nuchal ligament and spinous processes of C7–T1',
    insertion: 'Medial border of scapula at root of scapular spine',
    action: 'Scapular retraction, elevation, and downward rotation',
    innervation: 'Dorsal scapular nerve (C4–C5)',
  },
  'rhomboid major muscle': {
    origin: 'Spinous processes of T2–T5',
    insertion: 'Medial border of scapula from spine root to inferior angle',
    action: 'Scapular retraction, elevation, and downward rotation',
    innervation: 'Dorsal scapular nerve (C4–C5)',
  },
  'serratus posterior superior muscle': {
    origin: 'Nuchal ligament and spinous processes of C7–T3',
    insertion: 'Superior borders of ribs 2–5 lateral to angles',
    action: 'Assists rib elevation and upper thoracic proprioception',
    innervation: 'Intercostal nerves T2–T5',
  },
  'coracobrachialis muscle': {
    origin: 'Tip of coracoid process of scapula (conjoint tendon with short head of biceps)',
    insertion: 'Middle third of medial humeral shaft',
    action: 'Shoulder flexion and adduction; pierced by musculocutaneous nerve',
    innervation: 'Musculocutaneous nerve (C5–C7)',
  },
  'long head of biceps brachii': {
    origin: 'Supraglenoid tubercle of scapula (intracapsular, traverses bicipital groove)',
    insertion: 'Radial tuberosity and via bicipital aponeurosis (lacertus fibrosus) to forearm fascia',
    action: 'Forearm supination, elbow flexion, and anterior humeral head depression',
    innervation: 'Musculocutaneous nerve (C5–C6)',
  },
  'short head of biceps brachii': {
    origin: 'Tip of coracoid process of scapula (conjoint tendon)',
    insertion: 'Radial tuberosity and bicipital aponeurosis',
    action: 'Forearm supination, elbow flexion, and shoulder flexion',
    innervation: 'Musculocutaneous nerve (C5–C6)',
  },
  'brachialis muscle': {
    origin: 'Distal half of anterior humeral shaft and medial/lateral intermuscular septa',
    insertion: 'Coronoid process and tuberosity of ulna',
    action: 'Primary elbow flexor in all forearm positions; dual-innervated (split in anterior humeral approach)',
    innervation: 'Musculocutaneous nerve (medial) & radial nerve (lateral lateral third)',
  },
  'long head of triceps brachii': {
    origin: 'Infraglenoid tubercle of scapula',
    insertion: 'Posterior olecranon process of ulna',
    action: 'Elbow extension and shoulder extension/adduction',
    innervation: 'Radial nerve (C6–C8)',
  },
  'lateral head of triceps brachii': {
    origin: 'Posterior humeral shaft superior to radial (spiral) groove',
    insertion: 'Posterior olecranon process of ulna',
    action: 'Powerful elbow extension',
    innervation: 'Radial nerve (C6–C8)',
  },
  'medial head of triceps brachii': {
    origin: 'Posterior humeral shaft inferior to radial (spiral) groove',
    insertion: 'Deep aspect of olecranon process and posterior elbow capsule',
    action: 'Elbow extension (active in all extension ranges); deep to radial nerve',
    innervation: 'Radial nerve (C6–C8)',
  },

  // ────────────────────────── ELBOW, FOREARM, WRIST & HAND ──────────────────────────
  'anconeus muscle': {
    origin: 'Posterior lateral epicondyle of humerus',
    insertion: 'Lateral olecranon and proximal posterior ulna',
    action: 'Assists elbow extension and dynamically stabilizes lateral elbow (Kocher interval)',
    innervation: 'Radial nerve (C7–C8)',
  },
  'brachioradialis muscle': {
    origin: 'Proximal two-thirds of lateral supracondylar ridge of humerus',
    insertion: 'Lateral distal radius just proximal to radial styloid',
    action: 'Elbow flexion in neutral forearm rotation (lateral border of Henry volar approach)',
    innervation: 'Radial nerve (C5–C6)',
  },
  'superficial head of pronator teres': {
    origin: 'Medial epicondyle of humerus (common flexor origin)',
    insertion: 'Middle third of lateral radial shaft (pronator tuberosity)',
    action: 'Forearm pronation and weak elbow flexion',
    innervation: 'Median nerve (C6–C7)',
  },
  'deep head of pronator teres': {
    origin: 'Medial aspect of coronoid process of ulna',
    insertion: 'Middle third of lateral radial shaft (median nerve passes between heads)',
    action: 'Forearm pronation',
    innervation: 'Median nerve (C6–C7)',
  },
  'flexor carpi radialis': {
    origin: 'Medial epicondyle of humerus (common flexor origin)',
    insertion: 'Palmar base of 2nd (and slip to 3rd) metacarpal',
    action: 'Wrist flexion and radial deviation (key landmark for volar distal radius approach)',
    innervation: 'Median nerve (C6–C7)',
  },
  'palmaris longus muscle': {
    origin: 'Medial epicondyle of humerus (common flexor origin)',
    insertion: 'Distal flexor retinaculum and apex of palmar aponeurosis',
    action: 'Weak wrist flexion; tenses palmar fascia; common tendon graft donor',
    innervation: 'Median nerve (C7–C8)',
  },
  'humeral head of flexor carpi ulnaris': {
    origin: 'Medial epicondyle of humerus (common flexor origin)',
    insertion: 'Pisiform, hook of hamate, and base of 5th metacarpal',
    action: 'Wrist flexion and ulnar deviation',
    innervation: 'Ulnar nerve (C7–T1)',
  },
  'ulnar head of flexor carpi ulnaris': {
    origin: 'Medial olecranon and proximal two-thirds of posterior border of ulna',
    insertion: 'Pisiform, hook of hamate, and base of 5th metacarpal (cubital tunnel roof between heads)',
    action: 'Wrist flexion and ulnar deviation',
    innervation: 'Ulnar nerve (C7–T1)',
  },
  'humero-ulnar head of flexor digitorum superficialis': {
    origin: 'Medial epicondyle of humerus and medial coronoid process of ulna',
    insertion: 'Sides of middle phalanges of digits 2–5 (Camper chiasm)',
    action: 'PIP joint flexion of digits 2–5 and wrist flexion',
    innervation: 'Median nerve (C7–T1)',
  },
  'radial head of flexor digitorum superficialis': {
    origin: 'Superior half of anterior oblique line of radius',
    insertion: 'Sides of middle phalanges of digits 2–5 (median nerve passes beneath tendinous arch)',
    action: 'PIP joint flexion of digits 2–5',
    innervation: 'Median nerve (C7–T1)',
  },
  'flexor digitorum profundus': {
    origin: 'Proximal three-quarters of medial/anterior ulna and interosseous membrane',
    insertion: 'Palmar bases of distal phalanges of digits 2–5',
    action: 'DIP joint flexion of digits 2–5 (sole DIP flexor)',
    innervation: 'Dual: AIN of median nerve (digits 2–3) & ulnar nerve (digits 4–5)',
  },
  'flexor pollicis longus': {
    origin: 'Anterior shaft of radius and adjacent interosseous membrane',
    insertion: 'Palmar base of distal phalanx of thumb',
    action: 'Thumb IP joint flexion (tested for AIN palsy)',
    innervation: 'Anterior interosseous nerve (AIN) of median nerve (C8–T1)',
  },
  'pronator quadratus': {
    origin: 'Distal quarter of anterior shaft of ulna',
    insertion: 'Distal quarter of anterior shaft of radius',
    action: 'Primary forearm pronator; elevated for volar locking plate placement on distal radius',
    innervation: 'Anterior interosseous nerve (AIN) of median nerve (C8–T1)',
  },
  'extensor carpi radialis longus': {
    origin: 'Distal third of lateral supracondylar ridge of humerus',
    insertion: 'Dorsal base of 2nd metacarpal',
    action: 'Wrist extension and radial deviation',
    innervation: 'Radial nerve (C6–C7)',
  },
  'extensor carpi radialis brevis': {
    origin: 'Lateral epicondyle of humerus (common extensor origin)',
    insertion: 'Dorsal base of 3rd metacarpal',
    action: 'Primary wrist extensor (classic site of lateral epicondylitis / tennis elbow)',
    innervation: 'Posterior interosseous nerve / deep branch of radial nerve (C7–C8)',
  },
  'extensor digitorum': {
    origin: 'Lateral epicondyle of humerus (common extensor origin)',
    insertion: 'Extensor expansions of digits 2–5 (central slip to middle & terminal tendon to distal phalanx)',
    action: 'MCP extension of digits 2–5 and wrist extension (Thompson dorsal radius interval)',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'extensor digiti minimi': {
    origin: 'Lateral epicondyle of humerus (common extensor origin)',
    insertion: 'Extensor expansion of 5th digit (5th dorsal extensor compartment)',
    action: 'Independent extension of 5th digit',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'humeral head of extensor carpi ulnaris': {
    origin: 'Lateral epicondyle of humerus (common extensor origin)',
    insertion: 'Dorsal ulnar base of 5th metacarpal (6th dorsal compartment)',
    action: 'Wrist extension and ulnar deviation (posterior border of Kocher interval)',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'ulnar head of extensor carpi ulnaris': {
    origin: 'Posterior border of ulna via shared aponeurosis',
    insertion: 'Dorsal ulnar base of 5th metacarpal',
    action: 'Wrist extension, ulnar deviation, and dynamic DRUJ stabilization',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'supinator': {
    origin: 'Lateral epicondyle, radial collateral/annular ligaments, and supinator crest of ulna',
    insertion: 'Lateral, posterior, and anterior proximal third of radius',
    action: 'Forearm supination (PIN pierces between superficial & deep heads at arcade of Frohse)',
    innervation: 'Posterior interosseous nerve (PIN, C6–C7)',
  },
  'abductor pollicis longus': {
    origin: 'Posterior proximal ulna, radius, and interosseous membrane',
    insertion: 'Radial base of 1st metacarpal (1st dorsal extensor compartment)',
    action: 'Thumb radial abduction and extension at CMC joint',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'extensor pollicis brevis': {
    origin: 'Posterior distal third of radius and interosseous membrane',
    insertion: 'Dorsal base of proximal phalanx of thumb (1st dorsal compartment — De Quervain)',
    action: 'Thumb MCP extension and CMC abduction',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'extensor pollicis longus': {
    origin: 'Posterior middle third of ulna and interosseous membrane',
    insertion: 'Dorsal base of distal phalanx of thumb (curves around Lister tubercle, 3rd compartment)',
    action: 'Thumb IP joint extension and retropulsion',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'extensor indicis': {
    origin: 'Posterior distal third of ulna and interosseous membrane',
    insertion: 'Extensor expansion of index finger (ulnar to EDC slip, 4th compartment)',
    action: 'Independent index finger extension; preferred tendon transfer for EPL rupture',
    innervation: 'Posterior interosseous nerve (PIN, C7–C8)',
  },
  'abductor pollicis brevis': {
    origin: 'Flexor retinaculum and tubercles of scaphoid and trapezium',
    insertion: 'Lateral base of proximal phalanx of thumb',
    action: 'Palmar abduction of thumb (first thenar muscle to atrophy in carpal tunnel syndrome)',
    innervation: 'Recurrent motor branch of median nerve (C8–T1)',
  },
  'opponens pollicis muscle': {
    origin: 'Flexor retinaculum and tubercle of trapezium',
    insertion: 'Entire radial shaft of 1st metacarpal',
    action: 'Thumb opposition (flexion, abduction, and pronation of 1st metacarpal)',
    innervation: 'Recurrent motor branch of median nerve (C8–T1)',
  },
  'superficial head of flexor pollicis brevis': {
    origin: 'Flexor retinaculum and tubercle of trapezium',
    insertion: 'Radial base of proximal phalanx of thumb (radial sesamoid)',
    action: 'Thumb MCP flexion and assists opposition',
    innervation: 'Recurrent motor branch of median nerve (C8–T1)',
  },
  'deep head of flexor pollicis brevis': {
    origin: 'Trapezoid and capitate bones',
    insertion: 'Radial base of proximal phalanx of thumb',
    action: 'Thumb MCP flexion',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },
  'oblique head of adductor pollicis': {
    origin: 'Capitate and bases of 2nd and 3rd metacarpals',
    insertion: 'Ulnar base of proximal phalanx of thumb and ulnar sesamoid',
    action: 'Key-pinch thumb adduction (tested by Froment sign)',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },
  'transverse head of adductor pollicis': {
    origin: 'Anterior shaft of 3rd metacarpal',
    insertion: 'Ulnar base of proximal phalanx of thumb and ulnar sesamoid',
    action: 'Thumb adduction across palm for strong pinch grip',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },
  'abductor digiti minimi of hand': {
    origin: 'Pisiform bone and flexor carpi ulnaris tendon',
    insertion: 'Ulnar base of proximal phalanx of 5th digit',
    action: 'Abduction and MCP flexion of 5th digit',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },
  'flexor digiti minimi of hand': {
    origin: 'Hook of hamate and flexor retinaculum',
    insertion: 'Ulnar base of proximal phalanx of 5th digit',
    action: 'MCP flexion of 5th digit',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },
  'opponens digiti minimi muscle of hand': {
    origin: 'Hook of hamate and flexor retinaculum',
    insertion: 'Ulnar border of 5th metacarpal shaft',
    action: 'Cupping of hypothenar palm / opposition of 5th metacarpal',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },
  'lumbrical muscles of hand': {
    origin: 'Radial sides of flexor digitorum profundus tendons (1–2 unipennate; 3–4 bipennate)',
    insertion: 'Radial lateral bands of dorsal extensor expansions of digits 2–5',
    action: 'MCP flexion with simultaneous PIP/DIP extension (intrinsic-plus position)',
    innervation: 'Median nerve (lumbricals 1–2) & deep ulnar nerve (lumbricals 3–4)',
  },
  'dorsal interossei muscles of hand': {
    origin: 'Adjacent shafts of metacarpals 1–5 (4 bipennate muscles)',
    insertion: 'Extensor expansions and proximal phalanges of digits 2–4 (DAB: abduct away from middle finger)',
    action: 'Finger abduction, MCP flexion, and IP extension (1st DI key sign of ulnar neuropathy)',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },
  'palmar interossei muscles': {
    origin: 'Palmar shafts of metacarpals 2, 4, and 5 (unipennate)',
    insertion: 'Extensor expansions and proximal phalanges of digits 2, 4, 5 (PAD: adduct toward middle finger)',
    action: 'Finger adduction, MCP flexion, and IP extension',
    innervation: 'Deep branch of ulnar nerve (C8–T1)',
  },

  // ────────────────────────── CERVICAL & LUMBAR SPINE / TRUNK ──────────────────────────
  'sternocleidomastoid muscle': {
    origin: 'Sternal head: anterior manubrium; Clavicular head: medial third of superior clavicle',
    insertion: 'Lateral mastoid process of temporal bone and lateral superior nuchal line',
    action: 'Unilateral: ipsilateral lateral flexion + contralateral rotation; Bilateral: cervical flexion (Smith-Robinson anterior border)',
    innervation: 'Spinal accessory nerve (CN XI); proprioception C2–C3',
  },
  'longus colli muscle': {
    origin: 'Anterior bodies and transverse processes of C3–T3',
    insertion: 'Anterior tubercle of C1 and anterior vertebral bodies C2–C6',
    action: 'Deep cervical flexion; elevated bilaterally in ACDF to expose disc space and protect sympathetic chain',
    innervation: 'Anterior rami of C2–C6',
  },
  'longus capitis muscle': {
    origin: 'Anterior tubercles of transverse processes of C3–C6',
    insertion: 'Basilar part of occipital bone',
    action: 'Craniocervical flexion',
    innervation: 'Anterior rami of C1–C3',
  },
  'scalenus anterior muscle': {
    origin: 'Anterior tubercles of transverse processes of C3–C6',
    insertion: 'Scalene tubercle on superior surface of 1st rib',
    action: 'Cervical flexion/lateral flexion and 1st rib elevation; phrenic nerve runs anteriorly, brachial plexus posteriorly',
    innervation: 'Anterior rami of C4–C6',
  },
  'scalenus medius muscle': {
    origin: 'Posterior tubercles of transverse processes of C2–C7',
    insertion: 'Superior surface of 1st rib posterior to subclavian artery groove',
    action: 'Cervical lateral flexion and 1st rib elevation; forms posterior border of interscalene triangle',
    innervation: 'Anterior rami of C3–C8',
  },
  'scalenus posterior muscle': {
    origin: 'Posterior tubercles of transverse processes of C4–C6',
    insertion: 'External border of 2nd rib',
    action: 'Cervical lateral flexion and 2nd rib elevation',
    innervation: 'Anterior rami of C6–C8',
  },
  'omohyoid muscle': {
    origin: 'Superior border of scapula near suprascapular notch (inferior belly)',
    insertion: 'Inferior border of hyoid bone (via intermediate tendon anchored to clavicle)',
    action: 'Depresses hyoid; landmark crossed or divided in lower C5–C7 anterior cervical approach',
    innervation: 'Ansa cervicalis (C1–C3)',
  },
  'sternohyoid muscle': {
    origin: 'Posterior manubrium of sternum and medial end of clavicle',
    insertion: 'Inferior border of body of hyoid bone',
    action: 'Depresses hyoid and larynx (retracted medially in Smith-Robinson approach)',
    innervation: 'Ansa cervicalis (C1–C3)',
  },
  'splenius capitis muscle': {
    origin: 'Lower half of nuchal ligament and spinous processes of C7–T3',
    insertion: 'Mastoid process of temporal bone and lateral superior nuchal line',
    action: 'Bilateral: head/neck extension; Unilateral: ipsilateral rotation and lateral flexion',
    innervation: 'Posterior rami of middle cervical nerves (C3–C5)',
  },
  'splenius colli muscle': {
    origin: 'Spinous processes of T3–T6',
    insertion: 'Posterior tubercles of transverse processes of C1–C3',
    action: 'Cervical extension and ipsilateral rotation',
    innervation: 'Posterior rami of lower cervical nerves (C5–C7)',
  },
  'semispinalis colli muscle': {
    origin: 'Transverse processes of T1–T6',
    insertion: 'Spinous processes of C2–C5 (major posterior stabilizer at C2)',
    action: 'Cervical extension and contralateral rotation; preserve C2 insertion to prevent kyphosis',
    innervation: 'Posterior rami of cervical spinal nerves',
  },
  'longissimus capitis muscle': {
    origin: 'Transverse processes of T1–T5 and articular processes of C4–C7',
    insertion: 'Posterior margin of mastoid process',
    action: 'Head extension and ipsilateral rotation/lateral flexion',
    innervation: 'Posterior rami of cervical/upper thoracic spinal nerves',
  },
  'multifidus colli muscle': {
    origin: 'Articular processes of C4–C7',
    insertion: 'Spinous processes 2–4 segments superiorly (up to C2)',
    action: 'Segmental cervical stabilization and extension',
    innervation: 'Medial branches of posterior rami of cervical nerves',
  },
  'multifidus lumborum muscle': {
    origin: 'Posterior sacrum, PSIS, mammillary processes of L1–L5, and sacroiliac ligaments',
    insertion: 'Spinous processes 2–4 levels superiorly',
    action: 'Primary dynamic segmental lumbar spine stabilizer (medial side of Wiltse paraspinal interval)',
    innervation: 'Medial branches of dorsal rami of lumbar spinal nerves',
  },
  'longissimus thoracis muscle': {
    origin: 'Common erector spinae aponeurosis (sacrum, iliac crest, lumbar spinous processes)',
    insertion: 'Lumbar accessory/transverse processes, thoracic transverse processes, and ribs 2–12',
    action: 'Thoracolumbar extension and lateral flexion (lateral side of Wiltse paraspinal interval)',
    innervation: 'Lateral/intermediate branches of dorsal rami of spinal nerves',
  },
  'iliocostalis lumborum muscle': {
    origin: 'Posterior iliac crest, lateral sacral crest, and thoracolumbar fascia',
    insertion: 'Angles of lower 6–7 ribs and lumbar transverse processes',
    action: 'Lumbar extension and ipsilateral lateral bending',
    innervation: 'Lateral branches of dorsal rami of spinal nerves',
  },
  'spinalis thoracis muscle': {
    origin: 'Spinous processes of T11–L2',
    insertion: 'Spinous processes of upper thoracic vertebrae (T1–T8)',
    action: 'Thoracic vertebral column extension',
    innervation: 'Posterior rami of thoracic spinal nerves',
  },
  'rotatores': {
    origin: 'Transverse processes of thoracic/lumbar vertebrae',
    insertion: 'Junction of lamina and spinous process 1–2 segments above',
    action: 'Proprioceptive segmental stabilization and subtle contralateral axial rotation',
    innervation: 'Medial branches of posterior rami of spinal nerves',
  },
  'interspinales lumborum muscles': {
    origin: 'Superior surface of lumbar spinous process',
    insertion: 'Inferior surface of immediately superior spinous process',
    action: 'Segmental lumbar extension and proprioception',
    innervation: 'Posterior rami of lumbar spinal nerves',
  },
  'dorsal parts of lateral intertransversarii lumborum muscles': {
    origin: 'Accessory/transverse process of lumbar vertebra',
    insertion: 'Transverse process of adjacent lumbar vertebra',
    action: 'Segmental lumbar lateral stabilization and proprioception',
    innervation: 'Posterior rami of lumbar spinal nerves',
  },
  'ventral parts of lateral intertransversarii lumborum muscles': {
    origin: 'Transverse process of lumbar vertebra',
    insertion: 'Transverse process of adjacent lumbar vertebra',
    action: 'Segmental lumbar lateral flexion and stabilization',
    innervation: 'Anterior rami of lumbar spinal nerves',
  },
  'serratus posterior inferior muscle': {
    origin: 'Spinous processes of T11–L2 and thoracolumbar fascia',
    insertion: 'Inferior borders of ribs 9–12 near angles',
    action: 'Depresses lower ribs and stabilizes thoracolumbar fascia',
    innervation: 'Anterior rami of T9–T12 (subcostal) nerves',
  },
  'quadratus lumborum muscle': {
    origin: 'Iliolumbar ligament and posterior medial lip of iliac crest',
    insertion: 'Inferior border of 12th rib and tips of L1–L4 transverse processes',
    action: 'Stabilizes 12th rib, lateral lumbar flexion, and pelvic hiking (landmark in retroperitoneal/XLIF approach)',
    innervation: 'Subcostal nerve (T12) and anterior rami of L1–L4',
  },
  'rectus abdominis muscle': {
    origin: 'Pubic symphysis and pubic crest',
    insertion: 'Xiphoid process and costal cartilages of ribs 5–7',
    action: 'Trunk flexion and anterior pelvic tilt (retracted laterally in anterior ALIF / Stoppa approaches)',
    innervation: 'Thoracoabdominal nerves (T7–T11) and subcostal nerve (T12)',
  },
  'pyramidalis muscle': {
    origin: 'Body of pubis anterior to rectus abdominis',
    insertion: 'Linea alba midway to umbilicus',
    action: 'Tenses linea alba (landmark for midline incision in Pfannenstiel/Stoppa approaches)',
    innervation: 'Subcostal nerve (T12)',
  },
  'external abdominal oblique muscle': {
    origin: 'External surfaces of ribs 5–12',
    insertion: 'Linea alba, pubic tubercle, and anterior half of iliac crest',
    action: 'Trunk flexion, ipsilateral lateral flexion, and contralateral rotation',
    innervation: 'Thoracoabdominal nerves (T7–T11) and subcostal nerve (T12)',
  },
  'internal abdominal oblique muscle': {
    origin: 'Thoracolumbar fascia, anterior two-thirds of iliac crest, and lateral inguinal ligament',
    insertion: 'Inferior borders of ribs 10–12, linea alba, and conjoint tendon to pubis',
    action: 'Trunk flexion, ipsilateral lateral flexion, and ipsilateral rotation',
    innervation: 'Thoracoabdominal (T7–T11), subcostal (T12), iliohypogastric & ilioinguinal (L1)',
  },
  'transversus abdominis muscle': {
    origin: 'Internal costal cartilages 7–12, thoracolumbar fascia, iliac crest, and lateral inguinal ligament',
    insertion: 'Linea alba, pubic crest, and pecten pubis via conjoint tendon',
    action: 'Core intra-abdominal pressure and lumbopelvic stabilization',
    innervation: 'Thoracoabdominal (T7–T11), subcostal (T12), iliohypogastric & ilioinguinal (L1)',
  },
};

function normalizeStructureName(rawId: string): string {
  return rawId
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\.(r|l)$/i, '')
    .replace(/^(left|right)\s+/i, '');
}

/**
 * Condense verbose textbook attachment text into scannable orthopaedic shorthand
 * (GT, LT, ASIS, AIIS, PSIS, ITB, IOM, MT, MC, PP/MP/DP, ant./post./lat./med.).
 */
export function shortenAnatomicalText(text: string): string {
  let s = text
    // Drop non-essential parenthetical explanations while keeping short spinal/key tags
    .replace(/\s*\((?!ASIS|AIIS|PSIS|GT|LT|VMO|C\d|T\d|L\d|S\d|1st|2nd|3rd|4th|5th)[^)]*\)/gi, '')
    .replace(/\bAnterior superior iliac spine\s*(\(ASIS\))?/gi, 'ASIS')
    .replace(/\bAnterior inferior iliac spine\s*(\(AIIS\))?/gi, 'AIIS')
    .replace(/\bPosterior superior iliac spine\s*(\(PSIS\))?/gi, 'PSIS')
    .replace(/\bPosterior inferior iliac spine\s*(\(PIIS\))?/gi, 'PIIS')
    .replace(/\bgreater trochanter of (?:the )?femur\b/gi, 'GT')
    .replace(/\bgreater trochanter\b/gi, 'GT')
    .replace(/\blesser trochanter of (?:the )?femur\b/gi, 'LT')
    .replace(/\blesser trochanter\b/gi, 'LT')
    .replace(/\biliotibial (?:tract|band)\b/gi, 'ITB')
    .replace(/\binterosseous membrane\b/gi, 'IOM')
    .replace(/\bcalcaneal tendon\b/gi, 'Achilles tendon')
    .replace(/\bproximal phalan(?:x|ges)\b/gi, 'PP')
    .replace(/\bmiddle phalan(?:x|ges)\b/gi, 'MP')
    .replace(/\bdistal phalan(?:x|ges)\b/gi, 'DP')
    .replace(/\bmetatarsals?\b/gi, 'MT')
    .replace(/\bmetacarpals?\b/gi, 'MC')
    .replace(/\btuberosity\b/gi, 'tub.')
    .replace(/\bprocess(?:es)?\b/gi, 'proc.')
    .replace(/\bligaments?\b/gi, 'lig.')
    .replace(/\bretinacul(?:um|a)\b/gi, 'retinac.')
    .replace(/\bsuperoposterior\b/gi, 'sup-post.')
    .replace(/\bsuperolateral\b/gi, 'sup-lat.')
    .replace(/\banterolateral\b/gi, 'ant-lat.')
    .replace(/\banteromedial\b/gi, 'ant-med.')
    .replace(/\bposterolateral\b/gi, 'post-lat.')
    .replace(/\bposteromedial\b/gi, 'post-med.')
    .replace(/\binferomedial\b/gi, 'inf-med.')
    .replace(/\binferolateral\b/gi, 'inf-lat.')
    .replace(/\bsuperior\b/gi, 'sup.')
    .replace(/\binferior\b/gi, 'inf.')
    .replace(/\banterior\b/gi, 'ant.')
    .replace(/\bposterior\b/gi, 'post.')
    .replace(/\bmedial\b/gi, 'med.')
    .replace(/\blateral\b/gi, 'lat.')
    .replace(/\bproximal\b/gi, 'prox.')
    .replace(/\bdistal\b/gi, 'dist.')
    .replace(/\bexternal\b/gi, 'ext.')
    .replace(/\binternal\b/gi, 'int.')
    .replace(/\bsurfaces? of\b/gi, '')
    .replace(/\bfacets? of\b/gi, '')
    .replace(/\bof (?:the )?(?:humerus|femur|tibia|fibula|ulna|radius|scapula)\b/gi, (m) =>
      m.replace(/^of (?:the )?/i, ''),
    )
    .replace(/\s*,\s*and\s+/g, ', ')
    .replace(/\s+and\s+/g, ' & ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (s.length > 0) {
    s = s[0].toUpperCase() + s.slice(1);
  }
  return s;
}

function withShortFields(entry: MuscleAnatomyEntry): ResolvedMuscleAnatomy {
  return {
    ...entry,
    shortOrigin: shortenAnatomicalText(entry.origin),
    shortInsertion: shortenAnatomicalText(entry.insertion),
  };
}

/**
 * Look up textbook Origin, Insertion (plus concise clinical shorthand), Action,
 * and Innervation for any BodyBook10 muscle ID.
 */
export function lookupMuscleAnatomy(structureId: string): ResolvedMuscleAnatomy | null {
  if (!structureId) return null;
  const norm = normalizeStructureName(structureId);

  const exact = EXACT_MUSCLE_ATLAS[norm];
  if (exact) return withShortFields(exact);

  // Try without outer parentheses or trailing "muscle"
  const stripped = norm.replace(/^\(|\)$/g, '').trim();
  if (EXACT_MUSCLE_ATLAS[stripped]) return withShortFields(EXACT_MUSCLE_ATLAS[stripped]);

  const withMuscle = `${stripped} muscle`;
  if (EXACT_MUSCLE_ATLAS[withMuscle]) return withShortFields(EXACT_MUSCLE_ATLAS[withMuscle]);

  const withoutMuscle = stripped.replace(/\s+muscles?$/, '').trim();
  if (EXACT_MUSCLE_ATLAS[withoutMuscle]) return withShortFields(EXACT_MUSCLE_ATLAS[withoutMuscle]);

  // Partial substring match (prefer longest key match)
  let best: MuscleAnatomyEntry | null = null;
  let bestLen = 0;
  for (const [key, entry] of Object.entries(EXACT_MUSCLE_ATLAS)) {
    const cleanKey = key.replace(/^\(|\)$/g, '').replace(/\s+muscles?$/, '');
    if (cleanKey.length >= 6 && (stripped.includes(cleanKey) || cleanKey.includes(withoutMuscle))) {
      if (cleanKey.length > bestLen) {
        bestLen = cleanKey.length;
        best = entry;
      }
    }
  }
  return best ? withShortFields(best) : null;
}
