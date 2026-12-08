import type { ApproachOperativeReference } from './types';

/**
 * Orthopaedic Operative Textbook & Implant Placement Reference
 * Ankle & Pilon (5) + Foot (5) + Spine (4) = 14 Approaches
 */
export const OPERATIVE_TEXTBOOK_ANKLE_FOOT_SPINE: Record<string, ApproachOperativeReference> = {
  // =========================================================================
  // ANKLE & PILON (5)
  // =========================================================================
  'an-app-lateral': {
    approachId: 'an-app-lateral',
    indications: [
      'Lateral malleolus fracture ORIF (Weber A, B, C / SER & PER patterns)',
      'Syndesmotic injury stabilization (suture-button or transsyndesmotic screws)',
      'Broström-Gould lateral ankle ligament reconstruction (ATFL/CFL)',
    ],
    positioning: {
      patientPosition: 'Supine with padded ipsilateral hip bump rotating foot neutral/slightly inward.',
      tableAndImaging: 'Radiolucent distal extension with C-arm for AP, 15° IR Mortise, and true Lateral views.',
      tourniquet: 'Thigh or calf pneumatic tourniquet (250 mmHg).',
      drapingNote: 'Prep knee to toes including medial malleolus.',
    },
    landmarksAndIncision: {
      landmarks: ['Tip of Lateral Malleolus', 'Posterior Border of Distal Fibula', 'Superficial Peroneal Nerve'],
      incisionGeometry: '8–12 cm straight longitudinal incision slightly posterior to mid-lateral fibular crest (keeps plate off scar).',
      superficialDissection: 'Raise full-thickness flaps sweeping Superficial Peroneal Nerve anteriorly in proximal third.',
      deepDissection: 'Incise fibular periosteum directly along fracture line stripping strictly 1–2 mm on either edge to preserve vascularity.',
    },
    internervousAnatomy: {
      superficialPlane: 'Subcutaneous corridor directly over lateral fibula.',
      deepPlane: 'TRUE internervous plane proximally: Peroneus Brevis (Superficial Peroneal Nerve) posteriorly vs Peroneus Tertius / EDL (Deep Peroneal Nerve) anteriorly.',
      anatomicalPearl: 'Placing the skin incision 5 mm posterior to the fibular crest prevents hardware-under-scar wound breakdown in elderly/diabetic ankles.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Superficial Peroneal Nerve (SPN)',
        location: 'Pierces deep crural fascia 10–12 cm proximal to lateral malleolar tip crossing anteriorly.',
        protection: 'Identify immediately beneath dermis in proximal third and mobilize anteriorly.',
      },
      {
        structure: 'Sural Nerve',
        location: 'Courses ~1.5 cm posterior to lateral malleolus.',
        protection: 'Avoid aggressive posterior subcutaneous undermining.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally between peroneus brevis and EDL for high Weber C fibular fractures.',
      distal: 'Curve anteriorly toward 4th/5th metatarsal base for ATFL/CFL or sinus tarsi.',
    },
    closureProtocol: 'Reapproximate periosteum over plate if feasible, tension-free layered subcutaneous and interrupted Allgöwer-Donati nylon skin sutures.',
    procedures: [
      {
        procedureId: 'proc-anlat-weberb',
        title: 'Lateral Malleolus Lag Screw & Neutralization Plate ORIF + Syndesmosis Check (SER IV)',
        category: 'Trauma ORIF',
        classificationTarget: 'Supination-External Rotation IV / Weber B Distal Fibula Fracture',
        implantInventory: [
          '3.5 mm 1/3 tubular neutralization plate OR anatomic distal fibula locking plate (osteoporotic bone)',
          '3.5 mm cortical AP lag screw (14–20 mm) + syndesmotic suture-button or 3.5 mm screws',
          'Weber pointed clamp & bone hook (Cotton stress test)',
        ],
        reductionStrategy: [
          'Clear hematoma, restore exact fibular length & rotation, and compress oblique fracture perpendicular to fracture plane with pointed Weber clamp.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Anatomic Reduction & Anterior-to-Posterior Lag Screw',
            action: 'Drill 3.5 mm gliding hole anteriorly and 2.5 mm pilot hole posteriorly perpendicular to oblique fracture; countersink gently and place 3.5 mm cortical lag screw.',
            fluoroscopyCheck: 'Mortise & lateral confirm unbroken Shenton line of ankle and intact dime sign.',
          },
          {
            step: 2,
            phase: 'Neutralization Plate Fixation',
            action: 'Contour 6–7 hole 1/3 tubular or anatomic locking plate flush on lateral fibula; insert 3 proximal bicortical screws and 2–3 strictly UNICORTICAL distal cancellous/locking screws (prevents talofibular joint breach!).',
            fluoroscopyCheck: 'Mortise view verifies distal screws clear lateral talar facet completely.',
          },
          {
            step: 3,
            phase: 'Intraoperative Syndesmosis Stress Test',
            action: 'Perform lateral bone-hook Cotton test and external rotation stress under live Mortise fluoroscopy.',
            fluoroscopyCheck: 'Check medial clear space (<4 mm), tibiofibular clear space (<6 mm), and tibiofibular overlap (>1 mm).',
          },
          {
            step: 4,
            phase: 'Syndesmotic Reduction & Fixation (If Unstable)',
            action: 'Hold ankle neutral dorsiflexed, reduce fibula cleanly into tibial incisura along neutral axis with periarticular clamp, and place 1–2 suture-buttons or 3.5 mm screws 2–3 cm proximal to plafond angled 25–30° anteriorly.',
            fluoroscopyCheck: 'True lateral fluoro confirms exact fibular centering inside tibial incisura (never trust AP alone!).',
          },
        ],
        radiographicTargets: [
          { metric: 'Medial Clear Space (Mortise)', target: '≤ 4 mm (symmetric with superior joint space)' },
          { metric: 'Tibiofibular Clear Space', target: '< 6 mm (1 cm above plafond)' },
          { metric: 'Talocrural Angle', target: '83° ± 4°' },
        ],
        bailoutsAndPitfalls: [
          'Syndesmosis malreduction (>25% if judged on AP alone): ALWAYS confirm fibular centering on true lateral view or direct anterior AITFL inspection.',
        ],
        postOpProtocol: 'Short-leg splint 2 weeks → CAM boot early ROM; NWB 6 weeks (8–10 wks if syndesmosis fixed), then progressive WBAT.',
      },
    ],
  },

  'an-app-posterolateral': {
    approachId: 'an-app-posterolateral',
    indications: [
      'Posterior malleolus fractures (Volkmann fragment — Haraguchi I–III) in trimalleolar fractures',
      'Posterolateral tibial pilon fractures & osteoporotic distal fibula posterolateral antiglide plating',
    ],
    positioning: {
      patientPosition: 'Prone on radiolucent table with distal tibial bolster so foot hangs freely.',
      tableAndImaging: 'Contralateral C-arm for true lateral, AP, and Mortise views.',
      tourniquet: 'Thigh pneumatic tourniquet (250–300 mmHg).',
      drapingNote: 'Prep knee to toes; single incision accesses both posterior malleolus AND distal fibula directly.',
    },
    landmarksAndIncision: {
      landmarks: ['Posterior Border of Lateral Malleolus', 'Lateral Border of Achilles Tendon', 'Sural Nerve'],
      incisionGeometry: '10–12 cm straight longitudinal incision strictly MIDWAY between posterior fibula and lateral border of Achilles tendon.',
      superficialDissection: 'Identify and protect Sural Nerve and small saphenous vein immediately beneath dermis.',
      deepDissection: 'Open deep fascia over peroneals; enter true internervous plane between Peroneus Brevis laterally and Flexor Hallucis Longus (FHL) medially. Sweep FHL subperiosteally medially off posterior tibia to expose Volkmann fragment while shielding posteromedial tibial neurovascular bundle.',
    },
    internervousAnatomy: {
      superficialPlane: 'Fascial seam between peroneal and superficial posterior compartments.',
      deepPlane: 'TRUE internervous plane: Peroneus Brevis (Superficial Peroneal Nerve) laterally vs Flexor Hallucis Longus (Tibial Nerve) medially.',
      anatomicalPearl: 'Fixing the posterior malleolus anatomically restores PITFL tension and frequently stabilizes the syndesmosis without transsyndesmotic hardware.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Sural Nerve & Small Saphenous Vein',
        location: 'Crosses posterolateral subcutaneous tissue toward lateral border of foot.',
        protection: 'Identify first beneath dermis and retract gently without traction.',
      },
      {
        structure: 'Perforating Branch of Peroneal Artery',
        location: 'Pierces interosseous membrane 3–4 cm above plafond.',
        protection: 'Stay strictly subperiosteal across posterior tibia.',
      },
      {
        structure: 'Posterior Tibial Neurovascular Bundle',
        location: 'Lies medial to FHL muscle belly.',
        protection: 'Sweep FHL medially en bloc as a living protective cushion.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally between FHL and peroneals.',
      distal: 'Extend gently posterior to lateral malleolus.',
    },
    closureProtocol: 'Verify intact superior peroneal retinaculum & smooth tendon gliding, close subcutaneous tissue and skin gently.',
    procedures: [
      {
        procedureId: 'proc-pl-post-malleolus',
        title: 'Direct Posterior Malleolus Antiglide Buttress Plating + Posterolateral Fibula ORIF',
        category: 'Trauma ORIF',
        classificationTarget: 'Trimalleolar Ankle Fracture (Haraguchi I–II) / Posterolateral Pilon',
        implantInventory: [
          '2.7/3.5 mm Posterior Distal Tibial T-Plate or 1/3 Tubular Antiglide Plate',
          '3.5 mm posterolateral fibular antiglide plate (same incision)',
          '2.7/3.5 mm cortical screws & 1.6 mm K-wires',
        ],
        reductionStrategy: [
          'Book open Volkmann fragment slightly to remove interposed cartilage/hematoma, reduce cortical apex anatomically, and buttress before or with fibula.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Direct Posterior Malleolus Reduction',
            action: 'Retract FHL medially, clear intercalary fragments, key in cortical apex with ball-spike pusher, and pin provisionally with 1.6 mm K-wires.',
            fluoroscopyCheck: 'True lateral confirms <1 mm plafond step-off and centered talus.',
          },
          {
            step: 2,
            phase: 'Posterior Tibial Antiglide Plate',
            action: 'Contour 2.7/3.5 mm T-plate or 1/3 tubular plate to posterior tibia; insert FIRST cortical screw immediately PROXIMAL to fracture apex for buttress compression, then 2–3 distal subchondral screws.',
            fluoroscopyCheck: 'True lateral & Mortise confirm extra-articular screws and crisp compression.',
          },
          {
            step: 3,
            phase: 'Posterolateral Fibular Antiglide Plate (Same Incision)',
            action: 'Retract peroneals medially onto posterior fibula, reduce fibula, apply 3.5 mm 1/3 tubular plate directly on POSTERIOR fibula (keeping distal plate tip ≥10 mm proximal to malleolar tip so distal screw heads never abrade peroneals!).',
            fluoroscopyCheck: 'Confirm restored fibular length, stable Cotton stress test, and smooth peroneal excursion.',
          },
          {
            step: 4,
            phase: 'Final Syndesmosis & Ankle Congruence Check',
            action: 'Perform stress Mortise fluoroscopy to verify PITFL-mediated syndesmotic stability.',
            fluoroscopyCheck: 'Confirm anatomic medial clear space ≤4 mm and concentric tibiotalar joint.',
          },
        ],
        radiographicTargets: [
          { metric: 'Posterior Plafond Step', target: '< 1 mm on lateral view' },
          { metric: 'Posterior Fibula Plate Clearance', target: '≥ 10 mm proximal to malleolar tip' },
        ],
        bailoutsAndPitfalls: [
          'Peroneal tendinitis: never place prominent distal screws within the retro-malleolar peroneal groove.',
        ],
        postOpProtocol: 'Splint 2 weeks → CAM boot active ROM; NWB 6 weeks then progressive WBAT.',
      },
    ],
  },

  'an-app-anteromedial': {
    approachId: 'an-app-anteromedial',
    indications: [
      'Medial & anteromedial tibial pilon fractures (AO 43C1–C3) with varus/medial impaction',
      'Vertical shear medial malleolus fractures & ankle arthrodesis',
    ],
    positioning: {
      patientPosition: 'Supine with small bump under ipsilateral knee; neutral foot rotation.',
      tableAndImaging: 'Radiolucent distal table with C-arm AP, Mortise, and Lateral views.',
      tourniquet: 'Thigh pneumatic tourniquet (250–300 mmHg).',
      drapingNote: 'Maintain ≥7 cm skin bridge from posterolateral fibula incision; ALWAYS stage 10–14 days in spanning ex-fix until skin wrinkles return.',
    },
    landmarksAndIncision: {
      landmarks: ['Medial Malleolus', 'Tibialis Anterior Tendon', 'Anterior Tibial Crest', 'Navicular Tuberosity'],
      incisionGeometry: '12–14 cm gently curved incision starting 8–10 cm proximal to ankle just lateral to tibial crest, curving across joint ~1 cm medial to tibialis anterior tendon toward navicular.',
      superficialDissection: 'Full-thickness flaps straight to extensor retinaculum (ZERO subcutaneous undermining); protect saphenous vein medially.',
      deepDissection: 'Incise superior/inferior extensor retinaculum along MEDIAL border of Tibialis Anterior sheath (keeping paratenon intact!), retract TA laterally to expose anteromedial plafond and medial malleolus.',
    },
    internervousAnatomy: {
      superficialPlane: 'Retinacular corridor medial to Tibialis Anterior tendon sheath.',
      deepPlane: 'Subperiosteal anteromedial tibia exposure; retracting TA laterally shields Anterior Tibial Artery & Deep Peroneal Nerve.',
      anatomicalPearl: 'Keeping the Tibialis Anterior tendon sheath intact and repairing the extensor retinaculum prevents anterior tendon bowstringing and skin slough.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Great Saphenous Vein & Saphenous Nerve',
        location: 'Directly anterior to medial malleolus.',
        protection: 'Retain inside full-thickness medial flap.',
      },
      {
        structure: 'Anterior Tibial Artery & Deep Peroneal Nerve',
        location: 'Deep between EHL and EDL lateral to Tibialis Anterior.',
        protection: 'Stay strictly medial to TA tendon.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally 1 cm lateral to anterior tibial crest.',
      distal: 'Extend distally onto medial talar neck.',
    },
    closureProtocol: 'Repair extensor retinaculum over TA with 2-0 absorbable suture; tension-free Allgöwer-Donati skin sutures.',
    procedures: [
      {
        procedureId: 'proc-am-pilon',
        title: 'Staged Anteromedial Tibial Pilon Articular Reconstruction & Medial Column Plating (AO 43C)',
        category: 'Trauma ORIF',
        classificationTarget: 'Intra-Articular Distal Tibial Pilon Fracture (AO 43C1–C3) with Varus Impaction',
        implantInventory: [
          'Low-profile 2.7/3.5 mm Pre-contoured Anteromedial Distal Tibial Locking Plate',
          '2.7 mm / 3.5 mm independent subchondral lag screws + cancellous allograft',
          'Medial AO femoral/tibial distractor',
        ],
        reductionStrategy: [
          'Stage 1: Delta-frame spanning ex-fix 10–14 days until skin wrinkles return.',
          'Stage 2: Apply temporary medial distractor; reconstruct plafond POSTERIOR-to-ANTERIOR (Volkmann → Die-punch → Chaput → Medial Malleolus).',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Joint Distraction & Posterior-to-Anterior Assembly',
            action: 'Distract joint 5 mm, book open anteromedial cortex, elevate central die-punch blocks against talar dome template, and pin sequentially posterior-to-anterior with 1.25–1.6 mm K-wires.',
            fluoroscopyCheck: 'AP, Mortise, and Lateral confirm ≤1 mm joint step-off.',
          },
          {
            step: 2,
            phase: 'Subchondral Lag Screws & Metaphyseal Grafting',
            action: 'Stabilize articular block with 2.7/3.5 mm subchondral lag screws and pack metaphyseal void with cancellous graft.',
            fluoroscopyCheck: 'Confirm screws sit 3–5 mm above joint clear of planned medial plate.',
          },
          {
            step: 3,
            phase: 'Low-Profile Medial Locking Plate',
            action: 'Slide pre-contoured 2.7/3.5 mm medial distal tibial plate submuscularly; insert 4–5 distal rafting locking screws and 3–4 proximal shaft screws restoring mechanical axis.',
            fluoroscopyCheck: 'Verify LDTA 89° ± 3°, ADTA 80° ± 3°, and flush non-prominent medial hardware.',
          },
          {
            step: 4,
            phase: 'Soft-Tissue & Retinaculum Integrity Check',
            action: 'Remove distractor, test smooth tibiotalar ROM, repair extensor retinaculum, and verify zero skin closure tension.',
            fluoroscopyCheck: 'Final Mortise and true lateral confirm congruent dome.',
          },
        ],
        radiographicTargets: [
          { metric: 'LDTA / ADTA', target: '89° ± 3° / 80° ± 3°' },
          { metric: 'Articular Plafond Step-Off', target: '< 1–2 mm' },
        ],
        bailoutsAndPitfalls: [
          'Operating acutely through edematous blistered skin causes 20–40% catastrophic wound infection—ALWAYS stage first.',
        ],
        postOpProtocol: 'Splint 2–3 weeks until wound sealed → boot active ROM; strict NWB 10–12 weeks.',
      },
    ],
  },

  'an-app-anterolateral-pilon': {
    approachId: 'an-app-anterolateral-pilon',
    indications: [
      'Valgus-type anterolateral tibial pilon fractures (Chaput fragment, lateral column comminution)',
      'Tillaux-Chaput tibial avulsion fractures',
    ],
    positioning: {
      patientPosition: 'Supine with hip bump keeping toes neutral vertical.',
      tableAndImaging: 'Radiolucent distal table with C-arm AP, Mortise, and Lateral views.',
      tourniquet: 'Thigh tourniquet (250–300 mmHg).',
      drapingNote: 'Maintain ≥7 cm skin bridge from any medial or posterolateral incision.',
    },
    landmarksAndIncision: {
      landmarks: ['Anterior Distal Fibula', 'Chaput Tubercle', '4th Metatarsal Axis', 'Superficial Peroneal Nerve'],
      incisionGeometry: '12–14 cm straight longitudinal incision centered midway between tibia and fibula aimed straight toward 4th metatarsal.',
      superficialDissection: 'Identify and gently mobilize Superficial Peroneal Nerve directly beneath subcutaneous fat.',
      deepDissection: 'Open extensor retinaculum over anterior compartment; retract ENTIRE anterior compartment (EDL, Peroneus Tertius, EHL, TA + Anterior Tibial Artery & Deep Peroneal Nerve) MEDIALLY en bloc to bare Chaput tubercle, AITFL, and anterior tibial plafond.',
    },
    internervousAnatomy: {
      superficialPlane: 'Anterior crural fascia lateral to EDL/Peroneus Tertius.',
      deepPlane: 'TRUE internervous plane: Peroneus Tertius / EDL (Deep Peroneal Nerve) medially vs Peroneus Brevis / Fibula (Superficial Peroneal Nerve) laterally.',
      anatomicalPearl: 'Enjoys the thickest muscular plate coverage of any pilon incision, dramatically lowering wound dehiscence.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Superficial Peroneal Nerve',
        location: 'Crosses distal third of incision obliquely lateral-to-medial.',
        protection: 'Identify first subcutaneously and protect throughout.',
      },
      {
        structure: 'Anterior Tibial Artery & Deep Peroneal Nerve',
        location: 'Deep to EHL/EDL on anterior distal tibia.',
        protection: 'Sweep entire anterior compartment medially together on blunt subperiosteal plane.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends proximally along interosseous border of anterior compartment.',
      distal: 'Extends over lateral talar neck.',
    },
    closureProtocol: 'Repair inferior extensor retinaculum, let anterior compartment muscles drape cleanly over plate, tension-free Allgöwer-Donati skin sutures.',
    procedures: [
      {
        procedureId: 'proc-al-pilon-plate',
        title: 'Anterolateral Chaput Reconstruction & Anterolateral Distal Tibial Locking Plate ORIF',
        category: 'Trauma ORIF',
        classificationTarget: 'Valgus-Type Anterolateral Pilon Fracture (AO 43B3 / 43C2–C3)',
        implantInventory: [
          'Pre-contoured 2.7/3.5 mm Anterolateral L-Shaped Distal Tibial Locking Plate',
          '2.7 mm subchondral lag screws, cancellous graft, medial AO distractor',
        ],
        reductionStrategy: [
          'Apply temporary medial distractor; externally rotate Chaput fragment on intact AITFL hinge to reduce central die-punch blocks, then close Chaput flush.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Chaput Window Articular Reduction',
            action: 'Book open Chaput fragment, disimpact central plafond against talar dome, graft metaphyseal void, close Chaput anatomically, and pin with K-wires.',
            fluoroscopyCheck: 'AP, Mortise, and Lateral confirm anatomic plafond and incisura.',
          },
          {
            step: 2,
            phase: 'Anterolateral L-Plate Positioning',
            action: 'Seat contoured anterolateral L-plate flush across Chaput tubercle and anterolateral tibia 3–5 mm proximal to joint line.',
            fluoroscopyCheck: 'Verify zero anterior impingement in maximal dorsiflexion.',
          },
          {
            step: 3,
            phase: 'Subchondral Rafting & Shaft Fixation',
            action: 'Insert 4–5 distal 2.7 mm subchondral rafting screws capturing Chaput, medial malleolus, and posterior column, then 3–4 proximal bicortical shaft screws.',
            fluoroscopyCheck: 'Confirm LDTA 89° ± 3°, ADTA 80° ± 3°, and extra-articular screws.',
          },
          {
            step: 4,
            phase: 'Medial Column Assessment',
            action: 'Verify medial malleolar stability under stress fluoro; augment with percutaneous medial lag screw or mini-open 2.7 mm medial plate if displaced.',
            fluoroscopyCheck: 'Confirm symmetric mortise and stable syndesmosis.',
          },
        ],
        radiographicTargets: [
          { metric: 'LDTA / ADTA', target: '89° ± 3° / 80° ± 3°' },
          { metric: 'Articular Step', target: '≤ 1–2 mm' },
        ],
        bailoutsAndPitfalls: [
          'Residual varus/medial collapse: add separate mini-open medial column antiglide plate maintaining ≥7 cm skin bridge.',
        ],
        postOpProtocol: 'Splint 2 weeks → CAM boot active ROM; strict NWB 10–12 weeks.',
      },
    ],
  },

  'an-app-posteromedial': {
    approachId: 'an-app-posteromedial',
    indications: [
      'Posterior pilon fractures with large posteromedial fragment (Haraguchi II / Klammer medial fragment)',
      'Tarsal tunnel decompression, FHL/PTT reconstruction, posteromedial talar body fractures',
    ],
    positioning: {
      patientPosition: 'Supine figure-of-4 external rotation OR prone when combined with posterolateral approach.',
      tableAndImaging: 'Radiolucent distal table with C-arm AP, Mortise, and Lateral views.',
      tourniquet: 'Thigh tourniquet (250–300 mmHg).',
      drapingNote: 'Prep knee to toes.',
    },
    landmarksAndIncision: {
      landmarks: ['Posterior Border of Medial Malleolus', 'Medial Border of Achilles Tendon', 'Sustentaculum Tali'],
      incisionGeometry: '10–12 cm gently curved incision midway between posterior medial malleolus and medial Achilles border.',
      superficialDissection: 'Incise deep crural fascia and flexor retinaculum (laciniate ligament) cleanly exposing tarsal tunnel.',
      deepDissection: 'Mobilize Tibial Neurovascular Bundle gently with silicone vessel loop; access posteromedial tibia either anterior to bundle (between PTT/FDL and bundle) or posterior to bundle (between bundle and FHL).',
    },
    internervousAnatomy: {
      superficialPlane: 'Posterior crural fascia & flexor retinaculum.',
      deepPlane: 'Direct visual neurovascular mobilization between PTT/FDL anteriorly and FHL posteriorly (all Tibial Nerve).',
      anatomicalPearl: 'Leaving the flexor retinaculum released prevents postoperative iatrogenic tarsal tunnel compression once hardware swells.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Tibial Nerve & Posterior Tibial Artery/Veins',
        location: 'Between FDL anteriorly and FHL posteriorly inside tarsal tunnel.',
        protection: 'Isolate formally early with loose vessel loop; never apply sharp retraction.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally along posteromedial tibial shaft.',
      distal: 'Extend distally into medial plantar arch following medial/lateral plantar nerves.',
    },
    closureProtocol: 'Confirm smooth PTT/FDL/FHL gliding without hardware rub, leave flexor retinaculum decompressed, close subcutaneous tissue and skin.',
    procedures: [
      {
        procedureId: 'proc-pm-pilon-med',
        title: 'Posteromedial Buttress Plating of Haraguchi II / Medial Posterior Pilon Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Posterior Pilon / Haraguchi Type II Posteromedial Plafond Fracture',
        implantInventory: [
          '2.4/2.7 mm Low-Profile Posteromedial T-Plate or 1/3 Tubular Antiglide Plate',
          '2.7/3.5 mm cortical screws & 1.25 mm K-wires',
        ],
        reductionStrategy: [
          'Mobilize tibial neurovascular bundle first, expose medial cortical apex, and key fragment anatomically.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Tarsal Tunnel Neurovascular Isolation',
            action: 'Release flexor retinaculum, loop tibial nerve & posterior tibial vessels gently, and develop corridor onto posteromedial tibial metaphysis.',
            fluoroscopyCheck: 'Confirm full visual access to posteromedial cortical apex.',
          },
          {
            step: 2,
            phase: 'Anatomic Reduction & Pinning',
            action: 'Reduce posteromedial fragment flush against proximal tibial cortex with ball-spike pusher and pin provisionally.',
            fluoroscopyCheck: 'AP, Mortise, and Lateral confirm <1 mm articular step.',
          },
          {
            step: 3,
            phase: 'Low-Profile Antiglide Plating',
            action: 'Apply contoured 2.4/2.7 mm T-plate inserting proximal apex buttress screw first, then 2–3 distal subchondral screws.',
            fluoroscopyCheck: 'Verify extra-articular trajectories and zero screw prominence in retro-malleolar PTT groove.',
          },
          {
            step: 4,
            phase: 'Tendon Excursion Check',
            action: 'Passively flex/extend toes and ankle verifying smooth gliding of PTT, FDL, and FHL across low-profile plate.',
            fluoroscopyCheck: 'Final Mortise/Lateral verify concentric tibiotalar reduction.',
          },
        ],
        radiographicTargets: [
          { metric: 'Posteromedial Plafond Step', target: '< 1 mm' },
          { metric: 'Talar Centering', target: 'Concentric beneath plafond' },
        ],
        bailoutsAndPitfalls: [
          'Never leave bulky screw heads inside the retro-malleolar PTT groove—use low-profile 2.4/2.7 mm implants.',
        ],
        postOpProtocol: 'Splint 2 weeks → CAM boot active ROM; NWB 8–10 weeks.',
      },
    ],
  },

  // =========================================================================
  // FOOT (5)
  // =========================================================================
  'ft-app-extensile': {
    approachId: 'ft-app-extensile',
    indications: [
      'Severely comminuted displaced intra-articular calcaneus fractures (Sanders III–IV)',
      'Calcaneal malunion osteotomy & subtalar distraction bone-block arthrodesis',
    ],
    positioning: {
      patientPosition: 'Strict lateral decubitus resting operative foot flat on radiolucent foam box.',
      tableAndImaging: 'C-arm for true Lateral, Broden’s (10–40° posterior facet), and Harris Axial heel views.',
      tourniquet: 'Thigh or calf pneumatic tourniquet (250 mmHg).',
      drapingNote: 'WAIT 10–14 days until lateral skin wrinkles return; avoid in active heavy smokers/uncontrolled diabetics (choose Sinus Tarsi instead).',
    },
    landmarksAndIncision: {
      landmarks: ['Lateral Malleolar Tip', 'Posterior Fibula / Achilles Midpoint', 'Glabrous-to-Non-Glabrous Skin Junction', '5th Metatarsal Base'],
      incisionGeometry: 'Full-thickness rounded "L" incision: vertical limb midway between posterior fibula and Achilles down to glabrous junction, curving smoothly forward to 5th MT base.',
      superficialDissection: 'CUT STRAIGHT TO BONE IN ONE CLEAN STROKE — ZERO subcutaneous layer splitting! Lift single full-thickness fasciocutaneous-periosteal flap keeping sural nerve, lateral calcaneal artery, and peroneal sheath buried safely INSIDE flap.',
      deepDissection: 'Elevate flap off lateral calcaneal wall and hold strictly via "no-touch" technique using 3× 1.6 mm K-wires driven into fibula, talar neck, and cuboid.',
    },
    internervousAnatomy: {
      superficialPlane: 'Lateral calcaneal artery angiosome boundary.',
      deepPlane: 'Full-thickness subperiosteal lateral calcaneal flap.',
      anatomicalPearl: 'The 3-K-wire "no-touch" flap retraction completely avoids metallic retractor crush on the fragile L-flap corner.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Lateral Calcaneal Artery (Flap Apex)',
        location: 'Supplies corner of L-flap just posterior to lateral malleolus.',
        protection: 'Keep vertical limb sufficiently posterior with gentle curve (never sharp 90° corner) and use K-wire no-touch retraction.',
      },
      {
        structure: 'Sural Nerve & Peroneal Tendons',
        location: 'Course inferior to lateral malleolus.',
        protection: 'Elevate strictly subperiosteally inside full-thickness flap.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend vertical limb proximally along posterior fibula.',
      distal: 'Extend horizontal limb across calcaneocuboid joint.',
    },
    closureProtocol: 'Closed-suction drain, deep corner 2-0 absorbable sutures, strictly tension-free Allgöwer-Donati 3-0 nylon skin sutures (knots tied plantarly) left in place 21 days.',
    procedures: [
      {
        procedureId: 'proc-calc-extensile-orif',
        title: 'Extensile Lateral Calcaneus ORIF (Sanders II–III/IV)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Intra-Articular Calcaneus Fracture (Sanders II–IV)',
        implantInventory: [
          'Low-profile 2.7/3.5 mm Perimeter Calcaneal Locking Plate',
          '3.5 mm sustentacular lag screws (45–55 mm) + 4.5 mm tuberosity Schanz pin',
        ],
        reductionStrategy: [
          'Insert transverse 4.5 mm Schanz pin into posterior tuberosity to pull plantarly, distally, and out of varus; book open lateral wall and rebuild posterior facet onto constant sustentacular fragment.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Tuberosity Varus & Height Restoration',
            action: 'Manipulate posterior tuberosity with transverse Schanz pin restoring calcaneal height, length, and neutral-to-valgus heel alignment against sustentaculum tali.',
            fluoroscopyCheck: 'Harris Axial confirms elimination of varus and lateral wall blowout.',
          },
          {
            step: 2,
            phase: 'Posterior Facet Reconstruction & Sustentacular Lag Screws',
            action: 'Book open lateral wall, elevate depressed posterior facet flush against talus, pin provisionally, and place 1–2 3.5 mm lag screws aimed slightly superiorly/anteriorly into dense sustentaculum tali.',
            fluoroscopyCheck: 'Broden’s views (10–40°) confirm <1 mm posterior facet step and extra-articular screws.',
          },
          {
            step: 3,
            phase: 'Anterior Process & Gissane Angle Restoration',
            action: 'Reduce anterior process and calcaneocuboid joint congruency; close lateral wall flush.',
            fluoroscopyCheck: 'Lateral view confirms restored Böhler’s angle (20–40°) and Gissane angle (120–145°).',
          },
          {
            step: 4,
            phase: 'Low-Profile Perimeter Locking Plate',
            action: 'Contour perimeter calcaneal locking plate bridging anterior process, sub-thalamic arch (into sustentaculum), and posterior tuberosity with 2.7/3.5 mm screws stopping flush at medial cortex.',
            fluoroscopyCheck: 'Final Lateral, Broden, and Harris Axial confirm anatomic restoration and zero medial overhang.',
          },
        ],
        radiographicTargets: [
          { metric: 'Böhler’s Angle', target: '20–40° (within 5° of contralateral heel)' },
          { metric: 'Posterior Facet Step (Broden)', target: '< 1–2 mm' },
          { metric: 'Heel Alignment (Harris Axial)', target: 'Neutral to 5° valgus (zero varus)' },
        ],
        bailoutsAndPitfalls: [
          'Keep skin sutures strictly 3 full weeks; consider primary subtalar fusion for unreconstructable Sanders IV.',
        ],
        postOpProtocol: 'Bulky Jones splint 2–3 weeks → early subtalar/ankle ROM once sealed; strict NWB 10–12 weeks.',
      },
    ],
  },

  'ft-app-sinus-tarsi': {
    approachId: 'ft-app-sinus-tarsi',
    indications: [
      'Displaced intra-articular calcaneus fractures (Sanders II & select III — <5% wound complication rate)',
      'Lateral talar process fractures & subtalar arthrodesis',
      'Calcaneal ORIF in smokers, diabetics, or compromised lateral soft tissue',
    ],
    positioning: {
      patientPosition: 'Lateral decubitus (or supine with large hip bump) resting foot on radiolucent foam ramp.',
      tableAndImaging: 'C-arm for Lateral, Broden’s, and Harris Axial views.',
      tourniquet: 'Thigh or calf tourniquet (250 mmHg).',
      drapingNote: 'Can often be performed earlier (days 3–7) than extensile lateral approach.',
    },
    landmarksAndIncision: {
      landmarks: ['Tip of Lateral Malleolus', 'Sinus Tarsi Soft Spot', 'Base of 4th Metatarsal'],
      incisionGeometry: '4–5 cm straight incision from 1 cm distal to lateral malleolar tip straight toward base of 4th metatarsal.',
      superficialDissection: 'Divide subcutaneous tissue staying superior to sural nerve and inferior to intermediate dorsal cutaneous branch of SPN.',
      deepDissection: 'Retract peroneal tendons INFERIORLY inside intact sheath and sweep EDB slightly anteriorly to open sinus tarsi and inspect entire posterior facet directly.',
    },
    internervousAnatomy: {
      superficialPlane: 'Between SPN dorsally and Sural Nerve plantarly.',
      deepPlane: 'Sinus tarsi window between EDB (Deep Peroneal Nerve) dorsally and Peroneal Tendons (Superficial Peroneal Nerve) plantarly.',
      anatomicalPearl: 'Spares the lateral calcaneal angiosome completely, slashing wound breakdown rates from ~15–20% to <3–5%.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Peroneal Tendons',
        location: 'Directly along inferior margin of incision.',
        protection: 'Retract gently plantarly inside intact tendon sheath.',
      },
      {
        structure: 'Sural Nerve',
        location: 'Plantar/posterior to incision.',
        protection: 'Stay strictly on malleolar-tip–to–4th-MT-base vector.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend slightly posteriorly if peroneal decompression needed.',
      distal: 'Extend across calcaneocuboid joint for anterior process.',
    },
    closureProtocol: 'Reapproximate EDB fascia over sinus tarsi plate, layered 3-0 absorbable subcutaneous and 3-0 nylon skin sutures.',
    procedures: [
      {
        procedureId: 'proc-sinus-tarsi-calcaneus',
        title: 'Minimally Invasive Sinus Tarsi Calcaneus ORIF (Sanders II–III)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Intra-Articular Calcaneus Fracture (Sanders II–III)',
        implantInventory: [
          'Low-profile 2.7 mm Sinus Tarsi Calcaneal Locking Plate',
          '2× 3.5 mm sustentacular lag screws + 2× 4.5/6.5 mm percutaneous posterior-to-anterior axial tuberosity beam screws',
          '4.5 mm tuberosity Schanz pin',
        ],
        reductionStrategy: [
          'Use percutaneous posterior Schanz pin to correct varus & height; directly elevate posterior facet through 4 cm sinus tarsi window.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Direct Posterior Facet Elevation & Sustentacular Lag',
            action: 'Clear sinus tarsi fat pad, elevate depressed posterior facet flush onto medial sustentaculum, pin provisionally, and insert 1–2 3.5 mm sustentacular lag screws.',
            fluoroscopyCheck: 'Broden’s views confirm <1 mm facet step-off.',
          },
          {
            step: 2,
            phase: 'Tuberosity Reduction & Percutaneous Axial Beam Screws',
            action: 'Restore Böhler’s angle & neutral heel via Schanz pin; place 2× 4.5–6.5 mm cannulated axial screws from posterior tuberosity into anterior process/sub-thalamic arch.',
            fluoroscopyCheck: 'Lateral & Harris Axial verify restored Böhler’s angle (20–40°) and zero varus.',
          },
          {
            step: 3,
            phase: 'Subperiosteal Sinus Tarsi Plate Insertion',
            action: 'Slide contoured 2.7 mm sinus tarsi locking plate subperiosteally beneath peroneals bridging anterior process to tuberosity; insert posterior screws via percutaneous stab incisions.',
            fluoroscopyCheck: 'Final Lateral, Broden, and Harris Axial confirm rigid span and extra-articular trajectories.',
          },
          {
            step: 4,
            phase: 'Peroneal Clearance Verification',
            action: 'Verify peroneal tendons glide smoothly over low-profile plate without catching.',
            fluoroscopyCheck: 'Confirm zero medial cortical over-penetration on Harris Axial.',
          },
        ],
        radiographicTargets: [
          { metric: 'Böhler’s Angle', target: '20–40°' },
          { metric: 'Posterior Facet Step (Broden)', target: '< 1 mm' },
        ],
        bailoutsAndPitfalls: [
          'Stop sustentacular screws strictly at medial sustentacular cortex on Harris Axial to protect medial neurovascular bundle.',
        ],
        postOpProtocol: 'Splint 2 weeks → CAM boot active ROM; NWB 8–10 weeks then progressive WBAT.',
      },
    ],
  },

  'ft-app-lisfranc': {
    approachId: 'ft-app-lisfranc',
    indications: [
      'Lisfranc tarsometatarsal (TMT) fracture-dislocations (Myerson A, B, C) — ORIF or Primary 1st–3rd TMT Arthrodesis',
      'Purely ligamentous Lisfranc instability',
    ],
    positioning: {
      patientPosition: 'Supine with small hip bump so foot rests flat on radiolucent table.',
      tableAndImaging: 'Mini/standard C-arm for true AP, 30° Internal Oblique, and Lateral views.',
      tourniquet: 'Ankle or thigh pneumatic tourniquet (250 mmHg).',
      drapingNote: 'Wait 7–14 days if severe dorsal swelling/blisters; maintain ≥4–5 cm skin bridge between dual dorsal incisions.',
    },
    landmarksAndIncision: {
      landmarks: ['1st–2nd Metatarsal Interspace', 'Base of 2nd Metatarsal (Keystone)', 'Medial Cuneiform', 'Dorsalis Pedis Pulse'],
      incisionGeometry: 'Primary 6 cm dorsal longitudinal incision over 1st–2nd intermetatarsal space + optional second dorsal incision over 4th–5th TMT joints (≥4–5 cm bridge).',
      superficialDissection: 'Full-thickness flaps directly to extensor retinaculum; retract EHL medially and EDL laterally.',
      deepDissection: 'Mobilize Dorsalis Pedis Artery & Deep Peroneal Nerve gently laterally with EHB to expose 1st TMT joint, medial cuneiform, and 2nd MT base simultaneously.',
    },
    internervousAnatomy: {
      superficialPlane: 'Dorsal interspace between EHL medially and EDL/EHB laterally.',
      deepPlane: 'Direct visual protection of Deep Peroneal Nerve & Dorsalis Pedis Artery over 1st–2nd TMT.',
      anatomicalPearl: 'Always debride interposed "fleck-sign" bone fragments and torn Lisfranc ligament from the 1st–2nd interspace BEFORE clamping.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Dorsalis Pedis Artery & Deep Peroneal Nerve',
        location: 'Directly over 1st–2nd TMT joint beneath EHB.',
        protection: 'Isolate immediately under retinaculum and retract gently with vessel loop.',
      },
      {
        structure: 'Dorsal Skin Bridge',
        location: 'Between 1st–2nd and 4th–5th incisions.',
        protection: 'Keep ≥4–5 cm wide with zero undermining.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally over naviculocuneiform joint.',
      distal: 'Extend distally along 1st/2nd metatarsals.',
    },
    closureProtocol: 'Release tourniquet to confirm pink dorsal flap perfusion; tension-free interrupted 3-0 nylon skin sutures.',
    procedures: [
      {
        procedureId: 'proc-lisfranc-orif',
        title: 'Anatomic Lisfranc Open Reduction, Home-Run Screw & Dorsal Bridge Plating',
        category: 'Trauma ORIF',
        classificationTarget: 'Myerson Type A/B/C Lisfranc Fracture-Dislocation (ORIF vs Primary 1–3 TMT Fusion)',
        implantInventory: [
          '3.5/4.0 mm solid cortical "Home-Run" Lisfranc screw (medial cuneiform → 2nd MT base)',
          '2.4/2.7 mm Dorsal Spanning Bridge Plates (1st & 2nd TMT — joint-sparing)',
          '1.6 mm percutaneous K-wires for mobile 4th–5th TMT joints & large pointed Weber clamp',
        ],
        reductionStrategy: [
          'Debride 1st–2nd interspace completely; stabilize 1st TMT first (medial anchor), then clamp 2nd MT keystone firmly against medial/middle cuneiforms.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: '1st TMT Medial Column Anchor',
            action: 'Debride 1st–2nd interspace fleck fragments, reduce 1st TMT anatomically, and fix with 2.7 mm dorsal bridge plate (or primary fusion if purely ligamentous/crushed).',
            fluoroscopyCheck: 'AP & Lateral confirm collinear 1st MT–medial cuneiform borders with zero dorsal step.',
          },
          {
            step: 2,
            phase: 'Keystone Clamping & "Home-Run" Lisfranc Screw',
            action: 'Clamp medial cuneiform to lateral base of 2nd MT with Weber clamp closing diastasis (<2 mm); insert 3.5 mm solid cortical positional/lag screw from medial cuneiform strictly into 2nd MT base.',
            fluoroscopyCheck: 'AP verifies unbroken line along medial 2nd MT and middle cuneiform; 30° oblique verifies medial 3rd MT aligns with lateral cuneiform.',
          },
          {
            step: 3,
            phase: '2nd & 3rd TMT Bridge Plating',
            action: 'Span 2nd (and 3rd if unstable) TMT with low-profile 2.4/2.7 mm dorsal bridge plate preserving articular cartilage.',
            fluoroscopyCheck: 'True lateral confirms smooth dorsal TMT alignment with zero plantar gapping.',
          },
          {
            step: 4,
            phase: 'Lateral Column (4th–5th TMT) Flexible K-Wires',
            action: 'If 4th–5th TMT subluxate on 30° oblique view, reduce and pin with 2× 1.6 mm K-wires (NEVER fuse mobile lateral column!).',
            fluoroscopyCheck: 'Confirm medial 4th MT aligns with medial cuboid on 30° oblique.',
          },
        ],
        radiographicTargets: [
          { metric: '1st–2nd Intermetatarsal Gap', target: '≤ 2.0 mm' },
          { metric: '2nd MT–Middle Cuneiform Line (AP)', target: '100% collinear' },
          { metric: 'Dorsal TMT Step (Lateral)', target: '0 mm' },
        ],
        bailoutsAndPitfalls: [
          'Purely ligamentous Lisfranc injuries perform better with primary 1st–3rd TMT arthrodesis; remove joint-sparing bridge plates electively at 4–6 months.',
        ],
        postOpProtocol: 'Strict NWB 6–8 weeks (remove lateral K-wires at 6 wks), progressive boot weight-bearing weeks 8–12 with rigid arch orthotic.',
      },
    ],
  },

  'ft-app-talar-neck-dual': {
    approachId: 'ft-app-talar-neck-dual',
    indications: [
      'Displaced Talar Neck Fractures (Hawkins Type II, III, IV)',
      'Combined talar neck + body fractures requiring bi-columnar control to prevent varus malunion',
    ],
    positioning: {
      patientPosition: 'Supine with small hip bump so foot rests neutral on radiolucent table.',
      tableAndImaging: 'C-arm for AP, Mortise, Lateral, and Canale view (maximal plantarflexion, 15° pronation, 75° cephalad beam profiling entire talar neck!).',
      tourniquet: 'Thigh tourniquet (250 mmHg).',
      drapingNote: 'Prep knee to toes; prepare for optional chevron medial malleolar osteotomy if posterior body extension exists.',
    },
    landmarksAndIncision: {
      landmarks: ['Anterior Medial Malleolus', 'Navicular Tuberosity', 'Sinus Tarsi / Lateral Talar Process'],
      incisionGeometry: 'Dual Approaches: (1) Anteromedial incision between TA & PTT; (2) Anterolateral sinus tarsi incision from lateral malleolar tip toward 4th MT base.',
      superficialDissection: 'Protect saphenous vein medially and SPN laterally; NEVER connect incisions or strip dorsal neck soft-tissue bridge.',
      deepDissection: 'Medially: enter TA–PTT interval keeping deep deltoid ligament attachments strictly intact (preserves artery of tarsal canal!). Laterally: open sinus tarsi beneath EDB exposing intact lateral neck cortex (best reduction key!).',
    },
    internervousAnatomy: {
      superficialPlane: 'Dual incisions preserving dorsal talar neck vascular bridge and inferior deltoid artery.',
      deepPlane: 'Medial (TA — Deep Peroneal vs PTT — Tibial) + Lateral (EDB — Deep Peroneal vs Peroneals — Superficial Peroneal).',
      anatomicalPearl: 'Key in the LATERAL talar neck cortex first—medial neck comminution is common, and lagging across it creates catastrophic varus malunion!',
    },
    dangersAndSafeZones: [
      {
        structure: 'Artery of Tarsal Canal (Deltoid Branch)',
        location: 'Enters medial talar body through deep deltoid ligament—primary blood supply to talar body.',
        protection: 'NEVER strip deep deltoid ligament or inferior tarsal canal.',
      },
      {
        structure: 'Dorsalis Pedis & Dorsal Neck Vessels',
        location: 'Courses directly over dorsal talar neck between incisions.',
        protection: 'Preserve intact dorsal skin and periosteal bridge.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend anteromedial incision for pre-drilled Chevron Medial Malleolar Osteotomy to access talar body dome.',
      distal: 'Extend across talonavicular joint for irreducible Hawkins IV subluxation.',
    },
    closureProtocol: 'Close capsules loosely, repair extensor retinaculum, tension-free 3-0 nylon skin sutures.',
    procedures: [
      {
        procedureId: 'proc-talar-neck-dual-orif',
        title: 'Dual-Incision Anatomic Talar Neck ORIF (Lateral Mini-Plate + Medial Positional Screw)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Talar Neck Fracture (Hawkins II, III, IV)',
        implantInventory: [
          '2.0/2.4 mm Low-Profile Lateral Talar Neck Mini-Fragment Plate',
          '2.7/3.5 mm countersunk/headless medial positional screw (NEVER lag across medial comminution!)',
          '1.25 mm provisional K-wires & cancellous bone graft if medial void exists',
        ],
        reductionStrategy: [
          'Emergently reduce subtalar/ankle dislocations FIRST; visualize both medial & lateral neck columns simultaneously restoring neutral alignment and medial length.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Bi-Columnar Visual Reduction',
            action: 'Reduce subtalar joint and talar neck out of varus/dorsal tilt visualizing both columns simultaneously; pin provisionally with 1.25 mm K-wires.',
            fluoroscopyCheck: 'Canale view confirms 0° varus (<5°); Lateral confirms anatomic subtalar facet.',
          },
          {
            step: 2,
            phase: 'Lateral Column Mini-Plate Fixation',
            action: 'Contour 2.0/2.4 mm mini-fragment plate along non-articular lateral neck/process locking lateral length and rotation.',
            fluoroscopyCheck: 'Confirm zero fibular or subtalar impingement across dynamic ROM.',
          },
          {
            step: 3,
            phase: 'Medial Column Length-Stable Fixation',
            action: 'Insert 2.7/3.5 mm countersunk/headless screw from anteromedial talar head/neck edge posteriorly into talar body—use a FULLY-threaded positional screw (or mini medial bridge plate) if medial comminution exists to avoid varus collapse!',
            fluoroscopyCheck: 'Canale, AP, and Lateral confirm symmetric neck columns and extra-articular hardware.',
          },
          {
            step: 4,
            phase: 'Subtalar & Ankle Congruency Check',
            action: 'Test smooth ankle dorsiflexion/plantarflexion and subtalar inversion/eversion under live fluoro.',
            fluoroscopyCheck: 'Confirm concentric tibiotalar, subtalar, and talonavicular articulations.',
          },
        ],
        radiographicTargets: [
          { metric: 'Talar Neck Varus (Canale)', target: '0° (strictly < 5°)' },
          { metric: 'Subtalar Congruence', target: '< 1 mm step-off' },
          { metric: 'Hawkins Sign (6–8 wks)', target: 'Subchondral dome lucency confirms preserved vascularity' },
        ],
        bailoutsAndPitfalls: [
          'Varus malunion causes rigid hindfoot inversion and rapid subtalar arthritis—always use dual windows and length-stable medial fixation.',
        ],
        postOpProtocol: 'Splint 2 weeks → CAM boot active ROM; strict NWB 10–12 weeks; monitor for Hawkins sign at 6–8 weeks.',
      },
    ],
  },

  'ft-app-medial-navicular': {
    approachId: 'ft-app-medial-navicular',
    indications: [
      'Displaced tarsal navicular body fractures (Sangeorzan Type I–III) & stress fractures',
      'Müller-Weiss disease & talonavicular / medial column arthrodesis',
      'Accessory navicular excision / Kidner posterior tibial advancement',
    ],
    positioning: {
      patientPosition: 'Supine with contralateral bump gently externally rotating operative foot.',
      tableAndImaging: 'Mini/standard C-arm for AP, Lateral, and 30° Oblique foot views.',
      tourniquet: 'Ankle or thigh tourniquet (250 mmHg).',
      drapingNote: 'Prep knee to toes; include distal tibia or calcaneus if local cancellous autograft needed.',
    },
    landmarksAndIncision: {
      landmarks: ['Navicular Tuberosity', 'Tibialis Anterior Tendon', 'Tibialis Posterior Tendon', 'Talonavicular Joint'],
      incisionGeometry: '6–8 cm longitudinal dorsomedial incision centered over navicular tuberosity between TA dorsally and PTT plantarly.',
      superficialDissection: 'Protect terminal saphenous nerve & medial marginal vein subcutaneously.',
      deepDissection: 'Open talonavicular/naviculocuneiform capsules selectively keeping dorsal & plantar periosteal attachments intact to preserve central navicular blood supply.',
    },
    internervousAnatomy: {
      superficialPlane: 'Medial midfoot interval between Tibialis Anterior (Deep Peroneal Nerve) dorsally and Tibialis Posterior (Tibial Nerve) plantarly.',
      deepPlane: 'TRUE internervous plane accessing medial/dorsomedial navicular clear of dorsalis pedis artery.',
      anatomicalPearl: 'The central third of the navicular is a watershed zone—minimize periosteal stripping to avoid nonunion or AVN.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Saphenous Nerve Terminal Branches',
        location: 'Subcutaneous medial midfoot.',
        protection: 'Mobilize gently inside full-thickness flaps.',
      },
      {
        structure: 'Tibialis Posterior Tendon Insertion',
        location: 'Fans onto plantar-medial navicular tuberosity.',
        protection: 'Preserve intact during body ORIF.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend onto medial talar neck.',
      distal: 'Extend over medial cuneiform & 1st TMT.',
    },
    closureProtocol: 'Reapproximate talonavicular capsule, layered subcutaneous and 3-0 nylon skin sutures.',
    procedures: [
      {
        procedureId: 'proc-navicular-orif',
        title: 'Medial Column Distraction & Navicular Body ORIF (Sangeorzan II–III)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Tarsal Navicular Body Fracture (Sangeorzan I–III)',
        implantInventory: [
          '2.4/2.7 mm Low-Profile Navicular Locking Plate (or talus-to-cuneiform spanning bridge plate for Sangeorzan III)',
          '2.7/3.5 mm transverse lag screws + temporary medial mini-distractor (talus → 1st MT)',
        ],
        reductionStrategy: [
          'Apply temporary medial mini-distractor restoring medial column length, then assemble crushed navicular fragments flush against convex talar head template.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Medial Column Distraction',
            action: 'Mount mini-distractor across talar neck and 1st metatarsal base restoring medial arch length and opening talonavicular joint.',
            fluoroscopyCheck: 'AP & Lateral confirm restored Meary’s line (0°).',
          },
          {
            step: 2,
            phase: 'Articular Reconstruction & Transverse Lag Fixation',
            action: 'Disimpact crushed navicular blocks flush against talar head, pin provisionally, and place 1–2 transverse 2.7/3.5 mm lag screws from medial tuberosity laterally.',
            fluoroscopyCheck: 'Verify <1 mm talonavicular step and zero lateral over-penetration.',
          },
          {
            step: 3,
            phase: 'Low-Profile Navicular or Spanning Bridge Plate',
            action: 'Apply contoured 2.4 mm dorsal/medial navicular plate (or temporary talus-to-cuneiform bridge plate for comminuted Sangeorzan III) and pack any residual void with cancellous graft.',
            fluoroscopyCheck: 'AP, Oblique, and Lateral confirm zero joint screw penetration and maintained medial length.',
          },
          {
            step: 4,
            phase: 'Distractor Removal & Arch Stability Check',
            action: 'Remove mini-distractor and stress midfoot gently verifying zero medial column collapse.',
            fluoroscopyCheck: 'Confirm restored Meary’s angle (0° ± 4°) and talonavicular congruence.',
          },
        ],
        radiographicTargets: [
          { metric: 'Talonavicular Articular Restoration', target: '≥ 60% intact articulation, < 1 mm step' },
          { metric: 'Lateral Meary’s Angle', target: '0° ± 4°' },
        ],
        bailoutsAndPitfalls: [
          'Unreconstructable Sangeorzan III: maintain medial length with temporary talus-to-cuneiform bridge plate (removed at 4 mo) or primary TN–NC fusion.',
        ],
        postOpProtocol: 'Strict NWB 8–10 weeks in cast/boot; CT at 10–12 weeks if union uncertain before full weight-bearing.',
      },
    ],
  },

  // =========================================================================
  // SPINE (4)
  // =========================================================================
  'sp-app-midline': {
    approachId: 'sp-app-midline',
    indications: [
      'Lumbar microdiscectomy, laminectomy, and central/lateral recess decompression',
      'Posterior Lumbar Interbody Fusion (PLIF) / Transforaminal Lumbar Interbody Fusion (TLIF)',
      'Thoracolumbar burst fracture posterior pedicle screw stabilization & deformity correction',
    ],
    positioning: {
      patientPosition: 'Prone on radiolucent Jackson spine frame or Wilson frame with abdomen completely free (lowers epidural venous pressure).',
      tableAndImaging: 'C-arm for true AP (symmetric pedicles, flat endplates) and true Lateral lumbar views; verify exact spinal level BEFORE incision.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Pad eyes/face (zero ocular pressure!), ulnar nerves, iliac crests, and knees carefully.',
    },
    landmarksAndIncision: {
      landmarks: ['Iliac Crests (Tuffier’s line ≈ L4–L5)', 'Spinous Processes', 'PSIS (S2)'],
      incisionGeometry: 'Strict midline longitudinal incision over fluoroscopically localized target spinous processes.',
      superficialDissection: 'Divide subcutaneous fat to supraspinous ligament and incise thoracolumbar fascia strictly on spinous process tips.',
      deepDissection: 'Subperiosteal Cobb elevation of multifidus & erector spinae cleanly off spinous processes and laminae out to lateral facet margins / transverse processes (strictly preserving cranial adjacent unfused facet capsule!).',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE midline internervous plane between left and right paraspinal muscles (bilateral dorsal rami).',
      deepPlane: 'Subperiosteal laminar & pars elevation avoiding paraspinal denervation.',
      anatomicalPearl: 'Preserving the adjacent cranial unfused facet capsule dramatically lowers adjacent-segment degeneration.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Dural Sac & Cauda Equina',
        location: 'Directly deep to ligamentum flavum and lamina.',
        protection: 'Never plunge Cobb elevators through interlaminar window; open flavum cleanly with Penfield #4 & Kerrison.',
      },
      {
        structure: 'Exiting & Traversing Nerve Roots',
        location: 'Traversing hugs medial pedicle wall; exiting hugs inferior pedicle wall in Kambin’s triangle.',
        protection: 'Sound all 4 walls + floor of every pedicle track with ball-tip feeler + use triggered EMG.',
      },
      {
        structure: 'Great Vessels (Aorta / IVC / Iliac Vessels)',
        location: 'Immediately anterior to ALL and L4–S1 vertebral bodies.',
        protection: 'Never advance pituitary rongeurs >2.5–3 cm into disc space or breach anterior cortex.',
      },
    ],
    extensileExposure: {
      proximal: 'Extensile across entire thoracic/cervical midline.',
      distal: 'Extends onto sacrum for S1/S2AI pelvic fixation.',
    },
    closureProtocol: 'Meticulous hemostasis, posterolateral graft on decorticated transverse processes if fusing, subfascial drain if needed, watertight #1 PDS thoracolumbar fascia closure, dermis, and skin.',
    procedures: [
      {
        procedureId: 'proc-lumbar-tlif',
        title: 'Posterior Lumbar Pedicle Screw Instrumentation & Transforaminal Lumbar Interbody Fusion (TLIF)',
        category: 'Spine Instrumentation',
        classificationTarget: 'Degenerative Spondylolisthesis (Meyerding I–II) / Foraminal Stenosis with Instability',
        implantInventory: [
          '6.5 mm polyaxial titanium pedicle screws (40–50 mm) + 5.5 mm lordotic rods + locking caps',
          'PEEK or 3D-printed porous titanium lordotic TLIF cage (8–14 mm)',
          'Local laminectomy autograft, Lenke probe, ball-tip feeler, sequential disc shavers',
        ],
        reductionStrategy: [
          'Confirm exact level on lateral fluoro BEFORE laminectomy/screwing; expose transverse process–superior facet junction cleanly.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Pedicle Screw Entry & Track Sounding',
            action: 'Enter at mid-transverse process line intersecting lateral superior facet border (pars-mammillary junction); advance Lenke probe medially (10–15° L1–L4, 20–25° L5) parallel to superior endplate and sound all 4 walls + floor.',
            fluoroscopyCheck: 'AP fluoro confirms tip remains lateral to medial pedicle wall until crossing posterior body cortex on lateral view.',
          },
          {
            step: 2,
            phase: 'Pedicle Screw Insertion & Triggered EMG',
            action: 'Under-tap 0.5–1.0 mm, re-sound, advance 6.5 mm polyaxial screws to 75–85% body depth, and run triggered EMG stimulation.',
            fluoroscopyCheck: 'EMG >10–12 mA confirms intact medial/inferior pedicle wall; AP/lateral verify crisp parallel trajectory.',
          },
          {
            step: 3,
            phase: 'Ipsilateral Facetectomy & Kambin’s Triangle',
            action: 'Perform ipsilateral inferior + superior facetectomy flush with inferior pedicle exposing wide safe Kambin’s triangle (exiting root protected superiorly, traversing root medially).',
            fluoroscopyCheck: 'Confirm direct visualization of free exiting & traversing nerve roots.',
          },
          {
            step: 4,
            phase: 'Discectomy, Endplate Prep & TLIF Cage',
            action: 'Perform thorough discectomy and cartilaginous endplate curettage (preserving subchondral bony endplates to prevent subsidence!), pack anterior disc with autograft, and impact lordotic TLIF cage anteriorly across midline.',
            fluoroscopyCheck: 'AP/lateral confirm anterior apophyseal ring seating and restored disc/foraminal height.',
          },
          {
            step: 5,
            phase: 'Lordotic Rod Assembly & Posterior Compression',
            action: 'Seat contoured 5.5 mm rods, compress gently posteriorly across interbody fulcrum to restore segmental lordosis, and final-torque set screws.',
            fluoroscopyCheck: 'Final AP/lateral verify anatomic listhesis reduction, restored lordosis, and contained screws.',
          },
        ],
        radiographicTargets: [
          { metric: 'Pedicle Screw Containment', target: 'Gertzbein-Robbins Grade A (0 mm breach)' },
          { metric: 'Triggered EMG Threshold', target: '> 10–12 mA' },
          { metric: 'TLIF Cage Position', target: 'Anterior half of disc space centered on midline' },
        ],
        bailoutsAndPitfalls: [
          'Incidental durotomy: repair watertight with 5-0/6-0 Gore-Tex/Prolene, confirm via Valsalva, apply sealant.',
        ],
        postOpProtocol: 'Ambulate POD 0–1; avoid bending/twisting/>10 lb lifting 6–12 weeks; upright AP/lateral X-rays at 6 wks, 3 mo, 6 mo.',
      },
    ],
  },

  'sp-app-wiltse': {
    approachId: 'sp-app-wiltse',
    indications: [
      'Far-lateral (extraforaminal) lumbar disc herniation decompression',
      'Muscle-sparing MIS-TLIF & paramedian pedicle screw placement',
      'Posterolateral intertransverse fusion sparing midline tension band',
    ],
    positioning: {
      patientPosition: 'Prone on radiolucent Jackson spine frame with abdomen free.',
      tableAndImaging: 'C-arm AP and Lateral fluoroscopy marking exact paramedian offset 3–4 cm lateral to midline.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep wide laterally beyond iliac crests.',
    },
    landmarksAndIncision: {
      landmarks: ['Midline Spinous Processes', '3–4 cm Paramedian Offset', 'Transverse Processes & Lateral Facet'],
      incisionGeometry: '5–8 cm longitudinal paramedian incision 3–4 cm off midline directly over target facet/transverse process complex.',
      superficialDissection: 'Incise thoracolumbar fascia longitudinally 3–4 cm lateral to spinous processes.',
      deepDissection: 'Sweep bluntly down natural avascular fatty cleavage plane between Multifidus medially and Longissimus laterally straight onto lateral facet, pars interarticularis, and transverse processes.',
    },
    internervousAnatomy: {
      superficialPlane: 'Paramedian thoracolumbar fascia.',
      deepPlane: 'Anatomical cleavage between Multifidus (medial branch dorsal ramus) medially and Longissimus (intermediate branch) laterally.',
      anatomicalPearl: 'The Wiltse cleavage guides your finger straight onto the pedicle entry point without stripping midline multifidus.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Exiting Lumbar Nerve Root & Dorsal Root Ganglion (DRG)',
        location: 'Runs inferolaterally directly beneath intertransverse ligament anterior to pars.',
        protection: 'Never dissect blindly beneath intertransverse membrane before visualizing exiting root & DRG under magnification.',
      },
      {
        structure: 'Segmental Lumbar Artery (Dorsal Branch)',
        location: 'Crosses pars interarticularis / transverse process base.',
        protection: 'Control proactively with bipolar electrocautery.',
      },
    ],
    extensileExposure: {
      proximal: 'Extensile across multiple lumbar levels along multifidus–longissimus plane.',
      distal: 'Extends onto sacral ala (L5–S1 far-lateral).',
    },
    closureProtocol: 'Muscles fall back naturally; close thoracolumbar fascia with #0 absorbable suture, dermis, and skin.',
    procedures: [
      {
        procedureId: 'proc-wiltse-farlat',
        title: 'Wiltse Paramedian Far-Lateral Extraforaminal Microdiscectomy',
        category: 'Decompression & Soft Tissue',
        classificationTarget: 'Far-Lateral (Extraforaminal) Lumbar Disc Herniation Compressing Exiting Root / DRG',
        implantInventory: [
          '18–22 mm tubular retractor or McCulloch speculum + microscope/loupes',
          '3 mm matchstick diamond burr, Penfield #4, Woodson elevator, micro-pituitary rongeurs',
        ],
        reductionStrategy: [
          'Confirm exact intertransverse level on lateral fluoro before opening intertransverse membrane.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Wiltse Plane Docking',
            action: 'Develop multifidus–longissimus seam bluntly onto caudal border of cranial transverse process and lateral pars; dock retractor.',
            fluoroscopyCheck: 'Lateral C-arm confirms exact index intertransverse space.',
          },
          {
            step: 2,
            phase: 'Lateral Pars Shaving (>50% Preserved)',
            action: 'Thin lateral pars margin & superolateral facet ~3–4 mm with 3 mm diamond burr (strictly preserving >50% pars width to prevent iatrogenic spondylolysis!), then release intertransverse ligament.',
            fluoroscopyCheck: 'Confirm intact structural pars.',
          },
          {
            step: 3,
            phase: 'Exiting Root / DRG Decompression',
            action: 'Identify displaced exiting root & DRG carefully without cauterizing or retracting the DRG; incise herniated disc capsule and extract free fragments cleanly.',
            fluoroscopyCheck: 'Confirm free pulsatile exiting root from foramen into psoas.',
          },
          {
            step: 4,
            phase: 'Hemostasis & Closure',
            action: 'Achieve meticulous hemostasis, remove retractor slowly inspecting paraspinal vessels, close fascia and skin.',
            fluoroscopyCheck: 'Confirm unobstructed foraminal clearance with ball-tip probe.',
          },
        ],
        radiographicTargets: [
          { metric: 'Pars Preservation', target: '> 50% intact pars width' },
          { metric: 'Foraminal Clearance', target: 'Free ball-tip probe passage around exiting root' },
        ],
        bailoutsAndPitfalls: [
          'Avoid direct bipolar/traction on DRG to prevent severe postoperative dysesthetic radiculitis.',
        ],
        postOpProtocol: 'Same-day/POD 1 ambulation and discharge; avoid heavy lifting 4–6 weeks.',
      },
    ],
  },

  'sp-app-smith-robinson': {
    approachId: 'sp-app-smith-robinson',
    indications: [
      'Anterior Cervical Discectomy and Fusion (ACDF — 1 to 4 levels) for radiculopathy or myelopathy',
      'Cervical Total Disc Replacement (Arthroplasty)',
      'Anterior Cervical Corpectomy and Fusion (ACCF) for burst fracture, OPLL, or tumor',
    ],
    positioning: {
      patientPosition: 'Supine with small interscapular roll giving gentle neutral-to-slight cervical extension; shoulders taped gently caudally for C6–C7 visualization.',
      tableAndImaging: 'Radiolucent table with lateral C-arm confirming exact level pre- and post-discectomy; SSEP/MEP for myelopathy.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep chin to mid-sternum.',
    },
    landmarksAndIncision: {
      landmarks: ['Hyoid Bone (C3)', 'Thyroid Cartilage (C4–C5)', 'Cricoid Cartilage (C6)', 'Chassaignac’s Carotid Tubercle (C6)'],
      incisionGeometry: '4–5 cm transverse skin-crease incision from midline to anterior border of SCM at target vertebral landmark (left side favored for consistent RLN anatomy).',
      superficialDissection: 'Incise platysma and raise subplatysmal flaps superiorly/inferiorly.',
      deepDissection: 'Open deep cervical fascia along anterior SCM border; develop blunt avascular corridor between Carotid Sheath LATERALLY and Tracheoesophageal Visceral Column MEDIALLY directly onto prevertebral fascia and anterior longitudinal ligament.',
    },
    internervousAnatomy: {
      superficialPlane: 'Subplatysmal plane.',
      deepPlane: 'TRUE internervous plane: Sternocleidomastoid (Spinal Accessory CN XI) laterally vs Strap Muscles (Ansa Cervicalis C1–C3) medially.',
      anatomicalPearl: 'Tucking self-retaining retractor blades STRICTLY BENEATH elevated medial cuffs of Longus Colli protects sympathetic chain, vertebral artery, and esophagus simultaneously.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Recurrent Laryngeal Nerve (RLN)',
        location: 'Ascends in tracheoesophageal groove (left RLN more consistently deep in groove).',
        protection: 'Deflate and re-inflate ETT cuff after retractor placement to keep tracheal wall pressure <20 mmHg.',
      },
      {
        structure: 'Esophagus & Trachea',
        location: 'Directly medial to corridor.',
        protection: 'Use smooth blades tucked strictly beneath medial longus colli edge—never sharp retractors medially.',
      },
      {
        structure: 'Sympathetic Chain & Vertebral Artery',
        location: 'Sympathetic chain runs on anterior longus colli (~10 mm off midline); vertebral artery lies lateral to uncovertebral joint.',
        protection: 'Stay strictly medial to uncovertebral joints and never cauterize anterior belly of longus colli.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend along anterior SCM border up to C2–C3 (watch superior laryngeal & hypoglossal nerves).',
      distal: 'Extend caudally to C7–T1 (watch thoracic duct on left).',
    },
    closureProtocol: 'Verify absolute prevertebral hemostasis (airway safety!), drain for multilevel/corpectomy, reapproximate platysma cleanly, subcuticular skin closure.',
    procedures: [
      {
        procedureId: 'proc-sr-acdf',
        title: 'Anterior Cervical Discectomy & Fusion (ACDF) with Interbody Cage & Locking Plate',
        category: 'Spine Instrumentation',
        classificationTarget: 'Cervical Disc Herniation / Spondylotic Radiculopathy or Myelopathy (C3–C7)',
        implantInventory: [
          'Lordotic PEEK or porous titanium interbody cage / machined cortical allograft (5–8 mm)',
          'Low-profile anterior cervical locking plate + 4.0 mm variable/fixed locking screws (12–16 mm)',
          'Caspar vertebral body pins, 3 mm diamond burr, micro-curettes, 1–2 mm Kerrisons',
        ],
        reductionStrategy: [
          'Verify EXACT disc level on lateral C-arm with bent needle marker BEFORE incising annulus.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Level Confirmation & Longus Colli Retraction',
            action: 'Confirm exact level on lateral fluoro, elevate 3–4 mm medial longus colli cuffs bilaterally, seat retractor blades beneath cuffs, and insert midline Caspar pins parallel to endplates.',
            fluoroscopyCheck: 'Confirm strict midline symmetry between uncovertebral joints.',
          },
          {
            step: 2,
            phase: 'Microsurgical Discectomy & PLL Release',
            action: 'Perform complete discectomy back to PLL, burr posterior osteophytes cleanly with 3 mm diamond burr under microscope, and release PLL to verify pulsating dura and wide bilateral foraminotomies.',
            fluoroscopyCheck: 'Keep uncovertebral joints intact laterally protecting vertebral arteries.',
          },
          {
            step: 3,
            phase: 'Lordotic Cage Trialing & Seating',
            action: 'Trial lordotic spacers under gentle distraction (never over-distract facets >2 mm!), pack with autograft/allograft, and impact cage recessed 1–2 mm behind anterior vertebral margin.',
            fluoroscopyCheck: 'Lateral fluoro confirms crisp endplate fit, restored lordosis, and ≥2 mm clearance from canal.',
          },
          {
            step: 4,
            phase: 'Anterior Plate & Locking Screws',
            action: 'Burr anterior osteophytes flat, select shortest plate staying ≥5 mm clear of adjacent unfused discs, place divergent 12–16 mm unicortical screws, and engage anti-backout locks.',
            fluoroscopyCheck: 'Final AP & lateral confirm strict midline plate, ≥5 mm adjacent disc clearance, and safe unicortical screw length.',
          },
        ],
        radiographicTargets: [
          { metric: 'Plate-to-Adjacent Disc Distance', target: '≥ 5 mm (prevents adjacent ossification)' },
          { metric: 'Cage Countersink', target: '1–2 mm recessed behind anterior cortex' },
        ],
        bailoutsAndPitfalls: [
          'Airway hematoma/edema: keep suture-removal kit at bedside in PACU for emergent decompression if stridor occurs.',
        ],
        postOpProtocol: 'Same-day ambulation; soft diet initially; collar per multilevel/bone quality; X-rays at 6 wks, 3 mo, 6 mo.',
      },
    ],
  },

  'sp-app-post-cervical': {
    approachId: 'sp-app-post-cervical',
    indications: [
      'Multilevel Cervical Laminectomy & Lateral Mass Screw Fusion (C3–C6/T1) for cervical spondylotic myelopathy (CSM)',
      'Cervical open-door laminoplasty (Hirabayashi)',
      'Cervical facet fracture-dislocation open reduction & posterior stabilization',
    ],
    positioning: {
      patientPosition: 'Prone in Mayfield 3-pin cranial clamp (pins strictly in equatorial band above pinnae) with 15–20° reverse Trendelenburg tilt.',
      tableAndImaging: 'Lateral C-arm confirming neutral-to-lordotic cervical alignment before prepping; continuous SSEP/MEP neuromonitoring.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep external occipital protuberance (inion) to T2–T3; tape shoulders gently caudally.',
    },
    landmarksAndIncision: {
      landmarks: ['External Occipital Protuberance (Inion)', 'C2 Bifid Spinous Process', 'C7 Vertebra Prominens'],
      incisionGeometry: 'Strict midline longitudinal incision from C2 spinous process to C7/T1.',
      superficialDissection: 'Follow avascular white midline ligamentum nuchae strictly onto spinous process tips (straying laterally causes heavy bleeding and neck pain).',
      deepDissection: 'Subperiosteal Cobb elevation off spinous processes and laminae out to lateral mass edges (strictly preserving C2 semispinalis cervicis attachment whenever C2 is NOT fused!).',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE midline avascular raphe (ligamentum nuchae).',
      deepPlane: 'Subperiosteal laminar & lateral mass elevation.',
      anatomicalPearl: 'Leaving C2 muscular insertions untouched when C2 is spared markedly reduces axial neck pain and swan-neck kyphosis.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Vertebral Artery (V2/V3 Segments)',
        location: 'Directly anterior to medial lateral mass (foramen transversarium) and atop C1 arch >1.5 cm off midline.',
        protection: 'Aim C3–C6 lateral mass screws strictly UP and OUT (Magerl: 25° lateral, 30° cranial parallel to facet joint)—NEVER aim medially!',
      },
      {
        structure: 'Cervical Spinal Cord & C5 Root',
        location: 'Directly beneath laminae; C5 root vulnerable to posterior cord drift traction palsy.',
        protection: 'Never shove thick Kerrison footplates beneath tight stenotic laminae—use 3 mm diamond burr bilateral troughs and lift laminae en bloc.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend to occiput (stay within 1.5 cm of midline on C1 posterior arch).',
      distal: 'Extend across cervicothoracic junction (C7–T2 pedicle screws).',
    },
    closureProtocol: 'Decorticate facets/lateral gutters for posterolateral fusion, subfascial drain, meticulous multi-layered closure of deep fascia, ligamentum nuchae, dermis, and skin.',
    procedures: [
      {
        procedureId: 'proc-post-cerv-lms',
        title: 'Posterior Cervical Laminectomy & Magerl Lateral Mass Screw Fusion (C3–C6/T1)',
        category: 'Spine Instrumentation',
        classificationTarget: 'Multilevel Cervical Spondylotic Myelopathy (CSM) / Posterior Facet Dislocation',
        implantInventory: [
          '3.5 mm polyaxial lateral mass screws (12–16 mm for C3–C6) + 3.5/4.0 mm C7/T1 pedicle screws',
          '3.5 mm lordotic titanium rods + cross-link + 3 mm diamond burr + local laminar autograft',
        ],
        reductionStrategy: [
          'Place ALL lateral mass screws BEFORE laminectomy so intact laminae shield the spinal cord during drilling/screwing!',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Magerl Lateral Mass Entry & Trajectory (C3–C6)',
            action: 'Mark exact geometric center of each lateral mass; start 1 mm medial & 1 mm inferior to center, drilling strictly 25° LATERALLY and 30° CRANIAL (parallel to facet joint) to 12–14 mm depth.',
            fluoroscopyCheck: 'Lateral fluoro confirms drill runs parallel to facet joint safely away from exiting root and vertebral artery.',
          },
          {
            step: 2,
            phase: 'Lateral Mass & C7/T1 Pedicle Screw Insertion',
            action: 'Sound all tracks, tap, and insert 3.5×14 mm polyaxial lateral mass screws plus C7/T1 pedicle screws for rigid cervicothoracic anchor.',
            fluoroscopyCheck: 'Lateral fluoro confirms uniform superolateral safe-quadrant alignment.',
          },
          {
            step: 3,
            phase: 'En Bloc Bilateral Trough Laminectomy',
            action: 'Burr bilateral troughs at lamina–lateral mass junctions down to thin inner cortex/flavum using 3 mm diamond burr, release flavum cleanly, and lift laminae en bloc with zero cord compression.',
            fluoroscopyCheck: 'Confirm wide pulsatile dural expansion; add C4–C5 foraminotomy if severe foraminal stenosis exists.',
          },
          {
            step: 4,
            phase: 'Rod Assembly & Decorticated Grafting',
            action: 'Contour 3.5 mm rods into cervical lordosis, final-torque caps, and pack decorticated facets/lateral gutters with morcellized laminar autograft.',
            fluoroscopyCheck: 'Final AP/lateral confirm maintained cervical lordosis and spotless screw containment.',
          },
        ],
        radiographicTargets: [
          { metric: 'Lateral Mass Trajectory', target: '25° lateral, 30° cranial (Magerl superolateral quadrant)' },
          { metric: 'Cervical SVA (C2–C7)', target: '< 40 mm with maintained lordosis' },
        ],
        bailoutsAndPitfalls: [
          'Lateral mass cutout in soft bone: convert to Roy-Camille straighter trajectory or skip level anchoring strongly at C2 pars and C7/T1 pedicles.',
        ],
        postOpProtocol: 'Ambulate POD 1; Miami-J collar 6 weeks; monitor deltoid/biceps for delayed C5 palsy; upright X-rays at 6 wks and 3 mo.',
      },
    ],
  },
};
