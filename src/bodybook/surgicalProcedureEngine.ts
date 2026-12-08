/**
 * Step-Based Surgical Procedure Engine (Phase 5) & Complete Distal Tibia Fixation Prototype (Phase 6).
 *
 * Orchestrates all 8 modular surgical scene graph layers across 7 structured operative steps:
 *   1. Assessment (Trauma & Radiographic Evaluation)
 *   2. Exposure (Skin Incision & Surgical Approach)
 *   3. Dissection (Soft-Tissue Layers & Structures at Risk + Retractors)
 *   4. Reduction (Fragment Alignment & Provisional K-Wires / Reduction Clamp)
 *   5. Implant Positioning (Contoured Locking Plate or Cannulated IM Nail + Guides)
 *   6. Definitive Fixation (Sequential Screw / Interlocking Bolt Insertion + Safety Telemetry)
 *   7. Verification (Final Construct under AP, Mortise & Lateral C-Arm Fluoroscopy)
 */

import type { DissectionRegionId } from '../dissection/types';
import type { BodyBookPackKey } from './types';
import { createPlacedImplantInstance } from './implantCatalog';
import type { ImplantFinish, PlacedImplantInstance } from './implantCatalog';
import type { SurgicalInstrumentId } from './implantGeometry';

export type SurgicalProcedurePhase =
  | 'assessment'
  | 'exposure'
  | 'dissection'
  | 'reduction'
  | 'implant'
  | 'fixation'
  | 'verification';

export type ProcedureCameraPreset = 'ap' | 'lateral' | 'mortise' | 'oblique';

export interface ProcedureStepHardwareRule {
  implantId: string;
  seatingProgress: number;
  /** Which screw holeIds are enabled & inserted in this step (`'all'` | `'none'` | string[]) */
  activeHoles: 'all' | 'none' | readonly string[];
  screwInsertionProgress: number;
}

export interface SurgicalProcedureStep {
  stepIndex: number;
  phase: SurgicalProcedurePhase;
  phaseLabel: string;
  title: string;
  clinicalObjective: string;
  surgicalTechnique: string;
  assessmentCheckpoint: string;
  structuresAtRisk: readonly string[];
  approachStageIndex: number;
  showIncision: boolean;
  ghostSoftTissue: boolean;
  targetReductionProgress: number;
  hardware: readonly ProcedureStepHardwareRule[];
  instruments: readonly SurgicalInstrumentId[];
  showTrajectoryRays: boolean;
  cameraPreset: ProcedureCameraPreset;
  enableFluoroscopy: boolean;
}

export interface ProcedureImplantTemplate {
  implantId: string; // Local slot ID inside the procedure (e.g. 'plate-am')
  definitionId: string;
  variantId?: string;
  finish?: ImplantFinish;
}

export interface SurgicalProcedureDefinition {
  id: string;
  regionId: DissectionRegionId;
  packKey: BodyBookPackKey;
  title: string;
  shortTitle: string;
  subtitle: string;
  aoCode: string;
  fractureId: string;
  approachId: string;
  indication: string;
  /** Honest anatomical provenance note listing structures not present in the Z-Anatomy mesh pack */
  missingAnatomyNote: string;
  implantTemplates: readonly ProcedureImplantTemplate[];
  steps: readonly SurgicalProcedureStep[];
}

export const PHASE_DISPLAY_LABELS: Record<SurgicalProcedurePhase, string> = {
  assessment: 'Assessment',
  exposure: 'Exposure',
  dissection: 'Dissection',
  reduction: 'Reduction',
  implant: 'Implant',
  fixation: 'Fixation',
  verification: 'Verification',
};

/**
 * Curated Phase 6 Complete Distal Tibia Fracture Fixation Educational Prototypes.
 */
export const SURGICAL_PROCEDURES: readonly SurgicalProcedureDefinition[] = [
  // =========================================================================
  // PROTOTYPE 1: DISTAL TIBIA PILON (AO 43-C3) — ANTEROMEDIAL LOCKING PLATE ORIF
  // =========================================================================
  {
    id: 'proc-dt-pilon-orif',
    regionId: 'ankle',
    packKey: 'ankle',
    title: 'Distal Tibia Pilon (AO 43-C3) — Anteromedial Locking Plate ORIF',
    shortTitle: 'Distal Tibia Pilon ORIF (LCP)',
    subtitle: 'Anteromedial exposure, articular reduction, K-wires & 3.5 mm contoured LCP',
    aoCode: 'AO 43-C3',
    fractureId: 'fx-ankle-pilon-43c3',
    approachId: 'an-app-anteromedial',
    indication:
      'Complete articular distal tibia pilon fracture requiring anatomic joint surface restoration, provisional K-wire stabilization, and low-profile medial buttress locking plate fixation.',
    missingAnatomyNote:
      'Skin & subcutaneous fascia envelopes are not bundled in the Z-Anatomy ankle pack; dermal incision planning is projected directly onto the outer musculoskeletal contour.',
    implantTemplates: [
      { implantId: 'kwires', definitionId: 'imp-dt-kwires', variantId: 'kw-16', finish: 'stainless' },
      { implantId: 'lag-screw', definitionId: 'imp-dt-lag-screw', variantId: 'lag-40x36', finish: 'anodized_gold' },
      { implantId: 'plate-am', definitionId: 'imp-dt-am-lcp', variantId: 'am-lcp-8h', finish: 'anodized_gold' },
    ],
    steps: [
      {
        stepIndex: 0,
        phase: 'assessment',
        phaseLabel: 'Trauma Assessment',
        title: 'Evaluate AO 43-C3 Pilon Morphology',
        clinicalObjective:
          'Inspect comminuted tibial plafond articular blocks (medial malleolus, anterolateral Chaput, posterolateral Volkmann) and fibular alignment.',
        surgicalTechnique:
          'Confirm soft-tissue wrinkle sign and assess articular impaction, shortening, and coronal varus deformity on AP and lateral projections.',
        assessmentCheckpoint:
          'Identify all 3 major plafond articular fragments (medial, Chaput, Volkmann) and assess fibular length before incision.',
        structuresAtRisk: ['Saphenous nerve', 'Anterior tibial artery', 'Deep fibular nerve'],
        approachStageIndex: 0,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 0,
        hardware: [],
        instruments: [],
        showTrajectoryRays: false,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 1,
        phase: 'exposure',
        phaseLabel: 'Anatomical Exposure',
        title: 'Mark Anteromedial Pilon Incision',
        clinicalObjective:
          'Plan the gentle J-shaped anteromedial incision 1 cm lateral to the anterior tibial crest curving toward the medial malleolus.',
        surgicalTechnique:
          'Preserve a >= 7 cm skin bridge if a lateral fibular incision is planned; maintain full-thickness subcutaneous flaps to protect skin vascularity.',
        assessmentCheckpoint:
          'Verify incision stays 1 cm lateral to the tibial crest and clears the saphenous nerve & vein medially.',
        structuresAtRisk: ['Saphenous nerve', 'Great saphenous vein'],
        approachStageIndex: 0,
        showIncision: true,
        ghostSoftTissue: false,
        targetReductionProgress: 0,
        hardware: [],
        instruments: [],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 2,
        phase: 'dissection',
        phaseLabel: 'Dissection & Danger Zones',
        title: 'Develop Interval Medial to Tibialis Anterior & Protect NV Bundles',
        clinicalObjective:
          'Incise the extensor retinaculum medial to the tibialis anterior tendon while protecting the saphenous nerve medially and deep fibular/anterior tibial bundle laterally.',
        surgicalTechnique:
          'Position blunt Hohmann retractors subperiosteally around the medial and anterolateral distal tibia without stripping periosteum off fracture fragments.',
        assessmentCheckpoint:
          'Confirm tibialis anterior paratenon remains intact and anterior tibial artery + deep fibular nerve are protected laterally.',
        structuresAtRisk: ['Saphenous nerve', 'Deep fibular nerve', 'Anterior tibial artery'],
        approachStageIndex: 2,
        showIncision: true,
        ghostSoftTissue: false,
        targetReductionProgress: 0.15,
        hardware: [],
        instruments: ['inst-hohmann-medial', 'inst-hohmann-lateral'],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 3,
        phase: 'reduction',
        phaseLabel: 'Articular Reduction',
        title: 'Anatomic Plafond Reduction & Provisional K-Wires',
        clinicalObjective:
          'Disimpact the central plafond, reconstruct the articular block from posterior to anterior, and hold reduction with pointed clamp and 1.6 mm K-wires.',
        surgicalTechnique:
          'Clamp the medial malleolus to the Chaput fragment with a Weber pointed reduction forceps and drive two subchondral K-wires parallel to the tibiotalar joint line.',
        assessmentCheckpoint:
          'Confirm < 2 mm articular step-off and zero provisional K-wire intrusion into the tibiotalar joint space.',
        structuresAtRisk: ['Anterior tibial artery', 'Deep fibular nerve'],
        approachStageIndex: 2,
        showIncision: true,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'kwires', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: ['inst-weber-clamp', 'inst-hohmann-medial'],
        showTrajectoryRays: false,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 4,
        phase: 'implant',
        phaseLabel: 'Implant Positioning',
        title: 'Contour-Snap Anteromedial 3.5 mm Locking Plate',
        clinicalObjective:
          'Slide the pre-contoured 8-hole anteromedial distal tibia LCP submuscularly along the medial tibial cortex seated flush over the medial malleolar flare.',
        surgicalTechnique:
          'Confirm distal plate rim sits >= 5 mm proximal to the tibiotalar joint line so distal raft screws run safely above the subchondral plafond.',
        assessmentCheckpoint:
          'Verify plate hugs the medial malleolar flare without tenting the medial skin envelope or overhanging the joint line.',
        structuresAtRisk: ['Saphenous nerve', 'Posterior tibial artery', 'Tibial nerve'],
        approachStageIndex: 2,
        showIncision: true,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'kwires', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
          { implantId: 'lag-screw', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
          { implantId: 'plate-am', seatingProgress: 1, activeHoles: 'none', screwInsertionProgress: 0 },
        ],
        instruments: ['inst-drill-sleeve', 'inst-hohmann-medial'],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 5,
        phase: 'fixation',
        phaseLabel: 'Definitive Screw Fixation',
        title: 'Insert Subchondral Raft & Bicortical Shaft Screws',
        clinicalObjective:
          'Place 3.5 mm subchondral locking raft screws distally and bicortical cortical/locking screws proximally while verifying trajectories and joint clearance.',
        surgicalTechnique:
          'Inspect live trajectory rays for bicortical purchase without posterior over-penetration toward the posterior tibial artery/tibial nerve or intra-articular talar breach.',
        assessmentCheckpoint:
          'Confirm all raft & shaft screws show safe margins in the Trajectory Safety Audit with zero joint or NV breach.',
        structuresAtRisk: ['Posterior tibial artery', 'Tibial nerve', 'Anterior tibial artery'],
        approachStageIndex: 2,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'lag-screw', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
          { implantId: 'plate-am', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: ['inst-drill-sleeve'],
        showTrajectoryRays: true,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 6,
        phase: 'verification',
        phaseLabel: 'Final Construct & C-Arm',
        title: 'Remove Provisional Hardware & Verify on C-Arm Fluoroscopy',
        clinicalObjective:
          'Remove retractors and provisional K-wires, then verify anatomic articular congruency, limb alignment, and safe screw lengths on AP, Mortise, and Lateral fluoroscopy.',
        surgicalTechnique:
          'Check 15° internal-rotation Mortise and true Lateral C-arm views to confirm zero screw penetration into the tibiotalar joint space.',
        assessmentCheckpoint:
          'Confirm symmetric ankle mortise, restored coronal/sagittal mechanical axis, and clean subchondral screw clearance on AP, Mortise & Lateral C-arm.',
        structuresAtRisk: ['Saphenous nerve', 'Anterior tibial artery', 'Posterior tibial artery'],
        approachStageIndex: 2,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'lag-screw', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
          { implantId: 'plate-am', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: [],
        showTrajectoryRays: true,
        cameraPreset: 'mortise',
        enableFluoroscopy: true,
      },
    ],
  },

  // =========================================================================
  // PROTOTYPE 2: DISTAL THIRD TIBIA (AO 43-A) — TIBIAL INTRAMEDULLARY NAIL
  // =========================================================================
  {
    id: 'proc-dt-im-nail',
    regionId: 'ankle',
    packKey: 'ankle',
    title: 'Distal Third Tibia (AO 43-A) — Tibial Intramedullary Nail',
    shortTitle: 'Distal Tibia IM Nail',
    subtitle: 'Medullary alignment, Herzog-bend cannulated nail & multiplanar interlocking bolts',
    aoCode: 'AO 43-A',
    fractureId: 'fx-ankle-pilon-43a',
    approachId: 'an-app-anteromedial',
    indication:
      'Extra-articular distal metaphyseal tibia fracture managed with load-sharing intramedullary nailing, preserving the distal soft-tissue envelope with multiplanar distal interlocking.',
    missingAnatomyNote:
      'Skin & patellar fat-pad envelopes are not bundled in the Z-Anatomy ankle pack; entry axis and percutaneous distal portals align directly to authentic Tibia & neurovascular geometry.',
    implantTemplates: [
      { implantId: 'im-nail', definitionId: 'imp-tib-im-nail', variantId: 'im-10x315', finish: 'anodized_blue' },
      { implantId: 'kwires', definitionId: 'imp-dt-kwires', variantId: 'kw-20', finish: 'stainless' },
    ],
    steps: [
      {
        stepIndex: 0,
        phase: 'assessment',
        phaseLabel: 'Trauma Assessment',
        title: 'Assess Extra-Articular Distal Tibia (AO 43-A) Alignment',
        clinicalObjective:
          'Evaluate distal metaphyseal varus/valgus angulation, shortening, and verify intact tibiotalar articular plafond suitable for intramedullary nailing.',
        surgicalTechnique:
          'Measure medullary canal isthmus width and confirm sufficient distal metaphyseal bone stock (>= 30 mm above plafond) for at least two distal interlocking bolts.',
        assessmentCheckpoint:
          'Rule out occult intra-articular plafond extension and confirm distal tibial fragment allows >= 2 multiplanar interlocking bolts.',
        structuresAtRisk: ['Anterior tibial artery', 'Deep fibular nerve'],
        approachStageIndex: 0,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 0,
        hardware: [],
        instruments: [],
        showTrajectoryRays: false,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 1,
        phase: 'exposure',
        phaseLabel: 'Entry & Exposure',
        title: 'Establish Proximal Tibial Entry & Distal Percutaneous Portals',
        clinicalObjective:
          'Align the proximal entry point just medial to the lateral tibial spine (AP) and along the anterior articular margin (Lateral) to prevent apex-anterior procurvatum.',
        surgicalTechnique:
          'Identify percutaneous stab corridors distally while keeping the anteromedial distal soft-tissue envelope undisturbed.',
        assessmentCheckpoint:
          'Confirm entry trajectory aligns collinearly with the tibial medullary canal on both AP and Lateral views.',
        structuresAtRisk: ['Saphenous nerve', 'Superficial fibular nerve'],
        approachStageIndex: 1,
        showIncision: true,
        ghostSoftTissue: true,
        targetReductionProgress: 0.1,
        hardware: [],
        instruments: ['inst-nail-jig'],
        showTrajectoryRays: false,
        cameraPreset: 'lateral',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 2,
        phase: 'dissection',
        phaseLabel: 'NV Corridors',
        title: 'Map Distal Interlocking Neurovascular Safe Zones',
        clinicalObjective:
          'Visualize the anterior tibial artery & deep fibular nerve anteriorly and posterior tibial neurovascular bundle posteromedially before freehand distal locking.',
        surgicalTechnique:
          'Use blunt spread-to-bone technique through small percutaneous incisions prior to drilling medial-to-lateral and anterior-to-posterior distal bolts.',
        assessmentCheckpoint:
          'Locate the anterior tibial neurovascular bundle before planning the AP distal interlocking bolt corridor.',
        structuresAtRisk: ['Anterior tibial artery', 'Deep fibular nerve', 'Posterior tibial artery', 'Tibial nerve'],
        approachStageIndex: 1,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 0.35,
        hardware: [],
        instruments: ['inst-nail-jig'],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 3,
        phase: 'reduction',
        phaseLabel: 'Closed Reduction',
        title: 'Restore Length, Rotation & Mechanical Axis',
        clinicalObjective:
          'Achieve anatomic coronal and sagittal reduction using manual traction, percutaneous pointed clamp, or provisional blocking K-wires before reaming.',
        surgicalTechnique:
          'Maintain central guidewire alignment in the distal tibial plafond on both AP and Lateral views—off-center distal wire placement drives malalignment.',
        assessmentCheckpoint:
          'Verify < 5° coronal/sagittal angulation and neutral tibial rotation prior to advancing the intramedullary nail.',
        structuresAtRisk: ['Anterior tibial artery', 'Deep fibular nerve'],
        approachStageIndex: 1,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'kwires', seatingProgress: 1, activeHoles: ['kw-1'], screwInsertionProgress: 1 },
        ],
        instruments: ['inst-weber-clamp', 'inst-nail-jig'],
        showTrajectoryRays: false,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 4,
        phase: 'implant',
        phaseLabel: 'IM Nail Insertion',
        title: 'Advance Cannulated Tibial IM Nail Down Medullary Canal',
        clinicalObjective:
          'Insert the Ø10 × 315 mm cannulated titanium nail with its 10° proximal Herzog bend seated flush below the proximal cortex and distal tip 12 mm above the plafond.',
        surgicalTechnique:
          'Monitor fracture site under fluoroscopy during nail passage to prevent distraction or posterior cortical blow-out.',
        assessmentCheckpoint:
          'Confirm nail tip sits centrally in the distal metaphysis 10–15 mm above the tibiotalar joint line.',
        structuresAtRisk: ['Anterior tibial artery', 'Posterior tibial artery'],
        approachStageIndex: 1,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'im-nail', seatingProgress: 1, activeHoles: 'none', screwInsertionProgress: 0 },
        ],
        instruments: ['inst-nail-jig'],
        showTrajectoryRays: false,
        cameraPreset: 'lateral',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 5,
        phase: 'fixation',
        phaseLabel: 'Interlocking Bolts',
        title: 'Lock Multiplanar Distal & Proximal Interlocking Bolts',
        clinicalObjective:
          'Insert three multiplanar distal 4.0 mm bolts (two ML + one AP) to neutralize coronal/sagittal toggle, plus two proximal 5.0 mm interlocking bolts via aiming jig.',
        surgicalTechnique:
          'Verify each distal bolt achieves bicortical purchase without encroaching on the anterior tibial artery, tibial nerve, or tibiotalar joint plafond.',
        assessmentCheckpoint:
          'Verify all 5 interlocking bolts pass safely with zero joint breach, zero far-cortex over-penetration, and clear NV margins.',
        structuresAtRisk: ['Anterior tibial artery', 'Deep fibular nerve', 'Tibial nerve', 'Posterior tibial artery'],
        approachStageIndex: 1,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'im-nail', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: ['inst-nail-jig'],
        showTrajectoryRays: true,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 6,
        phase: 'verification',
        phaseLabel: 'Final Construct & C-Arm',
        title: 'Remove Aiming Jig & Confirm Final Construct on C-Arm',
        clinicalObjective:
          'Detach the proximal targeting jig and inspect final nail seating, multiplanar distal locking, and mechanical axis on AP, Mortise, and Lateral C-arm fluoroscopy.',
        surgicalTechnique:
          'Confirm zero intra-articular nail tip or distal bolt prominence and symmetric ankle mortise congruency.',
        assessmentCheckpoint:
          'Confirm collinear distal mechanical axis, bicortical bolt purchase, and intact ankle mortise on AP & Lateral C-arm.',
        structuresAtRisk: ['Anterior tibial artery', 'Posterior tibial artery'],
        approachStageIndex: 1,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'im-nail', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: [],
        showTrajectoryRays: true,
        cameraPreset: 'ap',
        enableFluoroscopy: true,
      },
    ],
  },

  // =========================================================================
  // PROTOTYPE 3: DUAL-COLUMN DISTAL TIBIA & FIBULA PILON — ANTEROLATERAL + FIBULA LCP
  // =========================================================================
  {
    id: 'proc-dt-dual-pilon',
    regionId: 'ankle',
    packKey: 'ankle',
    title: 'Distal Tibia & Fibula (AO 43-C3) — Anterolateral + Fibula Dual Plating',
    shortTitle: 'Anterolateral + Fibula Dual LCP',
    subtitle: 'Böhler anterolateral exposure, lateral fibular length restoration & Chaput buttress',
    aoCode: 'AO 43-C3',
    fractureId: 'fx-ankle-pilon-43c3',
    approachId: 'an-app-anterolateral-pilon',
    indication:
      'Valgus-pattern pilon fracture with anterolateral Chaput comminution and associated fibular fracture requiring dual-column anterolateral tibial + lateral fibular locking plates.',
    missingAnatomyNote:
      'Skin & extensor retinaculum fascia layers are not bundled as separate Z-Anatomy meshes; incision trajectory and deep muscular intervals are anchored directly to authentic leg musculature and nerves.',
    implantTemplates: [
      { implantId: 'plate-fib', definitionId: 'imp-df-lat-lcp', variantId: 'fib-lcp-6h', finish: 'titanium' },
      { implantId: 'plate-al', definitionId: 'imp-dt-al-lcp', variantId: 'al-lcp-8h', finish: 'anodized_gold' },
    ],
    steps: [
      {
        stepIndex: 0,
        phase: 'assessment',
        phaseLabel: 'Trauma Assessment',
        title: 'Evaluate Dual-Column Tibia & Fibula Injury',
        clinicalObjective:
          'Assess anterolateral Chaput plafond comminution alongside lateral malleolus shortening and syndesmotic alignment.',
        surgicalTechnique:
          'Determine whether fibular fixation first will restore lateral column length and aid indirect reduction of the lateral plafond.',
        assessmentCheckpoint:
          'Verify fibular fracture pattern and confirm >= 7 cm skin bridge between anterolateral and lateral incisions.',
        structuresAtRisk: ['Superficial fibular nerve', 'Deep fibular nerve', 'Anterior tibial artery'],
        approachStageIndex: 0,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 0,
        hardware: [],
        instruments: [],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 1,
        phase: 'exposure',
        phaseLabel: 'Anterolateral Exposure',
        title: 'Mark Böhler Anterolateral Pilon Incision',
        clinicalObjective:
          'Plan the straight anterolateral incision centered over the 4th metatarsal axis extending proximally between tibia and fibula.',
        surgicalTechnique:
          'Identify and protect the branches of the superficial fibular nerve crossing the subcutaneous plane from lateral to medial.',
        assessmentCheckpoint:
          'Locate and protect the superficial fibular nerve crossing the distal surgical field.',
        structuresAtRisk: ['Superficial fibular nerve'],
        approachStageIndex: 0,
        showIncision: true,
        ghostSoftTissue: false,
        targetReductionProgress: 0,
        hardware: [],
        instruments: [],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 2,
        phase: 'dissection',
        phaseLabel: 'Dissection & Danger Zones',
        title: 'Retract Anterior Compartment Medially to Expose Chaput Fragment',
        clinicalObjective:
          'Sweep EDL, EHL, and the anterior tibial artery / deep fibular nerve medially as a single protected soft-tissue sleeve.',
        surgicalTechnique:
          'Avoid aggressive traction on the superficial fibular nerve superficially and deep fibular nerve along the interosseous membrane.',
        assessmentCheckpoint:
          'Confirm anterior tibial artery and deep fibular nerve remain protected within the retracted anterior compartment sleeve.',
        structuresAtRisk: ['Superficial fibular nerve', 'Deep fibular nerve', 'Anterior tibial artery'],
        approachStageIndex: 2,
        showIncision: true,
        ghostSoftTissue: false,
        targetReductionProgress: 0.2,
        hardware: [],
        instruments: ['inst-hohmann-lateral', 'inst-hohmann-medial'],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 3,
        phase: 'reduction',
        phaseLabel: 'Lateral Column First',
        title: 'Reduce Fibula & Reconstruct Tibial Plafond',
        clinicalObjective:
          'Restore fibular length and rotation with a lateral 3.5 mm fibula locking plate, then anatomically reduce the tibial plafond fragments.',
        surgicalTechnique:
          'Confirm fibular length on Mortise view (Shenton line of the ankle and dime sign) before locking the tibial plate.',
        assessmentCheckpoint:
          'Confirm anatomic fibular length and restored syndesmotic relationship before locking the tibial column.',
        structuresAtRisk: ['Superficial fibular nerve', 'Fibular artery'],
        approachStageIndex: 2,
        showIncision: true,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'plate-fib', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: ['inst-weber-clamp'],
        showTrajectoryRays: false,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 4,
        phase: 'implant',
        phaseLabel: 'Anterolateral Plate',
        title: 'Seat Contoured Anterolateral Distal Tibia LCP',
        clinicalObjective:
          'Position the pre-contoured 8-hole anterolateral LCP flush over the Chaput tubercle and anterior tibial shaft.',
        surgicalTechnique:
          'Verify full clearance beneath the anterior compartment musculature and zero hardware impingement against the lateral fibular construct.',
        assessmentCheckpoint:
          'Verify flush Chaput buttress seating with unobstructed clearance beneath the anterior compartment tendons.',
        structuresAtRisk: ['Deep fibular nerve', 'Anterior tibial artery'],
        approachStageIndex: 2,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'plate-fib', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
          { implantId: 'plate-al', seatingProgress: 1, activeHoles: 'none', screwInsertionProgress: 0 },
        ],
        instruments: ['inst-drill-sleeve'],
        showTrajectoryRays: false,
        cameraPreset: 'oblique',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 5,
        phase: 'fixation',
        phaseLabel: 'Dual-Column Screws',
        title: 'Insert AP Raft & Shaft Screws with Collision Verification',
        clinicalObjective:
          'Insert anterior-to-posterior subchondral locking raft screws and diaphyseal shaft screws while verifying zero screw-to-screw collision with the fibular plate.',
        surgicalTechnique:
          'Inspect posterior far-cortex exit lengths to avoid irritating the flexor hallucis longus or posterior neurovascular bundle.',
        assessmentCheckpoint:
          'Confirm zero screw-to-screw collision between anterolateral tibia and lateral fibula plates and safe posterior cortex exit.',
        structuresAtRisk: ['Posterior tibial artery', 'Tibial nerve', 'Anterior tibial artery'],
        approachStageIndex: 2,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'plate-fib', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
          { implantId: 'plate-al', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: ['inst-drill-sleeve'],
        showTrajectoryRays: true,
        cameraPreset: 'ap',
        enableFluoroscopy: false,
      },
      {
        stepIndex: 6,
        phase: 'verification',
        phaseLabel: 'Final Construct & C-Arm',
        title: 'Verify Dual-Column Construct on C-Arm Fluoroscopy',
        clinicalObjective:
          'Inspect AP, Mortise, and Lateral fluoroscopic projections to verify restored tibial plafond congruency, fibular length, and safe hardware margins.',
        surgicalTechnique:
          'Confirm zero screw overlap across the distal tibiofibular syndesmosis and clear tibiotalar joint space.',
        assessmentCheckpoint:
          'Confirm dual-column stability, restored ankle mortise, and zero intra-articular or syndesmotic screw breach.',
        structuresAtRisk: ['Superficial fibular nerve', 'Anterior tibial artery'],
        approachStageIndex: 2,
        showIncision: false,
        ghostSoftTissue: true,
        targetReductionProgress: 1.0,
        hardware: [
          { implantId: 'plate-fib', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
          { implantId: 'plate-al', seatingProgress: 1, activeHoles: 'all', screwInsertionProgress: 1 },
        ],
        instruments: [],
        showTrajectoryRays: true,
        cameraPreset: 'mortise',
        enableFluoroscopy: true,
      },
    ],
  },
];

export function getProcedureById(id: string | null | undefined): SurgicalProcedureDefinition | null {
  if (!id) return null;
  return SURGICAL_PROCEDURES.find((p) => p.id === id) ?? null;
}

export function getProceduresForRegion(regionId: DissectionRegionId): SurgicalProcedureDefinition[] {
  return SURGICAL_PROCEDURES.filter((p) => p.regionId === regionId);
}

/**
 * Pure helper: materializes the exact Layer 6 `PlacedImplantInstance[]` array for a given
 * surgical procedure step (preserving modular template IDs so user inspection/tweaking works seamlessly).
 */
export function buildImplantsForProcedureStep(
  procedure: SurgicalProcedureDefinition,
  stepIndex: number,
): PlacedImplantInstance[] {
  const clamped = Math.max(0, Math.min(procedure.steps.length - 1, stepIndex));
  const step = procedure.steps[clamped];
  if (!step || step.hardware.length === 0) return [];

  const templateMap = new Map(procedure.implantTemplates.map((t) => [t.implantId, t]));
  const result: PlacedImplantInstance[] = [];

  for (const rule of step.hardware) {
    const tpl = templateMap.get(rule.implantId);
    if (!tpl) continue;
    const inst = createPlacedImplantInstance(tpl.definitionId, {
      instanceId: `${procedure.id}:${tpl.implantId}`,
      variantId: tpl.variantId,
      finish: tpl.finish,
      seatingProgress: rule.seatingProgress,
      enableAllScrews: rule.activeHoles === 'all' ? true : rule.activeHoles === 'none' ? false : undefined,
      screwInsertionProgress: rule.screwInsertionProgress,
    });

    if (Array.isArray(rule.activeHoles)) {
      const allowed = new Set(rule.activeHoles);
      inst.screws = inst.screws.map((sc) => ({
        ...sc,
        enabled: allowed.has(sc.holeId),
      }));
    }

    result.push(inst);
  }

  return result;
}
