import type { ApproachOperativeReference } from './types';

/**
 * Orthopaedic Operative Textbook & Implant Placement Reference
 * Hip & Acetabulum (6) + Knee (6) = 12 Approaches
 */
export const OPERATIVE_TEXTBOOK_HIP_KNEE: Record<string, ApproachOperativeReference> = {
  'hp-app-hardinge': {
    approachId: 'hp-app-hardinge',
    indications: [
      'Primary Total Hip Arthroplasty (especially high-dislocation-risk or neuromuscular patients)',
      'Cemented/uncemented bipolar hemiarthroplasty for displaced femoral neck fracture (Garden III–IV)',
      'Select revision THA requiring direct anterior/lateral exposure & open hip synovectomy',
    ],
    positioning: {
      patientPosition: 'Lateral decubitus (or supine with lateral hip bump) with pelvis strictly perpendicular to floor.',
      tableAndImaging: 'Pegboard or padded ASIS/sacral pelvic supports; C-arm optional for fracture hemiarthroplasty.',
      tourniquet: 'Not applicable (hip). Administer 1 g IV tranexamic acid pre-incision.',
      drapingNote: 'Prep iliac crest to distal calf; drape operative leg free in sterile stockinette and impervious pouch for figure-of-4 dislocation.',
    },
    landmarksAndIncision: {
      landmarks: ['ASIS', 'Tip and anterior/posterior borders of Greater Trochanter', 'Lateral femoral shaft axis'],
      incisionGeometry: '12–15 cm longitudinal lateral incision centered over greater trochanter (1/3 proximal, 2/3 distal along femoral shaft).',
      superficialDissection: 'Divide subcutaneous fat to fascia lata; incise iliotibial band longitudinally slightly posterior to TFL belly and place Charnley self-retaining retractor.',
      deepDissection: 'Identify anterior-to-middle third junction of gluteus medius; split anterior 1/3 of gluteus medius and underlying gluteus minimus in continuity with anterior vastus lateralis as a single musculoperiosteal sleeve off anterior trochanter, then perform inverted T-capsulotomy.',
    },
    internervousAnatomy: {
      superficialPlane: 'Longitudinal fascia lata / iliotibial band split (no true superficial internervous plane).',
      deepPlane: 'Transgluteal split within gluteus medius/minimus (superior gluteal nerve) continuous distally into vastus lateralis (femoral nerve).',
      anatomicalPearl: 'Leaving a robust cuff of gluteus medius tendon on the anterior trochanteric ridge—or an osteoperiosteal wafer—dramatically lowers postoperative abductor avulsion and Trendelenburg limp.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Superior Gluteal Nerve (L4–S1)',
        location: 'Courses horizontally deep to gluteus medius 3–5 cm proximal to tip of greater trochanter.',
        protection: 'Limit proximal gluteus medius split strictly to ≤4 cm above trochanter tip and place a stay suture at apex.',
      },
      {
        structure: 'Femoral Neurovascular Bundle',
        location: 'Directly anterior to iliopsoas tendon and anterior acetabular wall.',
        protection: 'Seat anterior Hohmann retractor strictly intra-articularly on anterior bony rim at 1–2 o’clock—never plunge through iliopsoas.',
      },
      {
        structure: 'Transverse Branch of Lateral Femoral Circumflex Artery',
        location: 'Crosses deep to vastus lateralis just distal to vastus ridge.',
        protection: 'Coagulate proactively when extending vastus lateralis sleeve distally.',
      },
    ],
    extensileExposure: {
      proximal: 'Not safely extensile beyond 5 cm proximal to greater trochanter due to superior gluteal nerve trunk.',
      distal: 'Freely extensile distally along posterior vastus lateralis border to lateral femoral condyle.',
    },
    closureProtocol: 'Repair anterior capsule if retained; reattach gluteus medius/minimus & vastus lateralis sleeve securely with heavy #2 non-absorbable transosseous sutures in slight abduction; watertight fascia lata, subcutaneous, and skin closure.',
    procedures: [
      {
        procedureId: 'proc-hardinge-tha',
        title: 'Primary Uncemented / Hybrid Total Hip Arthroplasty (Direct Lateral)',
        category: 'Arthroplasty',
        classificationTarget: 'End-stage Hip Osteoarthritis / AVN / Displaced Femoral Neck Fracture (Garden III–IV)',
        implantInventory: [
          'Hemispherical porous-coated titanium acetabular shell + supplemental 6.5 mm cancellous screws',
          'Highly cross-linked polyethylene (HXLPE) neutral or lipped liner',
          'Tapered wedge uncemented (or polished cemented) femoral stem + 32–36 mm ceramic/CoCr head',
          'Box osteotome, sequential hemispherical reamers, canal broaches, trial necks/heads',
        ],
        reductionStrategy: [
          'Dislocate femoral head anteriorly via flexion, external rotation, and adduction into anterior sterile pouch.',
          'Execute templated femoral neck osteotomy (10–15 mm proximal to lesser trochanter) and excise labrum/pulvinar down to true acetabular floor (cotyloid fossa).',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Acetabular Reaming',
            action: 'Medialize initial small reamer strictly to true floor (cotyloid fossa), then sequentially upsize in 1–2 mm increments at 40° inclination and 15° anteversion until bleeding subchondral rim is exposed.',
            fluoroscopyCheck: 'Confirm transverse acetabular ligament (TAL) alignment and intact anterior/posterior walls without medial breach.',
          },
          {
            step: 2,
            phase: 'Acetabular Cup Impaction',
            action: 'Impact 1–2 mm press-fit porous shell along target vector (40° abduction, 15° anteversion). Verify apical seating and place 1–2 posterosuperior screws if osteoporotic; lock HXLPE liner flush.',
            fluoroscopyCheck: 'Keep screws strictly within Wasielewski posterosuperior safe quadrant.',
          },
          {
            step: 3,
            phase: 'Femoral Canal Entry & Broaching',
            action: 'Deliver proximal femur in figure-of-4 external rotation/adduction; lateralize entry into piriformis fossa/trochanteric shoulder with box osteotome to prevent varus potting; broach sequentially at 10–15° anteversion.',
            fluoroscopyCheck: 'Confirm axial & rotational stability of final broach with intact medial calcar.',
          },
          {
            step: 4,
            phase: 'Trial Reduction & Stability Check',
            action: 'Assemble trial neck/head, reduce hip, verify limb length equality, global offset, and full impingement-free ROM (full extension + ER, 90° flexion + 45° IR).',
            fluoroscopyCheck: 'Verify 1–2 mm shuck test and 25–45° combined anteversion.',
          },
          {
            step: 5,
            phase: 'Definitive Stem & Head Seating',
            action: 'Impact definitive stem to templated depth, clean/dry Morse taper completely, seat ceramic/CoCr head firmly, reduce hip, and verify smooth concentric motion.',
            fluoroscopyCheck: 'Post-op AP pelvis confirms Lewinnek safe-zone cup orientation, neutral stem alignment, and ≤3 mm limb length discrepancy.',
          },
        ],
        radiographicTargets: [
          { metric: 'Acetabular Inclination', target: '40° ± 10° (Lewinnek safe zone)' },
          { metric: 'Acetabular Anteversion', target: '15° ± 10° (combined 25–45°)' },
          { metric: 'Stem Coronal Alignment', target: 'Neutral (±3°)' },
          { metric: 'Leg Length Discrepancy', target: '< 5 mm vs contralateral hip' },
        ],
        bailoutsAndPitfalls: [
          'Avoid excessive cup anteversion (>25°), which risks anterior instability in extension + ER.',
          'Calcar crack during broaching: halt immediately, apply 1–2 cerclage cables around lesser trochanter before final stem seating.',
        ],
        postOpProtocol: 'WBAT POD 0 with walker; avoid active resisted hip abduction for 6 weeks to protect transgluteal repair; DVT prophylaxis 28–35 days.',
      },
      {
        procedureId: 'proc-hardinge-bipolar',
        title: 'Cemented Bipolar Hemiarthroplasty for Displaced Femoral Neck Fracture',
        category: 'Arthroplasty',
        classificationTarget: 'Displaced Intracapsular Femoral Neck Fracture (Garden III–IV) in Elderly Patients',
        implantInventory: [
          'Polished tapered or collared cemented femoral stem + distal cement restrictor',
          'Vacuum-mixed antibiotic-loaded PMMA bone cement + pressurizer gun',
          'Modular bipolar head (42–54 mm) matched to calipered native femoral head',
        ],
        reductionStrategy: [
          'Extract fractured head with corkscrew extractor, measure diameter in two orthogonal planes, preserve native acetabular cartilage and labrum.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Neck Recut & Broaching',
            action: 'Recut femoral neck cleanly at templated height above lesser trochanter; broach canal to establish uniform ≥2 mm circumferential cement mantle.',
            fluoroscopyCheck: 'Confirm neutral coronal axis and 10–15° anteversion against flexed tibia.',
          },
          {
            step: 2,
            phase: 'Cement Plug & Pulsatile Lavage',
            action: 'Place distal restrictor 1.5–2 cm below planned stem tip; perform pulsatile lavage, pack with epinephrine sponge, and alert anesthesia prior to pressurization (BCIS surveillance).',
            fluoroscopyCheck: 'Verify dry clean medullary canal and stable blood pressure.',
          },
          {
            step: 3,
            phase: 'Retrograde Cementing & Stem Insertion',
            action: 'Inject doughy PMMA retrograde, pressurize proximal seal, and advance stem steadily down central canal holding exact version until fully cured.',
            fluoroscopyCheck: 'Verify Barrack Grade A/B uniform cement mantle with zero varus tilt.',
          },
          {
            step: 4,
            phase: 'Bipolar Trialing & Definitive Reduction',
            action: 'Verify gentle suction fit of trial bipolar head without equatorial binding, seat definitive bipolar head onto dry taper, and reduce concentrically.',
            fluoroscopyCheck: 'Confirm concentric articulation, symmetric leg length, and zero posterior/anterior dislocation across ROM.',
          },
        ],
        radiographicTargets: [
          { metric: 'Cement Mantle', target: 'Barrack Grade A or B (≥2 mm circumferential)' },
          { metric: 'Head Sizing Match', target: 'Within ±1 mm of native femoral head' },
        ],
        bailoutsAndPitfalls: [
          'BCIS hypotension during cementing: pre-hydrate, ventilate 100% FiO2, use medullary suction catheter.',
        ],
        postOpProtocol: 'Immediate WBAT POD 1; no posterior dislocation precautions required.',
      },
    ],
  },

  'hp-app-posterior': {
    approachId: 'hp-app-posterior',
    indications: [
      'Primary & Revision Total Hip Arthroplasty (workhorse extensile hip exposure)',
      'Posterior wall, posterior column, and transverse + posterior wall acetabular fracture ORIF (Kocher-Langenbeck)',
      'Pipkin I–IV femoral head fractures & periprosthetic Vancouver B2/B3 femur fractures',
    ],
    positioning: {
      patientPosition: 'Strict lateral decubitus (or prone for select Kocher-Langenbeck acetabular cases) with pelvis rigidly stabilized.',
      tableAndImaging: 'Radiolucent table for Kocher-Langenbeck enabling AP pelvis, Iliac Oblique, and Obturator Oblique Judet views.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep flank/iliac crest to ankle; maintain knee flexed ≥60° during deep posterior dissection to eliminate sciatic nerve tension.',
    },
    landmarksAndIncision: {
      landmarks: ['PSIS', 'Tip and posterior border of Greater Trochanter', 'Lateral femoral shaft'],
      incisionGeometry: '12–16 cm curvilinear incision centered over posterior 1/3 of greater trochanter curving superomedially toward PSIS and distally down femoral shaft.',
      superficialDissection: 'Incise fascia lata distally and extend proximally splitting gluteus maximus bluntly along its fiber direction, coagulating crossing gluteal vessels.',
      deepDissection: 'Internally rotate hip to tension short external rotators; tag and detach piriformis, obturator internus, and gemelli flush off greater trochanter (protecting quadratus femoris and MFCA in trauma); fold rotators medially over sciatic nerve and incise posterior capsule.',
    },
    internervousAnatomy: {
      superficialPlane: 'Intramuscular split of gluteus maximus (inferior gluteal nerve) continuous with fascia lata.',
      deepPlane: 'Tendinous detachment of short external rotators (nerve to piriformis / obturator internus) draped medially as a biological cushion over sciatic nerve.',
      anatomicalPearl: 'Retracting the tagged piriformis and conjoined tendon medially creates an automatic living shield protecting the sciatic nerve during acetabular retraction.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Sciatic Nerve (L4–S3)',
        location: 'Exits greater sciatic notch inferior to piriformis and courses posterior to obturator internus, gemelli, and quadratus femoris.',
        protection: 'Keep hip extended and knee flexed ≥60°; palpate directly and shield with reflected short external rotators.',
      },
      {
        structure: 'Medial Femoral Circumflex Artery (MFCA — Deep Branch)',
        location: 'Ascends along superior border of quadratus femoris and anterior to obturator externus.',
        protection: 'In hip-preserving Kocher-Langenbeck fracture surgery, keep quadratus femoris and obturator externus completely intact.',
      },
      {
        structure: 'Superior Gluteal Neurovascular Bundle',
        location: 'Exits apex of greater sciatic notch immediately superior to piriformis.',
        protection: 'Never clamp blindly or lever aggressively against superior margin of greater sciatic notch.',
      },
    ],
    extensileExposure: {
      proximal: 'Ganz trochanteric flip osteotomy provides 360° surgical hip dislocation while keeping MFCA blood supply intact.',
      distal: 'Release gluteus maximus sling (leaving 1 cm cuff) and elevate vastus lateralis anteriorly off linea aspera down entire femoral shaft.',
    },
    closureProtocol: 'Transosseous drill-hole repair of posterior capsule, piriformis, and conjoined tendon back to posterior greater trochanter (cuts THA dislocation rate >50%); tight fascia lata, subcutaneous, and skin closure.',
    procedures: [
      {
        procedureId: 'proc-kl-post-wall',
        title: 'Kocher-Langenbeck ORIF of Posterior Wall / Column Acetabular Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Letournel Posterior Wall, Posterior Column, or Transverse + Posterior Wall Acetabular Fracture',
        implantInventory: [
          '3.5 mm contoured pelvic reconstruction plate (8–12 hole) + spring hook plates for comminuted rim',
          '3.5 mm cortical lag screws & 2.7 mm subchondral raft screws for marginal impaction',
          'Cancellous autograft/allograft, Jungbluth clamp, Matta forceps, ball-spike pusher',
        ],
        reductionStrategy: [
          'Apply gentle longitudinal traction to inspect joint and retrieve intra-articular osteochondral loose fragments.',
          'Disimpact depressed marginal impaction flush against intact femoral head template, pack void with graft, then reduce posterior wall anatomically.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Marginal Impaction Elevation & Lag Fixation',
            action: 'Elevate depressed osteochondral fragments flush to femoral head, pack cancellous graft behind them, reduce posterior wall with ball-spike pusher, and secure with 1–2 interfragmentary 3.5 mm lag screws aimed away from joint.',
            fluoroscopyCheck: 'Iliac Oblique and Obturator Oblique Judet views confirm ≤1 mm articular step-off.',
          },
          {
            step: 2,
            phase: 'Spring Plate Buttress (If Marginal Comminution)',
            action: 'Contour 1/3 tubular spring plate with gently bent peripheral hooks gripping marginal rim extra-articularly beneath planned main recon plate.',
            fluoroscopyCheck: 'Confirm hook tips clear labrum/joint cleanly during dynamic hip ROM.',
          },
          {
            step: 3,
            phase: 'Posterior Column Reconstruction Plate',
            action: 'Contour 3.5 mm pelvic recon plate spanning from ischial tuberosity along retroacetabular surface to supra-acetabular ilium.',
            fluoroscopyCheck: 'Verify flush bone contact along posterior column on Iliac Oblique view.',
          },
          {
            step: 4,
            phase: 'Extra-Articular Screw Fixation',
            action: 'Place 2–3 screws into ischial tuberosity distally and 2–3 into supra-acetabular ilium proximally; keep central retroacetabular screws short or angled sharply posteromedially away from joint.',
            fluoroscopyCheck: 'AP, Iliac Oblique, Obturator Oblique, and tangential skyline views + full ROM crepitus check verify 100% extra-articular screws.',
          },
        ],
        radiographicTargets: [
          { metric: 'Articular Step / Gap (Matta)', target: 'Anatomic ≤ 1 mm (satisfactory ≤ 2 mm)' },
          { metric: 'Screw Joint Clearance', target: 'Zero intra-articular protrusion on all 3 Judet views' },
        ],
        bailoutsAndPitfalls: [
          'Always verify tangential skyline fluoro before closure—central posterior wall screws easily breach the joint unseen on standard AP.',
        ],
        postOpProtocol: 'TTWB 8–12 weeks; immediate active-assisted hip ROM; heterotopic ossification prophylaxis (indomethacin or 700 cGy XRT in high-risk cases) + DVT prophylaxis.',
      },
      {
        procedureId: 'proc-post-tha',
        title: 'Posterior Approach Total Hip Arthroplasty with Transosseous Repair',
        category: 'Arthroplasty',
        classificationTarget: 'Primary Hip OA / AVN / Revision THA',
        implantInventory: [
          'Porous hemispherical acetabular cup + HXLPE liner',
          'Tapered uncemented or cemented femoral stem + 32–36 mm ceramic head',
          '#2 braided non-absorbable transosseous repair sutures',
        ],
        reductionStrategy: [
          'Dislocate posteriorly via flexion, adduction, and internal rotation; perform templated neck osteotomy.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Acetabular Reaming & Impaction',
            action: 'Ream to true floor, impact porous cup at 40° inclination and 18–20° anteversion (guards against posterior dislocation), seat HXLPE liner.',
            fluoroscopyCheck: 'Verify TAL alignment and flush press-fit rim contact.',
          },
          {
            step: 2,
            phase: 'Femoral Broaching & Version Control',
            action: 'Internally rotate flexed femur 90°; enter lateral trochanteric shoulder and broach at 15° anteversion relative to posterior condylar axis.',
            fluoroscopyCheck: 'Confirm axial/rotational stability and intact calcar.',
          },
          {
            step: 3,
            phase: 'Trial Stability & Sleep-Position Test',
            action: 'Test posterior stability at 90° flexion + 45° internal rotation + slight adduction and anterior stability in full extension + ER; excise any impinging osteophytes.',
            fluoroscopyCheck: 'Verify 30–45° combined anteversion and symmetric limb length.',
          },
          {
            step: 4,
            phase: 'Definitive Implants & Transosseous Posterior Repair',
            action: 'Seat definitive stem and head, reduce hip, drill two 2.0 mm tunnels in posterior greater trochanter, and repair posterior capsule + piriformis + conjoined tendon tightly.',
            fluoroscopyCheck: 'Post-op AP pelvis confirms concentric reduction, symmetric leg length, and safe-zone cup angles.',
          },
        ],
        radiographicTargets: [
          { metric: 'Acetabular Inclination / Anteversion', target: '40° ± 5° / 18–22°' },
          { metric: 'Combined Anteversion', target: '30–45°' },
        ],
        bailoutsAndPitfalls: [
          'Never under-antevert the cup via posterior approach; always perform transosseous capsule/rotator repair.',
        ],
        postOpProtocol: 'WBAT POD 0; avoid combined flexion >90° + adduction + internal rotation for 6 weeks.',
      },
    ],
  },

  'hp-app-anterior': {
    approachId: 'hp-app-anterior',
    indications: [
      'Direct Anterior Approach (DAA) Total Hip Arthroplasty (muscle-sparing)',
      'Pediatric DDH open reduction & pelvic osteotomies (Salter, Pemberton, Ganz PAO)',
      'Young femoral neck fracture open reduction & Pipkin I/II femoral head ORIF',
    ],
    positioning: {
      patientPosition: 'Supine on specialized traction table (Hana) or radiolucent flat table with break at greater trochanter.',
      tableAndImaging: 'Contralateral C-arm providing live true AP pelvis and cross-table lateral imaging.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep umbilicus/iliac crest to knee; drape both legs free on standard table for direct leg-length comparison.',
    },
    landmarksAndIncision: {
      landmarks: ['ASIS', 'Sartorius lateral border', 'TFL muscle belly', 'Fibular head target vector'],
      incisionGeometry: '8–10 cm oblique incision starting 2 cm distal & 2 cm lateral to ASIS aimed distally toward fibular head.',
      superficialDissection: 'Incise fascia directly over TFL belly (staying 1–2 cm lateral to sartorius–TFL fatty seam to protect LFCN inside medial sheath) and sweep TFL laterally.',
      deepDissection: 'Isolate and ligate ascending branches of lateral femoral circumflex artery (LFCA); retract rectus femoris medially and gluteus medius laterally to expose pericapsular fat and anterior hip capsule.',
    },
    internervousAnatomy: {
      superficialPlane: 'TRUE internervous plane: Sartorius (Femoral Nerve) medially vs Tensor Fasciae Latae (Superior Gluteal Nerve) laterally.',
      deepPlane: 'TRUE internervous plane: Rectus Femoris (Femoral Nerve) medially vs Gluteus Medius (Superior Gluteal Nerve) laterally.',
      anatomicalPearl: 'Entering through the TFL fascial envelope 1–2 cm lateral to the sartorius seam reliably protects the LFCN.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Lateral Femoral Cutaneous Nerve (LFCN)',
        location: 'Emerges 1–2 cm medial to ASIS and branches across sartorius–TFL interval.',
        protection: 'Stay strictly within the lateral TFL fascial sheath.',
      },
      {
        structure: 'Ascending Branches of LFCA',
        location: 'Cross transversely between rectus femoris and gluteus medius.',
        protection: 'Ligate/cautery cleanly before deep retraction.',
      },
      {
        structure: 'Femoral Nerve & Vessels',
        location: 'Immediately medial to iliopsoas tendon.',
        protection: 'Keep medial retractor resting directly on anterior acetabular bony wall deep to iliopsoas.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend along iliac crest elevating TFL/gluteus medius off outer ilium (full Smith-Petersen).',
      distal: 'Extend distally between rectus femoris and vastus lateralis.',
    },
    closureProtocol: 'Repair anterior capsule if preserved; close TFL fascia carefully without entrapping medial LFCN; close subcutaneous tissue and skin.',
    procedures: [
      {
        procedureId: 'proc-daa-tha',
        title: 'Direct Anterior Approach (DAA) Fluoroscopy-Guided Total Hip Arthroplasty',
        category: 'Arthroplasty',
        classificationTarget: 'Primary Hip OA / AVN — Muscle-Sparing Rapid Recovery',
        implantInventory: [
          'Hemispherical porous acetabular shell + HXLPE liner',
          'Double-offset broaches + tapered wedge uncemented femoral stem + 32–36 mm ceramic head',
          'Specialized DAA Mueller/Pubic retractors & femoral elevation hook',
        ],
        reductionStrategy: [
          'Perform anterior capsulotomy and in-situ double "napkin-ring" neck osteotomy to extract head cleanly without trochanteric levering.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Fluoroscopy-Guided Acetabular Reaming',
            action: 'Excise labrum and ream medially to true floor (Kohler teardrop) then sequentially to rim bleed under live AP fluoro.',
            fluoroscopyCheck: 'Ensure symmetric obturator foramina on C-arm to avoid pelvic tilt distortion.',
          },
          {
            step: 2,
            phase: 'Cup Impaction (40° / 15°)',
            action: 'Impact press-fit porous shell targeting 40° inclination & 15° anteversion; lock HXLPE liner.',
            fluoroscopyCheck: 'AP fluoro confirms exact inclination ellipse and flush dome contact.',
          },
          {
            step: 3,
            phase: 'Femoral Elevation & Superior Capsular Release',
            action: 'Extend hip 30–40°, externally rotate 90°, adduct, and sequentially release superior capsule/conjoined tendon (preserving obturator externus) while elevating femur with hook.',
            fluoroscopyCheck: 'Confirm greater trochanter clears posterior acetabular wall freely without excessive torque.',
          },
          {
            step: 4,
            phase: 'Offset Broaching & Live Leg-Length Overlay',
            action: 'Canal-find along lateral trochanteric shoulder avoiding posterior cortical perforation; broach sequentially with double-offset handle.',
            fluoroscopyCheck: 'Overlay AP fluoro against contralateral hip to confirm limb length (±2 mm) and global offset.',
          },
          {
            step: 5,
            phase: 'Definitive Stem & Head Seating',
            action: 'Impact definitive stem and ceramic head, reduce hip, verify full extension + ER anterior stability.',
            fluoroscopyCheck: 'Final AP confirms neutral stem fill, concentric reduction, and intact greater trochanter.',
          },
        ],
        radiographicTargets: [
          { metric: 'Acetabular Inclination / Anteversion', target: '38–42° / 12–18°' },
          { metric: 'Leg Length & Offset', target: 'Within ±2–3 mm of contralateral hip' },
        ],
        bailoutsAndPitfalls: [
          'Greater trochanteric fracture: release superior capsule BEFORE broaching rather than levering aggressively.',
        ],
        postOpProtocol: 'Immediate WBAT 3–4 hrs post-op; no hip dislocation precautions required.',
      },
      {
        procedureId: 'proc-daa-fnf-orif',
        title: 'Direct Anterior Open Reduction & Internal Fixation of Young Femoral Neck Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced Femoral Neck Fracture (Pauwels II–III / Garden III–IV) in Young Adults (<60 yrs)',
        implantInventory: [
          '3× 7.3 mm cannulated partially-threaded screws (inverted triangle) OR DHS / FNS + derotation screw',
          'Optional 3.5 mm medial calcar antiglide buttress plate (Pauwels III)',
          '2.0 mm joystick K-wires & Weber pointed clamp',
        ],
        reductionStrategy: [
          'Perform anterior capsulotomy to decompress intracapsular hemarthrosis and directly reduce medial calcar & anterior cortex (zero varus, zero posterior sag).',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Direct Visual Anatomic Reduction',
            action: 'Decompress hematoma, manipulate head/neck with 2.0 mm joystick K-wires to crisp anterior & calcar cortical apposition, and pin provisionally.',
            fluoroscopyCheck: 'Confirm Garden Alignment Index 160° AP / 180° lateral.',
          },
          {
            step: 2,
            phase: 'Percutaneous Lateral Inverted-Triangle Guidewires',
            action: 'Via mini lateral stab at/above lesser trochanter, advance 3 parallel guidewires: inferior hugging medial calcar, posterosuperior hugging posterior cortex, anterosuperior supporting anterior neck.',
            fluoroscopyCheck: 'AP & true lateral fluoro confirm tips 5 mm from subchondral bone without joint breach.',
          },
          {
            step: 3,
            phase: 'Screw / FNS Insertion & Compression',
            action: 'Insert 3× 7.3 mm screws (or FNS/DHS + derotation screw for Pauwels III) ensuring all threads cross fracture line for compression.',
            fluoroscopyCheck: 'Verify crisp compression and zero joint breach on dynamic IR/ER fluoro.',
          },
          {
            step: 4,
            phase: 'Medial Buttress Plate (High-Shear Pauwels III)',
            action: 'For vertical shear (>50°), contour a 3.5 mm 1/3 tubular antiglide plate onto anteromedial neck apex through anterior window.',
            fluoroscopyCheck: 'Confirm zero acetabular labral impingement in 90° flexion.',
          },
        ],
        radiographicTargets: [
          { metric: 'Garden Alignment Index', target: '160° AP / 180° Lateral (zero varus)' },
          { metric: 'Lateral Entry Level', target: 'At or proximal to lesser trochanter' },
        ],
        bailoutsAndPitfalls: [
          'Never accept varus reduction in young patients—causes >40% nonunion/AVN.',
        ],
        postOpProtocol: 'TTWB 6–8 weeks progressing to WBAT by 12 weeks; serial X-rays through 2 years for AVN surveillance.',
      },
    ],
  },

  'hp-app-watson-jones': {
    approachId: 'hp-app-watson-jones',
    indications: [
      'Abductor-sparing Anterolateral Total Hip Arthroplasty (ABMS / Röttinger)',
      'Femoral neck open reduction & hemiarthroplasty preserving intact gluteus medius',
      'Anterior femoral neck / trochanteric biopsy and curettage',
    ],
    positioning: {
      patientPosition: 'Supine with small ipsilateral buttock bolster (or lateral decubitus for Röttinger ABMS).',
      tableAndImaging: 'Radiolucent table for C-arm AP & cross-table lateral imaging.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep iliac crest to calf; drape operative leg free for figure-of-4 hyperextension/ER drop.',
    },
    landmarksAndIncision: {
      landmarks: ['ASIS', 'Anterior Greater Trochanter', 'Posterior margin of TFL'],
      incisionGeometry: '10–14 cm gently curved anterolateral incision from 2.5 cm posterior-distal to ASIS over anterior greater trochanter along proximal lateral femur.',
      superficialDissection: 'Incise fascia lata longitudinally along posterior edge of TFL belly.',
      deepDissection: 'Enter fatty intermuscular seam between TFL anteriorly and Gluteus Medius posteriorly (best found proximally near iliac tubercle); retract gluteus medius posteriorly and TFL anteriorly, sweeping gluteus minimus superiorly to expose anterior capsule.',
    },
    internervousAnatomy: {
      superficialPlane: 'Intermuscular (NOT true internervous): TFL and Gluteus Medius share the Superior Gluteal Nerve.',
      deepPlane: 'Direct anterior hip capsulotomy beneath gluteus minimus with 100% preservation of abductor tendons.',
      anatomicalPearl: 'Identify the TFL–Gluteus Medius plane proximally near the iliac crest where the two muscle bellies naturally diverge.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Superior Gluteal Nerve Branch to TFL',
        location: 'Crosses horizontally from gluteus medius into posterior TFL 4–5 cm proximal to greater trochanter.',
        protection: 'Limit proximal dissection to ≤4 cm above greater trochanter tip.',
      },
      {
        structure: 'Femoral Nerve & Artery',
        location: 'Directly medial to anterior acetabular wall and iliopsoas.',
        protection: 'Seat anterior Hohmann strictly on bone at 1–2 o’clock.',
      },
    ],
    extensileExposure: {
      proximal: 'Limited proximally by superior gluteal nerve trunk to TFL.',
      distal: 'Extensile distally elevating vastus lateralis anteriorly.',
    },
    closureProtocol: 'Reapproximate anterior capsule; suture fascia lata cleanly (TFL & gluteus medius fall together naturally); close subcutaneous tissue and skin.',
    procedures: [
      {
        procedureId: 'proc-wj-abms-tha',
        title: 'Abductor-Sparing Anterolateral (ABMS) Total Hip Arthroplasty',
        category: 'Arthroplasty',
        classificationTarget: 'Primary Hip OA / Femoral Neck Fracture with Preserved Abductors',
        implantInventory: [
          'Hemispherical uncemented acetabular cup + HXLPE liner',
          'Curved/tapered uncemented femoral stem + offset broaches + 32–36 mm ceramic head',
        ],
        reductionStrategy: [
          'Incise anterior capsule, dislocate anteriorly with external rotation/adduction, perform templated neck cut protecting gluteus medius posteriorly.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Acetabular Reaming & Impaction',
            action: 'Retract proximal femur posteriorly, ream acetabulum sequentially at 40° inclination / 15° anteversion, impact press-fit cup, and lock HXLPE liner.',
            fluoroscopyCheck: 'Confirm flush dome contact and safe-zone orientation.',
          },
          {
            step: 2,
            phase: 'Femoral Exposure & Offset Broaching',
            action: 'Drop leg into hyperextension, adduction, and 90° ER; selectively release posterosuperior capsule to elevate calcar safely past intact gluteus medius; broach sequentially with offset handle.',
            fluoroscopyCheck: 'Verify neutral canal alignment and intact trochanter.',
          },
          {
            step: 3,
            phase: 'Trialing & Stability Verification',
            action: 'Check limb length, global offset, anterior stability (extension + ER), and posterior stability (flexion + IR).',
            fluoroscopyCheck: 'Confirm balanced tension and zero bony impingement.',
          },
          {
            step: 4,
            phase: 'Definitive Stem & Head Seating',
            action: 'Impact definitive stem and ceramic head; reduce concentrically and verify abductor tendon integrity.',
            fluoroscopyCheck: 'Final AP confirms safe-zone cup angles, neutral stem, and equal leg length.',
          },
        ],
        radiographicTargets: [
          { metric: 'Cup Inclination / Anteversion', target: '40° ± 8° / 12–18°' },
          { metric: 'Abductor Integrity', target: '100% intact gluteus medius insertion' },
        ],
        bailoutsAndPitfalls: [
          'If femoral exposure is tight, release posterosuperior capsule cleanly or convert to modified Hardinge rather than tearing gluteus medius.',
        ],
        postOpProtocol: 'Immediate WBAT POD 0 with zero abductor restrictions.',
      },
    ],
  },

  'hp-app-lateral-subvastus': {
    approachId: 'hp-app-lateral-subvastus',
    indications: [
      'Dynamic Hip Screw (DHS) for stable intertrochanteric fractures (AO 31A1–A2.1)',
      'Cephalomedullary Nail (PFNA / TFNA / Gamma) entry & mini-open subtrochanteric clamp reduction',
      '95° Angled Blade Plate / Proximal Femoral Locking Plate & Vancouver B1/C periprosthetic ORIF',
    ],
    positioning: {
      patientPosition: 'Supine on radiolucent fracture traction table with padded perineal post; ipsilateral arm draped across chest.',
      tableAndImaging: 'Contralateral C-arm between legs giving unobstructed true AP and 20° elevated cross-table lateral views.',
      tourniquet: 'Not applicable.',
      drapingNote: 'Prep iliac crest to knee; apply sterile isolation shower-curtain drape over lateral thigh.',
    },
    landmarksAndIncision: {
      landmarks: ['Tip of Greater Trochanter', 'Vastus Ridge', 'Lateral femoral diaphysis axis'],
      incisionGeometry: '8–15 cm straight lateral incision from vastus ridge distally along mid-lateral shaft (plus 4 cm incision proximal to trochanter tip for nail entry).',
      superficialDissection: 'Incise fascia lata / iliotibial band cleanly in line with its longitudinal fibers.',
      deepDissection: 'Sweep posterior border of vastus lateralis anteriorly off lateral intermuscular septum (subvastus L-release leaving 1 cm cuff at vastus ridge) to bare lateral femur while preserving muscle innervation.',
    },
    internervousAnatomy: {
      superficialPlane: 'Longitudinal fascia lata split.',
      deepPlane: 'Subvastus elevation off lateral intermuscular septum (Vastus Lateralis — Femoral Nerve anteriorly vs Biceps Femoris — Sciatic Nerve posteriorly).',
      anatomicalPearl: 'Subvastus elevation causes far less bleeding and quadriceps fibrosis than splitting the thick anterior muscle belly.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Perforating Branches of Profunda Femoris Artery',
        location: 'Pierce lateral intermuscular septum every 4–5 cm near linea aspera.',
        protection: 'Identify and ligate/coagulate proactively before they retract medially.',
      },
      {
        structure: 'Femoral & Profunda Femoris Vessels',
        location: 'Immediately medial/anteromedial to proximal femoral shaft.',
        protection: 'Use drill stops and never plunge drill bits past medial femoral cortex.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally over trochanter into Hardinge/Watson-Jones corridor.',
      distal: 'Freely extensile all the way to lateral femoral condyle.',
    },
    closureProtocol: 'Reapproximate vastus lateralis fascia loosely; close iliotibial band tightly; close subcutaneous tissue and skin.',
    procedures: [
      {
        procedureId: 'proc-cmn-intertroch',
        title: 'Cephalomedullary Nail (PFNA / TFNA) for Unstable Intertrochanteric / Subtrochanteric Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Unstable Intertrochanteric (AO 31A2.2–A3), Reverse Obliquity, or Subtrochanteric Fracture',
        implantInventory: [
          'Short (170–235 mm) or Long Cephalomedullary Nail (125–130°)',
          'Helical blade or lag screw (85–115 mm) + anti-rotation set screw + 5.0 mm distal locking screws',
          'Collinear reduction clamp, ball-spike pusher, or cerclage cable (for subtrochanteric reduction)',
        ],
        reductionStrategy: [
          'Traction + slight internal rotation + adduction restoring ≥130° neck-shaft angle and anteromedial cortical support.',
          'If subtrochanteric flexion/abduction persists, use mini lateral subvastus window for clamp/cerclage reduction BEFORE reaming.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Medial-Tip Trochanteric Entry',
            action: 'Advance entry guidewire strictly on the MEDIAL edge of the greater trochanter tip on AP view and collinear with medullary canal on true lateral view.',
            fluoroscopyCheck: 'Confirm exact AP & lateral entry before reaming—lateral entry induces varus malreduction!',
          },
          {
            step: 2,
            phase: 'Proximal Opening & Hand-Seated Nail',
            action: 'Open trochanter while resisting lateralization ("wedge effect"), then advance nail by hand to align blade/screw center-center in femoral head.',
            fluoroscopyCheck: 'Verify maintained neck-shaft reduction with zero medial gap distraction.',
          },
          {
            step: 3,
            phase: 'Head-Neck Guidewire & TAD < 25 mm',
            action: 'Advance cephalic guidewire via jig strictly center-center (or slightly inferior-center) to 5–10 mm from subchondral bone.',
            fluoroscopyCheck: 'Measure combined AP + Lateral Tip-Apex Distance (TAD) — MUST be < 25 mm (ideal 15–20 mm).',
          },
          {
            step: 4,
            phase: 'Helical Blade / Lag Screw & Controlled Compression',
            action: 'Step-ream, insert measured blade/screw to target TAD, ease traction slightly for fracture compression, and lock proximal set screw.',
            fluoroscopyCheck: 'Confirm TAD < 25 mm and Cleveland Zone 5 or 8 containment.',
          },
          {
            step: 5,
            phase: 'Distal Interlocking',
            action: 'Insert distal locking screw(s) via jig (short nail) or freehand perfect-circle technique (long nail) in static mode.',
            fluoroscopyCheck: 'Verify bicortical purchase and symmetric limb rotation.',
          },
        ],
        radiographicTargets: [
          { metric: 'Tip-Apex Distance (TAD)', target: '< 25 mm (Baumgaertner standard)' },
          { metric: 'Neck-Shaft Angle', target: '130–135° neutral/slight valgus (zero varus)' },
          { metric: 'Anteromedial Cortical Support', target: 'Anatomic or positive support (Chang criteria)' },
        ],
        bailoutsAndPitfalls: [
          'Wedge-effect varus during reaming: hold fracture with percutaneous bone hook or pointed clamp during proximal opening.',
        ],
        postOpProtocol: 'Immediate WBAT POD 1 for well-reduced intertrochanteric patterns; initiate osteoporosis management.',
      },
      {
        procedureId: 'proc-dhs-intertroch',
        title: 'Dynamic Hip Screw (DHS) for Stable Intertrochanteric Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Stable 2-Part Intertrochanteric Fracture (AO 31A1) with Intact Lateral Wall (>20.5 mm)',
        implantInventory: [
          '135° 4-hole DHS side plate + 12.5 mm lag screw + 4× 4.5 mm cortical shaft screws',
          'Optional 6.5 mm superior anti-rotation screw',
        ],
        reductionStrategy: [
          'Achieve closed anatomic reduction on traction table and confirm intact lateral wall >20.5 mm (if fractured, convert to CMN).',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: '135° Guidewire Placement',
            action: 'Expose proximal lateral cortex subvastus, seat 135° guide ~2 cm distal to vastus ridge, drive threaded wire center-center into subchondral femoral head.',
            fluoroscopyCheck: 'AP and lateral fluoro confirm TAD < 25 mm.',
          },
          {
            step: 2,
            phase: 'Triple Reaming',
            action: 'Measure wire minus 5–10 mm and triple-ream slowly under intermittent fluoro ensuring wire does not advance into pelvis.',
            fluoroscopyCheck: 'Verify wire stays anchored strictly inside femoral head.',
          },
          {
            step: 3,
            phase: 'Lag Screw & Side Plate Seating',
            action: 'Insert lag screw to exact depth with T-handle parallel to shaft; slide 135° side plate over barrel flush onto lateral cortex and release traction.',
            fluoroscopyCheck: 'Confirm full barrel engagement and flush plate-to-bone contact.',
          },
          {
            step: 4,
            phase: 'Shaft Screws & Gentle Compression',
            action: 'Fix side plate with 4× 4.5 mm bicortical screws and tighten compression screw gently in dense bone.',
            fluoroscopyCheck: 'Final AP/lateral confirm TAD < 25 mm and intact lateral wall.',
          },
        ],
        radiographicTargets: [
          { metric: 'Tip-Apex Distance (TAD)', target: '< 25 mm' },
          { metric: 'Lateral Wall Integrity', target: '> 20.5 mm intact buttress' },
        ],
        bailoutsAndPitfalls: [
          'Intraoperative lateral wall blowout: add Trochanteric Stabilization Plate (TSP) or convert to cephalomedullary nail.',
        ],
        postOpProtocol: 'WBAT POD 1; DVT prophylaxis 28 days.',
      },
    ],
  },

  'hp-app-ilioinguinal-stoppa': {
    approachId: 'hp-app-ilioinguinal-stoppa',
    indications: [
      'Anterior column, anterior column + posterior hemitransverse, and associated both-column acetabular fractures',
      'Medially displaced quadrilateral plate / protrusio acetabuli fractures',
      'Superior pubic ramus & anterior sacroiliac pelvic ring disruptions',
    ],
    positioning: {
      patientPosition: 'Supine on radiolucent table with bump flexing ipsilateral hip 30° to relax iliopsoas & external iliac vessels.',
      tableAndImaging: 'Contralateral C-arm for AP, Inlet, Outlet, Iliac Oblique, and Obturator Oblique views.',
      tourniquet: 'Not applicable. Foley catheter mandatory to keep bladder empty.',
      drapingNote: 'Prep xiphoid to ipsilateral knee including groin; stand on CONTRALATERAL side of table for direct sightline onto quadrilateral surface.',
    },
    landmarksAndIncision: {
      landmarks: ['Pubic Symphysis', 'ASIS', 'Iliac Crest', 'Inguinal Ligament'],
      incisionGeometry: '8–10 cm Pfannenstiel transverse incision 2 cm above pubic symphysis (Modified Stoppa / AIP), paired with a Lateral Iliac Crest Window for high iliac wing/SI access.',
      superficialDissection: 'Split linea alba longitudinally in midline preserving rectus pubic insertion; sweep peritoneum & bladder superiorly with wet laparotomy sponges.',
      deepDissection: 'Elevate periosteum laterally along superior pubic ramus and pelvic brim; identify and clip/ligate corona mortis directly over superior ramus, then sweep obturator internus laterally to bare the entire quadrilateral surface and sciatic buttress.',
    },
    internervousAnatomy: {
      superficialPlane: 'Midline linea alba avascular raphe.',
      deepPlane: 'Extraperitoneal intrapelvic subperiosteal corridor medial to external iliac vessels and iliopsoas.',
      anatomicalPearl: 'Standing on the contralateral side of the operating table aims your headlight straight down the pelvic brim onto the quadrilateral plate.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Corona Mortis Vascular Anastomosis',
        location: 'Crosses superior pubic ramus ~5–6 cm lateral to pubic symphysis.',
        protection: 'Hunt for, clip, and divide cleanly under direct vision before subperiosteal brim mobilization.',
      },
      {
        structure: 'Obturator Nerve & Vessels',
        location: 'Courses directly across quadrilateral plate toward obturator canal.',
        protection: 'Mobilize bluntly and guard with narrow malleable retractor inside obturator foramen.',
      },
      {
        structure: 'External Iliac Vein & Artery',
        location: 'Rests atop iliopsoas along pelvic brim.',
        protection: 'Keep hip flexed 30° and avoid sharp superior retraction.',
      },
    ],
    extensileExposure: {
      proximal: 'Add Lateral Iliac Window (anterior 2/3 iliac crest elevating iliacus) for high iliac wing plating & posterior column lag screws.',
      distal: 'Cross pubic symphysis for bilateral pubic ramus / open-book symphyseal fixation.',
    },
    closureProtocol: 'Verify bladder/peritoneum integrity and hemostasis, place retropubic suction drain, close linea alba & rectus sheath tightly with #1 PDS, close skin.',
    procedures: [
      {
        procedureId: 'proc-stoppa-acetabulum',
        title: 'Modified Stoppa + Lateral Window ORIF of Anterior Column & Quadrilateral Plate Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Anterior Column / Associated Both-Column / Quadrilateral Plate Acetabular Fracture',
        implantInventory: [
          '3.5 mm infrapectineal / suprapectineal contoured pelvic reconstruction plates (10–14 hole)',
          'Quadrilateral surface buttress plate (Q-plate) + long 80–110 mm 3.5 mm posterior column lag screws',
          'Femoral neck Schanz traction pin, asymmetric pelvic clamps, ball-spike pusher',
        ],
        reductionStrategy: [
          'Apply lateral femoral Schanz traction to pull femoral head out of medial protrusio.',
          'Reduce high iliac wing first via Lateral Window (restoring proximal anchor), then disimpact quadrilateral plate and anterior column sequentially.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Lateral Window Iliac Wing Reduction',
            action: 'Reduce iliac crest/wing anatomically from intact posterior ilium forward and stabilize with 3.5 mm lag screws and iliac crest recon plate.',
            fluoroscopyCheck: 'Iliac Oblique confirms continuous iliopectineal line.',
          },
          {
            step: 2,
            phase: 'Quadrilateral Plate Buttressing',
            action: 'Standing contralaterally, reduce medialized quadrilateral surface laterally against femoral head with ball-spike pusher and apply contoured infrapectineal / Q-buttress plate from pubis to sciatic buttress.',
            fluoroscopyCheck: 'AP and Obturator Oblique verify restored ilioischial line and teardrop congruence.',
          },
          {
            step: 3,
            phase: 'Suprapectineal Pelvic Brim Plate',
            action: 'Contour 12-hole 3.5 mm recon plate along entire pelvic brim from symphysis to SI joint; fix anteriorly in pubic body and posteriorly in dense bone anterior to SI joint (leave central acetabular holes empty or angled strictly parallel to quadrilateral wall).',
            fluoroscopyCheck: 'Confirm zero intra-articular screw breach on AP and both Judet views.',
          },
          {
            step: 4,
            phase: 'Antegrade Posterior Column Lag Screw',
            action: 'Through Lateral Window, drill from pelvic brim ~1.5 cm anterior to SI joint down posterior column into ischial tuberosity and insert 80–110 mm 3.5 mm cortical or 6.5 mm cannulated screw.',
            fluoroscopyCheck: 'Iliac Oblique, Obturator Oblique, and Outlet views confirm strictly intraosseous extra-articular path.',
          },
        ],
        radiographicTargets: [
          { metric: 'Articular Step / Gap', target: '≤ 1–2 mm on AP & Judet views' },
          { metric: 'Iliopectineal & Ilioischial Lines', target: 'Anatomic continuity & concentric femoral head' },
        ],
        bailoutsAndPitfalls: [
          'Corona mortis venous bleeding: pack firmly, obtain suction headlight visibility, clip cleanly—never clamp blindly.',
        ],
        postOpProtocol: 'TTWB 8–12 weeks; immediate gentle hip ROM; DVT prophylaxis 4–6 weeks.',
      },
    ],
  },

  // =========================================================================
  // KNEE (6)
  // =========================================================================
  'kn-app-mpp': {
    approachId: 'kn-app-mpp',
    indications: [
      'Primary & Revision Total Knee Arthroplasty (gold-standard exposure)',
      'Intra-articular distal femur fractures (AO 33C) with medial condyle involvement',
      'Patellar ORIF, quadriceps/patellar tendon repair, open synovectomy',
    ],
    positioning: {
      patientPosition: 'Supine with padded foot bump holding knee at 90° flexion and lateral thigh support post.',
      tableAndImaging: 'Standard OR table (C-arm only if performing fracture ORIF).',
      tourniquet: 'High-thigh pneumatic tourniquet (250–300 mmHg) + 1 g IV TXA pre-incision.',
      drapingNote: 'Prep mid-thigh to toes; wrap foot in sterile stockinette.',
    },
    landmarksAndIncision: {
      landmarks: ['Superior Pole of Patella', 'Inferior Pole of Patella', 'Medial Border of Tibial Tubercle', 'Joint Line'],
      incisionGeometry: '14–18 cm straight anterior midline incision from 5 cm proximal to superior patella to medial border of tibial tubercle.',
      superficialDissection: 'Raise full-thickness fasciocutaneous flaps straight down to extensor retinaculum (avoid subcutaneous undermining).',
      deepDissection: 'Perform medial parapatellar arthrotomy along medial 1/3 of quadriceps tendon leaving a 4–5 mm tendinous cuff, curving around medial patella and 1 cm medial to patellar tendon onto proximal tibia; sublux or evert patella laterally.',
    },
    internervousAnatomy: {
      superficialPlane: 'Midline prepatellar fascial plane.',
      deepPlane: 'Intratendinous quadriceps/retinacular split (entire quadriceps innervated by Femoral Nerve).',
      anatomicalPearl: 'Leaving a 4–5 mm white tendinous cuff on vastus medialis/patella provides strong, watertight arthrotomy closure.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Patellar Tendon Insertion on Tibial Tubercle',
        location: 'Directly beneath distal arthrotomy apex.',
        protection: 'Use rectus snip or tibial tubercle osteotomy in stiff knees rather than avulsing patellar tendon.',
      },
      {
        structure: 'Popliteal Neurovascular Bundle',
        location: 'Directly posterior to posterior capsule and PCL.',
        protection: 'Flex knee 90° during tibial saw cut and seat blunt PCL retractor directly on posterior tibial cortex.',
      },
      {
        structure: 'Infrapatellar Branch of Saphenous Nerve',
        location: 'Crosses anterior knee medially to laterally below patella.',
        protection: 'Counsel patient preoperatively regarding benign lateral skin numbness.',
      },
    ],
    extensileExposure: {
      proximal: 'Rectus Snip (45° superolateral cut across proximal quadriceps tendon) or V-Y Quadricepsplasty.',
      distal: 'Extended Tibial Tubercle Osteotomy (7–8 cm shingled laterally) for revision TKA.',
    },
    closureProtocol: 'Flex knee 30–45°, close arthrotomy watertight checking smooth "no-thumb" patellar tracking, layered subcutaneous and skin closure.',
    procedures: [
      {
        procedureId: 'proc-mpp-tka',
        title: 'Primary Total Knee Arthroplasty (Measured Resection / Gap-Balancing)',
        category: 'Arthroplasty',
        classificationTarget: 'Tricompartmental Knee Osteoarthritis (Kellgren-Lawrence III–IV)',
        implantInventory: [
          'Cruciate-Retaining (CR) or Posterior-Stabilized (PS) femoral component',
          'Titanium tibial tray + HXLPE insert + optional 3-peg dome patellar button',
          'Antibiotic-loaded PMMA cement, IM femoral guide, EM tibial guide, spacer blocks',
        ],
        reductionStrategy: [
          'Release deep MCL to posteromedial corner (varus knee) and excise all osteophytes BEFORE balancing flexion/extension gaps.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Distal Femoral Cut (IM Guide)',
            action: 'Enter canal 1 cm anterior to PCL just medial to notch; set 5–6° valgus cut matching mechanical axis and resect 9 mm distal femur.',
            fluoroscopyCheck: 'Confirm cut perpendicular to mechanical axis.',
          },
          {
            step: 2,
            phase: 'Proximal Tibial Cut (EM Guide)',
            action: 'Align EM rod with medial 1/3 tibial tubercle proximally and 2nd metatarsal/ankle center distally; cut at 0° coronal varus/valgus and 3–5° slope (CR) or 0–3° (PS).',
            fluoroscopyCheck: 'Verify symmetric rectangular extension gap with spacer block and alignment rod.',
          },
          {
            step: 3,
            phase: 'Femoral Rotation & 4-in-1 Cuts',
            action: 'Size AP femur avoiding anterior notching; set external rotation 3° off posterior condylar axis cross-checked parallel to surgical transepicondylar axis (TEA) and perpendicular to Whiteside’s line; execute chamfer/box cuts.',
            fluoroscopyCheck: 'Verify equal rectangular flexion and extension gaps.',
          },
          {
            step: 4,
            phase: 'Patellar Prep & Trial Tracking',
            action: 'Resect patella symmetrically leaving ≥12–14 mm residual thickness; trial implants checking full 0° extension, ≥125° flexion, symmetric stability, and "no-thumb" patellar tracking.',
            fluoroscopyCheck: 'Confirm zero lateral patellar tilt or mid-flexion laxity.',
          },
          {
            step: 5,
            phase: 'Cementing & Definitive Insert',
            action: 'Pulsatile lavage, dry bone, cement tibial tray, femur, and patella; compress removing all posterior extruded cement, then lock definitive polyethylene insert.',
            fluoroscopyCheck: 'Standing AP/lateral confirms neutral 0° ± 3° mechanical axis and restored joint line.',
          },
        ],
        radiographicTargets: [
          { metric: 'Hip-Knee-Ankle Mechanical Axis', target: '0° ± 3° neutral' },
          { metric: 'Tibial Coronal Alignment', target: '90° ± 2° to shaft' },
          { metric: 'Femoral Component Rotation', target: 'Parallel to surgical TEA' },
          { metric: 'Residual Patellar Thickness', target: '≥ 12–14 mm' },
        ],
        bailoutsAndPitfalls: [
          'Lateral patellar maltracking: always check femoral/tibial internal rotation FIRST before lateral release.',
        ],
        postOpProtocol: 'Immediate WBAT POD 0; adductor canal block + multimodal analgesia; ROM target 0°–120° by 6 weeks.',
      },
    ],
  },

  'kn-app-anlat': {
    approachId: 'kn-app-anlat',
    indications: [
      'Lateral tibial plateau fractures (Schatzker I, II, III, V, VI)',
      'Proximal lateral tibial shaft fractures & lateral meniscal reattachment',
    ],
    positioning: {
      patientPosition: 'Supine on radiolucent table with triangle bump flexing knee 30–40° and ipsilateral hip bump.',
      tableAndImaging: 'Contralateral C-arm for true AP, 10° caudal-tilt tibial plateau view, and true lateral view.',
      tourniquet: 'High-thigh pneumatic tourniquet (250–300 mmHg).',
      drapingNote: 'Prep thigh to toes; delay ORIF 7–14 days with spanning ex-fix if severe swelling/blisters exist.',
    },
    landmarksAndIncision: {
      landmarks: ['Lateral Femoral Epicondyle', 'Gerdy’s Tubercle', 'Fibular Head', 'Anterior Tibial Crest'],
      incisionGeometry: '12–16 cm hockey-stick incision from lateral epicondyle curving anteriorly over Gerdy’s tubercle, then distally 1.5 cm lateral to anterior tibial crest.',
      superficialDissection: 'Incise fascia lata proximally and anterior compartment fascia distally; elevate ITB insertion off Gerdy’s tubercle.',
      deepDissection: 'Elevate tibialis anterior subperiosteally laterally; perform horizontal submeniscal arthrotomy directly beneath lateral meniscus (tagging meniscus with #0 PDS stay sutures) to inspect entire lateral plateau cartilage.',
    },
    internervousAnatomy: {
      superficialPlane: 'Fascia lata & anterior crural fascia.',
      deepPlane: 'Subperiosteal elevation of Tibialis Anterior (deep peroneal nerve) laterally away from proximal tibia.',
      anatomicalPearl: 'Stay-suturing the lateral meniscus upward gives crisp direct visualization of depressed osteochondral mosaic fragments.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Common Peroneal Nerve',
        location: 'Wraps subcutaneously around fibular neck ~2 cm distal to fibular head.',
        protection: 'Stay strictly anterior to fibular head; never place retractors around posterolateral fibular neck.',
      },
      {
        structure: 'Lateral Meniscus',
        location: 'Overlies the lateral tibial rim.',
        protection: 'Incise strictly submeniscally leaving a 3 mm coronary cuff and repair to plate suture holes.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend along lateral parapatellar retinaculum for lateral femoral condyle.',
      distal: 'Extend distally along tibialis anterior border or slide plate submuscularly (MIPO).',
    },
    closureProtocol: 'Reattach lateral meniscus coronary ligament to proximal plate holes, close ITB over Gerdy’s tubercle, leave anterior compartment fascia loosely reapproximated, close skin.',
    procedures: [
      {
        procedureId: 'proc-anlat-plateau',
        title: 'Anterolateral Submeniscal Elevation, Grafting & Subchondral Raft Plate ORIF (Schatzker II)',
        category: 'Trauma ORIF',
        classificationTarget: 'Lateral Split-Depression Tibial Plateau Fracture (Schatzker II / AO 41B3)',
        implantInventory: [
          'Pre-contoured 3.5 mm Proximal Lateral Tibial Locking Raft Plate',
          '3.5 mm subchondral rafting screws + 4.5 mm shaft screws',
          'Calcium phosphate bone substitute or cancellous allograft, curved tamp, pointed Weber clamp',
        ],
        reductionStrategy: [
          'Book open lateral cortical split on its periosteal hinge, elevate depressed articular fragments en bloc flush against lateral femoral condyle template, backfill void, then compress lateral wall closed.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Submeniscal Articular Elevation',
            action: 'Book open lateral split, disimpact depressed osteochondral blocks up against intact lateral femoral condyle, and secure provisionally with 1.6 mm subchondral K-wires.',
            fluoroscopyCheck: '10° caudal-tilt AP & lateral confirm ≤1 mm step-off.',
          },
          {
            step: 2,
            phase: 'Subchondral Void Grafting',
            action: 'Pack cancellous graft or calcium phosphate densely beneath elevated articular blocks.',
            fluoroscopyCheck: 'Confirm uniform column support with zero intra-articular extravasation.',
          },
          {
            step: 3,
            phase: 'Lateral Wall Compression',
            action: 'Close lateral split tightly with large pointed reduction clamp restoring anatomic condylar width.',
            fluoroscopyCheck: 'Confirm lateral plateau width matches lateral femoral condyle (<2 mm widening).',
          },
          {
            step: 4,
            phase: 'Subchondral Raft Plate Fixation',
            action: 'Seat pre-contoured 3.5 mm lateral locking plate flush; draw to bone with non-locking oblong shaft screw first, then place 4 parallel 3.5 mm subchondral rafting screws 3–5 mm below cartilage (keeping tips 2–4 mm short of medial pes cortex).',
            fluoroscopyCheck: '10° caudal AP & lateral verify extra-articular rafting trajectory, MPTA 87° ± 3°, and restored posterior slope.',
          },
        ],
        radiographicTargets: [
          { metric: 'Articular Step-Off', target: '< 2 mm (anatomic ≤ 1 mm)' },
          { metric: 'MPTA / Posterior Slope', target: '87° ± 3° / 7–10°' },
        ],
        bailoutsAndPitfalls: [
          'Severe soft-tissue swelling/blisters: ALWAYS stage 7–14 days in knee-spanning external fixator until wrinkles return.',
        ],
        postOpProtocol: 'NWB 8–10 weeks; immediate active-assisted knee ROM 0°–90° POD 1 in hinged brace.',
      },
    ],
  },

  'kn-app-swashbuckler': {
    approachId: 'kn-app-swashbuckler',
    indications: [
      'Complex intra-articular bicondylar distal femur fractures (AO 33C2–C3) & coronal Hoffa fractures',
      'Periprosthetic distal femur fractures & complex distal femoral osteotomies',
    ],
    positioning: {
      patientPosition: 'Supine on radiolucent table with sterile triangle flexing knee 30–40° (relaxes gastrocnemius recurvatum pull).',
      tableAndImaging: 'Contralateral C-arm for true AP, true lateral (superimposed posterior condyles), and 30° oblique views.',
      tourniquet: 'Sterile high-thigh tourniquet (or no tourniquet for proximal extension).',
      drapingNote: 'Prep iliac crest to ankle to verify full femoral length, axis, and rotation.',
    },
    landmarksAndIncision: {
      landmarks: ['Lateral Patellar Border', 'Tibial Tubercle', 'Lateral Femoral Condyle & Shaft'],
      incisionGeometry: 'Anterior midline (or gentle anterolateral) incision extending distally across lateral border of patella to tibial tubercle.',
      superficialDissection: 'Incise fascia lata laterally and open lateral parapatellar arthrotomy extending proximally along lateral intermuscular septum.',
      deepDissection: 'Elevate vastus lateralis completely off lateral intermuscular septum (ligating perforators) and retract entire quadriceps + patella MEDIALLY—exposing 100% of both condyles and trochlea while preserving medial parapatellar blood supply for any future TKA.',
    },
    internervousAnatomy: {
      superficialPlane: 'Lateral parapatellar retinaculum & fascia lata.',
      deepPlane: 'TRUE internervous plane proximally: Vastus Lateralis (Femoral Nerve) medially vs Biceps Femoris (Sciatic Nerve) posteriorly.',
      anatomicalPearl: 'Preserves medial parapatellar skin and vascular bridge completely intact for potential future revision TKA.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Perforating Profunda Femoris Branches',
        location: 'Pierce lateral intermuscular septum near linea aspera.',
        protection: 'Ligate/cautery cleanly during subvastus elevation.',
      },
      {
        structure: 'Popliteal Neurovascular Bundle',
        location: 'Directly posterior to supracondylar femur.',
        protection: 'Keep knee flexed 30–40°; never plunge drills past posterior cortex.',
      },
    ],
    extensileExposure: {
      proximal: 'Freely extensile up entire lateral femoral shaft.',
      distal: 'Extends to tibial tubercle exposing full trochlea and Hoffa condyles.',
    },
    closureProtocol: 'Close lateral parapatellar arthrotomy checking smooth patellar tracking, close ITB, subcutaneous layers, and skin.',
    procedures: [
      {
        procedureId: 'proc-swashbuckler-distal-femur',
        title: 'Swashbuckler Articular Reconstruction & Lateral Distal Femoral Locking Plate ORIF (AO 33C3)',
        category: 'Trauma ORIF',
        classificationTarget: 'Intra-Articular Bicondylar Distal Femur + Coronal Hoffa Fracture (AO 33C2–C3)',
        implantInventory: [
          'Pre-contoured 4.5/5.0 mm Lateral Distal Femoral Locking Plate (VA-LCP)',
          '3.5/4.5 mm headless/countersunk lag screws for Hoffa & intercondylar splits',
          'Optional 3.5 mm medial column neutralization plate for severe medial comminution',
        ],
        reductionStrategy: [
          'Step 1: Reconstruct articular block (Hoffa + intercondylar split) anatomically FIRST (33C → 33A).',
          'Step 2: Bridge articular block to shaft restoring length, 6–7° anatomical valgus (aLDFA ~81°), neutral sagittal plane (zero recurvatum), and rotation.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Hoffa & Intercondylar Articular Fixation',
            action: 'Reduce Hoffa fragment directly and secure with 2–3 AP countersunk 3.5/4.5 mm lag screws positioned clear of planned distal plate screws; fix intercondylar split with transverse lag screws.',
            fluoroscopyCheck: 'AP, lateral, and notch fluoro confirm <1 mm trochlear/condylar step.',
          },
          {
            step: 2,
            phase: 'Metaphyseal Alignment over Triangle Bump',
            action: 'Align articular block to shaft over 30–40° flexion bump neutralizing gastrocnemius recurvatum pull.',
            fluoroscopyCheck: 'Verify aLDFA ~81°, flush anterior cortical line on lateral, and symmetrical rotation.',
          },
          {
            step: 3,
            phase: 'Lateral Plate Positioning ("Trapezoid Rule")',
            action: 'Position contoured lateral plate 1–1.5 cm proximal to joint line aligned along anterior half of lateral condyle (matching distal femoral trapezoidal slope).',
            fluoroscopyCheck: 'Confirm distal guidewire runs strictly parallel to distal femoral joint line on AP.',
          },
          {
            step: 4,
            phase: 'Distal Locking & Balanced Bridge Shaft Fixation',
            action: 'Place 5–6 distal locking screws subtracting 4–6 mm from medial depth ("trapezoid trap" avoidance); span comminuted metaphysis with long working length and 4–5 spaced bicortical proximal shaft screws.',
            fluoroscopyCheck: '30° oblique fluoro confirms zero medial screw overhang beyond medial condyle.',
          },
        ],
        radiographicTargets: [
          { metric: 'Anatomical LDFA', target: '81° ± 3° (5–7° anatomical valgus)' },
          { metric: 'Sagittal Recurvatum', target: '0° (anterior shaft collinear with anterior trochlea)' },
          { metric: 'Medial Screw Prominence', target: '0 mm overhang on 30° oblique views' },
        ],
        bailoutsAndPitfalls: [
          'Varus collapse with severe medial comminution: add medial subvastus 3.5 mm plate or nail-plate construct.',
        ],
        postOpProtocol: 'NWB/TTWB 6–10 weeks depending on medial column; immediate knee ROM POD 1.',
      },
    ],
  },

  'kn-app-posteromedial': {
    approachId: 'kn-app-posteromedial',
    indications: [
      'Posteromedial shear tibial plateau fractures (Schatzker IV / Moore I / AO 41B2–B3)',
      'Bicondylar Schatzker V–VI medial column buttress plating (dual-incision)',
      'PCL tibial avulsion (Lobenhoffer interval)',
    ],
    positioning: {
      patientPosition: 'Supine with hip externally rotated & knee flexed 30° (figure-of-4) OR prone for pure posterior coronal shear.',
      tableAndImaging: 'Radiolucent table with C-arm AP, 10° caudal-tilt plateau, and true lateral views.',
      tourniquet: 'High-thigh pneumatic tourniquet (250–300 mmHg).',
      drapingNote: 'Maintain ≥7 cm skin bridge from concurrent anterolateral incision in bicondylar fractures.',
    },
    landmarksAndIncision: {
      landmarks: ['Posteromedial Tibial Crest', 'Pes Anserinus', 'Medial Head of Gastrocnemius'],
      incisionGeometry: '10–12 cm straight longitudinal incision along posteromedial subcutaneous tibial border starting 2 cm proximal to joint line.',
      superficialDissection: 'Protect saphenous nerve & great saphenous vein inside full-thickness flaps; incise crural fascia posterior to pes anserinus.',
      deepDissection: 'Develop Lobenhoffer plane between pes anserinus anteriorly and medial gastrocnemius posteriorly; retract medial gastrocnemius posteriorly and elevate popliteus/soleus subperiosteally off posterior tibial cortex to expose posteromedial fracture apex.',
    },
    internervousAnatomy: {
      superficialPlane: 'Interval between Pes Anserinus anteriorly and Medial Gastrocnemius (tibial nerve) posteriorly.',
      deepPlane: 'Subperiosteal elevation of Popliteus & Soleus posteriorly shielding popliteal neurovascular bundle.',
      anatomicalPearl: 'Keying in the distal cortical apex of the posteromedial shear spike guarantees anatomic posterior tibial slope and rotation.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Saphenous Nerve & Great Saphenous Vein',
        location: 'Subcutaneous plane along posteromedial knee.',
        protection: 'Mobilize gently inside full-thickness flap.',
      },
      {
        structure: 'Popliteal Vessels & Anterior Tibial Artery Trifurcation',
        location: 'Posterior to popliteus; ATA pierces interosseous membrane ~4–5 cm distal to joint.',
        protection: 'Stay strictly subperiosteal beneath popliteus and never plunge retractors straight posteriorly past midline.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend along posterior border of superficial MCL for medial meniscus inspection.',
      distal: 'Extend distally elevating soleus origin off posteromedial tibia.',
    },
    closureProtocol: 'Reapproximate pes fascia loosely; layered subcutaneous and skin closure.',
    procedures: [
      {
        procedureId: 'proc-pm-plateau-buttress',
        title: 'Posteromedial Antiglide Buttress Plating (Schatzker IV / Bicondylar Medial Column)',
        category: 'Trauma ORIF',
        classificationTarget: 'Posteromedial Shear Tibial Plateau Fracture (Schatzker IV / AO 41B2 / 41C3)',
        implantInventory: [
          '3.5 mm Posteromedial Antiglide T-Plate or Low-Profile 3.5 mm Reconstruction Plate',
          '3.5 mm cortical screws, pointed Weber clamp, ball-spike pusher',
        ],
        reductionStrategy: [
          'Extend knee gently with valgus/traction to disengage medial condyle, then key in distal cortical apex anatomically under direct vision.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Cortical Apex Keying',
            action: 'Clear apex hematoma, reduce posteromedial condyle flush with ball-spike pusher and pointed clamp, and pin provisionally with 1.6 mm K-wires.',
            fluoroscopyCheck: 'AP & true lateral confirm anatomic posterior slope (7–10°) and restored medial joint height.',
          },
          {
            step: 2,
            phase: 'Antiglide Apex Screw & Plate Contouring',
            action: 'Contour 3.5 mm T-plate/recon plate flush to posteromedial face; insert FIRST 3.5 mm cortical screw immediately DISTAL to fracture apex to compress and buttress shear fragment against sliding.',
            fluoroscopyCheck: 'Confirm flush plate seating and anatomic apex closure.',
          },
          {
            step: 3,
            phase: 'Proximal Subchondral & Distal Shaft Screws',
            action: 'Insert 2–3 proximal screws parallel to joint line (angled anterolaterally) and 2–3 distal shaft screws.',
            fluoroscopyCheck: 'Confirm zero intra-articular breach and MPTA 87° ± 3°.',
          },
          {
            step: 4,
            phase: 'Bicondylar Sequencing Check',
            action: 'In Schatzker V–VI, completing medial column buttress FIRST sets exact length/slope before addressing anterolateral plateau.',
            fluoroscopyCheck: 'Verify symmetric coronal/sagittal alignment before turning laterally.',
          },
        ],
        radiographicTargets: [
          { metric: 'MPTA / Posterior Slope', target: '87° ± 3° / 7–10°' },
          { metric: 'Apex Cortical Gap', target: '< 1 mm' },
        ],
        bailoutsAndPitfalls: [
          'Lateral locking plate alone fails frequently in posteromedial shear—always add direct posteromedial antiglide buttress.',
        ],
        postOpProtocol: 'NWB 8–10 weeks; immediate active-assisted knee ROM POD 1; monitor posterior compartment closely.',
      },
    ],
  },

  'kn-app-plc': {
    approachId: 'kn-app-plc',
    indications: [
      'Grade III Posterolateral Corner (PLC) LaPrade anatomic reconstruction (FCL + Popliteus + PFL)',
      'Arcuate fibular head avulsion ORIF & biceps femoris avulsion repair',
      'Common peroneal nerve neurolysis at fibular neck',
    ],
    positioning: {
      patientPosition: 'Supine with lateral thigh post and foot bump holding knee at 70–90° flexion.',
      tableAndImaging: 'Standard OR table; C-arm optional for fibular avulsion or tunnel check.',
      tourniquet: 'High-thigh pneumatic tourniquet (250–300 mmHg).',
      drapingNote: 'Prep thigh to toes; prepare 2× split Achilles or tibialis anterior allografts on back table.',
    },
    landmarksAndIncision: {
      landmarks: ['Lateral Femoral Epicondyle', 'Gerdy’s Tubercle', 'Fibular Head & Neck', 'Biceps Femoris Tendon'],
      incisionGeometry: '12–15 cm hockey-stick lateral incision centered over lateral epicondyle curving midway between Gerdy’s tubercle and fibular head.',
      superficialDissection: 'Raise posterior fasciocutaneous flap; FIRST perform formal 6 cm neurolysis of Common Peroneal Nerve posterior to biceps femoris and through peroneus longus fascial arcade.',
      deepDissection: 'Create 3 windows: (1) Posterior window between lateral gastrocnemius & soleus onto posterior tibial popliteal sulcus; (2) Mid-window splitting biceps bursa to expose fibular head FCL attachment; (3) Anterior window splitting ITB exposing lateral epicondyle (FCL) & popliteus femoral sulcus (18.5 mm apart).',
    },
    internervousAnatomy: {
      superficialPlane: 'Interval between Iliotibial Band (superior gluteal nerve) anteriorly and Biceps Femoris (sciatic nerve) posteriorly.',
      deepPlane: 'Protected neurolysis corridor anterior to mobilized common peroneal nerve.',
      anatomicalPearl: 'ALWAYS decompress and tag the common peroneal nerve with a loose vessel loop BEFORE drilling any fibular or tibial tunnels.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Common Peroneal Nerve',
        location: 'Posterior to biceps femoris wrapping laterally around fibular neck.',
        protection: 'Formal neurolysis across peroneus longus fascia at start of surgery; keep knee flexed.',
      },
      {
        structure: 'Popliteal Neurovascular Bundle',
        location: 'Posterior to popliteus muscle belly.',
        protection: 'Place blunt spoon retractor strictly against posterior tibia when drilling AP tibial tunnel.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend along ITB for lateral femoral condyle access.',
      distal: 'Extend along peroneus longus fascia for peroneal nerve exploration.',
    },
    closureProtocol: 'Close ITB split, verify zero CPN compression across full ROM, layered subcutaneous and skin closure.',
    procedures: [
      {
        procedureId: 'proc-plc-laprade',
        title: 'LaPrade Anatomic Posterolateral Corner (PLC) Reconstruction',
        category: 'Sports & Reconstruction',
        classificationTarget: 'Grade III PLC Tear (FCL + Popliteus + Popliteofibular Ligament)',
        implantInventory: [
          '2× Split Achilles tendon allografts (9×20 mm bone plugs) or soft-tissue allografts',
          '7×20 mm titanium femoral screws + 7×23 mm fibular & 9×23 mm tibial bioabsorbable interference screws',
          '6 mm, 7 mm, 9 mm cannulated reamers & tunnel guides',
        ],
        reductionStrategy: [
          'Reconstruct concurrent PCL/ACL simultaneously (tension PCL → PLC → ACL) and confirm 18.5 mm separation between femoral FCL & popliteus sockets.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'CPN Neurolysis & Three-Window Dissection',
            action: 'Decompress CPN 6 cm around fibular neck, open lateral gastrocnemius–soleus window onto posterior tibial popliteal sulcus, and expose fibular head.',
            fluoroscopyCheck: 'Confirm intact fibular head and protected CPN.',
          },
          {
            step: 2,
            phase: 'Fibular Head Tunnel (6 mm)',
            action: 'Drill guidepin from lateral FCL footprint (8 mm posterior to anterior fibular border) posteromedially to fibular styloid (PFL footprint); over-ream 6 mm.',
            fluoroscopyCheck: 'Verify intact anterior/posterior fibular cortical bridges.',
          },
          {
            step: 3,
            phase: 'AP Tibial Tunnel (9 mm)',
            action: 'Drill from flat spot distal-medial to Gerdy’s tubercle posteriorly to popliteus sulcus (1 cm medial & 1 cm proximal to fibular styloid) onto protective posterior spoon; ream 9 mm.',
            fluoroscopyCheck: 'Confirm exact posterolateral exit point safely away from popliteal vessels.',
          },
          {
            step: 4,
            phase: 'Femoral FCL & Popliteus Sockets (18.5 mm Apart)',
            action: 'Aim two parallel guidepins 35° anteriorly/proximally to avoid ACL tunnel convergence; ream 9×25 mm sockets and fix both bone plugs with 7×20 mm titanium screws.',
            fluoroscopyCheck: 'Confirm zero convergence with ACL femoral tunnel.',
          },
          {
            step: 5,
            phase: 'Graft Routing & Sequential Tensioning',
            action: 'Pass FCL deep to ITB through fibula; tension at 20–30° flexion + slight valgus/neutral rotation and lock with 7×23 mm screw. Route remaining tail (PFL) + popliteus graft posteriorly-to-anteriorly through tibial tunnel; tension at 60° flexion + neutral rotation and lock with 9×23 mm screw.',
            fluoroscopyCheck: 'Confirm complete elimination of varus opening at 30° and symmetric dial test (<5° difference).',
          },
        ],
        radiographicTargets: [
          { metric: 'FCL-to-Popliteus Femoral Distance', target: '18.5 mm ± 1 mm' },
          { metric: 'Varus Stress Opening', target: '< 2.0 mm side-to-side difference' },
        ],
        bailoutsAndPitfalls: [
          'Fibular head blowout: salvage with suture anchor/post into posteromedial fibula/proximal tibia.',
        ],
        postOpProtocol: 'NWB 6 weeks in immobilizer; passive ROM 0°–90° weeks 1–2; avoid active hamstring curls 4 months; sports at 9–12 months.',
      },
    ],
  },

  'kn-app-burks-schaffer': {
    approachId: 'kn-app-burks-schaffer',
    indications: [
      'Displaced PCL tibial bony avulsion fractures',
      'Pure posterior coronal shear tibial plateau fractures & posterior loose body excision',
    ],
    positioning: {
      patientPosition: 'Prone on radiolucent table with chest/pelvic bolsters and small ankle roll flexing knee 15–20°.',
      tableAndImaging: 'Contralateral C-arm for true lateral and AP knee views.',
      tourniquet: 'High-thigh pneumatic tourniquet (250–300 mmHg).',
      drapingNote: 'Prep mid-thigh to toes; pad contralateral peroneal nerve carefully.',
    },
    landmarksAndIncision: {
      landmarks: ['Popliteal Flexion Crease', 'Medial Head of Gastrocnemius', 'Semimembranosus Tendon'],
      incisionGeometry: 'Inverted L-shaped posterior incision: horizontal limb along medial half of popliteal crease curving into vertical limb over medial border of medial gastrocnemius.',
      superficialDissection: 'Incise deep popliteal fascia over medial gastrocnemius (staying strictly medial to midline small saphenous vein & sural nerve).',
      deepDissection: 'Enter avascular plane between Semimembranosus medially and Medial Head of Gastrocnemius laterally; retract medial gastrocnemius LATERALLY—shielding the entire popliteal neurovascular bundle automatically while exposing posterior capsule and PCL fovea directly.',
    },
    internervousAnatomy: {
      superficialPlane: 'Interval between Semimembranosus (sciatic/tibial nerve) medially and Medial Gastrocnemius (tibial nerve) laterally.',
      deepPlane: 'Direct posterior capsulotomy over intercondylar PCL fovea completely medial to popliteal vessels.',
      anatomicalPearl: 'Keep the medial head of gastrocnemius permanently between your retractor and the popliteal artery.',
    },
    dangersAndSafeZones: [
      {
        structure: 'Popliteal Artery, Vein & Tibial Nerve',
        location: 'Directly lateral to medial head of gastrocnemius in midline.',
        protection: 'Never dissect lateral to medial gastrocnemius belly; use blunt retractors only.',
      },
      {
        structure: 'Sural Nerve & Small Saphenous Vein',
        location: 'Superficial midline between gastrocnemius heads.',
        protection: 'Keep vertical limb over medial gastrocnemius border, never midline.',
      },
    ],
    extensileExposure: {
      proximal: 'Extend proximally along semimembranosus onto posterior medial femoral condyle.',
      distal: 'Extend distally along medial gastrocnemius onto posteromedial tibia.',
    },
    closureProtocol: 'Close posterior capsule loosely, allow medial gastrocnemius to settle back, layered subcutaneous and skin closure.',
    procedures: [
      {
        procedureId: 'proc-burks-pcl-avulsion',
        title: 'Direct Posterior ORIF of Displaced PCL Tibial Avulsion Fracture',
        category: 'Trauma ORIF',
        classificationTarget: 'Displaced PCL Tibial Facet Bony Avulsion Fracture',
        implantInventory: [
          '1–2× 4.0 mm partially-threaded cannulated cancellous screws + spiked ligament washers (large fragment)',
          'OR 2.7 mm small-fragment buttress T-plate / suture anchors (comminuted fragment)',
        ],
        reductionStrategy: [
          'Flex knee 20–30° to relax PCL fibers, debride crater hematoma, seat bony block anatomically flush into tibial fovea.',
        ],
        implantPlacementSteps: [
          {
            step: 1,
            phase: 'Posterior Capsulotomy & Crater Prep',
            action: 'Incise posterior capsule longitudinally over palpable fragment; curette hematoma from tibial crater keeping PCL attachment intact.',
            fluoroscopyCheck: 'Lateral fluoro confirms clear bony bed.',
          },
          {
            step: 2,
            phase: 'Anatomic Reduction & Provisional Guidewires',
            action: 'Seat avulsed bone block flush into fovea with ball-spike pusher and pin with 1–2 parallel 1.25 mm guidewires aimed slightly inferiorly/anteriorly away from joint line.',
            fluoroscopyCheck: 'True lateral confirms anatomic reduction with zero posterior sag.',
          },
          {
            step: 3,
            phase: 'Cannulated Screw + Washer (or Buttress Plate) Fixation',
            action: 'Insert 4.0 mm partially-threaded screw with spiked washer without over-crushing small fragments (or buttress comminuted bone with 2.7 mm T-plate).',
            fluoroscopyCheck: 'Confirm rigid compression and zero anterior tibial cortical protrusion.',
          },
          {
            step: 4,
            phase: 'Dynamic Posterior Drawer Verification',
            action: 'Perform gentle posterior drawer under live lateral fluoroscopy across 0°–90° knee motion.',
            fluoroscopyCheck: 'Confirm Grade 0–1 posterior stability with zero fragment gapping.',
          },
        ],
        radiographicTargets: [
          { metric: 'Fragment Reduction', target: 'Anatomic (< 1 mm step)' },
          { metric: 'Posterior Drawer Stress', target: '< 3 mm translation' },
        ],
        bailoutsAndPitfalls: [
          'Fragment shattering on screw tightening: immediately convert to 2.7 mm buttress plate or transosseous suture bridge.',
        ],
        postOpProtocol: 'Brace locked in extension with posterior tibial support pad 4 weeks; prone passive flexion weeks 2–6; WBAT at 6 weeks.',
      },
    ],
  },
};
