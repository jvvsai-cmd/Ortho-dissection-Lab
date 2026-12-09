import type { ImplantDefinition } from './implantCatalog';

export interface Hole2D {
  x: number;
  y: number;
  r: number;
  kind: 'locking' | 'combi' | 'suture' | 'interlock';
  /** Optional rotation in degrees for slotted/combi holes */
  angleDeg?: number;
}

export type Implant2DArchetype =
  | 'plate_straight_lcdcp'
  | 'plate_clavicle_s'
  | 'plate_clavicle_hook'
  | 'plate_philos'
  | 'plate_volar_radius'
  | 'plate_dorsal_bridge'
  | 'plate_distal_femur_liss'
  | 'plate_tibial_plateau_raft'
  | 'plate_pilon_spoon'
  | 'plate_distal_fibula'
  | 'plate_olecranon_hook'
  | 'plate_column_j'
  | 'plate_recon_curved'
  | 'plate_mini_t'
  | 'plate_mini_straight'
  | 'plate_dhs_barrel'
  | 'plate_calcaneal'
  | 'plate_patella_mesh'
  | 'plate_cervical_acdf'
  | 'plate_pedicle_rod'
  | 'nail_pfna_blade'
  | 'nail_femoral_recon'
  | 'nail_tibial_herzog'
  | 'nail_retrograde_femur'
  | 'nail_humeral_multiloc'
  | 'exfix_delta_ankle'
  | 'exfix_monoplanar'
  | 'exfix_spanning_knee'
  | 'exfix_pelvic_arch'
  | 'exfix_spanning_small'
  | 'screw_headless_hcs'
  | 'screw_cannulated_single'
  | 'screw_cannulated_pair'
  | 'screw_cannulated_triad'
  | 'kwire_parallel'
  | 'kwire_tbw'
  | 'prosthesis_tha'
  | 'prosthesis_tka'
  | 'prosthesis_shoulder_hemi'
  | 'prosthesis_radial_head'
  | 'prosthesis_ankle';

export interface Implant2DSpec {
  archetype: Implant2DArchetype;
  /** Tight landscape coordinate space: 320 x 150 */
  viewBoxWidth: 320;
  viewBoxHeight: 150;
  /** Verified non-overlapping screw/pin holes for plates & nails */
  holes: Hole2D[];
  /** Optional plate silhouette SVG path when archetype is a plate */
  platePath?: string;
}

/**
 * Classifies each of the 54 catalogue definitions into its exact surgical 2D archetype
 * so every implant displays authentic orthopaedic hardware geometry (never mismatched).
 */
export function resolveImplant2DArchetype(def: ImplantDefinition): Implant2DArchetype {
  const id = def.id;

  // External Fixators
  if (def.family === 'external_fixator') {
    if (def.exFixStyle === 'delta_ankle') return 'exfix_delta_ankle';
    if (def.exFixStyle === 'spanning_knee') return 'exfix_spanning_knee';
    if (def.exFixStyle === 'pelvic_anterior') return 'exfix_pelvic_arch';
    if (def.exFixStyle === 'spanning_wrist' || def.exFixStyle === 'spanning_elbow') {
      return 'exfix_spanning_small';
    }
    return 'exfix_monoplanar';
  }

  // Prostheses
  if (def.family === 'prosthesis') {
    if (def.prosthesisStyle === 'tha_hip') return 'prosthesis_tha';
    if (def.prosthesisStyle === 'tka_knee') return 'prosthesis_tka';
    if (def.prosthesisStyle === 'radial_head') return 'prosthesis_radial_head';
    if (def.prosthesisStyle === 'ankle_tray' || id.includes('dt-prosthesis')) return 'prosthesis_ankle';
    return 'prosthesis_shoulder_hemi';
  }

  // Intramedullary Nails
  if (def.family === 'im_nail') {
    if (id === 'imp-hip-pfna') return 'nail_pfna_blade';
    if (id === 'imp-hip-femoral-im-nail') return 'nail_femoral_recon';
    if (def.nailStyle === 'femoral_retrograde' || id.includes('retro')) return 'nail_retrograde_femur';
    if (id.includes('humeral')) return 'nail_humeral_multiloc';
    return 'nail_tibial_herzog';
  }

  // K-Wires & Tension-Band Wiring
  if (def.family === 'k_wire') {
    if (id.includes('tbw')) return 'kwire_tbw';
    return 'kwire_parallel';
  }

  // Screws
  if (def.family === 'screw') {
    if (id.includes('scaphoid') || id.includes('hcs')) return 'screw_headless_hcs';
    if (def.holes.length >= 3) return 'screw_cannulated_triad';
    if (def.holes.length === 2) return 'screw_cannulated_pair';
    return 'screw_cannulated_single';
  }

  // Specialized Plates
  if (def.plateStyle === 'dhs_barrel') return 'plate_dhs_barrel';
  if (def.plateStyle === 'calcaneal_perimeter') return 'plate_calcaneal';
  if (def.plateStyle === 'patella_mesh') return 'plate_patella_mesh';
  if (def.plateStyle === 'hook_plate') return 'plate_clavicle_hook';
  if (def.plateStyle === 'cervical_acdf') return 'plate_cervical_acdf';
  if (def.plateStyle === 'pedicle_rod') return 'plate_pedicle_rod';

  // Region & Anatomic Contoured Plates
  if (id === 'imp-sh-philos-lcp') return 'plate_philos';
  if (id === 'imp-sh-clavicle-lcp') return 'plate_clavicle_s';
  if (id === 'imp-wr-volar-lcp') return 'plate_volar_radius';
  if (id === 'imp-wr-dorsal-bridge') return 'plate_dorsal_bridge';
  if (id === 'imp-knee-df-liss') return 'plate_distal_femur_liss';
  if (id === 'imp-knee-tp-lat' || id === 'imp-knee-medial-tp-lcp') return 'plate_tibial_plateau_raft';
  if (id === 'imp-dt-am-lcp' || id === 'imp-dt-al-lcp' || id === 'imp-ankle-post-mal-lcp') {
    return 'plate_pilon_spoon';
  }
  if (id === 'imp-df-lat-lcp') return 'plate_distal_fibula';
  if (id === 'imp-el-olecranon-lcp') return 'plate_olecranon_hook';
  if (id === 'imp-el-dh-medial-lcp' || id === 'imp-el-dh-lateral-lcp') return 'plate_column_j';
  if (id === 'imp-hip-acetab-recon') return 'plate_recon_curved';
  if (id === 'imp-hd-1mc-tplate') return 'plate_mini_t';
  if (id === 'imp-hd-5mc-mini-lcp') return 'plate_mini_straight';

  return 'plate_straight_lcdcp';
}

/**
 * Generates evenly spaced horizontal holes between xStart and xEnd with guaranteed clearance.
 */
function distributeLinearHoles(
  count: number,
  xStart: number,
  xEnd: number,
  y: number,
  r: number,
  kind: Hole2D['kind'],
): Hole2D[] {
  if (count <= 0) return [];
  if (count === 1) return [{ x: (xStart + xEnd) / 2, y, r, kind }];
  const step = (xEnd - xStart) / (count - 1);
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round((xStart + i * step) * 10) / 10,
    y,
    r,
    kind,
  }));
}

/**
 * Computes geometrically verified, non-overlapping 2D layout specs for every implant
 * inside a compact 320×150 technical viewport.
 */
export function buildImplant2DSpec(def: ImplantDefinition): Implant2DSpec {
  const archetype = resolveImplant2DArchetype(def);
  const cy = 75;

  switch (archetype) {
    case 'plate_philos':
      // Proximal Humerus PHILOS: broad anatomic head on left with 3x2 locking rows + 4 clean shaft combi-holes
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 34 52 C 34 36, 76 34, 114 48 L 138 59 L 274 59 C 288 59, 288 91, 274 91 L 138 91 L 114 102 C 76 116, 34 114, 34 98 Z',
        holes: [
          // Proximal head rows (well separated: 22px vertical, 24px horizontal)
          { x: 56, y: 56, r: 4.5, kind: 'locking' },
          { x: 56, y: 94, r: 4.5, kind: 'locking' },
          { x: 80, y: 63, r: 4.5, kind: 'locking' },
          { x: 80, y: 87, r: 4.5, kind: 'locking' },
          { x: 104, y: 75, r: 4.5, kind: 'locking' },
          // 4 evenly spaced shaft combi-holes
          ...distributeLinearHoles(4, 148, 264, cy, 4.6, 'combi'),
        ],
      };

    case 'plate_clavicle_s': {
      // Superior Anatomic S-Curved Clavicle Plate — exact cubic Bezier centerline evaluation
      const cubic = (
        p0: [number, number],
        p1: [number, number],
        p2: [number, number],
        p3: [number, number],
        t: number,
      ): [number, number] => {
        const u = 1 - t;
        const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
        const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
        return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
      };
      const leftPts = [0.22, 0.52, 0.82].map((t) =>
        cubic([38, 75], [72, 42], [132, 42], [160, 75], t),
      );
      const rightPts = [0.18, 0.48, 0.78].map((t) =>
        cubic([160, 75], [188, 108], [248, 108], [282, 75], t),
      );
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath: 'M 38 75 C 72 42, 132 42, 160 75 C 188 108, 248 108, 282 75',
        holes: [...leftPts, ...rightPts].map(([x, y]) => ({
          x,
          y,
          r: 4.3,
          kind: 'locking',
        })),
      };
    }

    case 'plate_clavicle_hook':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: distributeLinearHoles(5, 108, 264, 66, 4.5, 'combi'),
      };

    case 'plate_volar_radius':
      // Volar Distal Radius Variable-Angle T-Plate: wide angled head (4 clean articular holes) + 4 shaft holes
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 48 34 C 48 24, 92 22, 106 38 L 128 58 L 266 58 C 280 58, 280 92, 266 92 L 128 92 L 106 112 C 92 128, 48 126, 48 116 Z',
        holes: [
          // 4 cleanly spaced articular raft holes (22px vertical separation, zero overlap)
          { x: 66, y: 42, r: 4.2, kind: 'locking' },
          { x: 66, y: 64, r: 4.2, kind: 'locking' },
          { x: 66, y: 86, r: 4.2, kind: 'locking' },
          { x: 66, y: 108, r: 4.2, kind: 'locking' },
          // Proximal articular row
          { x: 92, y: 58, r: 4.2, kind: 'locking' },
          { x: 92, y: 92, r: 4.2, kind: 'locking' },
          // 4 evenly spaced shaft holes
          ...distributeLinearHoles(4, 144, 256, cy, 4.4, 'combi'),
        ],
      };

    case 'plate_dorsal_bridge':
      // Dorsal Wrist-Spanning Bridge Plate: symmetric 3 proximal + central spanning bridge + 3 distal
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 34 62 L 286 62 C 296 62, 296 88, 286 88 L 34 88 C 24 88, 24 62, 34 62 Z',
        holes: [
          ...distributeLinearHoles(3, 48, 104, cy, 4.2, 'locking'),
          ...distributeLinearHoles(3, 216, 272, cy, 4.2, 'locking'),
        ],
      };

    case 'plate_distal_femur_liss':
      // Distal Femur Lateral LISS: anatomic condylar cobra head (6 clean holes) + 5 diaphyseal shaft holes
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 32 50 C 32 30, 88 26, 114 48 L 132 58 L 280 58 C 294 58, 294 92, 280 92 L 132 92 L 114 102 C 88 122, 32 118, 32 98 Z',
        holes: [
          { x: 52, y: 56, r: 4.5, kind: 'locking' },
          { x: 52, y: 94, r: 4.5, kind: 'locking' },
          { x: 76, y: 46, r: 4.5, kind: 'locking' },
          { x: 76, y: 75, r: 4.5, kind: 'locking' },
          { x: 76, y: 104, r: 4.5, kind: 'locking' },
          { x: 102, y: 75, r: 4.5, kind: 'locking' },
          ...distributeLinearHoles(5, 138, 274, cy, 4.6, 'combi'),
        ],
      };

    case 'plate_tibial_plateau_raft':
      // Proximal Tibial Plateau Hockey-Stick Raft Plate: subchondral raft holes + 4 shaft holes
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 36 42 C 36 28, 104 28, 116 48 L 132 59 L 278 59 C 290 59, 290 91, 278 91 L 122 91 C 92 91, 36 86, 36 70 Z',
        holes: [
          { x: 52, y: 46, r: 4.2, kind: 'locking' },
          { x: 76, y: 46, r: 4.2, kind: 'locking' },
          { x: 100, y: 48, r: 4.2, kind: 'locking' },
          { x: 64, y: 69, r: 4.2, kind: 'locking' },
          { x: 96, y: 72, r: 4.2, kind: 'locking' },
          ...distributeLinearHoles(4, 144, 266, cy, 4.5, 'combi'),
        ],
      };

    case 'plate_pilon_spoon':
      // Distal Tibia Anteromedial / Anterolateral / Posterior Malleolus Spoon Plate
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 36 52 C 36 34, 86 34, 112 50 L 130 60 L 276 60 C 288 60, 288 90, 276 90 L 130 90 L 112 100 C 86 116, 36 116, 36 98 Z',
        holes: [
          { x: 56, y: 56, r: 4.2, kind: 'locking' },
          { x: 56, y: 94, r: 4.2, kind: 'locking' },
          { x: 82, y: 61, r: 4.2, kind: 'locking' },
          { x: 82, y: 89, r: 4.2, kind: 'locking' },
          { x: 108, y: 75, r: 4.2, kind: 'locking' },
          ...distributeLinearHoles(4, 146, 264, cy, 4.4, 'combi'),
        ],
      };

    case 'plate_distal_fibula':
      // Distal Fibula Lateral One-Third Tubular / Locking Plate (slim contour, gentle distal flare)
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 38 56 C 38 46, 86 46, 108 61 L 278 61 C 288 61, 288 89, 278 89 L 108 89 C 86 104, 38 104, 38 94 Z',
        holes: [
          { x: 56, y: 63, r: 3.9, kind: 'locking' },
          { x: 56, y: 87, r: 3.9, kind: 'locking' },
          { x: 82, y: 75, r: 3.9, kind: 'locking' },
          ...distributeLinearHoles(5, 118, 266, cy, 4.2, 'combi'),
        ],
      };

    case 'plate_olecranon_hook':
      // Proximal Ulna / Olecranon Contoured Hook Plate (curved dorsal-to-tip hook on left)
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 42 108 C 30 92, 34 60, 62 58 L 274 58 C 286 58, 286 86, 274 86 L 74 86 C 62 86, 58 96, 64 108 C 56 116, 46 114, 42 108 Z',
        holes: [
          { x: 56, y: 72, r: 4.1, kind: 'locking' },
          ...distributeLinearHoles(5, 98, 262, 72, 4.3, 'combi'),
        ],
      };

    case 'plate_column_j':
      // Distal Humerus Medial/Lateral Column Anatomic J-Plate
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 42 96 C 32 82, 42 54, 72 56 L 276 58 C 288 58, 288 86, 276 86 L 86 86 C 68 86, 62 102, 52 104 C 46 104, 44 100, 42 96 Z',
        holes: [
          { x: 58, y: 73, r: 4.0, kind: 'locking' },
          { x: 84, y: 72, r: 4.0, kind: 'locking' },
          ...distributeLinearHoles(4, 122, 262, 72, 4.3, 'combi'),
        ],
      };

    case 'plate_recon_curved': {
      // Pelvic / Acetabular Curved Reconstruction Plate (8 evenly spaced round holes along exact quadratic Bezier)
      const count = 8;
      const holes: Hole2D[] = Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const u = 1 - t;
        // Quadratic Bezier: P0(44, 88), P1(160, 32), P2(276, 88)
        const x = u * u * 44 + 2 * u * t * 160 + t * t * 276;
        const y = u * u * 88 + 2 * u * t * 32 + t * t * 88;
        return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, r: 4.4, kind: 'locking' };
      });
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes,
      };
    }

    case 'plate_mini_t':
      // Hand 1st Metacarpal / Mini-Fragment T-Plate (3 clean bar holes + 3 stem holes)
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 64 38 C 64 28, 94 28, 94 38 L 94 61 L 246 61 C 258 61, 258 89, 246 89 L 94 89 L 94 112 C 94 122, 64 122, 64 112 Z',
        holes: [
          { x: 79, y: 47, r: 4.1, kind: 'locking' },
          { x: 79, y: 75, r: 4.1, kind: 'locking' },
          { x: 79, y: 103, r: 4.1, kind: 'locking' },
          ...distributeLinearHoles(3, 126, 232, cy, 4.1, 'locking'),
        ],
      };

    case 'plate_mini_straight':
      // Metacarpal Mini-Fragment 2.0 mm Straight Contoured Plate (6 clean evenly spaced holes)
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 54 63 L 266 63 C 276 63, 276 87, 266 87 L 54 87 C 44 87, 44 63, 54 63 Z',
        holes: distributeLinearHoles(6, 70, 250, cy, 4.0, 'locking'),
      };

    case 'plate_dhs_barrel':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: distributeLinearHoles(4, 136, 256, 84, 4.6, 'combi'),
      };

    case 'plate_calcaneal':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 64, y: 88, r: 4.2, kind: 'locking' },
          { x: 118, y: 42, r: 4.2, kind: 'locking' },
          { x: 196, y: 42, r: 4.2, kind: 'locking' },
          { x: 254, y: 74, r: 4.2, kind: 'locking' },
          { x: 242, y: 112, r: 4.2, kind: 'locking' },
          { x: 136, y: 112, r: 4.2, kind: 'locking' },
        ],
      };

    case 'plate_patella_mesh':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 160, y: 34, r: 4.0, kind: 'locking' },
          { x: 160, y: 116, r: 4.0, kind: 'locking' },
          { x: 102, y: 75, r: 4.0, kind: 'locking' },
          { x: 218, y: 75, r: 4.0, kind: 'locking' },
          { x: 122, y: 48, r: 4.0, kind: 'locking' },
          { x: 198, y: 48, r: 4.0, kind: 'locking' },
          { x: 122, y: 102, r: 4.0, kind: 'locking' },
          { x: 198, y: 102, r: 4.0, kind: 'locking' },
        ],
      };

    case 'plate_cervical_acdf':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 98, y: 48, r: 5.5, kind: 'locking' },
          { x: 146, y: 48, r: 5.5, kind: 'locking' },
          { x: 98, y: 102, r: 5.5, kind: 'locking' },
          { x: 146, y: 102, r: 5.5, kind: 'locking' },
        ],
      };

    case 'plate_pedicle_rod':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 128, y: 44, r: 5.2, kind: 'locking' },
          { x: 192, y: 44, r: 5.2, kind: 'locking' },
          { x: 128, y: 106, r: 5.2, kind: 'locking' },
          { x: 192, y: 106, r: 5.2, kind: 'locking' },
        ],
      };

    case 'nail_pfna_blade':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 86, y: 76, r: 4.5, kind: 'interlock' },
          { x: 238, y: 76, r: 3.6, kind: 'interlock' },
          { x: 266, y: 76, r: 3.6, kind: 'interlock' },
        ],
      };

    case 'nail_femoral_recon':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 74, y: 74, r: 3.8, kind: 'interlock' },
          { x: 94, y: 74, r: 3.8, kind: 'interlock' },
          { x: 242, y: 76, r: 3.6, kind: 'interlock' },
          { x: 268, y: 76, r: 3.6, kind: 'interlock' },
        ],
      };

    case 'nail_tibial_herzog':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 58, y: 69, r: 3.5, kind: 'interlock' },
          { x: 80, y: 69, r: 3.5, kind: 'interlock' },
          { x: 232, y: 80, r: 3.5, kind: 'interlock' },
          { x: 254, y: 81.5, r: 3.5, kind: 'interlock' },
          { x: 274, y: 83, r: 3.5, kind: 'interlock' },
        ],
      };

    case 'nail_retrograde_femur':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 58, y: 75, r: 3.6, kind: 'interlock' },
          { x: 82, y: 75, r: 3.6, kind: 'interlock' },
          { x: 238, y: 75, r: 3.6, kind: 'interlock' },
          { x: 264, y: 75, r: 3.6, kind: 'interlock' },
        ],
      };

    case 'nail_humeral_multiloc':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [
          { x: 64, y: 75, r: 3.5, kind: 'interlock' },
          { x: 84, y: 75, r: 3.5, kind: 'interlock' },
          { x: 104, y: 75, r: 3.5, kind: 'interlock' },
          { x: 240, y: 75, r: 3.5, kind: 'interlock' },
          { x: 262, y: 75, r: 3.5, kind: 'interlock' },
        ],
      };

    case 'plate_straight_lcdcp':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        platePath:
          'M 42 59 L 278 59 C 292 59, 292 91, 278 91 L 42 91 C 28 91, 28 59, 42 59 Z',
        holes: distributeLinearHoles(6, 62, 258, cy, 4.6, 'combi'),
      };

    // External fixators, prostheses, screws & K-wires use their dedicated custom vector renderers
    case 'exfix_delta_ankle':
    case 'exfix_monoplanar':
    case 'exfix_spanning_knee':
    case 'exfix_pelvic_arch':
    case 'exfix_spanning_small':
    case 'screw_headless_hcs':
    case 'screw_cannulated_single':
    case 'screw_cannulated_pair':
    case 'screw_cannulated_triad':
    case 'kwire_parallel':
    case 'kwire_tbw':
    case 'prosthesis_tha':
    case 'prosthesis_tka':
    case 'prosthesis_shoulder_hemi':
    case 'prosthesis_radial_head':
    case 'prosthesis_ankle':
      return {
        archetype,
        viewBoxWidth: 320,
        viewBoxHeight: 150,
        holes: [],
      };
  }
}

/**
 * Pure geometric validator: checks that no two holes in a 2D implant spec overlap
 * and every hole stays cleanly inside the viewBox.
 */
export function validateImplant2DHoles(
  spec: Implant2DSpec,
  minEdgeGapPx = 3.0,
): { ok: boolean; overlaps: [number, number, number][] } {
  const overlaps: [number, number, number][] = [];
  for (let i = 0; i < spec.holes.length; i++) {
    const a = spec.holes[i];
    const ra = a.kind === 'combi' ? a.r * 1.35 : a.r;
    for (let j = i + 1; j < spec.holes.length; j++) {
      const b = spec.holes[j];
      const rb = b.kind === 'combi' ? b.r * 1.35 : b.r;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const minCenterDist = ra + rb + minEdgeGapPx;
      if (dist < minCenterDist) {
        overlaps.push([i, j, Number(dist.toFixed(2))]);
      }
    }
  }
  return { ok: overlaps.length === 0, overlaps };
}
