import type {
  Point2D,
  RadiologicalMetric,
  RegionId,
  RegionParams,
} from './types';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function distancePx(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function distanceMm(a: Point2D, b: Point2D, pxPerMm: number): number {
  if (pxPerMm <= 0) return 0;
  return Number((distancePx(a, b) / pxPerMm).toFixed(1));
}

export function threePointAngleDeg(a: Point2D, vertex: Point2D, b: Point2D): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v2x = b.x - vertex.x;
  const v2y = b.y - vertex.y;

  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 0;

  const dot = v1x * v2x + v1y * v2y;
  const cosTheta = clamp(dot / (mag1 * mag2), -1, 1);
  return Number(((Math.acos(cosTheta) * 180) / Math.PI).toFixed(1));
}

export function acuteAngleBetweenLinesDeg(
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  p4: Point2D
): number {
  const d1x = p2.x - p1.x;
  const d1y = p2.y - p1.y;
  const d2x = p4.x - p3.x;
  const d2y = p4.y - p3.y;

  const mag1 = Math.hypot(d1x, d1y);
  const mag2 = Math.hypot(d2x, d2y);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 0;

  const cosTheta = clamp(Math.abs(d1x * d2x + d1y * d2y) / (mag1 * mag2), 0, 1);
  return Number(((Math.acos(cosTheta) * 180) / Math.PI).toFixed(1));
}

export function classifyPauwels(angleDeg: number): string {
  if (angleDeg < 30) return 'Pauwels Type I (<30° · Stable compression)';
  if (angleDeg <= 50) return 'Pauwels Type II (30°–50° · Moderate shear)';
  return 'Pauwels Type III (>50° · High vertical shear)';
}

export function classifyGarden(presetId: string, displacement: number): string {
  if (presetId === 'normal' && displacement < 8) return 'Intact Proximal Femur';
  if (presetId === 'garden-1') return 'Garden I (Incomplete / Valgus Impacted)';
  if (presetId === 'garden-3') return 'Garden III (Complete, Partial Displacement)';
  if (presetId === 'garden-4') return 'Garden IV (Complete, Fully Displaced)';
  if (presetId === 'intertrochanteric') return 'AO 31-A2 (Intertrochanteric)';
  if (presetId === 'subtrochanteric') return 'AO 31-A3 (Subtrochanteric)';
  return displacement >= 65 ? 'Garden IV (Displaced)' : 'Garden III (Partial)';
}

/* ============================================================================
   AXIAL SPINE & PELVIS METRICS
============================================================================ */
export function computeCervicalSpineMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const kyph = clamp(params.secondary, -15, 30);
  const isJefferson = params.presetId === 'jefferson';
  const isHangman = params.presetId === 'hangman';
  const isOdontoid = params.presetId === 'odontoid-2';
  const isFacet = params.presetId === 'subaxial-facet';

  const adi = Number((2.0 + (isJefferson ? disp * 0.055 : isOdontoid ? disp * 0.03 : 0)).toFixed(1));
  const adiAbnormal = adi > 3.0;

  const antBroken = params.presetId !== 'normal' && disp >= 18;
  const spinolaminarBroken = (isHangman || isFacet) && disp >= 22;
  const canalPct = Math.round(clamp(100 - (isFacet ? disp * 0.48 : isHangman ? disp * 0.25 : disp * 0.2), 40, 100));

  return [
    {
      id: 'cspine-adi',
      lineKey: 'adi',
      name: 'Atlantodental Interval (ADI)',
      valueLabel: `${adi} mm`,
      normalRange: '≤ 3.0 mm (adult)',
      status: adiAbnormal ? 'abnormal' : 'normal',
      statusText: adiAbnormal ? 'TAL Disruption' : 'Normal',
      clinicalNote: 'Distance between anterior C1 arch and odontoid. >3 mm signals transverse alar ligament failure.',
      color: '#ef4444',
    },
    {
      id: 'cspine-avl',
      lineKey: 'avl',
      name: 'Anterior & Posterior Vertebral Lines',
      valueLabel: antBroken ? `Listhesis (${Math.round(disp * 0.08)} mm)` : 'Smooth Lordosis',
      normalRange: 'Smooth continuous curves',
      status: antBroken ? 'disrupted' : 'normal',
      statusText: antBroken ? 'Disrupted' : 'Normal',
      clinicalNote: 'Step-off along anterior or posterior vertebral cortices indicates translational instability or facet jump.',
      color: '#0ea5e9',
    },
    {
      id: 'cspine-spinolaminar',
      lineKey: 'spinolaminar',
      name: 'Spinolaminar Line',
      valueLabel: spinolaminarBroken ? 'Canal Step-Off' : 'Continuous Curve',
      normalRange: 'Smooth posterior canal border',
      status: spinolaminarBroken ? 'disrupted' : 'normal',
      statusText: spinolaminarBroken ? 'Disrupted' : 'Normal',
      clinicalNote: "Anterior border of spinous processes; breaks in Hangman's C2 pars fracture and jumped facets.",
      color: '#10b981',
    },
    {
      id: 'cspine-kyph',
      lineKey: 'cKyphosis',
      name: 'Focal Segmental Angle',
      valueLabel: `${kyph > 0 ? `+${kyph}° Kyph` : `${Math.abs(kyph)}° Lord`}`,
      normalRange: 'Lordotic (< 11° kyphosis)',
      status: kyph >= 11 || canalPct < 75 ? 'abnormal' : 'normal',
      statusText: kyph >= 11 ? 'Unstable Kyphosis' : 'Normal',
      clinicalNote: 'White & Panjabi criteria: >11° angulation or >3.5 mm translation signifies subaxial instability.',
      color: '#f59e0b',
    },
  ];
}

export function computeSpineMetrics(params: RegionParams): RadiologicalMetric[] {
  const collapse = clamp(params.displacement, 0, 100);
  const retropulsion = clamp(params.secondary, 0, 60);

  const isWedge = params.presetId === 'anterior-wedge';
  const isBurst = params.presetId === 'burst-retropulsion';
  const isChance = params.presetId === 'flexion-distraction';
  const isDisloc = params.presetId === 'tl-dislocation';

  const heightLossPct =
    params.presetId === 'normal'
      ? Math.round(collapse * 0.45)
      : isWedge
        ? Math.round(collapse * 0.58)
        : isBurst || isDisloc
          ? Math.round(collapse * 0.52)
          : Math.round(collapse * 0.35);

  const heightLossAbnormal = heightLossPct >= 20;
  const cobbAngle = Number(
    (3.5 + heightLossPct * 0.44 + (isChance || isDisloc ? collapse * 0.14 : 0)).toFixed(1)
  );
  const cobbAbnormal = cobbAngle > 15;
  const anteriorBroken = heightLossPct >= 15 || (isDisloc && collapse >= 15);
  const middleBroken =
    ((isBurst || isDisloc) && (retropulsion >= 12 || collapse >= 25)) ||
    (isChance && collapse >= 30);

  return [
    {
      id: 'spine-cobb',
      lineKey: 'cobb',
      name: 'Local Kyphosis (Cobb Angle)',
      valueLabel: `${cobbAngle}°`,
      normalRange: '0° – 10° (TL junction)',
      status: cobbAbnormal ? 'abnormal' : 'normal',
      statusText: cobbAngle >= 25 ? 'Severe Kyphosis' : cobbAbnormal ? 'Kyphotic' : 'Normal',
      clinicalNote:
        'Measured between superior endplate above and inferior endplate below fractured vertebra. >20°–30° suggests instability.',
      color: '#f59e0b',
    },
    {
      id: 'spine-height',
      lineKey: 'heightRatio',
      name: 'Anterior Height Loss',
      valueLabel: `${heightLossPct}%`,
      normalRange: '< 15% (A/P ratio ~1.0)',
      status: heightLossAbnormal ? 'abnormal' : 'normal',
      statusText: heightLossPct >= 50 ? 'Unstable (≥50%)' : heightLossAbnormal ? 'Compressed' : 'Normal',
      clinicalNote:
        'Percentage loss of anterior body height relative to posterior wall. ≥50% raises concern for PLC failure.',
      color: '#ef4444',
    },
    {
      id: 'spine-anterior',
      lineKey: 'anteriorLine',
      name: 'Anterior Spinal Line',
      valueLabel: anteriorBroken ? 'Anterior Step-Off' : 'Smooth Contour',
      normalRange: 'Continuous anterior margin',
      status: anteriorBroken ? 'disrupted' : 'normal',
      statusText: anteriorBroken ? 'Disrupted' : 'Normal',
      clinicalNote: 'Traces anterior vertebral cortices (Denis Anterior Column).',
      color: '#0ea5e9',
    },
    {
      id: 'spine-middle',
      lineKey: 'middleLine',
      name: 'Posterior Vertebral Line',
      valueLabel: middleBroken
        ? isBurst || isDisloc
          ? `Retropulsion (${Math.round(retropulsion)}%)`
          : 'Middle Column Widened'
        : 'Intact Canal Margin',
      normalRange: 'Unbroken posterior wall',
      status: middleBroken ? 'disrupted' : 'normal',
      statusText: middleBroken ? 'Canal Compromise' : 'Normal',
      clinicalNote: 'Denis Middle Column boundary; retropulsion differentiates unstable burst fracture from wedge.',
      color: '#10b981',
    },
  ];
}

export function computePelvisMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const elev = clamp(params.secondary, 0, 35);
  const isAPC = params.presetId === 'apc-open-book';
  const isLC = params.presetId === 'lc-compression';
  const isVS = params.presetId === 'vertical-shear';
  const isAcetab = params.presetId === 'acetabular-transverse';

  const symphMm = isAPC
    ? Number((4.5 + disp * 0.36).toFixed(1))
    : isLC
      ? Number(Math.max(0, 4.5 - disp * 0.05).toFixed(1))
      : isVS
        ? Number((4.5 + disp * 0.2).toFixed(1))
        : 4.5;

  const symphAbnormal = symphMm > 10 || (isLC && disp >= 25);
  const iliopectinealBroken = (isAcetab || isLC || isVS) && disp >= 20;
  const ilioischialBroken = (isAcetab || isVS) && disp >= 22;
  const siBroken = (isAPC && disp >= 35) || (isVS && (disp >= 20 || elev >= 8));

  return [
    {
      id: 'pelvis-symphysis',
      lineKey: 'symphysis',
      name: 'Pubic Symphysis Width',
      valueLabel: isLC && disp >= 25 ? 'Rami Overlap' : `${symphMm} mm`,
      normalRange: '≤ 5 mm (< 25 mm APC I)',
      status: symphAbnormal ? 'abnormal' : 'normal',
      statusText: symphMm >= 25 ? 'APC II/III (>25 mm)' : symphAbnormal ? 'Disrupted' : 'Normal',
      clinicalNote: 'Symphysis diastasis >2.5 cm indicates anterior SI and sacrospinous ligament failure (open-book).',
      color: '#ef4444',
    },
    {
      id: 'pelvis-iliopectineal',
      lineKey: 'iliopectineal',
      name: 'Iliopectineal Line (Ant. Col)',
      valueLabel: iliopectinealBroken ? 'Interrupted' : 'Intact Arc',
      normalRange: 'Continuous pelvic brim',
      status: iliopectinealBroken ? 'disrupted' : 'normal',
      statusText: iliopectinealBroken ? 'Ant. Column Fx' : 'Normal',
      clinicalNote: 'Defines anterior column of the acetabulum and pelvic brim on AP pelvis.',
      color: '#0ea5e9',
    },
    {
      id: 'pelvis-ilioischial',
      lineKey: 'ilioischial',
      name: "Ilioischial Line (Kohler's)",
      valueLabel: ilioischialBroken ? 'Interrupted' : 'Intact Line',
      normalRange: 'Continuous posterior column',
      status: ilioischialBroken ? 'disrupted' : 'normal',
      statusText: ilioischialBroken ? 'Post. Column Fx' : 'Normal',
      clinicalNote: 'Defines posterior acetabular column; disrupted in transverse and both-column fractures.',
      color: '#f59e0b',
    },
    {
      id: 'pelvis-si',
      lineKey: 'siSymmetry',
      name: 'SI Joint & Vertical Symmetry',
      valueLabel: elev >= 5 ? `Shift +${elev} mm` : siBroken ? 'SI Widened' : 'Symmetric',
      normalRange: '< 4 mm SI · 0 mm vertical',
      status: siBroken || elev >= 8 ? 'disrupted' : 'normal',
      statusText: elev >= 10 ? 'Vertical Shear' : siBroken ? 'SI Diastasis' : 'Normal',
      clinicalNote: 'Posterior ring elevation >1 cm indicates complete vertical shear instability (AO 61-C).',
      color: '#10b981',
    },
  ];
}

/* ============================================================================
   UPPER LIMB METRICS
============================================================================ */
export function computeClavicleMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const shorten = clamp(params.secondary, 0, 32);
  const isAC = params.presetId === 'ac-rockwood';
  const isNeer = params.presetId === 'distal-neer2';
  const isScap = params.presetId === 'scapular-neck';

  const ccDist = Number(
    (11.5 + (isAC ? disp * 0.14 : isNeer ? disp * 0.11 : disp * 0.02)).toFixed(1)
  );
  const ccAbnormal = ccDist > 14.5;
  const gpa = Number((38 - (isScap ? disp * 0.26 : 0)).toFixed(1));
  const gpaAbnormal = gpa < 22;
  const acAligned = !(isAC && disp >= 18);

  return [
    {
      id: 'clav-cc',
      lineKey: 'ccDist',
      name: 'Coracoclavicular (CC) Distance',
      valueLabel: `${ccDist} mm`,
      normalRange: '11.0 – 13.0 mm',
      status: ccAbnormal ? 'abnormal' : 'normal',
      statusText: ccAbnormal ? 'CC Ligament Tear' : 'Normal',
      clinicalNote: 'Widening >25–50% over normal confirms coracoclavicular ligament rupture (Rockwood III–V / Neer II).',
      color: '#ef4444',
    },
    {
      id: 'clav-shorten',
      lineKey: 'clavShorten',
      name: 'Clavicular Shortening',
      valueLabel: `${shorten} mm`,
      normalRange: '< 20 mm (operative threshold)',
      status: shorten >= 20 ? 'abnormal' : 'normal',
      statusText: shorten >= 20 ? '≥20 mm (ORIF Ind.)' : 'Acceptable',
      clinicalNote: 'Shortening ≥20 mm or >100% displacement is a relative surgical indication in active midshaft fractures.',
      color: '#f59e0b',
    },
    {
      id: 'clav-ac',
      lineKey: 'acLine',
      name: 'AC Joint Inferior Alignment',
      valueLabel: acAligned ? 'Collinear' : `Elevated +${Math.round(disp * 0.18)} mm`,
      normalRange: 'Inferior margins collinear',
      status: acAligned ? 'normal' : 'disrupted',
      statusText: acAligned ? 'Congruent' : 'AC Dislocated',
      clinicalNote: 'Inferior cortex of distal clavicle should align smoothly with inferior acromion.',
      color: '#0ea5e9',
    },
    {
      id: 'clav-gpa',
      lineKey: 'gpa',
      name: 'Glenopolar Angle (GPA)',
      valueLabel: `${gpa}°`,
      normalRange: '30° – 45° (>22° stable)',
      status: gpaAbnormal ? 'abnormal' : 'normal',
      statusText: gpaAbnormal ? 'Medialized Neck' : 'Normal',
      clinicalNote: 'Angle between glenoid axis and line to inferior scapular pole; <20°–22° indicates malaligned scapular neck.',
      color: '#10b981',
    },
  ];
}

export function computeShoulderMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const varusShift = clamp(params.secondary, -15, 30);
  const isAnterior = params.presetId === 'anterior-subcoracoid';
  const isPosterior = params.presetId === 'posterior-lightbulb';
  const isInferior = params.presetId === 'inferior-luxatio';
  const isNeerFx = params.presetId === 'neer-2-surgical' || params.presetId === 'neer-3-4-part';

  const moloneyBroken = params.presetId !== 'normal' && disp >= 16;

  let ahi = 10.2;
  if (isAnterior) ahi = Number((10.2 + disp * 0.14).toFixed(1));
  else if (isInferior) ahi = Number((10.2 + disp * 0.24).toFixed(1));
  else if (isNeerFx) ahi = Number((10.2 + disp * 0.05).toFixed(1));
  else if (isPosterior) ahi = Number((10.2 - disp * 0.03).toFixed(1));

  const ahiNormal = ahi >= 7.0 && ahi <= 14.0;

  const congruenceLost = !isNeerFx && params.presetId !== 'normal' && disp >= 20;
  const congruenceLabel = isNeerFx
    ? 'Head Seated · Neck Fx'
    : !congruenceLost
      ? 'Congruent Parallel Rim'
      : isAnterior
        ? 'Subcoracoid Overlap'
        : isPosterior
          ? 'Vacant Glenoid Sign'
          : 'Inferior Subglenoid';

  const hnsa = Number((135 - varusShift * 0.9).toFixed(1));
  const hnsaNormal = hnsa >= 130 && hnsa <= 140;

  return [
    {
      id: 'shoulder-moloney',
      lineKey: 'moloney',
      name: "Moloney's Arch",
      valueLabel: moloneyBroken ? 'Arch Broken' : 'Smooth Arch',
      normalRange: 'Continuous scapulohumeral curve',
      status: moloneyBroken ? 'disrupted' : 'normal',
      statusText: moloneyBroken ? 'Disrupted' : 'Normal',
      clinicalNote:
        'Smooth Gothic arch connecting lateral scapular border to medial surgical neck of humerus.',
      color: '#0ea5e9',
    },
    {
      id: 'shoulder-congruence',
      lineKey: 'congruence',
      name: 'Glenohumeral Rim Line',
      valueLabel: congruenceLabel,
      normalRange: 'Parallel humeral head & glenoid',
      status: congruenceLost ? 'disrupted' : 'normal',
      statusText: congruenceLost ? 'Dislocated' : 'Congruent',
      clinicalNote: 'Humeral head sits concentrically opposite glenoid; loss signals anterior/posterior dislocation.',
      color: '#ef4444',
    },
    {
      id: 'shoulder-ahi',
      lineKey: 'ahi',
      name: 'Acromiohumeral Interval',
      valueLabel: `${ahi} mm`,
      normalRange: '7.0 – 14.0 mm',
      status: ahiNormal ? 'normal' : 'abnormal',
      statusText: ahi > 14 ? 'Widened' : ahi < 7 ? 'Narrowed' : 'Normal',
      clinicalNote: '<7 mm signals cuff tear; >14 mm occurs with inferior/anterior dislocation.',
      color: '#f59e0b',
    },
    {
      id: 'shoulder-nsa',
      lineKey: 'humeralNsa',
      name: 'Humeral Neck-Shaft Angle',
      valueLabel: `${hnsa}°`,
      normalRange: '130° – 140°',
      status: hnsaNormal ? 'normal' : 'abnormal',
      statusText: hnsa < 130 ? 'Varus Collapse' : hnsa > 140 ? 'Valgus Tilt' : 'Normal',
      clinicalNote: 'Key Neer fracture reduction target; varus collapse (<120°) risks impingement & fixation failure.',
      color: '#10b981',
    },
  ];
}

export function computeHumeralShaftMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const shorten = clamp(params.secondary, 0, 40);

  const varusDeg = Number((disp * 0.38).toFixed(1));
  const apBowDeg = Number((disp * 0.28).toFixed(1));
  const contactPct = Math.max(0, Math.round(100 - disp * 0.85));

  return [
    {
      id: 'hshaft-varus',
      lineKey: 'hVarus',
      name: 'Coronal Varus / Valgus',
      valueLabel: `${varusDeg}°`,
      normalRange: '≤ 30° acceptable (Klenerman)',
      status: varusDeg > 30 ? 'abnormal' : 'normal',
      statusText: varusDeg > 30 ? 'Exceeds 30°' : 'Acceptable',
      clinicalNote: 'Humeral shaft tolerates up to 30° varus/valgus due to wide shoulder ROM.',
      color: '#f59e0b',
      applicableViews: ['ap'],
    },
    {
      id: 'hshaft-bow',
      lineKey: 'hBow',
      name: 'Anterior / Posterior Bowing',
      valueLabel: `${apBowDeg}°`,
      normalRange: '≤ 20° acceptable',
      status: apBowDeg > 20 ? 'abnormal' : 'normal',
      statusText: apBowDeg > 20 ? 'Exceeds 20°' : 'Acceptable',
      clinicalNote: 'Sagittal bowing >20° becomes cosmetically and functionally unacceptable.',
      color: '#0ea5e9',
      applicableViews: ['lateral'],
    },
    {
      id: 'hshaft-shorten',
      lineKey: 'hShorten',
      name: 'Humeral Shortening',
      valueLabel: `${shorten} mm`,
      normalRange: '≤ 30 mm (3 cm)',
      status: shorten > 30 ? 'abnormal' : 'normal',
      statusText: shorten > 30 ? '>3 cm Shortening' : 'Acceptable',
      clinicalNote: 'Up to 3 cm bayonet shortening is functionally tolerated in closed functional bracing.',
      color: '#ef4444',
    },
    {
      id: 'hshaft-contact',
      lineKey: 'hContact',
      name: 'Cortical Apposition',
      valueLabel: `${contactPct}%`,
      normalRange: '≥ 50% contact preferred',
      status: contactPct < 35 ? 'disrupted' : 'normal',
      statusText: contactPct < 35 ? 'Low Contact' : 'Adequate',
      clinicalNote: 'Distal-third Holstein-Lewis spiral fractures carry a high incidence of radial nerve neuropraxia.',
      color: '#10b981',
    },
  ];
}

export function computeElbowMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const varusTilt = clamp(params.secondary, -15, 22);

  const isExtSupra = params.presetId === 'supracondylar-ext';
  const isIntercond = params.presetId === 'intercondylar-ty';
  const isRadialDisloc = params.presetId === 'radial-head-disloc';
  const isOlecranon = params.presetId === 'olecranon-mayo';
  const isMason = params.presetId === 'radial-head-mason';

  const ahlDisrupted = (isExtSupra || isIntercond) && disp >= 20;
  const ahlValue = !ahlDisrupted
    ? 'Middle 1/3 Capitellum'
    : disp > 55
      ? 'Anterior to Capitellum'
      : 'Anterior 1/3 Capitellum';

  const rclDisrupted = (isRadialDisloc && disp >= 18) || (isMason && disp >= 50);

  const baumann = Number((72.0 + varusTilt * 0.9 + (isExtSupra || isIntercond ? disp * 0.08 : 0)).toFixed(1));
  const baumannNormal = baumann >= 64 && baumann <= 81;
  const carrying = Number((12.5 - varusTilt * 0.85).toFixed(1));
  const carryingNormal = carrying >= 5 && carrying <= 18;

  const olecranonGap = isOlecranon ? Number((disp * 0.14).toFixed(1)) : 0;

  return [
    {
      id: 'elbow-ahl',
      lineKey: 'ahl',
      name: 'Anterior Humeral Line',
      valueLabel: ahlValue,
      normalRange: 'Middle 1/3 of capitellum',
      status: ahlDisrupted ? 'disrupted' : 'normal',
      statusText: ahlDisrupted ? 'Disrupted' : 'Normal',
      clinicalNote: 'Line along anterior humeral cortex; misses anteriorly in extension supracondylar fractures.',
      color: '#0ea5e9',
      applicableViews: ['lateral'],
    },
    {
      id: 'elbow-rcl',
      lineKey: 'rcl',
      name: 'Radiocapitellar Line',
      valueLabel: rclDisrupted ? 'Misses Capitellum' : 'Bisects Capitellum',
      normalRange: 'Bisects capitellum in all views',
      status: rclDisrupted ? 'disrupted' : 'normal',
      statusText: rclDisrupted ? (isMason ? 'Head Displaced' : 'Dislocated') : 'Normal',
      clinicalNote: 'Axis through radial neck must bisect capitellum on every view (Monteggia check).',
      color: '#ef4444',
      applicableViews: ['lateral', 'ap'],
    },
    {
      id: 'elbow-olecranon',
      lineKey: 'olecranonGap',
      name: 'Olecranon Articular Gap',
      valueLabel: isOlecranon ? `${olecranonGap} mm` : 'Intact Trochlear Notch',
      normalRange: '< 2.0 mm step/gap',
      status: olecranonGap > 2.0 ? 'abnormal' : 'normal',
      statusText: olecranonGap > 2.0 ? 'Extensor Disrupted' : 'Normal',
      clinicalNote: 'Triceps pull causes diastasis (>2 mm indicates operative tension-band or plate fixation).',
      color: '#f59e0b',
      applicableViews: ['lateral'],
    },
    {
      id: 'elbow-baumann',
      lineKey: 'baumann',
      name: "Baumann's Angle",
      valueLabel: `${baumann}°`,
      normalRange: '64° – 81°',
      status: baumannNormal ? 'normal' : 'abnormal',
      statusText: baumann > 81 ? 'Cubitus Varus' : baumann < 64 ? 'Cubitus Valgus' : 'Normal',
      clinicalNote: 'Elevated angle (>81°) warns of cubitus varus malalignment.',
      color: '#f59e0b',
      applicableViews: ['ap'],
    },
    {
      id: 'elbow-carrying',
      lineKey: 'carrying',
      name: 'Carrying Angle',
      valueLabel: `${carrying}°`,
      normalRange: '10° – 15° valgus',
      status: carryingNormal ? 'normal' : 'abnormal',
      statusText: carrying < 5 ? 'Varus Deformity' : carrying > 18 ? 'Excess Valgus' : 'Normal',
      clinicalNote: 'Physiological valgus angle between humerus and ulna in extension.',
      color: '#10b981',
      applicableViews: ['ap'],
    },
  ];
}

export function computeForearmMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const ang = clamp(params.secondary, 0, 28);
  const isMonteggia = params.presetId === 'monteggia-bado1';
  const isGaleazzi = params.presetId === 'galeazzi';

  const prujDislocated = isMonteggia && disp >= 18;
  const drujDislocated = isGaleazzi && disp >= 18;
  const radialBowLost = params.presetId !== 'normal' && params.presetId !== 'nightstick-ulna' && disp >= 25;

  return [
    {
      id: 'forearm-bow',
      lineKey: 'radialBow',
      name: 'Radial Bow Integrity',
      valueLabel: radialBowLost ? `Angulated ${ang}°` : 'Preserved Bow',
      normalRange: '< 10° angulation',
      status: ang >= 10 || radialBowLost ? 'abnormal' : 'normal',
      statusText: ang >= 10 ? 'Lost Pronation/Sup.' : 'Normal',
      clinicalNote: 'Restoring the anatomical radial bow is essential to preserve forearm pronation and supination.',
      color: '#f59e0b',
    },
    {
      id: 'forearm-pruj',
      lineKey: 'pruj',
      name: 'PRUJ / Radiocapitellar Line',
      valueLabel: prujDislocated ? 'Radial Head Dislocated' : 'Reduced',
      normalRange: 'Coaxial with capitellum',
      status: prujDislocated ? 'disrupted' : 'normal',
      statusText: prujDislocated ? 'Monteggia Lesion' : 'Normal',
      clinicalNote: 'Always image the elbow in proximal ulnar fractures to rule out Monteggia dislocation.',
      color: '#ef4444',
    },
    {
      id: 'forearm-druj',
      lineKey: 'druj',
      name: 'DRUJ Congruence',
      valueLabel: drujDislocated ? 'DRUJ Widened / Subluxed' : 'Congruent',
      normalRange: 'Aligned distal ulna & sigmoid notch',
      status: drujDislocated ? 'disrupted' : 'normal',
      statusText: drujDislocated ? 'Galeazzi Lesion' : 'Normal',
      clinicalNote: 'Always image the wrist in distal-third radial shaft fractures to detect Galeazzi DRUJ disruption.',
      color: '#0ea5e9',
    },
    {
      id: 'forearm-ang',
      lineKey: 'forearmAxis',
      name: 'Shaft Axis Deviation',
      valueLabel: `${ang}°`,
      normalRange: '< 10° (adults)',
      status: ang >= 10 ? 'abnormal' : 'normal',
      statusText: ang >= 10 ? 'ORIF Indicated' : 'Acceptable',
      clinicalNote: 'Adult both-bone forearm fractures behave as intra-articular joints requiring anatomic ORIF.',
      color: '#10b981',
    },
  ];
}

export function computeDistalRadiusMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const shorten = clamp(params.secondary, 0, 12);
  const isColles = params.presetId === 'colles';
  const isSmith = params.presetId === 'smith';
  const isBarton = params.presetId === 'barton-volar';
  const isC3 = params.presetId === 'comminuted-c3';

  // Volar tilt: normal +11° volar; Colles/C3 tilt dorsally (-); Smith/Barton tilt further volar (+)
  let volarTilt = 11.5;
  if (isColles || isC3) volarTilt = Number((11.5 - disp * 0.36).toFixed(1));
  else if (isSmith || isBarton) volarTilt = Number((11.5 + disp * 0.28).toFixed(1));

  const tiltNormal = volarTilt >= 0 && volarTilt <= 20;
  const radialIncl = Number((22.5 - shorten * 1.15 - (isC3 ? disp * 0.06 : 0)).toFixed(1));
  const inclNormal = radialIncl >= 15 && radialIncl <= 26;
  const radialHeight = Number(Math.max(2, 11.5 - shorten).toFixed(1));
  const ulnarVar = Number((-0.5 + shorten * 0.72).toFixed(1));

  return [
    {
      id: 'dr-volar-tilt',
      lineKey: 'volarTilt',
      name: 'Volar (Palmar) Tilt',
      valueLabel: volarTilt < 0 ? `${Math.abs(volarTilt)}° Dorsal` : `${volarTilt}° Volar`,
      normalRange: '11° – 12° volar (0°–20°)',
      status: tiltNormal ? 'normal' : 'abnormal',
      statusText: volarTilt < 0 ? 'Dorsal Tilt (Colles)' : volarTilt > 20 ? 'Volar Collapse' : 'Normal',
      clinicalNote: 'Measured on true lateral wrist; dorsal tilt >10°–20° impairs grip strength and DRUJ mechanics.',
      color: '#0ea5e9',
      applicableViews: ['lateral'],
    },
    {
      id: 'dr-inclination',
      lineKey: 'radialIncl',
      name: 'Radial Inclination',
      valueLabel: `${radialIncl}°`,
      normalRange: '22° – 23° (15°–25°)',
      status: inclNormal ? 'normal' : 'abnormal',
      statusText: inclNormal ? 'Normal' : 'Flattened (<15°)',
      clinicalNote: 'Angle between radial styloid–lunate fossa line and perpendicular to radial shaft on PA view.',
      color: '#f59e0b',
      applicableViews: ['pa'],
    },
    {
      id: 'dr-height',
      lineKey: 'radialHeight',
      name: 'Radial Height',
      valueLabel: `${radialHeight} mm`,
      normalRange: '11 – 12 mm (>5 mm loss abn.)',
      status: radialHeight < 7.0 ? 'abnormal' : 'normal',
      statusText: radialHeight < 7.0 ? 'Shortened' : 'Normal',
      clinicalNote: 'Vertical distance from radial styloid tip to ulnar head articular surface on PA view.',
      color: '#10b981',
      applicableViews: ['pa'],
    },
    {
      id: 'dr-ulnar-var',
      lineKey: 'ulnarVar',
      name: 'Ulnar Variance',
      valueLabel: `${ulnarVar >= 0 ? '+' : ''}${ulnarVar} mm`,
      normalRange: '-2.0 to +2.0 mm',
      status: Math.abs(ulnarVar) > 2.5 ? 'abnormal' : 'normal',
      statusText: ulnarVar > 2.5 ? 'Ulnar Impaction' : 'Neutral',
      clinicalNote: 'Positive ulnar variance (>+2.5 mm) reflects radial shortening and causes ulnocarpal impaction.',
      color: '#ef4444',
      applicableViews: ['pa', 'lateral'],
    },
  ];
}

export function computeWristMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const dorsalTilt = clamp(params.secondary, 0, 45);

  const isScaphoid = params.presetId === 'scaphoid-waist';
  const isSL = params.presetId === 'sl-dissociation';
  const isPerilunate = params.presetId === 'perilunate';
  const isLunate = params.presetId === 'lunate-disloc';

  const gilulaBroken =
    ((isPerilunate || isLunate) && disp >= 16) ||
    (isSL && disp >= 25) ||
    (isScaphoid && disp >= 35);

  const slGap = Number(
    (1.8 + (isSL ? disp * 0.045 : isPerilunate || isLunate ? disp * 0.035 : disp * 0.01)).toFixed(1)
  );
  const slGapAbnormal = slGap > 3.0;

  const slAngle = Number(
    (
      46 +
      (isSL ? disp * 0.32 : isPerilunate ? disp * 0.25 : isLunate ? disp * 0.42 : isScaphoid ? disp * 0.2 : 0) +
      dorsalTilt * 0.45
    ).toFixed(1)
  );
  const slAngleAbnormal = slAngle > 60 || slAngle < 30;

  const coaxialBroken = (isPerilunate || isLunate) && disp >= 18;
  const coaxialValue = !coaxialBroken
    ? 'Collinear (Apple in Cup)'
    : isLunate
      ? 'Spilled Teacup (Volar Lunate)'
      : 'Dorsal Capitate Shift';

  return [
    {
      id: 'wrist-gilula',
      lineKey: 'gilula',
      name: "Gilula's Arcs (I–III)",
      valueLabel: gilulaBroken ? 'Step-Off Present' : '3 Smooth Arcs',
      normalRange: '3 smooth parallel carpal arcs',
      status: gilulaBroken ? 'disrupted' : 'normal',
      statusText: gilulaBroken ? 'Disrupted' : 'Normal',
      clinicalNote: 'Three concentric carpal arcs on PA view; break in perilunate, lunate, or displaced scaphoid injuries.',
      color: '#0ea5e9',
      applicableViews: ['pa'],
    },
    {
      id: 'wrist-sl-gap',
      lineKey: 'slGap',
      name: 'Scapholunate (SL) Gap',
      valueLabel: `${slGap} mm`,
      normalRange: '≤ 3.0 mm',
      status: slGapAbnormal ? 'abnormal' : 'normal',
      statusText: slGapAbnormal ? 'Terry Thomas Sign' : 'Normal',
      clinicalNote: 'Widening >3 mm indicates scapholunate interosseous ligament tear (Mayfield I).',
      color: '#ef4444',
      applicableViews: ['pa'],
    },
    {
      id: 'wrist-coaxial',
      lineKey: 'coaxial',
      name: 'Radius–Lunate–Capitate Axis',
      valueLabel: coaxialValue,
      normalRange: 'Coaxial on true lateral',
      status: coaxialBroken ? 'disrupted' : 'normal',
      statusText: coaxialBroken ? 'Dislocated' : 'Normal',
      clinicalNote: 'Capitate shifts dorsally in perilunate dislocation; lunate tilts volarly in lunate dislocation.',
      color: '#10b981',
      applicableViews: ['lateral'],
    },
    {
      id: 'wrist-sl-angle',
      lineKey: 'slAngle',
      name: 'Scapholunate Angle',
      valueLabel: `${slAngle}°`,
      normalRange: '30° – 60°',
      status: slAngleAbnormal ? 'abnormal' : 'normal',
      statusText: slAngle > 60 ? 'DISI Instability' : slAngle < 30 ? 'VISI' : 'Normal',
      clinicalNote: '>60° signifies Dorsal Intercalated Segment Instability (DISI).',
      color: '#f59e0b',
      applicableViews: ['lateral'],
    },
  ];
}

export function computeHandMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const tilt = clamp(params.secondary, 0, 65);
  const isBoxer = params.presetId === 'boxers-5th';
  const isBennett = params.presetId === 'bennett';
  const isRolando = params.presetId === 'rolando';
  const isMallet = params.presetId === 'mallet-phalanx';

  const mcAngle = isBoxer ? tilt : Math.round(tilt * 0.4);
  const cmcStep = isBennett || isRolando ? Number((disp * 0.055).toFixed(1)) : 0;
  const malletLag = isMallet ? Math.round(tilt * 0.85) : 0;
  const cascadeBroken = params.presetId !== 'normal' && disp >= 25;

  return [
    {
      id: 'hand-mc-angle',
      lineKey: 'mcAngle',
      name: '5th MC Neck Angulation',
      valueLabel: `${mcAngle}°`,
      normalRange: '< 30° – 40° (5th ray)',
      status: mcAngle > 40 ? 'abnormal' : 'normal',
      statusText: mcAngle > 40 ? 'Excessive Apex-Dorsal' : 'Acceptable',
      clinicalNote: "5th metacarpal tolerates up to 40° apex-dorsal angulation (2nd/3rd tolerate only 10°–15°).",
      color: '#f59e0b',
    },
    {
      id: 'hand-cmc',
      lineKey: 'cmcStep',
      name: '1st CMC Articular Step-Off',
      valueLabel: `${cmcStep} mm`,
      normalRange: '< 1.0 – 2.0 mm',
      status: cmcStep >= 2.0 ? 'abnormal' : 'normal',
      statusText: cmcStep >= 2.0 ? 'Unstable Subluxation' : 'Congruent',
      clinicalNote: "In Bennett's/Rolando fractures, APL pulls the 1st MC shaft proximally requiring anatomic reduction.",
      color: '#ef4444',
    },
    {
      id: 'hand-cascade',
      lineKey: 'cascade',
      name: 'Metacarpal Cascade Alignment',
      valueLabel: cascadeBroken ? 'Shortened / Angulated' : 'Smooth Cascade',
      normalRange: 'Convergent toward scaphoid',
      status: cascadeBroken ? 'disrupted' : 'normal',
      statusText: cascadeBroken ? 'Disrupted' : 'Normal',
      clinicalNote: 'All flexed fingers should point toward the scaphoid tubercle; malrotation causes scissoring.',
      color: '#0ea5e9',
    },
    {
      id: 'hand-mallet',
      lineKey: 'malletLag',
      name: 'DIP Joint Extensor Lag',
      valueLabel: isMallet ? `${malletLag}° Droop` : '0° (Full Ext.)',
      normalRange: '0° (congruent DIP)',
      status: malletLag >= 15 ? 'abnormal' : 'normal',
      statusText: malletLag >= 15 ? 'Mallet Deformity' : 'Normal',
      clinicalNote: 'Bony mallet involving >30% articular surface with volar subluxation requires pinning.',
      color: '#10b981',
    },
  ];
}

/* ============================================================================
   LOWER LIMB METRICS
============================================================================ */
export function computeHipMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const pauwelsAngle = clamp(params.secondary, 20, 72);
  const isNormalPreset = params.presetId === 'normal';
  const isValgusImpacted = params.presetId === 'garden-1';

  let nsa = 130;
  if (isValgusImpacted) nsa = Number((130 + disp * 0.2).toFixed(1));
  else nsa = Number((130 - disp * 0.32).toFixed(1));

  const nsaNormal = nsa >= 125 && nsa <= 135;
  const shentonBroken = (!isNormalPreset || disp >= 16) && disp >= 16;
  const stepOffMm = shentonBroken ? Number(((disp - 10) * 0.22).toFixed(1)) : 0;
  const hasFracture = !isNormalPreset || disp > 5;
  const pauwelsStatus = !hasFracture
    ? 'normal'
    : pauwelsAngle > 50
      ? 'abnormal'
      : pauwelsAngle >= 30
        ? 'disrupted'
        : 'normal';
  const kleinAbnormal = !isValgusImpacted && disp >= 38;

  return [
    {
      id: 'hip-shenton',
      lineKey: 'shenton',
      name: "Shenton's Line",
      valueLabel: shentonBroken ? `Step-off ${stepOffMm} mm` : 'Continuous Arc',
      normalRange: 'Smooth unbroken arc',
      status: shentonBroken ? 'disrupted' : 'normal',
      statusText: shentonBroken ? 'Disrupted' : 'Normal',
      clinicalNote: 'Traces inferior femoral neck to superior obturator foramen. Breaks in displaced fractures.',
      color: '#0ea5e9',
    },
    {
      id: 'hip-nsa',
      lineKey: 'nsa',
      name: 'Neck-Shaft Angle (CCD)',
      valueLabel: `${nsa}°`,
      normalRange: '125° – 135°',
      status: nsaNormal ? 'normal' : 'abnormal',
      statusText: nsa < 125 ? 'Coxa Vara' : nsa > 135 ? 'Coxa Valga' : 'Normal',
      clinicalNote: 'Varus collapse (<125°) increases cutout risk in both neck and intertrochanteric fractures.',
      color: '#f59e0b',
    },
    {
      id: 'hip-pauwels',
      lineKey: 'pauwels',
      name: "Pauwels' Angle",
      valueLabel: hasFracture ? `${pauwelsAngle}°` : 'No Fracture',
      normalRange: '<30° I · 30–50° II · >50° III',
      status: pauwelsStatus,
      statusText: !hasFracture
        ? 'Intact'
        : pauwelsAngle > 50
          ? 'Type III High Shear'
          : pauwelsAngle >= 30
            ? 'Type II Moderate'
            : 'Type I Stable',
      clinicalNote: 'Angle of fracture plane to horizontal; >50° indicates high vertical shear forces.',
      color: '#ef4444',
    },
    {
      id: 'hip-klein',
      lineKey: 'klein',
      name: "Klein's Line",
      valueLabel: kleinAbnormal ? 'Misses Epiphysis' : 'Intersects Head',
      normalRange: 'Intersects lateral head',
      status: kleinAbnormal ? 'abnormal' : 'normal',
      statusText: kleinAbnormal ? 'Abnormal' : 'Normal',
      clinicalNote: 'Superior femoral neck tangent should intersect lateral femoral epiphysis.',
      color: '#10b981',
    },
  ];
}

export function computeFemoralShaftMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const shorten = clamp(params.secondary, 0, 45);
  const varusDeg = Number((disp * 0.26).toFixed(1));
  const madMm = Number((disp * 0.24).toFixed(1));
  const contactPct = Math.max(0, Math.round(100 - disp * 0.9));

  return [
    {
      id: 'fshaft-varus',
      lineKey: 'fVarus',
      name: 'Coronal Varus / Valgus',
      valueLabel: `${varusDeg}°`,
      normalRange: '< 5° – 10° acceptable',
      status: varusDeg > 10 ? 'abnormal' : 'normal',
      statusText: varusDeg > 10 ? 'Varus Malalignment' : 'Acceptable',
      clinicalNote: 'Adductors pull distal femur medially causing varus; restore within 5°–10° during IM nailing.',
      color: '#f59e0b',
    },
    {
      id: 'fshaft-shorten',
      lineKey: 'fShorten',
      name: 'Femoral Shortening',
      valueLabel: `${shorten} mm`,
      normalRange: '< 15 mm (1.5 cm)',
      status: shorten > 15 ? 'abnormal' : 'normal',
      statusText: shorten > 15 ? 'Leg Length Discrep.' : 'Acceptable',
      clinicalNote: 'Winquist III/IV comminuted fractures require static interlocking screws to prevent shortening.',
      color: '#ef4444',
    },
    {
      id: 'fshaft-mad',
      lineKey: 'fMad',
      name: 'Mechanical Axis Deviation',
      valueLabel: `${madMm} mm`,
      normalRange: '0 – 10 mm medial',
      status: madMm > 12 ? 'disrupted' : 'normal',
      statusText: madMm > 12 ? 'Axis Shifted' : 'Aligned',
      clinicalNote: 'Line from femoral head center to ankle center should pass near the knee joint center.',
      color: '#0ea5e9',
    },
    {
      id: 'fshaft-contact',
      lineKey: 'fContact',
      name: 'Cortical Stability',
      valueLabel: `${contactPct}%`,
      normalRange: '≥ 50% (Winquist I–II)',
      status: contactPct < 50 ? 'abnormal' : 'normal',
      statusText: contactPct < 50 ? 'Axially Unstable' : 'Stable',
      clinicalNote: 'Winquist-Hansen classification grades diaphyseal comminution from <25% (I) to circumferential (IV).',
      color: '#10b981',
    },
  ];
}

export function computeDistalFemurMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const tilt = clamp(params.secondary, -15, 25);
  const isHoffa = params.presetId === 'hoffa-33b3';
  const isC2 = params.presetId === 'intercondylar-33c2';

  const aldfa = Number((81 + tilt * 0.7).toFixed(1));
  const aldfaNormal = aldfa >= 78 && aldfa <= 84;
  const stepMm = isHoffa || isC2 ? Number((disp * 0.085).toFixed(1)) : 0;
  const extTilt = Number((tilt + (params.presetId === 'supracondylar-33a' ? disp * 0.14 : 0)).toFixed(1));

  return [
    {
      id: 'df-aldfa',
      lineKey: 'aldfa',
      name: 'Anatomic LDFA (aLDFA)',
      valueLabel: `${aldfa}°`,
      normalRange: '79° – 83° (mean 81°)',
      status: aldfaNormal ? 'normal' : 'abnormal',
      statusText: aldfa > 84 ? 'Varus Tilt' : aldfa < 78 ? 'Valgus Tilt' : 'Normal',
      clinicalNote: 'Lateral angle between anatomic femoral shaft axis and distal femoral joint line.',
      color: '#0ea5e9',
      applicableViews: ['ap'],
    },
    {
      id: 'df-step',
      lineKey: 'articularStep',
      name: 'Articular Step-Off',
      valueLabel: `${stepMm} mm`,
      normalRange: '< 2.0 mm',
      status: stepMm >= 2.0 ? 'abnormal' : 'normal',
      statusText: stepMm >= 2.0 ? 'Incongruent' : 'Congruent',
      clinicalNote: 'Intra-articular 33-B (Hoffa) and 33-C fractures require anatomic articular reduction (<2 mm).',
      color: '#ef4444',
      applicableViews: ['ap', 'lateral'],
    },
    {
      id: 'df-ext',
      lineKey: 'extTilt',
      name: 'Posterior Condylar Recurvatum',
      valueLabel: `${extTilt}°`,
      normalRange: '< 5° sagittal tilt',
      status: Math.abs(extTilt) > 8 ? 'abnormal' : 'normal',
      statusText: extTilt > 8 ? 'Apex-Posterior' : 'Aligned',
      clinicalNote: 'Gastrocnemius attachment flexes distal condyles posteriorly on lateral radiograph.',
      color: '#f59e0b',
      applicableViews: ['lateral'],
    },
  ];
}

export function computePatellaMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const stepMm = clamp(params.secondary, 0, 10);
  const isAlta = params.presetId === 'inferior-pole';

  const gapMm = Number((disp * 0.16).toFixed(1));
  const insall = Number((1.0 + (isAlta ? disp * 0.0055 : disp * 0.002)).toFixed(2));
  const insallNormal = insall >= 0.8 && insall <= 1.2;

  return [
    {
      id: 'pat-insall',
      lineKey: 'insall',
      name: 'Insall-Salvati Ratio (LT/LP)',
      valueLabel: `${insall}`,
      normalRange: '0.80 – 1.20',
      status: insallNormal ? 'normal' : 'abnormal',
      statusText: insall > 1.2 ? 'Patella Alta' : 'Normal',
      clinicalNote: 'Patellar tendon length divided by patellar height; >1.2 signifies patella alta / tendon disruption.',
      color: '#0ea5e9',
    },
    {
      id: 'pat-gap',
      lineKey: 'patGap',
      name: 'Fracture Diastasis',
      valueLabel: `${gapMm} mm`,
      normalRange: '< 3.0 mm',
      status: gapMm >= 3.0 ? 'abnormal' : 'normal',
      statusText: gapMm >= 3.0 ? 'Extensor Failed' : 'Non-Displaced',
      clinicalNote: 'Diastasis >3 mm or loss of active knee extension requires surgical tension-band fixation.',
      color: '#ef4444',
    },
    {
      id: 'pat-step',
      lineKey: 'patStep',
      name: 'Retropatellar Step-Off',
      valueLabel: `${stepMm} mm`,
      normalRange: '< 2.0 mm',
      status: stepMm >= 2.0 ? 'abnormal' : 'normal',
      statusText: stepMm >= 2.0 ? 'Articular Step' : 'Smooth',
      clinicalNote: 'Articular step-off >2 mm leads to rapid patellofemoral post-traumatic arthritis.',
      color: '#f59e0b',
    },
  ];
}

export function computeTibialPlateauMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const stepMm = clamp(params.secondary, 0, 16);
  const isMedial = params.presetId === 'schatzker-4';

  const mpta = isMedial
    ? Number((87.5 - disp * 0.16).toFixed(1))
    : Number((87.5 + disp * 0.14).toFixed(1));
  const mptaNormal = mpta >= 85 && mpta <= 90;
  const widening = Number((disp * 0.11).toFixed(1));

  return [
    {
      id: 'tp-mpta',
      lineKey: 'mpta',
      name: 'Medial Proximal Tibial Angle',
      valueLabel: `${mpta}°`,
      normalRange: '85° – 90° (mean 87°)',
      status: mptaNormal ? 'normal' : 'abnormal',
      statusText: mpta < 85 ? 'Varus Collapse' : mpta > 90 ? 'Valgus Tilt' : 'Normal',
      clinicalNote: 'Coronal alignment of proximal tibial joint line relative to mechanical tibial shaft axis.',
      color: '#0ea5e9',
    },
    {
      id: 'tp-step',
      lineKey: 'tpStep',
      name: 'Articular Depression',
      valueLabel: `${stepMm} mm`,
      normalRange: '< 2.0 – 3.0 mm',
      status: stepMm >= 3.0 ? 'abnormal' : 'normal',
      statusText: stepMm >= 3.0 ? 'Operative Depression' : 'Minimal',
      clinicalNote: 'Joint depression >2–3 mm or varus/valgus instability >10° indicates elevation and rafting fixation.',
      color: '#ef4444',
    },
    {
      id: 'tp-wide',
      lineKey: 'tpWide',
      name: 'Condylar Widening',
      valueLabel: `+${widening} mm`,
      normalRange: '< 5.0 mm',
      status: widening >= 5.0 ? 'abnormal' : 'normal',
      statusText: widening >= 5.0 ? 'Plateau Widened' : 'Normal',
      clinicalNote: 'Lateral or bicondylar widening beyond femoral condylar margins disrupts meniscal stability.',
      color: '#f59e0b',
    },
  ];
}

export function computeTibialShaftMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const shorten = clamp(params.secondary, 0, 30);
  const varusDeg = Number((disp * 0.18).toFixed(1));
  const contactPct = Math.max(0, Math.round(100 - disp * 0.85));

  return [
    {
      id: 'tshaft-varus',
      lineKey: 'tVarus',
      name: 'Coronal Angulation',
      valueLabel: `${varusDeg}°`,
      normalRange: '< 5° varus/valgus',
      status: varusDeg >= 5 ? 'abnormal' : 'normal',
      statusText: varusDeg >= 5 ? 'Exceeds 5° Limit' : 'Acceptable',
      clinicalNote: 'Tibial shaft requires strict <5° coronal alignment to prevent eccentric ankle/knee wear.',
      color: '#f59e0b',
    },
    {
      id: 'tshaft-shorten',
      lineKey: 'tShorten',
      name: 'Tibial Shortening',
      valueLabel: `${shorten} mm`,
      normalRange: '< 10 mm (1 cm)',
      status: shorten >= 10 ? 'abnormal' : 'normal',
      statusText: shorten >= 10 ? '≥10 mm Shortened' : 'Acceptable',
      clinicalNote: 'Shortening ≥10 mm or <50% cortical apposition favors intramedullary nailing.',
      color: '#ef4444',
    },
    {
      id: 'tshaft-contact',
      lineKey: 'tContact',
      name: 'Cortical Apposition',
      valueLabel: `${contactPct}%`,
      normalRange: '≥ 50% apposition',
      status: contactPct < 50 ? 'disrupted' : 'normal',
      statusText: contactPct < 50 ? 'Displaced' : 'Adequate',
      clinicalNote: 'Evaluate skin/soft tissue envelope (Tscherne / Gustilo) and compartment pressures.',
      color: '#0ea5e9',
    },
  ];
}

export function computePilonMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const stepMm = clamp(params.secondary, 0, 12);

  const ldta = Number((89 - disp * 0.16).toFixed(1));
  const ldtaNormal = ldta >= 86 && ldta <= 92;
  const impactionMm = Number((disp * 0.12).toFixed(1));

  return [
    {
      id: 'pilon-ldta',
      lineKey: 'ldta',
      name: 'Lateral Distal Tibial Angle',
      valueLabel: `${ldta}°`,
      normalRange: '86° – 92° (mean 89°)',
      status: ldtaNormal ? 'normal' : 'abnormal',
      statusText: ldta < 86 ? 'Valgus Tilt' : ldta > 92 ? 'Varus Tilt' : 'Normal',
      clinicalNote: 'Coronal orientation of tibial plafond relative to the longitudinal tibial shaft axis.',
      color: '#0ea5e9',
    },
    {
      id: 'pilon-step',
      lineKey: 'pilonStep',
      name: 'Plafond Articular Step-Off',
      valueLabel: `${stepMm} mm`,
      normalRange: '< 2.0 mm',
      status: stepMm >= 2.0 ? 'abnormal' : 'normal',
      statusText: stepMm >= 2.0 ? 'Incongruent Plafond' : 'Congruent',
      clinicalNote: 'Rüedi-Allgöwer principles: restore fibular length, reconstruct articular surface, bone graft, buttress.',
      color: '#ef4444',
    },
    {
      id: 'pilon-impact',
      lineKey: 'pilonImpact',
      name: 'Metaphyseal Impaction',
      valueLabel: `${impactionMm} mm`,
      normalRange: '0 mm (level plafond)',
      status: impactionMm >= 3.0 ? 'disrupted' : 'normal',
      statusText: impactionMm >= 6.0 ? 'Severe (Rüedi III)' : impactionMm >= 3.0 ? 'Impacted' : 'Normal',
      clinicalNote: 'High-energy axial impaction typically requires staged spanning external fixation until swelling subsides.',
      color: '#f59e0b',
    },
  ];
}

export function computeAnkleMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const syndesmosis = clamp(params.secondary, 0, 100);

  const mcs = Number((3.0 + disp * 0.065).toFixed(1));
  const mcsAbnormal = mcs > 4.0;
  const tfcs = Number((4.0 + syndesmosis * 0.06 + (params.presetId === 'weber-c' ? 1.0 : 0)).toFixed(1));
  const tfcsAbnormal = tfcs >= 6.0;
  const talocrural = Number((83.0 - disp * 0.14).toFixed(1));
  const talocruralAbnormal = talocrural < 79 || talocrural > 87;
  const shentonBroken = disp >= 18 || syndesmosis >= 45;

  return [
    {
      id: 'ankle-mcs',
      lineKey: 'mcs',
      name: 'Medial Clear Space',
      valueLabel: `${mcs} mm`,
      normalRange: '≤ 4.0 mm',
      status: mcsAbnormal ? 'abnormal' : 'normal',
      statusText: mcsAbnormal ? 'Widened' : 'Normal',
      clinicalNote: 'Widening >4 mm indicates deltoid ligament tear or medial malleolar instability.',
      color: '#ef4444',
    },
    {
      id: 'ankle-tfcs',
      lineKey: 'tfcs',
      name: 'Tibiofibular Clear Space',
      valueLabel: `${tfcs} mm`,
      normalRange: '< 6.0 mm',
      status: tfcsAbnormal ? 'abnormal' : 'normal',
      statusText: tfcsAbnormal ? 'Syndesmotic Injury' : 'Normal',
      clinicalNote: 'Measured 1 cm above plafond; ≥6 mm indicates syndesmotic diastasis (Weber C).',
      color: '#f59e0b',
    },
    {
      id: 'ankle-talocrural',
      lineKey: 'talocrural',
      name: 'Talocrural Angle',
      valueLabel: `${talocrural}°`,
      normalRange: '79° – 87° (83° ± 4°)',
      status: talocruralAbnormal ? 'abnormal' : 'normal',
      statusText: talocruralAbnormal ? 'Fibular Shortening' : 'Normal',
      clinicalNote: 'Decreases when lateral malleolus shortens.',
      color: '#0ea5e9',
    },
    {
      id: 'ankle-shenton',
      lineKey: 'shentonAnkle',
      name: "Shenton's Line of Ankle",
      valueLabel: shentonBroken ? 'Interrupted' : 'Continuous',
      normalRange: 'Unbroken mortise contour',
      status: shentonBroken ? 'disrupted' : 'normal',
      statusText: shentonBroken ? 'Disrupted' : 'Normal',
      clinicalNote: 'Smooth subchondral contour across tibial plafond to medial fibular spike.',
      color: '#10b981',
    },
  ];
}

export function computeFootMetrics(params: RegionParams): RadiologicalMetric[] {
  const disp = clamp(params.displacement, 0, 100);
  const tmtGap = clamp(params.secondary, 0, 10);
  const isCalc = params.presetId === 'calcaneus-sanders';
  const isTalus = params.presetId === 'talus-hawkins';
  const isLisfranc = params.presetId === 'lisfranc';

  const bohler = Number((32 - (isCalc ? disp * 0.34 : 0)).toFixed(1));
  const bohlerNormal = bohler >= 20 && bohler <= 40;
  const gissane = Number((130 + (isCalc ? disp * 0.28 : 0)).toFixed(1));
  const gissaneNormal = gissane >= 120 && gissane <= 145;
  const lisfrancShift = isLisfranc && (disp >= 20 || tmtGap >= 2.5);
  const gapMm = Number((1.4 + tmtGap * 0.85).toFixed(1));

  return [
    {
      id: 'foot-bohler',
      lineKey: 'bohler',
      name: "Böhler's Angle",
      valueLabel: `${bohler}°`,
      normalRange: '20° – 40°',
      status: bohlerNormal ? 'normal' : 'abnormal',
      statusText: bohler < 20 ? 'Flattened (<20°)' : 'Normal',
      clinicalNote: 'Loss of Böhler’s angle (<20°) indicates posterior facet collapse in calcaneus fracture.',
      color: '#0ea5e9',
      applicableViews: ['lateral'],
    },
    {
      id: 'foot-gissane',
      lineKey: 'gissane',
      name: 'Critical Angle of Gissane',
      valueLabel: `${gissane}°`,
      normalRange: '120° – 145°',
      status: gissaneNormal ? 'normal' : 'abnormal',
      statusText: gissane > 145 ? 'Widened (>145°)' : 'Normal',
      clinicalNote: 'Angle formed by downward and upward slopes of calcaneal superior surface; widens with facet collapse.',
      color: '#f59e0b',
      applicableViews: ['lateral'],
    },
    {
      id: 'foot-hawkins',
      lineKey: 'subtalar',
      name: 'Subtalar & Talar Neck Alignment',
      valueLabel: isTalus && disp >= 20 ? 'Subtalar Subluxed' : 'Congruent',
      normalRange: 'Congruent subtalar joint',
      status: isTalus && disp >= 20 ? 'disrupted' : 'normal',
      statusText: isTalus && disp >= 20 ? 'Hawkins II/III' : 'Normal',
      clinicalNote: 'Hawkins II/III talar neck fractures disrupt retrograde artery of the tarsal canal (AVN risk).',
      color: '#ef4444',
      applicableViews: ['lateral'],
    },
    {
      id: 'foot-lisfranc-line',
      lineKey: 'lisfrancLine',
      name: '2nd MT – Middle Cuneiform Line',
      valueLabel: lisfrancShift ? 'Lateral Step-Off' : 'Collinear Medial Edge',
      normalRange: 'Aligned medial borders',
      status: lisfrancShift ? 'disrupted' : 'normal',
      statusText: lisfrancShift ? 'Lisfranc Injury' : 'Normal',
      clinicalNote: 'Medial cortex of 2nd metatarsal must align with medial edge of middle cuneiform on AP foot.',
      color: '#0ea5e9',
      applicableViews: ['ap'],
    },
    {
      id: 'foot-tmt-gap',
      lineKey: 'tmtGap',
      name: '1st–2nd Metatarsal Base Gap',
      valueLabel: `${gapMm} mm`,
      normalRange: '≤ 2.0 mm',
      status: gapMm > 2.5 ? 'abnormal' : 'normal',
      statusText: gapMm > 2.5 ? 'Fleck / Diastasis' : 'Normal',
      clinicalNote: 'Widening >2 mm between 1st and 2nd MT bases signals Lisfranc ligament rupture.',
      color: '#ef4444',
      applicableViews: ['ap'],
    },
  ];
}

export function computeRegionMetrics(
  regionId: RegionId,
  params: RegionParams
): RadiologicalMetric[] {
  switch (regionId) {
    case 'cervical-spine':
      return computeCervicalSpineMetrics(params);
    case 'spine':
      return computeSpineMetrics(params);
    case 'pelvis':
      return computePelvisMetrics(params);
    case 'clavicle':
      return computeClavicleMetrics(params);
    case 'shoulder':
      return computeShoulderMetrics(params);
    case 'humeral-shaft':
      return computeHumeralShaftMetrics(params);
    case 'elbow':
      return computeElbowMetrics(params);
    case 'forearm':
      return computeForearmMetrics(params);
    case 'distal-radius':
      return computeDistalRadiusMetrics(params);
    case 'wrist':
      return computeWristMetrics(params);
    case 'hand':
      return computeHandMetrics(params);
    case 'hip':
      return computeHipMetrics(params);
    case 'femoral-shaft':
      return computeFemoralShaftMetrics(params);
    case 'distal-femur':
      return computeDistalFemurMetrics(params);
    case 'patella':
      return computePatellaMetrics(params);
    case 'tibial-plateau':
      return computeTibialPlateauMetrics(params);
    case 'tibial-shaft':
      return computeTibialShaftMetrics(params);
    case 'pilon':
      return computePilonMetrics(params);
    case 'ankle':
      return computeAnkleMetrics(params);
    case 'foot':
      return computeFootMetrics(params);
  }
}
