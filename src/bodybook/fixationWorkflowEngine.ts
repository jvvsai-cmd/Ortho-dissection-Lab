/**
 * Step-Wise Orthopaedic Operative Fixation Workflow Engine.
 *
 * Generates specialized, clinically authentic step-by-step surgical fixation sequences
 * tailored to each implant family & specialized construct:
 *   - Locking Plates (Standard ORIF): Fracture → Reduction → Plate Placement → Drill/Gauge → Screw Fixation
 *   - Intramedullary Nails: Fracture → Closed Reduction → Entry & Guidewire → Canal Reaming → Nail Insertion → Interlocking
 *   - External Fixators: Fracture → Schanz Pin Insertion → Ligamentotaxis Reduction → Clamp & Carbon Bar → Frame Lock
 *   - Arthroplasty / Prostheses: Fracture Assessment → Osteotomy & Resection → Canal/Socket Prep → Trial Seating → Definitive Prosthesis
 *   - Pedicle Screw-Rod (Spine): Instability Assessment → Postural Reduction → Pedicle Screws → Lordotic Rods → Set-Screw Lock
 *   - Anterior Cervical ACDF: Cervical Instability → Discectomy & Distraction → Cage & Plate Alignment → Drilling → Screw Lock
 *   - Cannulated Screws / K-Wires: Fracture Assessment → Anatomic Reduction → Guidewire Targeting → Compression Fixation
 *
 * Pure deterministic engine — unit-testable in headless Node (`node:test`).
 */

import type { ImplantDefinition, PlacedImplantInstance } from './implantCatalog';

export type WorkflowHoleTool =
  | 'none'
  | 'drill_sleeve'
  | 'power_drill'
  | 'depth_gauge'
  | 'screwdriver';

export interface FixationWorkflowStep {
  id: string;
  stepNumber: number;
  shortTitle: string;
  title: string;
  instruction: string;
  /** Target fracture reduction progress [0 = displaced injury, 1 = anatomically reduced] */
  targetReductionProgress: number;
  /** Whether to lock fragment reduction once definitive hardware stabilizes the fracture */
  lockReduction: boolean;
  /** Keep the 3D cortical fracture seam line visible alongside hardware */
  showFractureLine: boolean;
  /** Whether the main implant body is rendered at this step */
  showImplant: boolean;
  /** Seating animation progress for the main implant body [0..1] */
  seatingProgress: number;
  /** Whether screws / locking bolts / Schanz pins are enabled at this step */
  enableScrews: boolean;
  /** Insertion depth for active screws [0..1] */
  screwInsertionProgress: number;
  /** Show 3D trajectory rays / guidewires for targeting & safety verification */
  showTrajectoryRays: boolean;
  /** Make host bone translucent to inspect canal, subchondral rafting, or pedicle corridors */
  enableTranslucentBone: boolean;
  /** Optional surgical hole tool visualization on the active screw hole */
  highlightTool: WorkflowHoleTool;
}

export interface FixationWorkflowPlan {
  pathwayId: string;
  pathwayName: string;
  steps: readonly FixationWorkflowStep[];
}

export function getFixationWorkflowForImplant(def: ImplantDefinition): FixationWorkflowPlan {
  // 1. External Fixator Pathway (Pins first → Ligamentotaxis → Carbon-Fiber Frame → Lock)
  if (def.family === 'external_fixator') {
    return {
      pathwayId: 'external_fixator',
      pathwayName: 'External Fixation Sequence',
      steps: [
        {
          id: 'exfix-1-fracture',
          stepNumber: 1,
          shortTitle: 'Fracture',
          title: '1. Fracture & Soft-Tissue Assessment',
          instruction:
            'Inspect displacement, comminution, and subcutaneous safe corridors prior to half-pin insertion.',
          targetReductionProgress: 0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'exfix-2-pins',
          stepNumber: 2,
          shortTitle: 'Schanz Pins',
          title: '2. Safe-Corridor Schanz Pin Insertion',
          instruction:
            'Pre-drill and insert bicortical Schanz half-pins away from the fracture zone and joint capsule.',
          targetReductionProgress: 0.25,
          lockReduction: false,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 0.45,
          enableScrews: true,
          screwInsertionProgress: 0.85,
          showTrajectoryRays: true,
          enableTranslucentBone: false,
          highlightTool: 'power_drill',
        },
        {
          id: 'exfix-3-reduction',
          stepNumber: 3,
          shortTitle: 'Reduction',
          title: '3. Closed Reduction & Ligamentotaxis',
          instruction:
            'Apply axial traction and joystick pins to restore length, rotation, and mechanical alignment.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 0.6,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'exfix-4-frame',
          stepNumber: 4,
          shortTitle: 'Bar Frame',
          title: '4. Clamp & Carbon-Fiber Bar Assembly',
          instruction:
            'Mount pin-to-bar clamps and spanning carbon-fiber rods ~40 mm off cortex to allow edema clearance.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 0.92,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'exfix-5-lock',
          stepNumber: 5,
          shortTitle: 'Lock & Audit',
          title: '5. Final Clamp Tightening & Alignment Check',
          instruction:
            'Tighten all clamp bolts, confirm fracture seam alignment, and verify joint & neurovascular safety.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
      ],
    };
  }

  // 2. Intramedullary Nail Pathway (Fracture → Reduction → Entry/Wire → Ream → Nail → Interlocking)
  if (def.family === 'im_nail') {
    const isHipBlade = def.nailStyle === 'femoral_cephalomedullary';
    return {
      pathwayId: 'im_nail',
      pathwayName: isHipBlade ? 'Cephalomedullary Nailing Sequence' : 'Intramedullary Nailing Sequence',
      steps: [
        {
          id: 'imn-1-fracture',
          stepNumber: 1,
          shortTitle: 'Fracture',
          title: '1. Fracture Pattern Assessment',
          instruction:
            'Evaluate fracture obliquity, comminution, and medullary isthmus geometry before closed reduction.',
          targetReductionProgress: 0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'imn-2-reduction',
          stepNumber: 2,
          shortTitle: 'Reduction',
          title: '2. Closed Reduction & Canal Alignment',
          instruction:
            'Restore limb length, coronal alignment, and rotation so the proximal and distal canals are co-linear.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: true,
          highlightTool: 'none',
        },
        {
          id: 'imn-3-entry',
          stepNumber: 3,
          shortTitle: 'Entry & Wire',
          title: '3. Entry Portal & Ball-Tipped Guidewire',
          instruction:
            'Open the anatomic entry portal and pass the guidewire cleanly across the reduced fracture line.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 0.25,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: true,
          enableTranslucentBone: true,
          highlightTool: 'none',
        },
        {
          id: 'imn-4-nail',
          stepNumber: 4,
          shortTitle: 'Nail Seat',
          title: '4. Sequential Reaming & Nail Insertion',
          instruction:
            'Advance the intramedullary nail down the medullary canal until countersunk at the entry portal.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: true,
          enableTranslucentBone: true,
          highlightTool: 'drill_sleeve',
        },
        {
          id: 'imn-5-locking',
          stepNumber: 5,
          shortTitle: isHipBlade ? 'Blade & Lock' : 'Interlock',
          title: isHipBlade
            ? '5. Helical Blade & Distal Interlocking'
            : '5. Proximal & Distal Interlocking Bolts',
          instruction: isHipBlade
            ? 'Insert the helical blade center-center (TAD < 25 mm) and lock distally to control rotation.'
            : 'Insert multiplanar proximal and distal interlocking bolts and verify bicortical purchase.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: true,
          highlightTool: 'screwdriver',
        },
      ],
    };
  }

  // 3. Arthroplasty / Prosthesis Pathway
  if (def.family === 'prosthesis') {
    return {
      pathwayId: 'prosthesis',
      pathwayName: 'Arthroplasty Reconstruction Sequence',
      steps: [
        {
          id: 'pros-1-assess',
          stepNumber: 1,
          shortTitle: 'Fracture',
          title: '1. Articular Fracture & Bone Stock Assessment',
          instruction:
            'Assess unsalvageable articular comminution, joint line height, and medullary canal caliber.',
          targetReductionProgress: 0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'pros-2-resect',
          stepNumber: 2,
          shortTitle: 'Osteotomy',
          title: '2. Joint Line Osteotomy & Fragment Preparation',
          instruction:
            'Establish anatomical cut planes and align peri-articular landmarks for prosthetic seating.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: true,
          highlightTool: 'none',
        },
        {
          id: 'pros-3-trial',
          stepNumber: 3,
          shortTitle: 'Trial Seat',
          title: '3. Canal Broaching & Trial Component Seating',
          instruction:
            'Check version, center of rotation, offset, and joint tension with trial components.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 0.55,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: true,
          highlightTool: 'none',
        },
        {
          id: 'pros-4-final',
          stepNumber: 4,
          shortTitle: 'Definitive',
          title: '4. Definitive Prosthesis Implantation & ROM Check',
          instruction:
            'Impact final components cleanly to native joint line and verify smooth articulation.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
      ],
    };
  }

  // 4. Spine Pedicle Screw-Rod Instrumentation Pathway
  if (def.plateStyle === 'pedicle_rod') {
    return {
      pathwayId: 'pedicle_rod',
      pathwayName: 'Posterior Pedicle Screw-Rod Sequence',
      steps: [
        {
          id: 'ped-1-fracture',
          stepNumber: 1,
          shortTitle: 'Fracture',
          title: '1. Vertebral Fracture & Canal Assessment',
          instruction:
            'Inspect vertebral body collapse, kyphotic angulation, and posterior spinal canal boundaries.',
          targetReductionProgress: 0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'ped-2-reduction',
          stepNumber: 2,
          shortTitle: 'Reduction',
          title: '2. Postural Lordotic Reduction',
          instruction:
            'Restore sagittal vertebral height and kyphotic correction via prone positioning.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: true,
          enableTranslucentBone: true,
          highlightTool: 'none',
        },
        {
          id: 'ped-3-screws',
          stepNumber: 3,
          shortTitle: 'Pedicle Screws',
          title: '3. Bilateral Pedicle Screw Insertion',
          instruction:
            'Insert convergent 6.5 mm polyaxial pedicle screws cleanly down the pedicle isthmus avoiding the canal.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 0.45,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: true,
          enableTranslucentBone: true,
          highlightTool: 'screwdriver',
        },
        {
          id: 'ped-4-rods',
          stepNumber: 4,
          shortTitle: 'Rods & Lock',
          title: '4. Lordotic 5.5 mm Rod Seating & Cross-Link Lock',
          instruction:
            'Seat bilateral contoured titanium rods into polyaxial tulips and torque set-screws.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
      ],
    };
  }

  // 5. Anterior Cervical ACDF Plate & Interbody Cage Pathway
  if (def.plateStyle === 'cervical_acdf') {
    return {
      pathwayId: 'cervical_acdf',
      pathwayName: 'Anterior Cervical ACDF Sequence',
      steps: [
        {
          id: 'acdf-1-assess',
          stepNumber: 1,
          shortTitle: 'Instability',
          title: '1. Cervical Fracture & Segmental Instability',
          instruction:
            'Assess vertebral body translation, disc disruption, and anterior longitudinal alignment.',
          targetReductionProgress: 0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'acdf-2-reduce',
          stepNumber: 2,
          shortTitle: 'Distraction',
          title: '2. Discectomy & Lordotic Distraction',
          instruction:
            'Restore disc height and cervical lordosis prior to interbody PEEK spacer insertion.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'acdf-3-plate',
          stepNumber: 3,
          shortTitle: 'Cage & Plate',
          title: '3. PEEK Spacer & Anterior Plate Alignment',
          instruction:
            'Center the anterior plate along the midline keeping ≥5 mm clearance from adjacent discs.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: true,
          enableTranslucentBone: false,
          highlightTool: 'drill_sleeve',
        },
        {
          id: 'acdf-4-screws',
          stepNumber: 4,
          shortTitle: 'Screw Lock',
          title: '4. Convergent Variable-Angle Screw Fixation',
          instruction:
            'Insert unicortical/sub-endplate screws without breaching posterior vertebral cortex.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: true,
          highlightTool: 'screwdriver',
        },
      ],
    };
  }

  // 6. Independent Cannulated Lag Screws / Provisional K-Wires Pathway
  if (def.family === 'screw' || def.family === 'k_wire') {
    const isWire = def.family === 'k_wire';
    return {
      pathwayId: isWire ? 'k_wire' : 'lag_screw',
      pathwayName: isWire ? 'Provisional K-Wire Sequence' : 'Cannulated Lag Screw Sequence',
      steps: [
        {
          id: 'scr-1-fracture',
          stepNumber: 1,
          shortTitle: 'Fracture',
          title: '1. Fracture Plane Assessment',
          instruction:
            'Identify fracture orientation so compression trajectories cross perpendicular to the fracture line.',
          targetReductionProgress: 0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'scr-2-reduction',
          stepNumber: 2,
          shortTitle: 'Reduction',
          title: '2. Anatomic Fragment Reduction',
          instruction:
            'Reduce articular step-off and cortical gap cleanly before wire targeting.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: false,
          seatingProgress: 0,
          enableScrews: false,
          screwInsertionProgress: 0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'none',
        },
        {
          id: 'scr-3-guide',
          stepNumber: 3,
          shortTitle: 'Guidewire',
          title: '3. Trajectory Targeting & Depth Measurement',
          instruction:
            'Verify guidewire trajectory perpendicular to the fracture seam with safe articular margin.',
          targetReductionProgress: 1.0,
          lockReduction: false,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 0.65,
          enableScrews: true,
          screwInsertionProgress: 0.35,
          showTrajectoryRays: true,
          enableTranslucentBone: true,
          highlightTool: 'depth_gauge',
        },
        {
          id: 'scr-4-fix',
          stepNumber: 4,
          shortTitle: isWire ? 'Pin Fix' : 'Compression',
          title: isWire ? '4. Provisional K-Wire Stabilization' : '4. Interfragmentary Compression Fixation',
          instruction: isWire
            ? 'Advance trocar-tipped K-wires cleanly across the reduced fracture block.'
            : 'Seat partially-threaded lag screws across the fracture line to achieve absolute stability.',
          targetReductionProgress: 1.0,
          lockReduction: true,
          showFractureLine: true,
          showImplant: true,
          seatingProgress: 1.0,
          enableScrews: true,
          screwInsertionProgress: 1.0,
          showTrajectoryRays: false,
          enableTranslucentBone: false,
          highlightTool: 'screwdriver',
        },
      ],
    };
  }

  // 7. Standard Locking Plate ORIF Pathway (Fracture → Reduction → Plate Placement → Drill/Gauge → Screw Fixation)
  const isDhs = def.plateStyle === 'dhs_barrel';
  return {
    pathwayId: isDhs ? 'dhs_plate' : 'locking_plate',
    pathwayName: isDhs ? 'Dynamic Hip Screw (DHS) Sequence' : 'ORIF Locking Plate Sequence',
    steps: [
      {
        id: 'orif-1-fracture',
        stepNumber: 1,
        shortTitle: 'Fracture',
        title: '1. Fracture Displacement & Morphology',
        instruction:
          'Inspect fracture planes, comminution zones, and fragment displacement in 3D before reduction.',
        targetReductionProgress: 0,
        lockReduction: false,
        showFractureLine: true,
        showImplant: false,
        seatingProgress: 0,
        enableScrews: false,
        screwInsertionProgress: 0,
        showTrajectoryRays: false,
        enableTranslucentBone: false,
        highlightTool: 'none',
      },
      {
        id: 'orif-2-reduction',
        stepNumber: 2,
        shortTitle: 'Reduction',
        title: '2. Anatomic Fracture Reduction',
        instruction:
          'Reduce displaced fragments anatomically; fracture seam remains highlighted for alignment checks.',
        targetReductionProgress: 1.0,
        lockReduction: false,
        showFractureLine: true,
        showImplant: false,
        seatingProgress: 0,
        enableScrews: false,
        screwInsertionProgress: 0,
        showTrajectoryRays: false,
        enableTranslucentBone: false,
        highlightTool: 'none',
      },
      {
        id: 'orif-3-plate',
        stepNumber: 3,
        shortTitle: isDhs ? 'Lag & Barrel' : 'Plate Seat',
        title: isDhs ? '3. Guidewire, Triple Ream & DHS Plate' : '3. Anatomic Plate Positioning',
        instruction: isDhs
          ? 'Seat the 135° DHS barrel flush along the lateral femoral cortex aligned to the neck-shaft axis.'
          : 'Seat the contoured plate flush onto the host cortex across the fracture line and check landmarks.',
        targetReductionProgress: 1.0,
        lockReduction: true,
        showFractureLine: true,
        showImplant: true,
        seatingProgress: 1.0,
        enableScrews: false,
        screwInsertionProgress: 0,
        showTrajectoryRays: true,
        enableTranslucentBone: false,
        highlightTool: 'none',
      },
      {
        id: 'orif-4-drill',
        stepNumber: 4,
        shortTitle: 'Drill & Gauge',
        title: '4. Trajectory Drilling & Depth Gauging',
        instruction:
          'Verify screw trajectories, subchondral rafting clearance, and bicortical lengths before driving screws.',
        targetReductionProgress: 1.0,
        lockReduction: true,
        showFractureLine: true,
        showImplant: true,
        seatingProgress: 1.0,
        enableScrews: true,
        screwInsertionProgress: 0.35,
        showTrajectoryRays: true,
        enableTranslucentBone: true,
        highlightTool: 'power_drill',
      },
      {
        id: 'orif-5-screws',
        stepNumber: 5,
        shortTitle: 'Screw Fixation',
        title: '5. Definitive Screw Fixation & Construct Audit',
        instruction:
          'Seat all locking and cortical screws fully; verify cortical purchase, joint clearance, and fracture seam.',
        targetReductionProgress: 1.0,
        lockReduction: true,
        showFractureLine: true,
        showImplant: true,
        seatingProgress: 1.0,
        enableScrews: true,
        screwInsertionProgress: 1.0,
        showTrajectoryRays: false,
        enableTranslucentBone: false,
        highlightTool: 'screwdriver',
      },
    ],
  };
}

/**
 * Pure helper applying a workflow step's staging state onto a PlacedImplantInstance.
 * Preserves each screw's custom length, kind, and polyaxial angles while updating visibility/seating/insertion.
 */
export function applyWorkflowStepToImplant(
  inst: PlacedImplantInstance,
  step: FixationWorkflowStep,
): PlacedImplantInstance {
  return {
    ...inst,
    visible: step.showImplant,
    seatingProgress: step.seatingProgress,
    screws: inst.screws.map((sc) => ({
      ...sc,
      enabled: step.enableScrews,
      insertionProgress: step.enableScrews ? step.screwInsertionProgress : 0,
    })),
  };
}
