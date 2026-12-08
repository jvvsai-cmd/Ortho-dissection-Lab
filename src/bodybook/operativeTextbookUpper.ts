import type { ApproachOperativeReference } from './types';

/**
 * Orthopaedic Operative Textbook & Implant Placement Reference
 * Upper Extremity: Shoulder (5) + Elbow (5) + Wrist & Forearm (5) + Hand (4) = 19 Approaches
 */
export const OPERATIVE_TEXTBOOK_UPPER: Record<string, ApproachOperativeReference> = {
  // =========================================================================
  // SHOULDER & HUMERUS (5)
  // =========================================================================
  'sh-app-deltopectoral': {
    approachId: 'sh-app-deltopectoral',
    indications: [
      'Proximal humerus fracture ORIF (PHILOS locking plate — Neer 2-, 3-, 4-part)',
      'Anatomic & Reverse Total Shoulder Arthroplasty (TSA / rTSA)',
      'Open Latarjet coracoid transfer & Bankart stabilization for anterior glenohumeral instability',
    ],
    positioning: {
      patientPosition: 'Beach-chair position (30–45° head elevation) with operative scapula overhanging edge of shoulder table cutout and arm free in mechanical holder.',
      tableAndImaging: 'C-arm positioned from head/ipsilateral side for true Grashey AP (35° oblique), scapular Y, and axillary lateral views.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep from base of neck/sternum to fingertips; drape arm free for unrestricted abduction and external rotation.',
    },
    landmarksAndIncision: {
      landmarks: ['Coracoid Process', 'Acromioclavicular Joint', 'Deltopectoral Groove', 'Deltoid Tuberosity'],
      incisionGeometry: '12–14 cm oblique incision starting just lateral to coracoid process extending inferolaterally along the deltopectoral groove toward the deltoid insertion.',
      superficialDissection: 'Locate the yellow fatty stripe containing the Cephalic Vein (best identified proximally in the infraclavicular triangle of Mohrenheim); mobilize cephalic vein LATERALLY with deltoid (more tributaries enter from deltoid side).',
      deepDissection: 'Incise clavipectoral fascia just lateral to the conjoint tendon (coracobrachialis + short head biceps); sweep conjoint tendon gently MEDIALLY (protecting musculocutaneous nerve!) and deltoid LATERALLY to expose subscapularis, lesser/greater tuberosities, and anterior circumflex humeral vessels ("three sisters").',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE internervous plane: Deltoid (Axillary Nerve) laterally vs Pectoralis Major (Medial & Lateral Pectoral Nerves) medially.',
      deepPlane: 'Corridor lateral to Conjoint Tendon (Musculocutaneous Nerve) directly onto Subscapularis / Bicipital Groove.',
      anatomicalPearl: 'Mobilizing the cephalic vein laterally onto the deltoid preserves major lateral venous drainage and reduces postoperative arm swelling.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Axillary Nerve (C5–C6)',
        location: 'Courses directly inferior to the subscapularis and wraps posteriorly through the quadrangular space ~5 cm distal to lateral acromion.',
        protection: 'Palpate with index finger ("tug test") at inferior border of subscapularis before releasing inferior capsule; externally rotate humerus to move nerve medially away from capsule.',
      },
      {
        structure: 'Musculocutaneous Nerve',
        location: 'Pierces medial border of coracobrachialis 5–8 cm distal to coracoid tip (can be as close as 3 cm!).',
        protection: 'Never apply forceful medial retraction on the conjoint tendon; keep shoulder slightly flexed/adducted.',
      },
      {
        structure: 'Anterior Circumflex Humeral Artery (Ascending Branch)',
        location: 'Runs along lateral border of bicipital groove supplying the anterolateral humeral head.',
        protection: 'In proximal humerus ORIF, preserve soft-tissue attachments along the medial calcar and bicipital groove to reduce AVN.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend over clavicle/coracoid for acromioclavicular or glenoid neck fractures.',
      distal: 'Extend distally along anterolateral humeral shaft splitting brachialis (Henry anterolateral humeral extension).',
    },
    closureProtocol: 'Perform meticulous subscapularis repair (if tenotomized/peeled in arthroplasty) or rotator cuff suture tie-down to PHILOS plate eyelets; close deltopectoral fascia lightly, subcutaneous layer, and skin.',
    procedures: [
      {
        procedureId: 'proc-dp-philos',
        title: 'Proximal Humerus Fracture ORIF with PHILOS Locking Plate & Calcar Screws',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced 2-, 3-, or 4-Part Proximal Humerus Fracture (Neer / AO 11B–C)',
        implantInventory: [
          '3.5 mm Pre-contoured Proximal Humerus Locking Plate (PHILOS)',
          '3.5 mm locking head screws (blunt tip) + 2× critical inferior-medial calcar support screws',
          'Heavy #2/5 FiberWire rotator cuff traction sutures (supraspinatus, infraspinatus, subscapularis)',
          'Optional fibular strut allograft for varus/medial calcar comminution in osteoporotic bone',
        ],
        reductionStrategy: [
          'Place heavy #2 non-absorbable traction sutures through bone-tendon junctions of supraspinatus, infraspinatus, and subscapularis FIRST—pulling sutures reduces tuberosities far better than bone clamps!',
          'Restore anatomic neck-shaft angle (130–135°), anatomic medial calcar hinge, and height of greater tuberosity (5–8 mm below apex of humeral head).',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Suture-Guided Reduction & Provisional Pinning',
            action: 'Reduce humeral head out of varus/valgus using Cobb elevator and rotator cuff traction sutures; key in medial calcar cortex anatomically and secure provisionally with 2.0 mm K-wires positioned clear of lateral plate.',
            fluoroscopyCheck: 'Grashey AP and Axillary views confirm 130–135° neck-shaft angle and anatomic greater tuberosity height.',
          },
          {
            step: 2,
            phase: 'PHILOS Plate Height & Bicipital Groove Offset',
            action: 'Position PHILOS plate strictly 5–8 mm DISTAL to the superior edge of the greater tuberosity (prevents painful subacromial impingement!) and 2–4 mm POSTERIOR to the bicipital groove. Fix first with 1 cortical screw in the oblong shaft slot to fine-tune plate height.',
            fluoroscopyCheck: 'AP fluoro confirms superior plate edge lies comfortably below greater tuberosity tip.',
          },
          {
            step: 3,
            phase: 'Subchondral Head Screws & Critical Calcar Screws',
            action: 'Drill near cortex ONLY, then sound gently to subchondral bone ("woodpecker technique") to prevent intra-articular penetration! Insert 5–6 locking head screws staying 5 mm short of joint, emphasizing the 2 oblique INFERIOR CALCAR screws supporting the medial surgical neck.',
            fluoroscopyCheck: 'Obtain live dynamic AP + internal/external rotation + axillary views verifying ZERO screw tip protrusion into glenohumeral joint across entire 360° arc.',
          },
          {
            step: 4,
            phase: 'Shaft Fixation & Rotator Cuff Suture Tie-Down',
            action: 'Insert 3 distal bicortical shaft screws and tie all rotator cuff traction sutures firmly into the dedicated PHILOS plate suture eyelets (unloads tuberosity screws).',
            fluoroscopyCheck: 'Final Grashey AP, Scapular Y, and Axillary views confirm restored neck-shaft angle, anatomic calcar support, and extra-articular screws.',
          },
        ],
        radiographicTargets: [
          { metric: 'Neck-Shaft Angle', target: '130–135° (strictly avoid varus <120°!)' },
          { metric: 'Plate-to-Greater Tuberosity Distance', target: '5–8 mm distal to GT apex' },
          { metric: 'Screw-to-Subchondral Distance', target: '4–6 mm short of articular surface on all rotational views' },
        ],
        bailoutsAndPitfalls: [
          'Intra-articular screw perforation (#1 complication): ALWAYS sound the subchondral bone with a depth gauge rather than power-drilling straight through soft osteoporotic head!',
          'Unreconstructable 4-part fracture-dislocation / head-split in elderly (>70 yrs): convert to Reverse Total Shoulder Arthroplasty (rTSA).',
        ],
        postOpProtocol: 'Sling 2–4 weeks; immediate pendulum & passive forward elevation POD 1; active-assisted ROM weeks 4–6; strengthening at 10–12 weeks.',
      },
      {
        procedureId: 'proc-dp-rtsa',
        title: 'Reverse Total Shoulder Arthroplasty (rTSA)',
        category: 'Arthroplasty',
        classificationTarget: 'Rotator Cuff Tear Arthropathy (Hamada IV–V), Massive Irreparable Cuff Tear, or Elderly 4-Part Fracture',
        implantInventory: [
          'Uncemented porous glenoid baseplate (metaglene) + central compression screw + 4 peripheral locking screws',
          'Lateralized/eccentric glenosphere (36–42 mm)',
          'Humeral stem (135°–145° neck-shaft) + humeral tray + constrained polyethylene liner',
        ],
        reductionStrategy: [
          'Perform complete 360° circumferential glenoid exposure releasing inferior capsule safely while protecting axillary nerve.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Humeral Head Cut (20° Retroversion)',
            action: 'Resect humeral head along anatomic neck at 20° retroversion (referenced to forearm axis) and protect proximal metaphysis with cut protector.',
            fluoroscopyCheck: 'Verify clean cut preserving greater tuberosity and posterior cuff.',
          },
          {
            step: 2,
            phase: 'Glenoid Baseplate (Inferior Flush & 0–10° Inferior Tilt)',
            action: 'Ream glenoid conservatively to bleeding subchondral bone; place baseplate FLUSH with inferior glenoid rim (prevents scapular notching!) with 0–10° inferior tilt (NEVER superior tilt!). Fix with central screw + superior/inferior locking screws (aiming superior screw toward coracoid base, inferior down scapular pillar).',
            fluoroscopyCheck: 'Confirm rigid compression, inferior rim flushness, and zero superior tilt.',
          },
          {
            step: 3,
            phase: 'Glenosphere Seating & Humeral Broaching',
            action: 'Seat eccentric/lateralized glenosphere onto Morse taper verifying 360° clearance; broach humerus at 20° retroversion.',
            fluoroscopyCheck: 'Verify zero soft-tissue interposition on glenosphere taper.',
          },
          {
            step: 4,
            phase: 'Deltoid Tension Trialing & Definitive Reduction',
            action: 'Trial polyethylene thickness verifying firm conjoint/deltoid tension (1–2 mm shuck, no piston instability in adduction + extension + IR, zero acromial impingement), then seat definitive stem and poly.',
            fluoroscopyCheck: 'Final Grashey AP & Axillary confirm concentric articulation, inferior glenosphere overhang (≥2–3 mm), and no scapular pillar breach.',
          },
        ],
        radiographicTargets: [
          { metric: 'Glenosphere Inferior Overhang', target: '≥ 2–3 mm below inferior glenoid rim' },
          { metric: 'Baseplate Tilt', target: '0–10° inferior tilt (zero superior tilt)' },
          { metric: 'Humeral Version', target: '20° retroversion' },
        ],
        bailoutsAndPitfalls: [
          'Over-lengthening arm >2.5 cm risks acromial stress fracture and brachial plexopathy—check conjoint tendon tension carefully.',
        ],
        postOpProtocol: 'Abduction sling 4 weeks; passive/active-assisted elevation weeks 2–6; avoid combined extension + adduction + internal rotation (tucking shirt) for 8 weeks.',
      },
    ],
  },

  'sh-app-lateral': {
    approachId: 'sh-app-lateral',
    indications: [
      'Isolated displaced greater tuberosity fractures & proximal humerus MIPO plating (deltoid-split)',
      'Antegrade humeral intramedullary nail entry & open rotator cuff repair',
    ],
    positioning: {
      patientPosition: 'Beach-chair 30–45° with arm draped free.',
      tableAndImaging: 'C-arm AP and Axillary views.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep shoulder to hand.',
    },
    landmarksAndIncision: {
      landmarks: ['Anterolateral Corner of Acromion', 'Deltoid Raphe (Anterior–Middle Deltoid)', '5 cm Axillary Nerve Safe-Zone Line'],
      incisionGeometry: '5 cm longitudinal incision extending distally straight from the anterolateral tip of the acromion (paired with a distal lateral window if performing 2-window MIPO plating).',
      superficialDissection: 'Divide subcutaneous fat to deltoid fascia.',
      deepDissection: 'Split deltoid bluntly strictly along the avascular raphe between anterior and middle deltoid heads STOPPING strictly ≤4.5–5 cm distal to lateral acromion; place a stay suture at the distal apex to prevent tearing down into the axillary nerve.',
    },
    internervousAnatomy: {
      superficialPlane: 'Intramuscular avascular raphe between anterior and middle deltoid (both Axillary Nerve).',
      deepPlane: 'Subacromial/subdeltoid bursa directly overlying supraspinatus tendon and greater tuberosity.',
      anatomicalPearl: 'Always palpate the transverse axillary nerve bundle on the undersurface of the deltoid with your index finger before sliding any MIPO plate distally.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Axillary Nerve (Anterior Motor Branch)',
        location: 'Runs transversely on deep surface of deltoid 5–6 cm distal to lateral acromial border (shorter in small/short stature!).',
        protection: 'Limit proximal deltoid split strictly to ≤4.5 cm, place apex stay suture, and palpate nerve directly before sliding MIPO plate beneath it.',
      },
    ],
    extensileExposure: {
      proximal: 'Not extensile proximally beyond acromion.',
      distal: 'NEVER extend continuously across the 5 cm nerve zone—create a SEPARATE distal lateral window below the axillary nerve bridge for MIPO shaft screws.',
    },
    closureProtocol: 'Reapproximate deltoid raphe gently with 2-0 absorbable sutures, subcutaneous tissue, and skin.',
    procedures: [
      {
        procedureId: 'proc-deltsplit-mipo',
        title: 'Two-Window Deltoid-Split MIPO Proximal Humerus Plating / Greater Tuberosity ORIF',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Greater Tuberosity or Valgus-Impacted 2–3 Part Proximal Humerus Fracture',
        implantInventory: [
          '3.5 mm PHILOS plate with percutaneous aiming jig',
          '3.5 mm locking head & calcar screws + #2 FiberWire cuff sutures',
        ],
        reductionStrategy: [
          'Directly access posterosuperiorly displaced greater tuberosity fragment (far easier than deltopectoral!) and disimpact valgus head through lateral fracture window.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Axillary Nerve Palpation & Submuscular Tunnel',
            action: 'Limit proximal split to 4.5 cm, palpate transverse axillary nerve gently on deep deltoid, and elevate a strictly submuscular tunnel directly against humeral cortex UNDERNEATH the nerve.',
            fluoroscopyCheck: 'Confirm direct visualization of greater tuberosity and subacromial space.',
          },
          {
            step: 2,
            phase: 'Direct Tuberosity Reduction & Plate Slide',
            action: 'Reduce greater tuberosity anatomically with heavy cuff sutures and slide PHILOS plate gently beneath the axillary nerve bridge onto lateral shaft.',
            fluoroscopyCheck: 'AP fluoro confirms plate sits 5–8 mm distal to greater tuberosity apex.',
          },
          {
            step: 3,
            phase: 'Proximal Locking & Distal Window Shaft Screws',
            action: 'Insert proximal locking head & calcar screws via upper window (avoiding middle holes directly over axillary nerve zone!), then place distal shaft screws through a separate lower window well below the nerve.',
            fluoroscopyCheck: 'Dynamic rotational fluoro verifies zero glenohumeral screw penetration and anatomic alignment.',
          },
          {
            step: 4,
            phase: 'Nerve Clearance Confirmation',
            action: 'Palpate axillary nerve gently over plate surface confirming zero entrapment under screws or plate.',
            fluoroscopyCheck: 'Final Grashey AP and Axillary views confirm anatomic reduction.',
          },
        ],
        radiographicTargets: [
          { metric: 'Greater Tuberosity Displacement', target: '< 3 mm superior/posterior step' },
          { metric: 'Neck-Shaft Angle', target: '130–135°' },
        ],
        bailoutsAndPitfalls: [
          'Avoid placing middle-row screws blindly at the 5–7 cm zone beneath the axillary nerve.',
        ],
        postOpProtocol: 'Sling 2–3 weeks; immediate pendulum & passive elevation; active ROM at 4–6 weeks.',
      },
    ],
  },

  'sh-app-posterior': {
    approachId: 'sh-app-posterior',
    indications: [
      'Displaced scapular neck & body fractures (Judet / Modified Judet) & posterior glenoid rim fractures (Ideberg IIb/III)',
      'Posterior glenohumeral stabilization (posterior bone block / reverse Bankart) & locked posterior fracture-dislocation',
    ],
    positioning: {
      patientPosition: 'Lateral decubitus (or prone) with operative arm draped free over padded bolster so shoulder can be abducted/internally rotated.',
      tableAndImaging: 'C-arm for Grashey AP, Scapular Y, and Axillary views.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep from thoracic midline to mid-forearm.',
    },
    landmarksAndIncision: {
      landmarks: ['Spine of Scapula', 'Posterolateral Corner of Acromion', 'Lateral Scapular Border', 'Inferior Angle of Scapula'],
      incisionGeometry: 'Brodsky/Modified Judet: 10–12 cm vertical/curvilinear incision from posterolateral acromion along lateral scapular border (extended medially along scapular spine for full Judet).',
      superficialDissection: 'Reflect posterior deltoid superiorly/laterally off scapular spine (protecting axillary nerve distally) OR retract deltoid superiorly in Brodsky modification without detaching deltoid origin.',
      deepDissection: 'Develop TRUE internervous plane between Infraspinatus SUPERIORLY and Teres Minor INFERIORLY—sweep infraspinatus superomedially and teres minor inferolaterally to expose the entire lateral scapular column, glenoid neck, and posterior capsule.',
    },
    internervousAnatomy: {
      superficialPlane: 'Inferior border of posterior deltoid retracted superiorly.',
      deepPlane: 'TRUE internervous plane: Infraspinatus (Suprascapular Nerve) superiorly vs Teres Minor (Axillary Nerve) inferiorly.',
      anatomicalPearl: 'The modified Judet/Brodsky interval between infraspinatus and teres minor exposes both the glenoid neck and lateral scapular border without detaching the infraspinatus from the scapular fossa.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Suprascapular Nerve',
        location: 'Rounds the spinoglenoid notch ~1.8–2.0 cm medial to the posterior glenoid rim.',
        protection: 'Never retract infraspinatus aggressively medially past 1.5 cm from posterior glenoid rim.',
      },
      {
        structure: 'Axillary Nerve & Posterior Circumflex Humeral Artery',
        location: 'Emerges through quadrangular space immediately INFERIOR to teres minor.',
        protection: 'Stay strictly SUPERIOR to teres minor (between infraspinatus and teres minor); never dissect inferior to teres minor.',
      },
      {
        structure: 'Circumflex Scapular Artery',
        location: 'Exits triangular space crossing lateral scapular border ~5 cm inferior to glenoid.',
        protection: 'Isolate and ligate/cautery cleanly during lateral column plating.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend medially along scapular spine detaching deltoid/infraspinatus for full Judet medial border access.',
      distal: 'Extend distally along lateral scapular border to inferior angle.',
    },
    closureProtocol: 'Repair posterior capsule if opened, reattach posterior deltoid securely to scapular spine if released, close subcutaneous layers and skin.',
    procedures: [
      {
        procedureId: 'proc-judet-scapula',
        title: 'Modified Judet Lateral Column & Posterior Glenoid Rim ORIF',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Scapular Neck (GPA <22° / Medialization >20 mm) or Posterior Glenoid Fracture (Ideberg)',
        implantInventory: [
          '2.7/3.5 mm Pre-contoured Scapular Lateral Border Reconstruction Plate',
          '2.7 mm glenoid neck/rim lag screws + optional 2.4 mm medial border/spine plate',
        ],
        reductionStrategy: [
          'Use lateral border bony pillar (thickest bone in scapula!) as primary reduction template; reduce glenoid neck restoring Glenopolar Angle (GPA >22°) and lateral border offset.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Infraspinatus–Teres Minor Window & Posterior Capsulotomy',
            action: 'Open internervous seam cleanly; if intra-articular posterior glenoid rim is fractured, perform vertical capsulotomy to inspect glenoid cartilage directly.',
            fluoroscopyCheck: 'Confirm zero tension on suprascapular nerve medially or axillary nerve inferiorly.',
          },
          {
            step: 2,
            phase: 'Lateral Column Reduction & Provisional Pinning',
            action: 'Reduce lateral scapular border anatomically with pointed clamps/Schanz joystick restoring glenoid version and GPA, pinning provisionally.',
            fluoroscopyCheck: 'Grashey AP and Scapular Y confirm GPA 30–45° and flush lateral column.',
          },
          {
            step: 3,
            phase: 'Lateral Border Plate & Glenoid Neck Screws',
            action: 'Apply contoured 2.7/3.5 mm recon plate along dense lateral scapular border extending superiorly onto posterior glenoid neck (keeping superior screws angled slightly medially/inferiorly away from articular cartilage and spinoglenoid notch).',
            fluoroscopyCheck: 'Grashey AP & Axillary confirm extra-articular glenoid screws and anatomic posterior rim.',
          },
          {
            step: 4,
            phase: 'Scapular Spine / Medial Border Augmentation (If Needed)',
            action: 'For floating shoulder or wide body comminution, add second low-profile 2.4/2.7 mm plate along scapular spine or medial border.',
            fluoroscopyCheck: 'Final views confirm rigid 2-column stability and concentric glenohumeral joint.',
          },
        ],
        radiographicTargets: [
          { metric: 'Glenopolar Angle (GPA)', target: '30–45° (operative threshold <22°)' },
          { metric: 'Glenoid Articular Step', target: '< 2 mm' },
        ],
        bailoutsAndPitfalls: [
          'Excessive medial retraction on infraspinatus causes permanent suprascapular nerve palsy—use gentle intermittent retraction.',
        ],
        postOpProtocol: 'Sling 2–3 weeks; immediate gentle pendulum & passive ROM; active ROM at 4–6 weeks; full return at 3 months.',
      },
    ],
  },

  'sh-app-clavicle': {
    approachId: 'sh-app-clavicle',
    indications: [
      'Displaced midshaft clavicle fractures (>2 cm shortening, 100% displacement, Z-deformity, tenting skin, floating shoulder)',
      'Unstable Neer Type II distal clavicle fractures & symptomatic clavicle nonunion',
    ],
    positioning: {
      patientPosition: 'Beach-chair 30° with small bump between scapulae (opens anterior chest and assists fracture alignment).',
      tableAndImaging: 'C-arm positioned from head/contralateral side giving 20° cephalic tilt and 20° caudal tilt clavicle views.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep base of neck, sternoclavicular joint, entire clavicle, and ipsilateral arm free.',
    },
    landmarksAndIncision: {
      landmarks: ['Sternoclavicular Joint', 'Anterior Clavicular Border', 'Acromioclavicular Joint'],
      incisionGeometry: '8–10 cm curvilinear infraclavicular incision (1 cm inferior to clavicle) OR oblique necklace incision aligned with Langer’s lines.',
      superficialDissection: 'Incise platysma longitudinally, then carefully identify and preserve the vertical Supraclavicular Nerve branches crossing the middle third (retract with vessel loops to reduce chest-wall numbness).',
      deepDissection: 'Incise myofascial periosteal envelope cleanly along anterior/superior clavicle; strip ONLY enough periosteum to visualize fracture spikes (preserve butterfly comminution soft-tissue attachments!).',
    },
    internervousAnatomy: {
      superficialPlane: 'Subplatysmal corridor preserving vertical supraclavicular sensory branches.',
      deepPlane: 'Direct subcutaneous bone border between Platysma/Trapezius/SCM superiorly and Pectoralis Major/Deltoid inferiorly.',
      anatomicalPearl: 'Leaving butterfly fragments attached to their periosteal hinges and bridging them with an anteroinferior or superior pre-contoured plate preserves biology and maximizes union.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Subclavian Vein, Artery & Brachial Plexus',
        location: 'Course directly inferior/posterior to the middle third of the clavicle separated only by thin subclavius muscle.',
        protection: 'NEVER plunge drill bits inferiorly/posteriorly—use a protective malleable retractor beneath clavicle, drill stops, and consider anteroinferior plating (aiming screws safely posteriorly/superiorly away from vessels!).',
      },
      {
        structure: 'Supraclavicular Cutaneous Nerves',
        location: 'Cross vertically across the middle third of the clavicle.',
        protection: 'Identify and mobilize with vessel loops during superficial dissection.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend medially toward sternoclavicular joint.',
      distal: 'Extend laterally over AC joint for distal clavicle locking or hook plating.',
    },
    closureProtocol: 'Close myofascial periosteal sleeve completely OVER the plate (critical soft-tissue barrier!), close platysma, dermis, and subcuticular skin suture.',
    procedures: [
      {
        procedureId: 'proc-clavicle-orif',
        title: 'Midshaft Clavicle Anatomic ORIF (Pre-Contoured Superior or Anteroinferior Locking Plate)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Midshaft Clavicle Fracture (Robinson 2B1–2B2 / AO 15.2)',
        implantInventory: [
          '3.5 mm Pre-contoured S-Shaped Superior or Anteroinferior Clavicle Locking Plate (7–8 hole)',
          '2.4/2.7 mm mini-fragment interfragmentary lag screws (for large butterfly fragment)',
          'Pointed reduction clamps & protective subclavicular spoon retractor',
        ],
        reductionStrategy: [
          'Restore exact clavicular length, S-curve contour, and rotation; reduce large butterfly fragment first with 2.4/2.7 mm lag screw converting 3-part to 2-part before applying neutralization plate.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Length Restoration & Butterfly Lag Fixation',
            action: 'Clear fracture ends cleanly, restore length with pointed clamps, and fix any large wedge butterfly fragment anatomically with 1–2 low-profile 2.4/2.7 mm lag screws.',
            fluoroscopyCheck: '20° cephalic & caudal tilt views confirm restored clavicular length and S-curve.',
          },
          {
            step: 2,
            phase: 'Pre-Contoured Plate Application',
            action: 'Seat pre-contoured 3.5 mm clavicle plate flush on superior (or anteroinferior—lower hardware prominence & safer drill trajectory!) cortex achieving at least 6 cortices (3 bicortical screws) on EACH side of the fracture.',
            fluoroscopyCheck: 'Use drill stop + subclavicular malleable protector on every hole—confirm exact screw length with ≤2 mm far-cortex protrusion.',
          },
          {
            step: 3,
            phase: 'Dynamic Multi-View Fluoro & Myofascial Coverage',
            action: 'Verify rigid fixation on 20° cephalic and 20° caudal fluoro views; close myofascial sleeve completely over hardware.',
            fluoroscopyCheck: 'Confirm zero proud screw tips directed toward subclavian vessels or pleura.',
          },
          {
            step: 4,
            phase: 'Distal Neurovascular & Supraclavicular Check',
            action: 'Confirm intact radial pulse and release vessel loops off supraclavicular nerves prior to platysma closure.',
            fluoroscopyCheck: 'Post-op upright clavicle confirms anatomic length and alignment.',
          },
        ],
        radiographicTargets: [
          { metric: 'Clavicular Shortening', target: '0 mm (anatomic length vs contralateral)' },
          { metric: 'Fixation Density', target: '≥ 6 cortices medial AND ≥ 6 cortices lateral' },
        ],
        bailoutsAndPitfalls: [
          'Subclavian artery/vein injury or pneumothorax from plunging drill: ALWAYS place a smooth malleable guard beneath the clavicle and drill slowly with depth stops.',
        ],
        postOpProtocol: 'Sling for comfort 2 weeks; immediate gentle ROM up to 90° elevation; no heavy lifting/push-ups until radiographic bridging at 6–10 weeks.',
      },
    ],
  },

  'sh-app-anterolateral-humeral': {
    approachId: 'sh-app-anterolateral-humeral',
    indications: [
      'Proximal & middle-third humeral shaft fractures (AO 12A–C) requiring open plating',
      'Humeral shaft nonunion / malunion ORIF & periprosthetic shoulder arthroplasty fractures',
    ],
    positioning: {
      patientPosition: 'Supine with operative arm abducted 45° on radiolucent arm board (or beach-chair for proximal third).',
      tableAndImaging: 'C-arm positioned from head/distal side for AP and Lateral humeral views.',
      tourniquet: 'Sterile high-arm tourniquet only if strictly distal-middle third (usually no tourniquet needed).',
      drapingNote: 'Prep shoulder to hand.',
    },
    landmarksAndIncision: {
      landmarks: ['Coracoid Process', 'Lateral Border of Biceps Brachii', 'Deltoid Insertion', 'Lateral Epicondyle'],
      incisionGeometry: '12–16 cm longitudinal incision along the lateral border of biceps brachii extending proximally into the deltopectoral groove and distally toward the lateral cubital crease.',
      superficialDissection: 'Incise brachial fascia along lateral border of biceps, sweep biceps medially (identifying lateral antebrachial cutaneous nerve distally between biceps and brachialis), and expose the entire anterior surface of brachialis.',
      deepDissection: 'Split Brachialis longitudinally along its midline (or lateral 1/3) straight down to anterior humerus: the lateral half of brachialis cushions and protects the Radial Nerve laterally while the medial half protects the Musculocutaneous Nerve medially!',
    },
    internervousAnatomy: {
      superficialPlane: 'Proximally: Deltoid (Axillary) vs Pectoralis Major (Pectoral).',
      deepPlane: 'TRUE DUAL-INNERVATED INTERNERVOUS SPLIT OF BRACHIALIS: Medial 2/3 of Brachialis (Musculocutaneous Nerve) retracted medially vs Lateral 1/3 of Brachialis (Radial Nerve proprioceptive/motor branch) retracted laterally!',
      anatomicalPearl: 'Keep the elbow flexed 30–45° to relax brachialis, and NEVER lever sharp Hohmann retractors around the lateral humeral border in the distal third where the radial nerve pierces the lateral intermuscular septum.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Radial Nerve',
        location: 'Crosses posterior spiral groove and pierces lateral intermuscular septum ~10–12 cm proximal to lateral epicondyle, entering anterior compartment between brachialis and brachioradialis.',
        protection: 'In distal-third exposures, formally identify the radial nerve between brachialis and brachioradialis FIRST before retracting or plating.',
      },
      {
        structure: 'Lateral Antebrachial Cutaneous Nerve (LABCN)',
        location: 'Emerges laterally between biceps and brachialis near elbow.',
        protection: 'Retract gently medially with biceps.',
      },
    ],
    extensileExposure: {
      proximal: 'Seamless proximal extension straight into Deltopectoral approach to the shoulder joint.',
      distal: 'Extends distally into Anterior Henry approach to the cubital fossa.',
    },
    closureProtocol: 'Allow brachialis halves to fall back together (never suture tightly around radial nerve!), close brachial fascia loosely, subcutaneous layer, and skin.',
    procedures: [
      {
        procedureId: 'proc-humeral-shaft-dcp',
        title: 'Anterolateral Humeral Shaft Compression Plating (4.5 mm Narrow LC-DCP / LCP)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Humeral Shaft Fracture (AO 12A–C) / Holstein-Lewis / Nonunion',
        implantInventory: [
          '4.5 mm Narrow LC-DCP or Locking Compression Plate (8–10 holes — 8 cortices proximal & distal)',
          '3.5 mm independent interfragmentary lag screw (for spiral/oblique fracture)',
          'Pointed reduction clamps & gentle blunt retractors',
        ],
        reductionStrategy: [
          'Achieve anatomic cortical keying for simple transverse/oblique AO 12A fractures (absolute stability compression) or bridge-plate length/alignment for comminuted 12C patterns.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Brachialis Split & Radial Nerve Protection',
            action: 'Split brachialis longitudinally onto anterior humerus; if fracture extends into distal third, identify and loop radial nerve cleanly between brachialis and brachioradialis.',
            fluoroscopyCheck: 'Confirm zero nerve entrapment between fracture spikes!',
          },
          {
            step: 2,
            phase: 'Anatomic Reduction & Lag Screw (If Oblique)',
            action: 'Reduce fracture ends cleanly restoring rotational alignment (check bicipital groove/epicondyles); insert 3.5 mm lag screw perpendicular to spiral/oblique fracture.',
            fluoroscopyCheck: 'AP and Lateral confirm anatomic cortical contact with <5° varus/valgus/apex angulation.',
          },
          {
            step: 3,
            phase: '4.5 mm Narrow Plate Compression Fixation',
            action: 'Contour 8–10 hole 4.5 mm narrow LC-DCP onto anterolateral humerus (pre-bend slightly 1–2 mm over transverse fracture for opposite-cortex compression!); place eccentrically loaded compression screws achieving 8 cortices (4 bicortical screws) on EACH side.',
            fluoroscopyCheck: 'Verify zero posterior cortex drill over-penetration in spiral groove and crisp fracture compression.',
          },
          {
            step: 4,
            phase: 'Radial Nerve Integrity Check',
            action: 'Directly inspect radial nerve confirming complete freedom from plate edge and screws before closure.',
            fluoroscopyCheck: 'Final AP/lateral confirm anatomic alignment and solid 8-cortex bilateral fixation.',
          },
        ],
        radiographicTargets: [
          { metric: 'Coronal & Sagittal Angulation', target: '< 5° (strict anatomic for ORIF)' },
          { metric: 'Fixation Cortices', target: '8 cortices proximal & 8 cortices distal' },
        ],
        bailoutsAndPitfalls: [
          'Iatrogenic radial nerve palsy: NEVER place pointed Hohmann lever retractors around the lateral border at the spiral groove—use smooth narrow Army-Navy retractors only.',
        ],
        postOpProtocol: 'Sling for comfort 1–2 weeks; immediate active elbow, wrist, and shoulder pendulum ROM POD 1; confirm intact wrist/finger extension immediately in PACU!',
      },
    ],
  },

  // =========================================================================
  // ELBOW (5)
  // =========================================================================
  'el-app-kocher': {
    approachId: 'el-app-kocher',
    indications: [
      'Radial head ORIF & radial head arthroplasty (Mason II–III / Terrible Triad)',
      'Lateral Ulnar Collateral Ligament (LUCL) repair / reconstruction for posterolateral rotatory instability (PLRI)',
      'Capitellar fracture ORIF & lateral elbow contracture release',
    ],
    positioning: {
      patientPosition: 'Supine with operative arm draped across chest over folded bolster OR on radiolucent arm board.',
      tableAndImaging: 'Mini or standard C-arm providing AP, true Lateral, and Radiocapitellar oblique views.',
      tourniquet: 'Sterile upper-arm pneumatic tourniquet (250 mmHg).',
      drapingNote: 'Prep shoulder to fingertips; keep forearm PRONATED throughout deep radial neck dissection to move PIN medially away from the surgical field!',
    },
    landmarksAndIncision: {
      landmarks: ['Lateral Epicondyle', 'Radial Head (palpable with pronation/supination)', 'Lateral Border of Ulna'],
      incisionGeometry: '6–8 cm oblique incision starting at lateral supracondylar ridge running distally across lateral epicondyle toward ulnar shaft ~4–5 cm distal to olecranon.',
      superficialDissection: 'Incise fascia cleanly to identify the white-fatty Kocher intermuscular septum between Anconeus posteriorly and Extensor Carpi Ulnaris (ECU) anteriorly (easiest to spot distally!).',
      deepDissection: 'PRONATE forearm fully! Separate ECU anteriorly from Anconeus posteriorly down to lateral capsule; incise annular ligament and capsule strictly ANTERIOR to the lateral ulnar collateral ligament (LUCL — anterior half of radial head equator!) to avoid iatrogenic PLRI.',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE internervous plane: Anconeus (Radial Nerve) posteriorly vs Extensor Carpi Ulnaris (Posterior Interosseous Nerve) anteriorly.',
      deepPlane: 'Anterior-half lateral capsulotomy strictly anterior to the LUCL.',
      anatomicalPearl: 'ALWAYS keep the forearm maximally PRONATED while exposing the radial neck—pronation shifts the Posterior Interosseous Nerve an extra 10–15 mm medially and anteriorly away from your knife.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Posterior Interosseous Nerve (PIN)',
        location: 'Winds around the radial neck inside supinator ~3–4 cm distal to the radiocapitellar joint.',
        protection: 'Keep forearm FULLY PRONATED, never place retractors blindly around radial neck, and do not dissect >3 cm distal to radiocapitellar joint without identifying PIN.',
      },
      {
        structure: 'Lateral Ulnar Collateral Ligament (LUCL)',
        location: 'Runs from lateral epicondyle posterior to radial head equator onto crista supinatoris of ulna.',
        protection: 'Keep capsulotomy strictly ANTERIOR to the radial head equator (posterior half preserves LUCL intact); repair LUCL tightly with suture anchor if avulsed in trauma!',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally along lateral supracondylar ridge elevating ECRL/brachioradialis anteriorly for capitellar/lateral column ORIF (Extended Kocher).',
      distal: 'Limited distally by PIN crossing radial neck.',
    },
    closureProtocol: 'Repair annular ligament and LUCL securely back to isometric center of lateral epicondyle (suture anchor if avulsed), close ECU–Anconeus fascia, subcutaneous layer, and skin.',
    procedures: [
      {
        procedureId: 'proc-kocher-radial-head',
        title: 'Radial Head Arthroplasty / ORIF & LUCL Repair (Terrible Triad / Mason III)',
        category: 'Trauma ORIF',
        classificationTarget: 'Comminuted Radial Head Fracture (>3 fragments — Arthroplasty) or Mason II (Safe-Zone ORIF) + LUCL Tear',
        implantInventory: [
          'Modular metallic radial head prosthesis (monopolar or bipolar) sized strictly to excised native head diameter',
          'OR 2.0/2.4 mm headless compression screws / low-profile radial neck plate (strictly inside 110° non-articulating Safe Zone!)',
          '3.5 mm suture anchor for isometric lateral epicondylar LUCL repair',
        ],
        reductionStrategy: [
          'Reassemble excised radial head fragments cleanly inside circular sizing dish on back table—NEVER over-size height ("overstuffing" destroys capitellar cartilage and tilts lateral ulnohumeral joint!).',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Forearm Pronation & Safe Capsulotomy',
            action: 'Pronate forearm fully, develop ECU–Anconeus interval, incise capsule anterior to LUCL, and inspect coronoid through radial head defect (fix coronoid FIRST if Terrible Triad!).',
            fluoroscopyCheck: 'Confirm concentric ulnohumeral reduction before implanting radial head.',
          },
          {
            step: 2,
            phase: 'Radial Head Resection & Sizing (Zero Overstuffing!)',
            action: 'Perform clean perpendicular neck osteotomy at fracture base, broach radial canal gently, and select prosthesis head diameter matching (or 1 mm smaller than) reassembled native head—align proximal implant edge STRICTLY LEVEL with the proximal border of the lesser sigmoid notch of the ulna!',
            fluoroscopyCheck: 'AP fluoro confirms symmetric parallel medial and lateral ulnohumeral joint spaces (lateral gapping = overstuffing!).',
          },
          {
            step: 3,
            phase: 'Definitive Implant Seating (or Safe-Zone ORIF)',
            action: 'Insert definitive radial head stem/head (or if ORIF, place plate strictly inside the 110° non-articulating safe zone centered between radial styloid and Lister’s tubercle in neutral rotation).',
            fluoroscopyCheck: 'Full pronation-supination & flexion-extension fluoro verifies smooth tracking with zero impingement or subluxation.',
          },
          {
            step: 4,
            phase: 'Isometric LUCL Suture-Anchor Repair',
            action: 'Place suture anchor directly at isometric center of lateral epicondyle and repair avulsed LUCL + common extensor origin securely with forearm pronated and elbow at 90°.',
            fluoroscopyCheck: 'Confirm congruent elbow stability across 30°–130° arc under live lateral fluoro.',
          },
        ],
        radiographicTargets: [
          { metric: 'Radial Head Height Reference', target: 'Level with proximal rim of lesser sigmoid notch (within 1 mm)' },
          { metric: 'Ulnohumeral Symmetry', target: 'Parallel medial & lateral joint spaces (zero overstuffing)' },
        ],
        bailoutsAndPitfalls: [
          'Overstuffing radial head by >2 mm causes severe stiffness, lateral pain, and rapid capitellar erosion—always check lesser sigmoid notch landmark directly.',
        ],
        postOpProtocol: 'Splint 90° in neutral/pronation 5–7 days, then early active overhead flexion-extension avoiding varus stress for 6 weeks.',
      },
    ],
  },

  'el-app-kaplan': {
    approachId: 'el-app-kaplan',
    indications: [
      'Radial head ORIF (anterior quadrant fractures) when LUCL is completely intact',
      'Anterior capitellar shear fractures (Bryan-Morrey) & anterior lateral elbow capsule release',
    ],
    positioning: {
      patientPosition: 'Supine with arm on radiolucent hand table or across chest.',
      tableAndImaging: 'Mini/standard C-arm AP and Lateral.',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Keep forearm PRONATED during deep radial neck exposure.',
    },
    landmarksAndIncision: {
      landmarks: ['Lateral Epicondyle', 'Radial Head', 'Extensor Carpi Radialis Brevis (ECRB) & Extensor Digitorum Communis (EDC)'],
      incisionGeometry: '6–8 cm straight lateral incision centered over lateral epicondyle aimed toward Lister’s tubercle.',
      superficialDissection: 'Incise fascia over common extensor origin; identify fibrous seam between ECRB anteriorly and EDC posteriorly (often slightly more anterior than Kocher).',
      deepDissection: 'PRONATE forearm fully! Separate ECRB anteriorly from EDC posteriorly directly down onto anterior capsule and anterior half of radial head—staying completely ANTERIOR to the LUCL so posterolateral elbow stability is 100% preserved.',
    },
    internervousAnatomy: {
      superficialPlane: 'Intermuscular (NOT true internervous): ECRB (Radial / PIN) vs EDC (PIN).',
      deepPlane: 'Direct anterior lateral capsulotomy staying strictly anterior to LUCL.',
      anatomicalPearl: 'Kaplan is closer to the Posterior Interosseous Nerve than Kocher—never dissect >3 cm distal to radiocapitellar joint without identifying PIN, and keep forearm pronated at all times.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Posterior Interosseous Nerve (PIN)',
        location: 'Crosses radial neck closer to anterior Kaplan corridor (~2.5–3.5 cm distal to joint).',
        protection: 'Mandatory full forearm pronation and strict <3 cm distal dissection limit unless PIN is formally exposed.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends proximally along lateral supracondylar ridge (ECRL/brachioradialis anteriorly) for full anterior capitellar/trochlear exposure.',
      distal: 'Strictly limited by PIN.',
    },
    closureProtocol: 'Reapproximate ECRB–EDC fascia cleanly, subcutaneous layer, and skin.',
    procedures: [
      {
        procedureId: 'proc-kaplan-capitellum',
        title: 'Anterior Capitellar Coronal Shear Fracture ORIF (Headless Compression Screws)',
        category: 'Trauma ORIF',
        classificationTarget: 'Coronal Shear Fracture of Capitellum / Trochlea (Bryan-Morrey I, IV / Dubberley)',
        implantInventory: [
          '2–3× 2.4/3.0 mm Headless Variable-Pitch Compression Screws (Herbert/Acutrak)',
          'Optional 2.4 mm posterior lateral column plate (for Dubberley Type B posterior comminution)',
        ],
        reductionStrategy: [
          'Elevate ECRL/brachioradialis off lateral supracondylar ridge to visualize anterior capitellum directly; key fracture fragment anatomically onto distal humeral shear bed.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Extended Lateral Exposure & Direct Reduction',
            action: 'Open ECRB–EDC interval and elevate anterior capsule cleanly off lateral ridge; reduce coronal capitellar fragment flush onto anterior humerus and pin with 1.0 mm K-wires.',
            fluoroscopyCheck: 'True lateral fluoro confirms restored double-arc concentric capitellar contour.',
          },
          {
            step: 2,
            phase: 'Anterior-to-Posterior (or Posterior-to-Anterior) Headless Screws',
            action: 'Place 2–3 buried 2.4/3.0 mm headless compression screws perpendicular to fracture plane, countersinking heads 2 mm deep beneath articular cartilage (or aiming P-to-A from posterior lateral column avoiding cartilage entry entirely!).',
            fluoroscopyCheck: 'AP, Lateral, and dynamic ROM fluoro verify zero proud hardware, anatomic step <1 mm, and smooth full flexion-extension.',
          },
          {
            step: 3,
            phase: 'Posterior Comminution Check (Dubberley B)',
            action: 'If posterior lateral column comminution prevents solid screw purchase, augment with contoured 2.4 mm posterolateral column buttress plate.',
            fluoroscopyCheck: 'Confirm rigid stability through 0°–140° arc.',
          },
          {
            step: 4,
            phase: 'LUCL & Stability Verification',
            action: 'Verify preserved intact LUCL and concentric radiocapitellar tracking in supination and pronation.',
            fluoroscopyCheck: 'Final views confirm anatomic double-arc reduction.',
          },
        ],
        radiographicTargets: [
          { metric: 'Articular Step-Off', target: '0–1 mm' },
          { metric: 'Screw Head Countersink', target: '≥ 2 mm subchondral if placed A-to-P' },
        ],
        bailoutsAndPitfalls: [
          'Never excise a large Type I capitellar fragment in an active adult—causes valgus instability and rapid arthritis.',
        ],
        postOpProtocol: 'Splint 5–7 days → early active-assisted elbow flexion-extension ROM; progressive strengthening at 6–8 weeks.',
      },
    ],
  },

  'el-app-posterior': {
    approachId: 'el-app-posterior',
    indications: [
      'Intra-articular bicolumnar distal humerus fractures (AO 13C1–C3 — Olecranon Osteotomy or Paratricipital)',
      'Olecranon fractures (Mayo II–III) & Monteggia proximal ulna fracture-dislocations',
      'Total Elbow Arthroplasty (Bryan-Morrey / Triceps-On)',
    ],
    positioning: {
      patientPosition: 'Lateral decubitus with operative arm draped over padded radiolucent elbow bolster (elbow flexed 90° freely) OR supine with arm across chest.',
      tableAndImaging: 'C-arm AP and true Lateral views with arm easily rotated on bolster.',
      tourniquet: 'Sterile upper-arm pneumatic tourniquet (250 mmHg).',
      drapingNote: 'Prep axilla to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Olecranon Tip', 'Medial Epicondyle (Cubital Tunnel)', 'Lateral Epicondyle', 'Subcutaneous Ulnar Border'],
      incisionGeometry: '14–18 cm posterior midline incision curving gently RADIAL (laterally) around the tip of the olecranon (keeps scar off weight-bearing bony tip and clear of ulnar nerve!).',
      superficialDissection: 'Raise full-thickness medial and lateral fasciocutaneous flaps cleanly down to triceps aponeurosis; FIRST identify, decompress, and protect the Ulnar Nerve in the cubital tunnel with a loose silicone vessel loop!',
      deepDissection: 'Choose deep window per fracture: (1) Paratricipital Alonso-Llames (working along medial & lateral borders of intact triceps) for extra-articular/simple 13C1; OR (2) Apex-distal Chevron Olecranon Osteotomy through the bare area of the greater sigmoid notch for complex 13C2–C3 articular fractures.',
    },
    internervousAnatomy: {
      superficialPlane: 'Full-thickness posterior fasciocutaneous flaps protecting ulnar nerve medially.',
      deepPlane: 'Paratricipital medial/lateral windows (Triceps — Radial Nerve) OR intra-articular Chevron Olecranon Osteotomy.',
      anatomicalPearl: 'ALWAYS pre-drill and tap the olecranon osteotomy (or pre-contour the olecranon plate) BEFORE completing the chevron osteotomy—guarantees 100% anatomic reattachment at closure!',
    },
    dangersAndSafeZones: [
      {
        structure: 'Ulnar Nerve',
        location: 'Runs immediately posterior to medial epicondyle in cubital tunnel, passing between two heads of FCU.',
        protection: 'ALWAYS isolate formally from arcade of Struthers to FCU arcade at the start of every posterior distal humerus case.',
      },
      {
        structure: 'Radial Nerve',
        location: 'Crosses posterior humeral shaft ~14 cm proximal to lateral epicondyle (or ~20 cm above medial epicondyle) and pierces lateral intermuscular septum ~10 cm above lateral epicondyle.',
        protection: 'Identify nerve formally whenever extending proximal shaft exposure >10 cm above lateral epicondyle.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally via Gerwin triceps-reflecting approach mobilizing radial nerve across posterior humerus.',
      distal: 'Extend distally straight along subcutaneous ulnar border.',
    },
    closureProtocol: 'Fix chevron olecranon osteotomy rigidly (pre-contoured olecranon plate or 6.5 mm IM screw + tension band), confirm ulnar nerve glides smoothly clear of medial plate (transpose anteriorly subcutaneously ONLY if impinging), close subcutaneous layers and skin.',
    procedures: [
      {
        procedureId: 'proc-post-distal-humerus',
        title: 'Chevron Olecranon Osteotomy & Parallel / Orthogonal Bicolumnar Distal Humerus ORIF (AO 13C3)',
        category: 'Trauma ORIF',
        classificationTarget: 'Complex Intra-Articular Bicondylar Distal Humerus Fracture (AO 13C2–C3)',
        implantInventory: [
          'Pre-contoured 2.7/3.5 mm Medial & Lateral Distal Humeral Locking Plates (Parallel 180° Mayo principles OR Orthogonal 90-90°)',
          '2.4/2.7 mm articular positional/lag screws (positional if trochlear comminution!)',
          'Pre-contoured 3.5 mm Olecranon Plate (or 6.5 mm IM cancellous screw + 18G tension band wire) for osteotomy repair',
        ],
        reductionStrategy: [
          'O’Driscoll Principles: (1) Rebuild articular spool anatomically (NEVER lag across trochlear bone loss—use positional screws maintaining spool width!); (2) Anchor articular block rigidly to BOTH medial and lateral columns with maximal interdigitating distal screws.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Ulnar Nerve Isolation & Apex-Distal Chevron Osteotomy',
            action: 'Decompress ulnar nerve cleanly, score apex-distal V-chevron osteotomy at the bare area of olecranon, finish final 2 mm subchondral bone with thin osteotome (creating crisp interdigitating fracture keys!), and reflect olecranon + triceps proximally.',
            fluoroscopyCheck: 'Confirm full 100% direct exposure of entire trochlea and capitellum.',
          },
          {
            step: 2,
            phase: 'Articular Spool Reconstruction',
            action: 'Assemble trochlea and capitellum anatomically restoring native trochlear width; hold with 1.25 mm K-wires positioned clear of planned parallel columns.',
            fluoroscopyCheck: 'Direct visual + AP fluoro confirm <1 mm articular step and intact olecranon/coronoid fossae.',
          },
          {
            step: 3,
            phase: 'Bicolumnar Parallel (180°) Locking Plate Fixation',
            action: 'Apply contoured medial and lateral distal humeral plates; maximize distal fixation by driving LONG interlocking screws across from each plate through the distal articular spool into the opposite column (≥4 long distal screws interdigitating!). Apply supracondylar compression across both columns.',
            fluoroscopyCheck: 'AP, Lateral, and dynamic ROM fluoro verify zero intra-articular or olecranon-fossa screw impingement.',
          },
          {
            step: 4,
            phase: 'Anatomic Chevron Osteotomy Repair & Ulnar Nerve Check',
            action: 'Reduce chevron osteotomy tightly on its interdigitating keys and fix with pre-contoured olecranon plate or 6.5 mm screw + tension band; verify smooth elbow arc 0°–135° and zero ulnar nerve rub on medial plate.',
            fluoroscopyCheck: 'Final AP & lateral confirm anatomic joint, flush osteotomy, and extra-articular hardware.',
          },
        ],
        radiographicTargets: [
          { metric: 'Articular Step-Off', target: '< 1 mm with preserved trochlear width' },
          { metric: 'Distal Interdigitating Fixation', target: '≥ 4 long screws crossing articular block into opposite column' },
        ],
        bailoutsAndPitfalls: [
          'Unreconstructable severely osteoporotic 13C3 in low-demand elderly (>75 yrs): consider primary Total Elbow Arthroplasty (TEA) via triceps-on approach (avoids olecranon osteotomy!).',
        ],
        postOpProtocol: 'Bulky splint 5–7 days, then immediate active-assisted elbow flexion/extension ROM POD 7 (rigid fixation enables early motion to beat elbow stiffness!).',
      },
    ],
  },

  'el-app-medial-hotchkiss': {
    approachId: 'el-app-medial-hotchkiss',
    indications: [
      'Anteromedial facet coronoid fractures (O’Driscoll Type II — Varus Posteromedial Rotatory Instability)',
      'Medial Collateral Ligament (aMCL) repair or Tommy John reconstruction (FCU-split modification)',
      'Medial elbow heterotopic ossification excision & anterior/posterior capsular release',
    ],
    positioning: {
      patientPosition: 'Supine with operative arm externally rotated and abducted flat on radiolucent hand table.',
      tableAndImaging: 'Mini/standard C-arm AP and Lateral views.',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Prep shoulder to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Medial Epicondyle', 'Medial Supracondylar Ridge', 'Flexor-Pronator Mass', 'Cubital Tunnel'],
      incisionGeometry: '8–10 cm medial longitudinal incision centered directly over the medial epicondyle.',
      superficialDissection: 'Identify and protect the Medial Antebrachial Cutaneous Nerve (MABCN — crosses 2–4 cm distal to medial epicondyle!) and isolate the Ulnar Nerve posteriorly in the cubital tunnel.',
      deepDissection: 'Hotchkiss "Over-the-Top": Split flexor-pronator mass longitudinally leaving posterior half (FCU) protecting ulnar nerve posteriorly; elevate anterior half (Pronator Teres + FCR + Palmaris Longus) + Brachialis subperiosteally off medial supracondylar ridge and anterior capsule to expose the ENTIRE coronoid process and anteromedial facet directly!',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE internervous split within flexor-pronator mass: FCU (Ulnar Nerve) posteriorly vs Pronator Teres / FCR / FDS (Median Nerve) anteriorly.',
      deepPlane: 'Subperiosteal anterior elevation of Brachialis off anterior humerus directly onto anterior capsule and coronoid.',
      anatomicalPearl: 'Leaving a small cuff of flexor-pronator fascia attached to the medial supracondylar ridge makes reattachment at closure fast and secure.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Medial Antebrachial Cutaneous Nerve (MABCN)',
        location: 'Crosses superficial medial fascia 2–4 cm distal to medial epicondyle.',
        protection: 'Search carefully in subcutaneous tissue—transection causes painful medial elbow neuroma!',
      },
      {
        structure: 'Ulnar Nerve',
        location: 'Immediately posterior to medial epicondyle entering FCU.',
        protection: 'Identify early and leave cushioned inside posterior FCU belly (or decompress/transpose if hardware sits near nerve).',
      },
      {
        structure: 'Median Nerve & Brachial Artery',
        location: 'Course anterior to brachialis in cubital fossa.',
        protection: 'Keep anterior retractor strictly deep to brachialis against anterior humerus.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally along medial intermuscular septum.',
      distal: 'Extend distally via FCU split (Taylor-Scham) to expose sublime tubercle & proximal medial ulna.',
    },
    closureProtocol: 'Reattach flexor-pronator origin firmly to medial supracondylar ridge/epicondyle with #2 non-absorbable sutures, confirm free ulnar nerve excursion, layered skin closure.',
    procedures: [
      {
        procedureId: 'proc-hotchkiss-coronoid',
        title: 'Medial Anteromedial Coronoid Facet Buttress Plating (Varus Posteromedial Instability)',
        category: 'Trauma ORIF',
        classificationTarget: 'O’Driscoll Type II Anteromedial Facet Coronoid Fracture (VPMRI)',
        implantInventory: [
          'Pre-contoured 2.0/2.4 mm Anteromedial Coronoid Buttress Locking Plate',
          '2.0 mm cortical/locking screws + 3.5 mm suture anchor (if concurrent lateral LUCL avulsion)',
        ],
        reductionStrategy: [
          'Reduce varus-impacted anteromedial facet directly onto intact ulna restoring medial trochlear congruence and sublime tubercle aMCL footprint.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'MABCN / Ulnar Nerve Protection & Over-the-Top Exposure',
            action: 'Protect MABCN and ulnar nerve; elevate anterior flexor-pronator half + brachialis off anterior capsule exposing entire anteromedial coronoid facet directly.',
            fluoroscopyCheck: 'Confirm direct visualization of coronoid tip, anteromedial facet, and sublime tubercle.',
          },
          {
            step: 2,
            phase: 'Direct Reduction & Provisional Pinning',
            action: 'Disimpact anteromedial facet anatomically against medial trochlea, reduce flush with dental pick, and pin with 1.0 mm K-wires.',
            fluoroscopyCheck: 'AP & true lateral confirm symmetric ulnohumeral joint space (zero medial collapse).',
          },
          {
            step: 3,
            phase: 'Low-Profile Anteromedial Coronoid Buttress Plate',
            action: 'Contour pre-shaped 2.0/2.4 mm coronoid buttress plate tightly onto anteromedial facet; place distal shaft screw first to buttress upward shear, then proximal subchondral screws.',
            fluoroscopyCheck: 'Verify zero intra-articular or PRUJ screw penetration on AP, lateral, and forearm rotation.',
          },
          {
            step: 4,
            phase: 'Dynamic Varus Stability Check',
            action: 'Stress elbow in varus/gravity across 0°–130°—if lateral ulnohumeral opening persists, repair avulsed LUCL through a separate small lateral Kocher window!',
            fluoroscopyCheck: 'Final views confirm completely congruent ulnohumeral joint across full arc.',
          },
        ],
        radiographicTargets: [
          { metric: 'Ulnohumeral Congruence', target: 'Parallel symmetric joint space on AP & true lateral' },
          { metric: 'Coronoid Articular Step', target: '< 1 mm' },
        ],
        bailoutsAndPitfalls: [
          'Missing associated LUCL injury in VPMRI causes chronic varus instability and rapid medial ulnohumeral arthritis—always stress-test lateral side!',
        ],
        postOpProtocol: 'Splint 90° for 5–7 days → early active overhead flexion-extension avoiding varus gravity stress (no shoulder abduction elbow lifting) for 6 weeks.',
      },
    ],
  },

  'el-app-anterior-henry': {
    approachId: 'el-app-anterior-henry',
    indications: [
      'Distal biceps brachii tendon rupture anatomic repair (single-incision cortical button / suture anchor)',
      'Brachial artery exploration & anterior cubital fossa mass excision',
      'Anterior coronoid tip exposure & proximal radial shaft fractures (proximal Henry)',
    ],
    positioning: {
      patientPosition: 'Supine with operative arm fully extended and SUPINATED on radiolucent hand table.',
      tableAndImaging: 'Mini C-arm positioned over hand table for true AP/lateral bicipital tuberosity confirmation.',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Prep shoulder to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Cubital Flexion Crease', 'Medial Border of Brachioradialis', 'Biceps Tendon & Lacertus Fibrosus', 'Radial Tuberosity'],
      incisionGeometry: '3–4 cm transverse (or lazy-S) incision 2–3 cm distal to the cubital flexion crease centered just medial to brachioradialis.',
      superficialDissection: 'Identify and protect Lateral Antebrachial Cutaneous Nerve (LABCN) immediately lateral to biceps tendon; divide superficial veins as needed.',
      deepDissection: 'Develop TRUE internervous plane between Brachioradialis LATERALLY and Pronator Teres MEDIALLY. Ligate/cautery the leash of Henry (radial recurrent vessels) cleanly, then HYPERSUPINATE forearm fully to rotate the ulnar-posterior bicipital tuberosity directly into view while shifting PIN laterally away from the tuberosity!',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE internervous plane: Brachioradialis (Radial Nerve) laterally vs Pronator Teres (Median Nerve) medially.',
      deepPlane: 'Direct corridor along supinated biceps tract onto ulnar aspect of radial tuberosity.',
      anatomicalPearl: 'Keeping the forearm HYPERSUPINATED and using strictly handheld Army-Navy retractors (NEVER levering Hohmann retractors around the radial neck!) virtually eliminates Posterior Interosseous Nerve palsy.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Lateral Antebrachial Cutaneous Nerve (LABCN)',
        location: 'Runs directly atop brachioradialis lateral to biceps tendon.',
        protection: 'Identify immediately beneath dermis and retract gently laterally—#1 nerve injured in single-incision distal biceps repair!',
      },
      {
        structure: 'Posterior Interosseous Nerve (PIN)',
        location: 'Wraps laterally around radial neck directly beneath supinator.',
        protection: 'Maintain full hypersupination, avoid Hohmann retractors around radial neck, and aim cortical button drill strictly ULNARLY/proximally (away from radial/distal PIN!).',
      },
      {
        structure: 'Radial Artery & Leash of Henry',
        location: 'Radial artery runs medially along pronator teres; recurrent leash crosses tuberosity.',
        protection: 'Ligate recurrent leash cleanly while retracting main radial artery medially.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally curving across cubital crease along lateral biceps border.',
      distal: 'Seamless extension distally as classic Volar Henry forearm approach.',
    },
    closureProtocol: 'Verify hemostasis, confirm zero traction on LABCN, layered subcutaneous and subcuticular skin closure.',
    procedures: [
      {
        procedureId: 'proc-distal-biceps-button',
        title: 'Single-Incision Distal Biceps Tendon Anatomic Repair (Cortical Button + Interference Screw)',
        category: 'Sports & Reconstruction',
        classificationTarget: 'Complete Acute Distal Biceps Brachii Tendon Rupture',
        implantInventory: [
          'Titanium EndoButton / Cortical Suspensory Button + #2 high-strength braided suture',
          'Optional 7×10 mm PEEK/biocomposite interference screw (tension-slide construct)',
          '3.2 mm bicortical spade drill + 7.5–8.0 mm unicortical socket reamer',
        ],
        reductionStrategy: [
          'Retrieve retracted distal biceps stump through proximal paratenon tract, debride frayed degenerative tip 5 mm, and whipstitch distal 2.5 cm cleanly.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Hypersupination & Ulnar Footprint Exposure',
            action: 'Ligate leash of Henry, hypersupinate forearm maximally using smooth handheld retractors ONLY (zero Hohmann levering!), and clear footprint along the ULNAR aspect of the radial tuberosity (restores supination cam effect!).',
            fluoroscopyCheck: 'Mini C-arm confirms exact bicipital tuberosity center.',
          },
          {
            step: 2,
            phase: 'Safe-Angle Bicortical Pilot & Unicortical Socket',
            action: 'Drill 3.2 mm bicortical pin aimed slightly ULNARLY and PROXIMALLY (strictly away from PIN on posterolateral radial neck!); over-ream NEAR cortex ONLY (7.5–8.0 mm) to create an intramedullary socket while preserving far cortex.',
            fluoroscopyCheck: 'Confirm clean ulnar-directed exit hole safely clear of posterolateral neck.',
          },
          {
            step: 3,
            phase: 'Cortical Button Deployment & Flip Confirmation',
            action: 'Pass whipstitched tendon sutures loaded on cortical button through far cortex, toggle button flat against posterior cortex, and pull firmly checking rigid cortical engagement.',
            fluoroscopyCheck: 'Mini C-arm AP & lateral confirm cortical button seated 100% FLUSH on posterior radial cortex (zero soft-tissue interposition!).',
          },
          {
            step: 4,
            phase: 'Tension-Slide Docking & Interference Augmentation',
            action: 'Flex elbow 45°, tension-slide biceps tendon snugly deep into intramedullary socket, lock sutures + optional interference screw on radial side pushing tendon strictly ulnarly, and test full passive ROM.',
            fluoroscopyCheck: 'Confirm zero heterotopic debris (copious saline irrigation) and smooth full pronation-supination.',
          },
        ],
        radiographicTargets: [
          { metric: 'Cortical Button Position', target: '100% flush against far radial tuberosity cortex' },
          { metric: 'Footprint Docking', target: 'Ulnar aspect of tuberosity (maximizes supination torque)' },
        ],
        bailoutsAndPitfalls: [
          'Chronic retracted rupture (>6 weeks) with torn lacertus: be prepared for Achilles or semitendinosus allograft bridge.',
        ],
        postOpProtocol: 'Posterior splint 90° for 1 week → hinged brace gradual extension weeks 2–6; active flexion/supination at 6 weeks; heavy lifting at 4–5 months.',
      },
    ],
  },

  // =========================================================================
  // WRIST & FOREARM (5)
  // =========================================================================
  'wr-app-henry': {
    approachId: 'wr-app-henry',
    indications: [
      'Distal radius fracture ORIF (Modified Henry FCR approach — Volar Locking Plate gold standard)',
      'Radial shaft & Galeazzi fracture-dislocation ORIF (full classic Volar Henry)',
      'Volar scaphoid nonunion bone grafting (Russe) & distal radius malunion corrective osteotomy',
    ],
    positioning: {
      patientPosition: 'Supine with arm abducted 90° SUPINATED on radiolucent hand table.',
      tableAndImaging: 'Mini C-arm for PA, 20° radial-inclination lateral (profiles articular surface!), and dorsal tangential skyline views.',
      tourniquet: 'Upper-arm pneumatic tourniquet (250 mmHg).',
      drapingNote: 'Prep elbow to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Flexor Carpi Radialis (FCR) Tendon', 'Radial Artery Pulse', 'Scaphoid Tubercle', 'Watershed Line of Distal Radius'],
      incisionGeometry: 'Distal Radius (Modified Henry): 7–8 cm longitudinal incision directly over the FCR tendon stopping at the proximal wrist flexion crease (extended proximally along medial brachioradialis for full shaft Henry).',
      superficialDissection: 'Incise anterior FCR tendon sheath, retract FCR tendon ULNARLY (automatically shields Median Nerve & Palmar Cutaneous Branch!), then incise floor of FCR sheath keeping Radial Artery safely RADIAL.',
      deepDissection: 'Sweep FPL ulnarly to expose Pronator Quadratus (PQ); elevate PQ via an L-shaped subperiosteal incision along its radial and distal borders (leaving a 3 mm fibrous rim along the radial border for closure) to expose the entire volar distal radius and Watershed Line.',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE internervous plane: Brachioradialis (Radial Nerve) laterally vs FCR / Pronator Teres (Median Nerve) medially.',
      deepPlane: 'Proximal: Supinator (PIN — protect by SUPINATING forearm!) vs Pronator Teres (Median). Distal: Subperiosteal PQ elevation off volar radius.',
      anatomicalPearl: 'Entering THROUGH the FCR tendon sheath and retracting FCR ulnarly protects BOTH the radial artery (radially) AND the palmar cutaneous branch of median nerve (ulnarly).',
    },
    dangersAndSafeZones: [
      {
        structure: 'Radial Artery',
        location: 'Lies immediately radial to the FCR tendon.',
        protection: 'Work inside the FCR sheath floor—never dissect lateral to radial artery without visualizing it.',
      },
      {
        structure: 'Palmar Cutaneous Branch of Median Nerve (PCBMN)',
        location: 'Branches ~5 cm proximal to wrist crease running immediately ulnar to FCR tendon.',
        protection: 'Never make skin incision ulnar to FCR tendon; retract FCR tendon gently ulnarly.',
      },
      {
        structure: 'Flexor Pollicis Longus (FPL) & EPL Tendons',
        location: 'FPL glides directly over Watershed Line volarly; EPL runs in Lister’s tubercle groove dorsally.',
        protection: 'Keep volar locking plate strictly PROXIMAL to the Watershed Line (Soong Grade 0–1) and verify dorsal screw clearance on Dorsal Skyline fluoro!',
      },
    ],
    extensileExposure: {
      proximal: 'Extends seamlessly up the entire radial shaft between Brachioradialis and Pronator Teres (full Henry).',
      distal: 'Extends radially across scaphoid tubercle (avoiding straight midline crossing of wrist flexion crease).',
    },
    closureProtocol: 'Reapproximate Pronator Quadratus loosely over distal plate edge to cushion FPL tendon, close subcutaneous layer and 4-0 nylon skin sutures.',
    procedures: [
      {
        procedureId: 'proc-henry-vlp',
        title: 'Distal Radius Fracture ORIF with Volar Locking Plate (Modified Henry)',
        category: 'Trauma ORIF',
        classificationTarget: 'Unstable Extra- or Intra-Articular Distal Radius Fracture (AO 23A–C)',
        implantInventory: [
          '2.4 mm Pre-contoured Variable-Angle Volar Locking Plate (distal radius)',
          '2.4 mm locking subchondral pegs/screws + 2.4/2.7 mm shaft screws',
          '1.6 mm provisional K-wires & radial-styloid buttress/Brachioradialis tenotomy if needed',
        ],
        reductionStrategy: [
          'Release Brachioradialis insertion off radial styloid if severe radial shortening resists reduction; perform direct cortical keying along volar cortex (typically least comminuted!).',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Volar Cortical Keying & Provisional Reduction',
            action: 'Elevate PQ off volar cortex, disimpact dorsal tilt with manual traction/flexion (or Kapandji intrafocal wire), key volar cortex anatomically, and pin with radial styloid K-wire.',
            fluoroscopyCheck: 'PA & 20° elevated lateral confirm restored radial height (11–12 mm), inclination (22°), and volar tilt (+11°).',
          },
          {
            step: 2,
            phase: 'Watershed Line Plate Positioning (Soong 0–1)',
            action: 'Position contoured 2.4 mm volar locking plate strictly PROXIMAL to the volar Watershed Line (zero proud overhang!). Insert FIRST cortical screw in the oblong shaft slot to fine-tune plate height.',
            fluoroscopyCheck: '20° elevated lateral fluoro verifies plate sits flush on volar cortex proximal to Watershed Line.',
          },
          {
            step: 3,
            phase: 'Subchondral Distal Locking Pegs (2–4 mm Short of Dorsal Cortex!)',
            action: 'Insert distal locking pegs/screws immediately subchondral (2–3 mm below lunate & scaphoid facets) keeping screw tips strictly 2–4 mm SHORT of dorsal cortex to protect EPL & extensor tendons!',
            fluoroscopyCheck: 'Obtain PA, 20° elevated Lateral, AND Dorsal Tangential Skyline view (wrist flexed 70° over plate) verifying ZERO dorsal cortical screw protrusion into 3rd (EPL) compartment!',
          },
          {
            step: 4,
            phase: 'Shaft Fixation & DRUJ Stability Test',
            action: 'Complete proximal shaft screws (3 bicortical), check DRUJ ballottement in supination/neutral/pronation, and drape PQ over distal plate.',
            fluoroscopyCheck: 'Final views confirm anatomic volar tilt, radial inclination, ulnar variance, and spotless skyline clearance.',
          },
        ],
        radiographicTargets: [
          { metric: 'Volar Tilt (20° Lateral)', target: '11° ± 5° (strictly avoid dorsal tilt >0°)' },
          { metric: 'Radial Inclination (PA)', target: '22° ± 3°' },
          { metric: 'Radial Height / Ulnar Variance', target: '11–12 mm / Neutral (±2 mm)' },
          { metric: 'Plate Position (Soong Grade)', target: 'Grade 0 or 1 (proximal to Watershed Line)' },
        ],
        bailoutsAndPitfalls: [
          'EPL tendon rupture from prominent dorsal screw at Lister’s tubercle: ALWAYS obtain a Dorsal Tangential Skyline fluoroscopy shot before closure!',
          'FPL rupture from distal plate overhang: never allow plate to protrude volar to the Watershed Line.',
        ],
        postOpProtocol: 'Volar splint 10–14 days → removable wrist brace with immediate active finger ROM POD 1 and wrist ROM at 2 weeks; lifting/sports at 8–12 weeks.',
      },
    ],
  },

  'wr-app-thompson': {
    approachId: 'wr-app-thompson',
    indications: [
      'Proximal and middle-third radial shaft fractures (when dorsal exposure is preferred or open dorsal wound exists)',
      'Posterior Interosseous Nerve (PIN) decompression at Arcade of Frohse & radial tunnel release',
    ],
    positioning: {
      patientPosition: 'Supine with arm abducted flat on radiolucent hand table in pronation.',
      tableAndImaging: 'Mini/standard C-arm AP & Lateral.',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Prep shoulder to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Lateral Epicondyle', 'Lister’s Tubercle (Dorsal Radius)', 'ECRL / ECRB & EDC Interval'],
      incisionGeometry: '10–14 cm straight dorsal longitudinal incision drawn along the line connecting the Lateral Epicondyle to Lister’s Tubercle.',
      superficialDissection: 'Incise antebrachial fascia; locate the white-line septum between ECRB laterally and EDC medially (distally where APL/EPB cross obliquely over ECRB!).',
      deepDissection: 'Develop TRUE internervous plane between ECRB laterally and EDC medially down to Supinator proximally and radial shaft distally. In the proximal third, ALWAYS formally identify the Posterior Interosseous Nerve emerging from the distal border of supinator (or split supinator carefully protecting PIN) BEFORE placing any plate!',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE internervous plane: ECRB (Radial Nerve) laterally vs Extensor Digitorum Communis (Posterior Interosseous Nerve) medially.',
      deepPlane: 'Distal: ECRB vs EPL (PIN). Proximal: Supinator muscle housing PIN.',
      anatomicalPearl: 'The distal oblique muscle bellies of Abductor Pollicis Longus (APL) and EPB ("outcropper muscles") are your reliable landmark leading straight to the ECRB–EDC seam.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Posterior Interosseous Nerve (PIN)',
        location: 'Traverses the belly of Supinator ~4–6 cm distal to the radial head.',
        protection: 'Keep forearm SUPINATED when stripping supinator subperiosteally off the proximal radius (shifts PIN posteriorly/laterally) and visually identify PIN before proximal plating!',
      },
      {
        structure: 'Superficial Radial Nerve',
        location: 'Runs deep to brachioradialis laterally.',
        protection: 'Stay strictly in the ECRB–EDC interval rather than straying laterally under brachioradialis.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends proximally toward lateral epicondyle.',
      distal: 'Extends distally retracting APL/EPB to reach distal dorsal radius.',
    },
    closureProtocol: 'Leave antebrachial fascia OPEN (prevents dorsal forearm compartment syndrome!), close subcutaneous layer and skin.',
    procedures: [
      {
        procedureId: 'proc-thompson-radius',
        title: 'Dorsal Radial Shaft Compression Plating (3.5 mm LC-DCP — Restoration of Radial Bow)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Proximal/Midshaft Radius Fracture (AO 22A–C / Both-Bone Forearm)',
        implantInventory: [
          '3.5 mm Narrow LC-DCP (7–8 holes — minimum 6 cortices proximal & distal)',
          '3.5 mm cortical screws & pointed reduction clamps',
        ],
        reductionStrategy: [
          'Restore exact anatomical RADIAL BOW (depth & location of maximum bow!) and zero rotational malalignment—loss of radial bow directly destroys forearm pronation/supination!',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'PIN Visual Identification & Supinator Reflection',
            action: 'Develop ECRB–EDC interval, identify PIN exiting distal edge of supinator, supinate forearm fully to relax supinator, and elevate supinator subperiosteally off radial shaft.',
            fluoroscopyCheck: 'Confirm direct visualization and protection of PIN throughout.',
          },
          {
            step: 2,
            phase: 'Anatomic Reduction & Radial Bow Restoration',
            action: 'Clear fracture ends, key cortical interdigitations anatomically with pointed clamps, and verify restored radial bow and neutral rotation.',
            fluoroscopyCheck: 'AP fluoro confirms smooth continuous radial bow matching contralateral forearm (or bicipital tuberosity 180° opposite radial styloid!).',
          },
          {
            step: 3,
            phase: '3.5 mm LC-DCP Pre-Bending & Axial Compression',
            action: 'Contour 7–8 hole 3.5 mm LC-DCP to exact radial bow with 1 mm pre-bend over transverse fracture; apply eccentric compression screws achieving ≥6 cortices proximal and ≥6 cortices distal (keep plate flush beneath APL/EPB).',
            fluoroscopyCheck: 'Verify zero gap compression on AP/lateral and smooth full 80°/80° passive pronation-supination.',
          },
          {
            step: 4,
            phase: 'DRUJ & PRUJ Stability Check',
            action: 'Assess DRUJ stability dynamically (rule out Galeazzi instability) and verify PIN sits free without plate compression.',
            fluoroscopyCheck: 'Final AP/lateral confirm congruent DRUJ and restored radial bow.',
          },
        ],
        radiographicTargets: [
          { metric: 'Radial Bow Restoration', target: 'Anatomic bow depth (~15 mm) & location (~60% shaft length)' },
          { metric: 'Forearm Rotation', target: 'Full passive 80° pronation / 80° supination on table' },
        ],
        bailoutsAndPitfalls: [
          'Never close deep antebrachial fascia tightly after forearm fracture plating—risks acute compartment syndrome.',
        ],
        postOpProtocol: 'Splint 7–10 days → immediate active elbow/wrist/forearm rotation ROM; lifting at 8–12 weeks.',
      },
    ],
  },

  'wr-app-ulna-subcut': {
    approachId: 'wr-app-ulna-subcut',
    indications: [
      'Ulnar shaft fractures ("nightstick" fractures), Both-Bone forearm ORIF (separate incision from radius!), and Monteggia fracture-dislocations',
      'Ulnar shortening osteotomy for ulnar impaction syndrome',
    ],
    positioning: {
      patientPosition: 'Supine with arm flexed across chest OR abducted on hand table with elbow flexed to face subcutaneous ulnar crest upward.',
      tableAndImaging: 'Mini/standard C-arm AP & Lateral views (MUST include elbow joint to verify radiocapitellar line!).',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Prep shoulder to fingertips; ALWAYS use TWO separate incisions in both-bone forearm fractures to prevent radioulnar synostosis!',
    },
    landmarksAndIncision: {
      landmarks: ['Olecranon', 'Subcutaneous Posterior Ulnar Border', 'Ulnar Styloid'],
      incisionGeometry: '8–12 cm straight longitudinal incision directly along the subcutaneous border of the ulna centered over the fracture.',
      superficialDissection: 'Divide subcutaneous fat straight onto periosteum (protecting Dorsal Cutaneous Branch of Ulnar Nerve distally ~5 cm proximal to ulnar styloid!).',
      deepDissection: 'Develop TRUE internervous plane between Extensor Carpi Ulnaris (ECU) posteriorly and Flexor Carpi Ulnaris (FCU) anteriorly; elevate periosteum strictly off fracture ends leaving interosseous membrane untouched.',
    },
    internervousAnatomy: {
      superficialPlane: 'Subcutaneous bony crest.',
      deepPlane: 'TRUE internervous plane: Extensor Carpi Ulnaris (Posterior Interosseous Nerve) posteriorly vs Flexor Carpi Ulnaris (Ulnar Nerve) anteriorly.',
      anatomicalPearl: 'Seating the ulnar plate on the ANTERIOR (volar/FCU) surface rather than the sharp dorsal crest provides thick muscle coverage and dramatically cuts symptomatic hardware removal.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Dorsal Cutaneous Branch of Ulnar Nerve (DCBUN)',
        location: 'Branches off ulnar nerve ~5 cm proximal to wrist crossing dorsally beneath FCU toward dorsal ulnar hand.',
        protection: 'Identify and protect directly in distal-third ulnar exposures.',
      },
      {
        structure: 'Ulnar Nerve & Artery',
        location: 'Run immediately deep/volar to FCU muscle belly.',
        protection: 'Stay strictly subperiosteal along ulnar cortex when elevating FCU.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends seamlessly onto olecranon tip.',
      distal: 'Extends onto distal ulnar head/styloid.',
    },
    closureProtocol: 'Leave deep fascia open, close subcutaneous layer and skin without tension.',
    procedures: [
      {
        procedureId: 'proc-ulna-orif',
        title: 'Ulnar Shaft Compression Plating & Monteggia Radiocapitellar Alignment (3.5 mm LC-DCP)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Ulnar Shaft Fracture (AO 22A–C) / Bado I–IV Monteggia Fracture-Dislocation',
        implantInventory: [
          '3.5 mm LC-DCP (7–8 holes — minimum 6 cortices proximal & distal)',
          '3.5 mm cortical compression screws & pointed clamps',
        ],
        reductionStrategy: [
          'In Monteggia fractures, ANATOMIC restoration of ulnar length and dorsal angulation automatically reduces the dislocated radial head! Always check the radiocapitellar line on EVERY elbow view.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'ECU–FCU Subperiosteal Exposure',
            action: 'Open ECU–FCU plane cleanly without violating interosseous membrane; clear hematoma from fracture ends.',
            fluoroscopyCheck: 'Confirm exact ulnar length/alignment on AP & lateral.',
          },
          {
            step: 2,
            phase: 'Anatomic Keying & Plate Positioning',
            action: 'Reduce fracture anatomically with pointed clamps; apply 7–8 hole 3.5 mm LC-DCP along volar/anterior surface under FCU (or dorsal tension side in proximal Monteggia!).',
            fluoroscopyCheck: 'Verify zero angular/rotational step.',
          },
          {
            step: 3,
            phase: 'Axial Compression (≥6 Cortices Per Side)',
            action: 'Insert eccentric compression screws achieving rigid cortical closure and ≥6 bicortical cortices on each side.',
            fluoroscopyCheck: 'Check AP, Lateral, AND full Elbow AP/Lateral confirming the RADIOCAPITELLAR LINE bisects the capitellum on every single view!',
          },
          {
            step: 4,
            phase: 'Full Forearm Rotation Check',
            action: 'Test smooth full passive pronation-supination confirming zero radial head subluxation or synostosis risk.',
            fluoroscopyCheck: 'Final films verify anatomic ulna and concentric PRUJ/DRUJ.',
          },
        ],
        radiographicTargets: [
          { metric: 'Radiocapitellar Line (Monteggia)', target: 'Bisects center of capitellum on ALL views' },
          { metric: 'Fixation Cortices', target: '≥ 6 cortices proximal & distal' },
        ],
        bailoutsAndPitfalls: [
          'Persistent radial head subluxation after ulnar plating = MALREDUCED ULNA (95% of cases)—re-evaluate ulnar length/angulation first before opening the elbow!',
        ],
        postOpProtocol: 'Splint 7–10 days → immediate active elbow/forearm ROM.',
      },
    ],
  },

  'wr-app-dorsal-wrist': {
    approachId: 'wr-app-dorsal-wrist',
    indications: [
      'Dorsal rim/die-punch distal radius fractures & radiocarpal bridge plating',
      'Scapholunate ligament reconstruction, perilunate fracture-dislocation ORIF, proximal row carpectomy (PRC), and four-corner / total wrist arthrodesis',
    ],
    positioning: {
      patientPosition: 'Supine with arm pronated flat on radiolucent hand table.',
      tableAndImaging: 'Mini C-arm PA, Lateral, and Scaphoid views.',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Prep elbow to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Lister’s Tubercle', '3rd Metacarpal Base', '3rd Extensor Compartment (EPL)', 'DRUJ'],
      incisionGeometry: '7–9 cm straight dorsal longitudinal incision centered directly over Lister’s tubercle extending distally toward the 3rd metacarpal base.',
      superficialDissection: 'Raise full-thickness radial and ulnar flaps straight down to extensor retinaculum (protecting Superficial Radial Nerve radially and Dorsal Cutaneous Ulnar Nerve ulnarly!).',
      deepDissection: 'Open 3rd extensor compartment longitudinally directly over Lister’s tubercle and transpose EPL tendon RADIAILY out of harm’s way! Elevate 2nd compartment radially and 4th compartment ulnarly subperiosteally; perform Berger ligament-sparing capsulotomy (along DIC & DRC ligaments) for pristine carpal exposure.',
    },
    internervousAnatomy: {
      superficialPlane: 'Full-thickness dorsal flaps between Superficial Radial Nerve (radially) and Dorsal Cutaneous Ulnar Nerve (ulnarly).',
      deepPlane: '3rd–4th dorsal extensor compartment floor (all innervated by PIN) with optional PIN terminal neurectomy at floor of 4th compartment for pain relief in arthrodesis/PRC.',
      anatomicalPearl: 'The Berger radially-based ligament-sparing dorsal capsulotomy splits parallel to the dorsal intercarpal (DIC) and dorsal radiocarpal (DRC) ligaments—preserving carpal stability and maximizing postoperative wrist flexion.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Superficial Radial Nerve & Dorsal Cutaneous Branch of Ulnar Nerve',
        location: 'Course subcutaneously along radial and ulnar wrist borders.',
        protection: 'Keep skin incision strictly central over Lister’s tubercle and raise thick flaps without traction.',
      },
      {
        structure: 'Extensor Pollicis Longus (EPL) Tendon',
        location: 'Runs tightly inside 3rd compartment directly around Lister’s tubercle.',
        protection: 'Release EPL completely out of 3rd compartment and leave transposed subcutaneously over retinaculum at closure so it never frays on dorsal plates.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally over dorsal distal radial shaft.',
      distal: 'Extend distally onto 3rd metacarpal shaft (total wrist arthrodesis / spanning bridge plate).',
    },
    closureProtocol: 'Close Berger capsular flap anatomically, reapproximate extensor retinaculum BENEATH the transposed EPL tendon (creating a smooth biological cushion over dorsal hardware!), layered skin closure.',
    procedures: [
      {
        procedureId: 'proc-dorsal-perilunate',
        title: 'Dorsal Berger Capsulotomy, Scaphoid Headless Screw & Scapholunate Stabilization (Perilunate)',
        category: 'Trauma ORIF',
        classificationTarget: 'Greater Arc (Trans-Scaphoid) or Lesser Arc Perilunate Fracture-Dislocation (Mayfield III–IV)',
        implantInventory: [
          '2.4/3.0 mm Headless Compression Screw (scaphoid waist fixation)',
          '3.0 mm Suture Anchors (scapholunate interosseous ligament dorsal repair) + 1.6 mm K-wires (SL, SC, LT pinning)',
        ],
        reductionStrategy: [
          'Reduce lunate concentrically into lunate fossa FIRST (combine with carpal tunnel release if median neuropathy present!), then fix scaphoid waist anatomically, then repair dorsal SL ligament and stabilize carpal rows.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: '3rd Compartment EPL Release & Berger Capsulotomy',
            action: 'Transpose EPL radially, elevate 4th compartment ulnarly, open radially-based Berger capsular flap exposing scaphoid, lunate, and capitate directly.',
            fluoroscopyCheck: 'Confirm concentric lunate reduction into lunate fossa on lateral fluoro.',
          },
          {
            step: 2,
            phase: 'Scaphoid Waist Anatomic Reduction & Central-Axis Headless Screw',
            action: 'Reduce scaphoid waist directly using 1.1 mm joystick K-wires; drive central-axis guidewire from proximal pole apex along true central axis of scaphoid to distal tuberosity and insert buried 2.4/3.0 mm headless screw.',
            fluoroscopyCheck: 'PA, Scaphoid, and Lateral views confirm central-third screw containment and zero scaphoid humpback flexion.',
          },
          {
            step: 3,
            phase: 'Scapholunate Ligament Repair & Carpal Pinning',
            action: 'Correct scapholunate angle (30–60°) with joysticks, insert dorsal suture anchors into scaphoid/lunate avulsion footprint repairing thick dorsal SLIL, and stabilize with 2× 1.6 mm scapholunate + 1× scaphocapitate + 1× lunotriquetral K-wires.',
            fluoroscopyCheck: 'PA confirms <2 mm SL gap & unbroken Gilula’s arcs; Lateral confirms SL angle 45–55° and neutral radiolunate angle (0° ± 10°).',
          },
          {
            step: 4,
            phase: 'Capsular & Retinacular Closure with EPL Transposition',
            action: 'Close Berger capsular flap, repair retinaculum cleanly leaving EPL transposed superficially, and leave K-wires buried/percutaneous for removal at 8 weeks.',
            fluoroscopyCheck: 'Final PA & lateral verify concentric carpal alignment.',
          },
        ],
        radiographicTargets: [
          { metric: 'Scapholunate Angle (Lateral)', target: '30–60° (ideal ~47°)' },
          { metric: 'Scapholunate Gap (PA)', target: '< 2.0 mm with unbroken Gilula’s arcs' },
          { metric: 'Scaphoid Screw Containment', target: 'Central third on PA, oblique, and lateral views' },
        ],
        bailoutsAndPitfalls: [
          'Always perform concurrent extended volar carpal tunnel release if acute median nerve paresthesias or irreducible volar lunate dislocation (Mayfield IV) is present.',
        ],
        postOpProtocol: 'Thumb spica/short-arm cast 8 weeks until K-wire removal, followed by supervised wrist ROM and grip rehabilitation.',
      },
    ],
  },

  'wr-app-volar-ulnar': {
    approachId: 'wr-app-volar-ulnar',
    indications: [
      'Volar ulnar lunate facet ("teardrop") distal radius fracture ORIF (critical fragment preventing volar carpal subluxation!)',
      'Guyon’s canal ulnar nerve decompression & acute extended carpal tunnel release with lunate dislocation reduction',
    ],
    positioning: {
      patientPosition: 'Supine with arm supinated flat on radiolucent hand table.',
      tableAndImaging: 'Mini C-arm PA & 20° elevated lateral views.',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Prep elbow to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Pisiform Bone', 'Flexor Carpi Ulnaris (FCU) Tendon', 'Palmaris Longus', 'Proximal Wrist Crease'],
      incisionGeometry: '6–7 cm longitudinal incision along the radial border of FCU curving gently across wrist crease toward radial border of pisiform (avoiding 90° straight crossing of crease).',
      superficialDissection: 'Open antebrachial fascia and Guyon’s canal roof (volar carpal ligament) carefully identifying the Ulnar Artery & Ulnar Nerve immediately radial to pisiform/FCU.',
      deepDissection: 'Develop interval between Ulnar Neurovascular Bundle + FCU ULNARLY and Finger Flexor Tendons (FDS/FDP) + Median Nerve RADIALLY; elevate distal ulnar Pronator Quadratus to expose the entire volar lunate facet ("teardrop") and palmar radioulnar ligament directly.',
    },
    internervousAnatomy: {
      superficialPlane: 'Volar ulnar wrist fascia & Guyon’s canal corridor.',
      deepPlane: 'Corridor between FCU / Ulnar Neurovascular Bundle ulnarly and FDS/FDP (Median/Ulnar) radially.',
      anatomicalPearl: 'The small volar ulnar lunate facet ("teardrop") anchors the short radiolunate ligament—missing it or failing to capture it with a dedicated hook/buttress plate leads to devastating volar radiocarpal subluxation!',
    },
    dangersAndSafeZones: [
      {
        structure: 'Ulnar Nerve (Deep Motor Branch) & Ulnar Artery',
        location: 'Pass through Guyon’s canal directly radial to pisiform; deep motor branch dives around hook of hamate.',
        protection: 'Mobilize gently ulnarly with vessel loop—never stretch against hook of hamate.',
      },
      {
        structure: 'Median Nerve',
        location: 'Lies immediately radial beneath finger flexor bundle.',
        protection: 'Retract finger flexors gently radially en bloc.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends proximally along radial border of FCU.',
      distal: 'Extends into palm releasing Guyon’s canal and carpal tunnel simultaneously if needed.',
    },
    closureProtocol: 'Verify hemostasis and tension-free ulnar nerve decompression, close skin cleanly with 4-0 nylon.',
    procedures: [
      {
        procedureId: 'proc-volar-ulnar-lunate-facet',
        title: 'Volar Ulnar Lunate Facet ("Teardrop") Rim Hook Plate / Fragment-Specific Buttress ORIF',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Volar Ulnar Lunate Facet Marginal Rim Fracture (AO 23B3 / Volar Barton Teardrop)',
        implantInventory: [
          '2.0/2.4 mm Fragment-Specific Volar Ulnar Hook Plate or Mini-Buttress T-Plate',
          '1.5/2.0 mm locking/cortical screws & 1.0 mm K-wires',
        ],
        reductionStrategy: [
          'Directly visualize volar ulnar rim keeping short radiolunate ligament attached, disimpact lunate facet flush to intact lunate, and capture tightly with rim-hugging hook plate.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Ulnar Bundle Mobilization & Teardrop Exposure',
            action: 'Retract ulnar artery/nerve & FCU gently ulnarly and finger flexors radially; open distal ulnar PQ exposing volar lunate facet directly.',
            fluoroscopyCheck: 'Confirm direct sightline onto displaced volar lunate facet and concentric lunate.',
          },
          {
            step: 2,
            phase: 'Direct Teardrop Reduction & Provisional Pinning',
            action: 'Reduce volar ulnar lunate facet anatomically restoring native teardrop angle (~70°) without stripping short radiolunate ligament; pin with 1.0 mm K-wires.',
            fluoroscopyCheck: '20° elevated lateral fluoro confirms concentric lunate seated squarely inside restored lunate facet.',
          },
          {
            step: 3,
            phase: 'Fragment-Specific Volar Hook Plate Fixation',
            action: 'Seat low-profile 2.0/2.4 mm volar rim hook plate hooking directly over the distal cortical rim of the teardrop (extra-articularly!) and lock proximally onto distal radial metaphysis.',
            fluoroscopyCheck: 'PA, 20° Lateral, and Dorsal Skyline confirm extra-articular hooks, zero carpal subluxation, and clear dorsal cortex.',
          },
          {
            step: 4,
            phase: 'Flexor Tendon & Stability Check',
            action: 'Stress wrist gently into volar translation confirming rigid carpal containment and smooth finger flexor glide.',
            fluoroscopyCheck: 'Final views confirm restored teardrop angle (~70°) and congruent radiocarpal joint.',
          },
        ],
        radiographicTargets: [
          { metric: 'Teardrop Angle (Lateral)', target: '70° ± 5°' },
          { metric: 'Volar Carpal Subluxation', target: '0 mm (concentric radiolunate joint)' },
        ],
        bailoutsAndPitfalls: [
          'Standard volar locking plates alone frequently miss small distal volar-ulnar rim fragments—use a fragment-specific hook plate or suture-buttress wire-loop technique!',
        ],
        postOpProtocol: 'Short-arm volar splint 2 weeks → gentle active wrist ROM; avoid resisted forced wrist extension for 6 weeks.',
      },
    ],
  },

  // =========================================================================
  // HAND (4)
  // =========================================================================
  'ha-app-bruner': {
    approachId: 'ha-app-bruner',
    indications: [
      'Zone II ("No Man’s Land") & Zone I–III Flexor Tendon (FDP/FDS) primary repair',
      'Digital neurovascular bundle microsurgical repair & volar plate / Dupuytren fasciectomy',
    ],
    positioning: {
      patientPosition: 'Supine with hand supinated on hand table and lead hand retractor.',
      tableAndImaging: 'Surgical loupes (3.5×–4.5× magnification) mandatory; mini C-arm only if bony avulsion present.',
      tourniquet: 'Upper-arm pneumatic tourniquet (250 mmHg) after Esmarch exsanguination.',
      drapingNote: 'Prep elbow to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['DIP, PIP & MCP Palmar Flexion Creases', 'Mid-Axial Apices of Digital Creases', 'Neurovascular Bundles'],
      incisionGeometry: 'Zig-zag Bruner palmar incision whose apices terminate strictly at the radial and ulnar endpoints of the digital flexion creases (angles ≥60° to prevent tip necrosis; NEVER cross flexion creases longitudinally!).',
      superficialDissection: 'Raise full-thickness palmar triangular flaps carefully under loupe magnification; FIRST identify and protect BOTH radial and ulnar digital nerves and arteries lying just deep to Grayson’s ligaments.',
      deepDissection: 'Expose fibro-osseous flexor tendon sheath; open selectively through membranous cruciate pulleys (C1/C2/C3) while STRICTLY PRESERVING the biomechanically essential A2 (proximal phalanx) and A4 (middle phalanx) annular pulleys!',
    },
    internervousAnatomy: {
      superficialPlane: 'Palmar triangular flaps respecting digital flexion creases (prevents linear scar contracture).',
      deepPlane: 'Direct palmar access to fibro-osseous flexor sheath medial to both neurovascular bundles.',
      anatomicalPearl: 'Preserving the A2 and A4 annular pulleys prevents flexor tendon bowstringing—if repair bulk catches on A2/A4, vent up to 50% of A2 or A4 cleanly rather than excising it.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Radial & Ulnar Proper Digital Nerves and Arteries',
        location: 'Course along palmar-lateral borders directly beneath skin apices (nerve is VOLAR to artery in the finger!).',
        protection: 'Always dissect under 3.5×+ loupes and locate both bundles before incising tendon sheath.',
      },
      {
        structure: 'A2 & A4 Annular Pulleys',
        location: 'Over proximal half of proximal phalanx (A2) and mid-shaft of middle phalanx (A4).',
        protection: 'Preserve intact to prevent bowstringing and flexion loss.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends seamlessly into palm curving along palmar creases to carpal tunnel.',
      distal: 'Extends to distal phalanx tuft (Zone I FDP jersey finger avulsion).',
    },
    closureProtocol: 'Release tourniquet to check pink digital capillary refill, meticulous tension-free 5-0 nylon closure of zig-zag flaps.',
    procedures: [
      {
        procedureId: 'proc-bruner-flexor-zone2',
        title: 'Zone II Flexor Tendon (FDP + FDS) 4-to-6-Strand Core & Epitendinous Microsurgical Repair',
        category: 'Decompression & Soft Tissue',
        classificationTarget: 'Acute Zone II Flexor Digitorum Profundus (FDP) & Superficialis (FDS) Laceration',
        implantInventory: [
          '3-0 or 4-0 braided non-absorbable/polyester core suture (FiberLoop / Ethibond)',
          '6-0 polypropylene (Prolene) running epitendinous suture',
          '8-0/9-0 nylon microsurgical suture if concomitant digital nerve repair needed',
        ],
        reductionStrategy: [
          'Milk proximal tendon stump gently distally through intact A2 pulley using a pediatric feeding tube or tendon passer—NEVER crush tendon ends with toothed forceps!',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Cruciate Window & Atraumatic Tendon Retrieval',
            action: 'Protect both digital neurovascular bundles, open C1/A3/C2 cruciate windows preserving A2/A4 pulleys, retrieve proximal FDP/FDS stumps atraumatically, and pin gently with a 25G needle to remove tension during suturing.',
            fluoroscopyCheck: 'Confirm anatomic chiasm of Camper orientation (FDP passes cleanly through FDS decussation).',
          },
          {
            step: 2,
            phase: '4-to-6-Strand Locking Core Repair (Modified Kessler / Adelaide / Strickland)',
            action: 'Place 4-strand or 6-strand 3-0/4-0 core suture with 7–10 mm tendon purchase on each side and slight 10% tensioning to eliminate gapping across repair site (strength scales directly with strand count!).',
            fluoroscopyCheck: 'Confirm zero repair gap (>2 mm gap predicts rupture/adhesions).',
          },
          {
            step: 3,
            phase: 'Running Peripheral Epitendinous Repair (6-0 Prolene)',
            action: 'Complete circumferential running locking 6-0 Prolene epitendinous stitch—smoothes repair contour to glide effortlessly inside pulleys AND adds up to 20–50% additional tensile strength.',
            fluoroscopyCheck: 'Confirm smooth low-profile repair without bulk.',
          },
          {
            step: 4,
            phase: 'Wide-Awake / Passive Tenodesis Gliding Check',
            action: 'Passively flex/extend wrist and finger (or ask patient to actively move if WALANT!) to confirm smooth unobstructed repair gliding beneath A2/A4 pulleys without triggering or gapping.',
            fluoroscopyCheck: 'Vent up to 50% of A4 or distal A2 only if tendon catches cleanly during excursion test.',
          },
        ],
        radiographicTargets: [
          { metric: 'Core Suture Strength', target: '4- to 6-strand core + circumferential epitendinous (supports early active motion)' },
          { metric: 'Pulley Preservation', target: 'Intact functional A2 & A4 pulleys (zero bowstringing)' },
        ],
        bailoutsAndPitfalls: [
          'If FDS repair causes excessive bulk jamming inside A2, repairing one slip of FDS cleanly while preserving full 4–6 strand FDP repair reduces adhesion failure.',
        ],
        postOpProtocol: 'Dorsal blocking splint (wrist neutral–20° flex, MCPs 50–70° flex, IPs 0° ext); begin supervised early active place-and-hold / Duran-Kleinert protocol within 3–5 days!',
      },
    ],
  },

  'ha-app-dorsal': {
    approachId: 'ha-app-dorsal',
    indications: [
      'Displaced metacarpal shaft & neck fractures requiring ORIF (lag screws / dorsal low-profile plating)',
      'Dorsal proximal/middle phalangeal fractures & extensor tendon reconstruction',
      'Carpometacarpal (4th–5th CMC) fracture-dislocations',
    ],
    positioning: {
      patientPosition: 'Supine with hand pronated flat on radiolucent hand table.',
      tableAndImaging: 'Mini C-arm PA, Oblique, and Lateral views.',
      tourniquet: 'Upper-arm or forearm tourniquet (250 mmHg).',
      drapingNote: 'Prep elbow to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Metacarpal Shafts & Heads', 'Extensor Digitorum Communis Tendons', 'Juncturae Tendinum'],
      incisionGeometry: '4–5 cm longitudinal straight or gently curved dorsal incision placed slightly OFF midline over the intermetacarpal space (keeps skin scar off direct plate/tendon!).',
      superficialDissection: 'Protect dorsal sensory branches of radial/ulnar nerves and dorsal longitudinal veins inside full-thickness flaps.',
      deepDissection: 'Retract extensor tendon cleanly to one side (dividing juncturae tendinum selectively if needed and tagging for repair); incise dorsal periosteum longitudinally and elevate cleanly as a single sleeve so it can be closed BACK OVER the plate to prevent extensor adhesions.',
    },
    internervousAnatomy: {
      superficialPlane: 'Dorsal subcutaneous plane preserving dorsal sensory nerves & longitudinal veins.',
      deepPlane: 'Direct subperiosteal metacarpal exposure between dorsal interossei.',
      anatomicalPearl: 'ALWAYS verify rotational alignment by flexing ALL fingers into the palm (tips MUST point toward scaphoid tubercle with zero scissoring/overlapping!)—even 5° of metacarpal malrotation creates 1.5 cm of fingertip overlap!',
    },
    dangersAndSafeZones: [
      {
        structure: 'Dorsal Sensory Branches (Radial & Ulnar Nerves)',
        location: 'Arborize directly beneath thin dorsal hand skin.',
        protection: 'Gentle blunt longitudinal spreading beneath dermis.',
      },
      {
        structure: 'Extensor Tendon Gliding Plane',
        location: 'Glides directly atop dorsal metacarpal periosteum.',
        protection: 'Use ultra-low-profile 1.5/2.0 mm plates and close periosteum back over the plate cleanly.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends onto CMC joint base.',
      distal: 'Extends to MCP sagittal band (incise strictly along radial/ulnar margin of sagittal band if entering MCP joint).',
    },
    closureProtocol: 'Close dorsal periosteum meticulously over plate, repair juncturae tendinum if divided, close dorsal skin with 5-0 nylon.',
    procedures: [
      {
        procedureId: 'proc-dorsal-metacarpal-orif',
        title: 'Metacarpal Shaft Lag Screw / Low-Profile Dorsal Plate ORIF (Zero Malrotation)',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced/Malrotated/Multiple Metacarpal Shaft Fractures (AO 77.2)',
        implantInventory: [
          '1.5 mm / 2.0 mm Ultra-Low-Profile Titanium Metacarpal Plate (or 2× 2.0 mm lag screws alone for long spiral fractures >2× shaft diameter!)',
          'Small pointed reduction forceps & 1.0 mm K-wires',
        ],
        reductionStrategy: [
          'Restore exact length (preventing extensor lag) and 100% anatomic rotation checked by passive full digital flexion cascade into palm.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Subperiosteal Exposure & Rotational Reduction',
            action: 'Retract extensor tendon gently, preserve periosteal flaps, reduce fracture ends cleanly, and perform passive full flexion cascade check confirming zero digital scissoring.',
            fluoroscopyCheck: 'PA, Oblique, and Lateral confirm anatomic alignment and length.',
          },
          {
            step: 2,
            phase: 'Interfragmentary Lag Screws OR Low-Profile 2.0 mm Plate',
            action: 'For long spiral fractures (>2× bone width), place 2–3 independent 2.0 mm countersunk lag screws perpendicular to fracture line (lowest stiffness risk!). For transverse/comminuted fractures, apply ultra-low-profile 2.0 mm dorsal/dorsolateral plate achieving 6 cortices (3 screws) per side.',
            fluoroscopyCheck: 'Verify exact screw lengths avoiding volar flexor tendon irritation and zero MCP joint penetration.',
          },
          {
            step: 3,
            phase: 'Dynamic Cascade & Periosteal Shield Closure',
            action: 'Re-check full passive flexion cascade (zero overlap of fingernails!) and suture dorsal periosteum smoothly back over hardware before closing skin.',
            fluoroscopyCheck: 'Final PA, Oblique, and Lateral confirm crisp reduction and flush low-profile screws.',
          },
          {
            step: 4,
            phase: 'Intrinsic-Plus Safe Splinting',
            action: 'Immobilize in intrinsic-plus ("Edinburgh safe") position (MCPs 70–80° flexion, IPs 0° full extension) to keep collateral ligaments taut and prevent stiffness.',
            fluoroscopyCheck: 'Confirm pink digits and smooth active/passive tendon glide.',
          },
        ],
        radiographicTargets: [
          { metric: 'Rotational Cascade', target: '0° malrotation (all flexed fingertips aim toward scaphoid)' },
          { metric: 'Metacarpal Shortening', target: '< 2 mm (prevents MCP extensor lag)' },
        ],
        bailoutsAndPitfalls: [
          'Never splint hand fractures with MCPs extended and PIPs flexed—causes permanent MCP extension contracture and PIP flexion contracture!',
        ],
        postOpProtocol: 'Intrinsic-plus splint 5–7 days → immediate supervised active/passive finger ROM to prevent extensor tendon adhesions.',
      },
    ],
  },

  'ha-app-wagner-cmc': {
    approachId: 'ha-app-wagner-cmc',
    indications: [
      'Bennett fracture-dislocation (thumb 1st CMC volar-ulnar avulsion) & Rolando 3-part comminuted thumb base ORIF',
      '1st CMC thumb basal joint arthroplasty (LRTI / trapeziectomy) & ligament reconstruction',
    ],
    positioning: {
      patientPosition: 'Supine with hand resting on ulnar border (thumb facing ceiling) on radiolucent hand table.',
      tableAndImaging: 'Mini C-arm providing true Robert’s AP view (thumb hyperpronated), Bett’s view, and Lateral 1st CMC views.',
      tourniquet: 'Upper-arm tourniquet (250 mmHg).',
      drapingNote: 'Prep elbow to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Radial Border of 1st Metacarpal', 'Glabrous-to-Non-Glabrous Thenar Skin Junction', 'Scaphoid Tubercle & Trapezium', 'APL Tendon'],
      incisionGeometry: '5–6 cm curvilinear "hockey-stick" Wagner incision along the junction of dorsal and palmar (glabrous) skin over the radial border of the 1st metacarpal, curving palmarly across the wrist flexion crease toward the FCR tendon.',
      superficialDissection: 'Protect dorsal sensory branches of Superficial Radial Nerve dorsally and palmar cutaneous branch of median nerve volarly.',
      deepDissection: 'Elevate thenar muscles (Abductor Pollicis Brevis & Opponens Pollicis) extraperiosteally palmarward off the radial border of the 1st metacarpal and trapezium; incise anterior oblique capsule directly to visualize the volar-ulnar Bennett fragment and entire 1st CMC articular surface!',
    },
    internervousAnatomy: {
      superficialPlane: 'Glabrous–non-glabrous skin boundary (cosmetic and minimizes nerve injury).',
      deepPlane: 'Subperiosteal palmar reflection of Thenar Musculature (Recurrent Branch of Median Nerve) off 1st metacarpal radial border.',
      anatomicalPearl: 'The volar-ulnar Bennett fragment stays held tightly in place by the deep anterior oblique (beak) ligament—your reduction maneuver is bringing the displaced SHAFT (pulled proximally/dorsally by APL!) back down onto the stationary volar-ulnar fragment!',
    },
    dangersAndSafeZones: [
      {
        structure: 'Superficial Radial Nerve (Dorsal Digital Branches to Thumb)',
        location: 'Crosses dorsoradial aspect of thumb base directly over APL/EPB.',
        protection: 'Keep skin incision strictly along the glabrous-to-non-glabrous border and retract branches gently dorsally.',
      },
      {
        structure: 'Radial Artery (Snuffbox Floor)',
        location: 'Courses dorsally across scaphotrapezial joint into 1st dorsal web space.',
        protection: 'Stay strictly volar/radial along 1st CMC and trapezium without diving dorsally over the anatomical snuffbox.',
      },
      {
        structure: 'Recurrent Motor Branch of Median Nerve',
        location: 'Enters thenar muscles distally on palmar side.',
        protection: 'Elevate thenar origin strictly subperiosteally off bone en bloc.',
      },
    ],
    extensileExposure: {
      proximal: 'Curves palmarly onto FCR tendon for tendon harvest (LRTI arthroplasty) or STT joint.',
      distal: 'Extends distally along radial border of 1st metacarpal shaft.',
    },
    closureProtocol: 'Repair 1st CMC capsule tightly (critical for stability!), reapproximate thenar fascia to APL edge, layered skin closure.',
    procedures: [
      {
        procedureId: 'proc-wagner-bennett-rolando',
        title: 'Wagner Open Reduction & Internal Fixation of Bennett / Rolando Thumb Base Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Intra-Articular Thumb Metacarpal Base Fracture (Bennett / Rolando T- or Y-Pattern)',
        implantInventory: [
          '2.0 mm Interfragmentary Lag Screws (Bennett with fragment >25% articular surface)',
          '2.0 mm Low-Profile Pre-contoured T- or Y-Shaped 1st Metacarpal Base Locking Plate (Rolando)',
          '1.25 mm provisional K-wires & small pointed reduction clamp',
        ],
        reductionStrategy: [
          'Apply longitudinal thumb traction + palmar abduction + PRONATION + direct dorsal base pressure to neutralize APL pull and dock shaft flush onto stationary volar-ulnar beak fragment.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Direct Visual 1st CMC Articular Reduction',
            action: 'Open anterior oblique capsule cleanly, clear joint hematoma, reduce 1st metacarpal shaft (and dorsal fragment in Rolando) anatomically onto stationary volar-ulnar fragment, and pin with 1.0–1.25 mm K-wires.',
            fluoroscopyCheck: 'Robert’s AP and Bett’s views confirm <1 mm articular step-off and concentric 1st CMC alignment.',
          },
          {
            step: 2,
            phase: 'Interfragmentary Lag Screws (Bennett) OR T-Plate (Rolando)',
            action: 'For Bennett fracture: drive 1–2 parallel 2.0 mm lag screws from dorsoradial base straight into the volar-ulnar fragment. For Rolando 3-part fracture: assemble articular base first, then apply contoured 2.0 mm T-plate bridging articular block to shaft.',
            fluoroscopyCheck: 'Verify extra-articular screw trajectories on Robert’s AP and Lateral views across thumb opposition/abduction.',
          },
          {
            step: 3,
            phase: 'Capsular Repair & Joint Stability Check',
            action: 'Stress thumb base confirming zero dorsal subluxation; repair anterior oblique capsule and reattach thenar muscle origin cleanly.',
            fluoroscopyCheck: 'Final views confirm <1 mm step and concentric trapeziometacarpal joint.',
          },
          {
            step: 4,
            phase: 'Thumb Spica Protection',
            action: 'Immobilize in thumb spica splint keeping 1st web space abducted (prevents adduction contracture!) with IP joint free.',
            fluoroscopyCheck: 'Confirm intact radial/median thumb sensation and capillary refill.',
          },
        ],
        radiographicTargets: [
          { metric: '1st CMC Articular Step-Off', target: '≤ 1 mm (prevents symptomatic basal OA)' },
          { metric: 'Dorsal Subluxation', target: '0 mm (concentric Robert’s view)' },
        ],
        bailoutsAndPitfalls: [
          'Tiny volar-ulnar Bennett fragment (<15–20% of joint) too small for screw: stabilize reduced shaft with 2× 1.25 mm percutaneous K-wires into trapezium + 2nd metacarpal (Wagner/Iselin pinning) for 4–6 weeks.',
        ],
        postOpProtocol: 'Thumb spica splint/cast 2–4 weeks (rigid ORIF) or 5–6 weeks (K-wire); early protected active thumb ROM avoiding forceful pinch until 8 weeks.',
      },
    ],
  },

  'ha-app-midaxial': {
    approachId: 'ha-app-midaxial',
    indications: [
      'Proximal and middle phalanx lateral/unicondylar fracture ORIF (avoids scarring dorsal extensor apparatus!)',
      'PIP collateral ligament / volar plate reconstruction & flexor sheath access without palmar scar',
    ],
    positioning: {
      patientPosition: 'Supine with hand resting flat on hand table; surgical loupes (3.5×) mandatory.',
      tableAndImaging: 'Mini C-arm PA, Oblique, and true Lateral digit views.',
      tourniquet: 'Upper-arm or digital tourniquet (250 mmHg).',
      drapingNote: 'Prep elbow to fingertips.',
    },
    landmarksAndIncision: {
      landmarks: ['Dorsal Apices of PIP & DIP Flexion Creases (Flexed Digit)', 'Cleland’s & Grayson’s Ligaments', 'Lateral Band of Extensor Hood'],
      incisionGeometry: 'Flex finger 90° and mark the exact DORSAL-MOST apices of the PIP and DIP flexion creases; connect these dots straight longitudinally along the true neutral mid-axial line (zero skin length change during flexion/extension = zero scar contracture!).',
      superficialDissection: 'Incise skin cleanly down to Cleland’s ligament (dorsal to neurovascular bundle); sweep the Proper Digital Nerve & Artery PALMARLY safely inside the volar skin flap (staying DORSAL to neurovascular bundle!).',
      deepDissection: 'Reflect transverse retinacular ligament and lateral band gently dorsally (or excise transverse fibers selectively) to bare the entire lateral aspect of the proximal/middle phalanx and PIP collateral ligament while leaving the central dorsal extensor slip completely untouched.',
    },
    internervousAnatomy: {
      superficialPlane: 'True biomechanically neutral mid-axial skin line connecting flexed interphalangeal crease apices.',
      deepPlane: 'Corridor strictly DORSAL to the digital neurovascular bundle (protected palmarly by Grayson’s ligament) and PALMAR to the central extensor apparatus.',
      anatomicalPearl: 'Marking the incision dots with the finger FLEXED guarantees the incision falls on the exact neutral axis—too palmar endangers the neurovascular bundle and creates flexion contracture.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Proper Digital Nerve & Artery',
        location: 'Lies immediately palmar to Cleland’s ligament.',
        protection: 'Always dissect immediately DORSAL to Cleland’s ligament sweeping the neurovascular bundle safely inside the palmar flap.',
      },
      {
        structure: 'Central Slip & Lateral Band of Extensor Hood',
        location: 'Overlies dorsal PIP and lateral phalanx.',
        protection: 'Preserve central slip insertion on dorsal middle phalanx base intact to prevent Boutonnière deformity.',
      },
    ],
    extensileExposure: {
      proximal: 'Extends proximally across web space onto lateral MCP.',
      distal: 'Extends to distal phalanx tuft.',
    },
    closureProtocol: 'Reapproximate transverse retinacular ligament loosely if incised, close neutral mid-axial skin with 5-0 nylon.',
    procedures: [
      {
        procedureId: 'proc-midaxial-phalanx-orif',
        title: 'Mid-Axial Lateral Phalangeal Low-Profile Plate / Unicondylar Lag Screw ORIF',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Proximal/Middle Phalanx Shaft or Unicondylar Fracture (Weiss-Hastings)',
        implantInventory: [
          '1.3 mm / 1.5 mm Ultra-Low-Profile Lateral Phalangeal Plate (avoids dorsal extensor scarring!)',
          '1.3/1.5 mm independent lag screws (for unicondylar or long oblique phalanx fractures)',
        ],
        reductionStrategy: [
          'Anatomically reduce articular condyle or shaft restoring full digital flexion cascade with 0° rotation and zero apex-volar angulation.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Flexed-Crease Mid-Axial Exposure',
            action: 'Incise along neutral flexed-crease line, sweep neurovascular bundle safely palmarly, and reflect lateral band gently dorsally exposing lateral phalangeal cortex cleanly.',
            fluoroscopyCheck: 'Confirm zero disturbance of dorsal central extensor tendon.',
          },
          {
            step: 2,
            phase: 'Anatomic Reduction & Cascade Check',
            action: 'Key fracture anatomically with micro-pointed reduction clamp and flex ALL fingers fully to confirm exact rotational alignment.',
            fluoroscopyCheck: 'PA and true Lateral digit fluoro confirm <1 mm step and zero apex-volar angulation.',
          },
          {
            step: 3,
            phase: 'Lateral Low-Profile 1.3/1.5 mm Plate OR Dual Lag Screws',
            action: 'For unicondylar fracture: insert 2 parallel 1.3/1.5 mm lag screws strictly subchondral (2 screws prevent rotation!). For shaft fracture: seat ultra-low-profile 1.3/1.5 mm plate on the LATERAL surface keeping far-cortex screw tips strictly flush (protects opposite neurovascular bundle!).',
            fluoroscopyCheck: 'Verify full unobstructed passive PIP/MCP flexion-extension and zero intra-articular screws.',
          },
          {
            step: 4,
            phase: 'Early-Motion Verification',
            action: 'Confirm rigid fixation permitting immediate buddy-taped active ROM within days—early motion is the #1 determinant of final finger range of motion!',
            fluoroscopyCheck: 'Final PA, Oblique, and Lateral confirm anatomic reduction and flush screw lengths.',
          },
        ],
        radiographicTargets: [
          { metric: 'Articular Unicondylar Step', target: '0 mm (anatomic congruency)' },
          { metric: 'Rotational Alignment', target: '0° malrotation on active/passive flexion cascade' },
        ],
        bailoutsAndPitfalls: [
          'Dorsal phalangeal plating causes ~2× higher PIP stiffness than lateral mid-axial plating—always favor lateral placement or lag screws alone whenever biomechanically feasible.',
        ],
        postOpProtocol: 'Intrinsic-plus splint 3–5 days → buddy taping & immediate supervised active/passive finger ROM with hand therapist!',
      },
    ],
  },
};
