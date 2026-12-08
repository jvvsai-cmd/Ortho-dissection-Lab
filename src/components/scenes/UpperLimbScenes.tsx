import {
  BoneLabel,
  describeArcPath,
  getBonePalette,
  type SceneProps,
  SvgCallout,
} from './bonePalette';

/* ============================================================================
   1. CLAVICLE, AC JOINT & SCAPULAR NECK (AO 15 / 14)
============================================================================ */
export function ClavicleScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const shorten = params.secondary;

  const isMid = params.presetId === 'midshaft-allman1';
  const isNeer2 = params.presetId === 'distal-neer2';
  const isAC = params.presetId === 'ac-rockwood';
  const isScap = params.presetId === 'scapular-neck';

  const medLiftY = isMid ? -disp * 26 : isNeer2 ? -disp * 28 : isAC ? -disp * 36 : 0;
  const latDropY = isMid ? disp * 18 : 0;
  const latShiftX = isMid ? -shorten * 0.9 : 0;
  const glenShiftX = isScap ? -disp * 22 : 0;
  const glenRot = isScap ? disp * 18 : 0;

  const ccMetric = metrics.find((m) => m.lineKey === 'ccDist');
  const shortMetric = metrics.find((m) => m.lineKey === 'clavShorten');
  const acMetric = metrics.find((m) => m.lineKey === 'acLine');
  const gpaMetric = metrics.find((m) => m.lineKey === 'gpa');

  return (
    <g>
      {/* STERNAL MANUBRIUM REFERENCE (Left / Medial) */}
      <path
        d="M 74 166 L 122 166 L 116 286 L 74 286 Z"
        fill={p.boneFillSecondary}
        stroke={p.cortexStroke}
        strokeWidth={2}
      />

      {/* SCAPULAR BODY & GLENOID NECK */}
      <g>
        <path
          d="M 278 214 L 414 214 L 390 426 L 284 364 Z"
          fill={p.boneFillSecondary}
          stroke={p.cortexStroke}
          strokeWidth={2}
          opacity={0.9}
        />
        {/* Glenoid + Acromion + Coracoid complex (rotates/medializes in scapular neck fx) */}
        <g transform={`translate(${glenShiftX.toFixed(1)}, 0) rotate(${glenRot.toFixed(1)}, 420, 270)`}>
          {/* Acromion */}
          <path
            d="M 414 202 L 466 154 L 516 158 C 526 160 526 180 512 184 L 456 186 L 424 226 Z"
            fill={p.boneFill}
            stroke={p.cortexStroke}
            strokeWidth={2.2}
          />
          {/* Coracoid Process */}
          <path
            d="M 382 228 C 398 216 424 222 424 240 C 424 256 398 258 384 248 Z"
            fill={p.boneFill}
            stroke={p.cortexStroke}
            strokeWidth={2}
          />
          {/* Glenoid & Humeral Head reference */}
          <path
            d="M 424 244 C 446 254 446 318 424 328 L 404 320 L 404 252 Z"
            fill={p.boneFill}
            stroke={isScap && disp > 0.15 ? p.fractureStroke : p.cortexStroke}
            strokeWidth={2.2}
          />
          <circle cx={476} cy={286} r={34} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.7} />
          {isScap && disp > 0.15 && (
            <path d="M 404 236 L 414 276 L 402 326" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
          )}
        </g>
      </g>

      {/* CLAVICLE MEDIAL SEGMENT (Pulled superiorly by SCM in midshaft/Neer II/AC) */}
      <g transform={`translate(0, ${medLiftY.toFixed(1)}) rotate(${(medLiftY * 0.2).toFixed(1)}, 130, 178)`}>
        <path
          d={
            isMid
              ? 'M 126 170 C 176 156 236 156 286 164 L 284 186 C 234 178 176 180 126 192 Z'
              : isNeer2
                ? 'M 126 170 C 206 152 316 156 392 162 L 390 184 C 316 178 206 176 126 192 Z'
                : 'M 126 170 C 216 150 356 156 458 162 L 456 184 C 356 178 216 176 126 192 Z'
          }
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
      </g>

      {/* CLAVICLE LATERAL SEGMENT (when fractured at midshaft or distal Neer II) */}
      {isMid && (
        <g transform={`translate(${latShiftX.toFixed(1)}, ${latDropY.toFixed(1)})`}>
          <path
            d="M 288 164 C 346 160 406 160 458 162 L 456 184 C 406 182 346 182 286 186 Z"
            fill={p.boneFill}
            stroke={p.cortexStroke}
            strokeWidth={2.2}
          />
          <path d="M 284 160 L 294 174 L 282 190" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
        </g>
      )}
      {isNeer2 && (
        <g>
          <path
            d="M 396 162 L 458 162 L 456 184 L 394 184 Z"
            fill={p.boneFill}
            stroke={p.cortexStroke}
            strokeWidth={2.2}
          />
          <path d="M 392 158 L 400 174 L 392 188" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
        </g>
      )}

      {/* CORACOCLAVICULAR (CC) DISTANCE CALIPER */}
      {visibleLines.ccDist && (
        <g>
          <line x1={404} y1={184 + (isMid ? latDropY : medLiftY)} x2={404} y2={222} stroke="#ef4444" strokeWidth={2.4} />
          <line x1={394} y1={184 + (isMid ? latDropY : medLiftY)} x2={414} y2={184 + (isMid ? latDropY : medLiftY)} stroke="#ef4444" strokeWidth={2} />
          <line x1={394} y1={222} x2={414} y2={222} stroke="#ef4444" strokeWidth={2} />
          <SvgCallout x={294} y={248} text={`CC ${ccMetric?.valueLabel ?? '11.5 mm'}`} color="#ef4444" mode={mode} />
        </g>
      )}

      {/* AC JOINT ALIGNMENT LINE */}
      {visibleLines.acLine && (
        <g>
          <line x1={418} y1={184} x2={528} y2={184} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="5 4" />
          <SvgCallout x={508} y={120} text={`AC: ${acMetric?.statusText ?? 'Congruent'}`} color={acMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} mode={mode} />
        </g>
      )}

      {/* GLENOPOLAR ANGLE */}
      {visibleLines.gpa && (
        <g>
          <line x1={424 + glenShiftX} y1={244} x2={424 + glenShiftX} y2={364} stroke="#10b981" strokeWidth={2} strokeDasharray="5 4" />
          <line x1={424 + glenShiftX} y1={244} x2={390} y2={426} stroke="#10b981" strokeWidth={2} />
          <SvgCallout x={496} y={396} text={`GPA ${gpaMetric?.valueLabel ?? '38°'}`} color="#10b981" mode={mode} />
        </g>
      )}

      {visibleLines.clavShorten && shorten > 0 && (
        <SvgCallout x={232} y={118} text={`Shortening ${shortMetric?.valueLabel ?? '0 mm'}`} color="#f59e0b" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={98} y={228} text="Sternum" mode={mode} />
          <BoneLabel x={222} y={146 + medLiftY * 0.5} text="Clavicle" mode={mode} />
          <BoneLabel x={530} y={172} text="Acromion" mode={mode} anchor="start" />
          <BoneLabel x={340} y={310} text="Scapula" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   2. SHOULDER & PROXIMAL HUMERUS (AP GRASHEY · AO 11 · NEER & DISLOCATIONS)
============================================================================ */
export function ShoulderScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const varusDeg = params.secondary;

  const isAnterior = params.presetId === 'anterior-subcoracoid';
  const isPosterior = params.presetId === 'posterior-lightbulb';
  const isInferior = params.presetId === 'inferior-luxatio';
  const isNeer2 = params.presetId === 'neer-2-surgical';
  const isNeer34 = params.presetId === 'neer-3-4-part';

  let humDx = 0;
  let humDy = 0;
  let humRot = varusDeg * 0.7;

  if (isAnterior) {
    humDx = -disp * 76;
    humDy = disp * 52;
  } else if (isPosterior) {
    humDx = disp * 18;
    humDy = disp * 6;
  } else if (isInferior) {
    humDx = -disp * 36;
    humDy = disp * 96;
    humRot = -disp * 42;
  }

  const shaftMedialPull = isNeer2 || isNeer34 ? -disp * 22 : 0;
  const gtPullUp = isNeer34 ? -disp * 16 : 0;

  const moloneyMetric = metrics.find((m) => m.lineKey === 'moloney');
  const congruenceMetric = metrics.find((m) => m.lineKey === 'congruence');
  const ahiMetric = metrics.find((m) => m.lineKey === 'ahi');
  const hnsaMetric = metrics.find((m) => m.lineKey === 'humeralNsa');

  return (
    <g>
      <path
        d="M 102 104 C 176 92 266 106 346 116 C 354 118 354 134 344 136 C 266 128 176 118 102 128 Z"
        fill={p.boneFill}
        stroke={p.cortexStroke}
        strokeWidth={2.2}
      />
      <g>
        <path
          d="M 118 156 L 276 144 C 308 134 352 124 388 136 C 396 140 394 156 380 158 C 348 156 318 164 304 186 C 296 206 296 254 302 276 C 290 286 270 326 244 386 L 156 410 L 118 282 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <path
          d="M 272 178 C 288 168 310 174 308 192 C 306 206 286 208 274 200 Z"
          fill={p.boneFillSecondary}
          stroke={p.cortexStroke}
          strokeWidth={2}
        />
        <path
          d="M 304 196 C 296 220 296 254 304 276"
          fill="none"
          stroke={p.cartilageStroke}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </g>

      {/* PROXIMAL HUMERUS */}
      {isNeer2 || isNeer34 ? (
        <g>
          {/* Seated Humeral Head (tilts varus) */}
          <g transform={`rotate(${(varusDeg * 0.7).toFixed(1)}, 358, 240)`}>
            <circle cx={352} cy={234} r={40} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
            {isNeer34 && (
              <path d="M 340 198 L 352 238 L 336 272" fill="none" stroke={p.fractureStroke} strokeWidth={2.6} />
            )}
          </g>
          {/* Greater Tuberosity Fragment (pulled superiorly by supraspinatus in 3/4-part) */}
          {isNeer34 && (
            <g transform={`translate(${(disp * 12).toFixed(1)}, ${gtPullUp.toFixed(1)})`}>
              <path
                d="M 380 202 C 402 206 414 232 406 266 L 382 268 Z"
                fill={p.boneFill}
                stroke={p.fractureStroke}
                strokeWidth={2.2}
              />
            </g>
          )}
          {/* Humeral Shaft (pulled medially by Pectoralis Major) */}
          <g transform={`translate(${shaftMedialPull.toFixed(1)}, ${(disp * 8).toFixed(1)})`}>
            <path
              d="M 336 284 L 392 284 L 392 484 L 336 484 Z"
              fill={p.boneFill}
              stroke={p.cortexStroke}
              strokeWidth={2.2}
            />
            <rect x={350} y={306} width={28} height={172} rx={6} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.55 : 0.4} />
          </g>
          {/* Surgical Neck Fracture Line */}
          <path d="M 326 280 L 354 272 L 376 284 L 402 276" fill="none" stroke={p.fractureStroke} strokeWidth={3} />
        </g>
      ) : (
        <g transform={`translate(${humDx.toFixed(1)}, ${humDy.toFixed(1)}) rotate(${humRot.toFixed(1)}, 358, 240)`}>
          {isPosterior && disp > 0.3 ? (
            <path
              d="M 358 188 C 324 188 310 218 318 250 C 324 274 334 294 334 328 L 334 484 L 384 484 L 384 328 C 384 294 394 274 400 250 C 408 218 392 188 358 188 Z"
              fill={p.boneFill}
              stroke={p.cortexStroke}
              strokeWidth={2.2}
            />
          ) : (
            <path
              d="M 346 190 C 316 196 306 230 318 260 C 326 278 336 296 336 332 L 336 484 L 392 484 L 392 318 C 394 292 408 274 410 248 C 412 222 400 202 384 198 C 374 196 362 188 346 190 Z"
              fill={p.boneFill}
              stroke={p.cortexStroke}
              strokeWidth={2.2}
            />
          )}
          <rect x={350} y={316} width={28} height={162} rx={6} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.55 : 0.4} />
          {visibleLines.humeralNsa && (
            <g>
              <line x1={364} y1={244} x2={364} y2={474} stroke="#10b981" strokeWidth={2} strokeDasharray="6 4" />
              <line x1={312} y1={212} x2={394} y2={288} stroke="#10b981" strokeWidth={2} strokeDasharray="6 4" />
            </g>
          )}
        </g>
      )}

      {visibleLines.moloney && (
        <g>
          <path d="M 244 384 C 266 334 282 296 302 278" fill="none" stroke="#0ea5e9" strokeWidth={3} strokeLinecap="round" />
          <path
            d={`M ${(318 + humDx + shaftMedialPull).toFixed(1)} ${(266 + humDy).toFixed(1)} C ${(334 + humDx + shaftMedialPull).toFixed(1)} ${(288 + humDy).toFixed(1)} ${(336 + humDx + shaftMedialPull).toFixed(1)} ${(318 + humDy).toFixed(1)} ${(336 + humDx + shaftMedialPull).toFixed(1)} ${(372 + humDy).toFixed(1)}`}
            fill="none"
            stroke={moloneyMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'}
            strokeWidth={3}
            strokeDasharray={moloneyMetric?.status === 'disrupted' ? '6 4' : undefined}
            strokeLinecap="round"
          />
          <SvgCallout x={208} y={434} text={`Moloney's Arch: ${moloneyMetric?.statusText ?? 'Normal'}`} color={moloneyMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} mode={mode} />
        </g>
      )}

      {visibleLines.congruence && (
        <g>
          <line x1={306} y1={194} x2={306} y2={278} stroke="#ef4444" strokeWidth={2.2} />
          <line x1={314 + humDx} y1={194 + humDy} x2={314 + humDx} y2={274 + humDy} stroke={congruenceMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'} strokeWidth={2.2} strokeDasharray="5 3" />
          <SvgCallout x={146} y={236} text={congruenceMetric?.valueLabel ?? 'Congruent'} color={congruenceMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'} mode={mode} />
        </g>
      )}

      {visibleLines.ahi && (
        <g>
          <line x1={336} y1={156} x2={382} y2={156} stroke="#f59e0b" strokeWidth={2} />
          <line x1={336} y1={190 + humDy} x2={382} y2={190 + humDy} stroke="#f59e0b" strokeWidth={2} />
          <line x1={359} y1={156} x2={359} y2={190 + humDy} stroke="#f59e0b" strokeWidth={2.4} />
          <SvgCallout x={482} y={170} text={`AHI ${ahiMetric?.valueLabel ?? '10.2 mm'}`} color="#f59e0b" mode={mode} />
        </g>
      )}

      {visibleLines.humeralNsa && (
        <SvgCallout x={488} y={360} text={`NSA ${hnsaMetric?.valueLabel ?? '135°'}`} color="#10b981" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={210} y={92} text="Clavicle" mode={mode} />
          <BoneLabel x={412} y={136} text="Acromion" mode={mode} anchor="start" />
          <BoneLabel x={262} y={182} text="Coracoid" mode={mode} anchor="end" />
          <BoneLabel x={268} y={240} text="Glenoid" mode={mode} anchor="end" />
          <BoneLabel x={364 + humDx} y={240 + humDy} text="Humeral Head" mode={mode} />
          <BoneLabel x={198} y={322} text="Scapula" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   3. HUMERAL SHAFT (AP & LATERAL · AO 12)
============================================================================ */
export function HumeralShaftScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const shorten = params.secondary;

  const isHolstein = params.presetId === 'holstein-lewis';
  const isWedge = params.presetId === 'wedge-12b2';
  const isSeg = params.presetId === 'segmental-12c2';
  const hasFx = params.presetId !== 'normal' || params.displacement > 5;

  const fxY = isHolstein ? 330 : 254;
  const angDeg = disp * (params.view === 'lateral' ? 22 : 28);
  const shiftX = disp * 26;
  const shiftY = -shorten * 0.75;

  const varusMetric = metrics.find((m) => m.lineKey === 'hVarus');
  const bowMetric = metrics.find((m) => m.lineKey === 'hBow');
  const shortMetric = metrics.find((m) => m.lineKey === 'hShorten');

  return (
    <g>
      {/* PROXIMAL HUMERUS SEGMENT */}
      <g transform={`rotate(${(-angDeg * 0.45).toFixed(1)}, 310, ${fxY})`}>
        <path
          d={`M 278 86 C 272 56 306 44 334 58 C 350 66 352 94 338 118 L 336 ${fxY} L 284 ${fxY} L 284 118 Z`}
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
        <rect x={298} y={118} width={24} height={fxY - 122} rx={5} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.5 : 0.35} />
        {(visibleLines.hVarus || visibleLines.hBow) && (
          <line x1={310} y1={68} x2={310} y2={fxY + 50} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" />
        )}
      </g>

      {/* INTERCALARY / WEDGE FRAGMENTS */}
      {isWedge && disp > 0.12 && (
        <path
          d={`M ${(342 + disp * 12).toFixed(1)} 228 L ${(372 + disp * 18).toFixed(1)} 260 L ${(340 + disp * 10).toFixed(1)} 292 Z`}
          fill={p.boneFill}
          stroke={p.fractureStroke}
          strokeWidth={2.2}
        />
      )}
      {isSeg && disp > 0.12 && (
        <g transform={`translate(${(disp * 16).toFixed(1)}, 0) rotate(${(disp * 8).toFixed(1)}, 310, 290)`}>
          <rect x={284} y={248} width={52} height={74} fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
        </g>
      )}

      {/* DISTAL HUMERUS SEGMENT */}
      <g transform={`translate(${shiftX.toFixed(1)}, ${shiftY.toFixed(1)}) rotate(${(angDeg * 0.55).toFixed(1)}, 310, ${fxY})`}>
        <path
          d={`M 284 ${isSeg ? 326 : fxY + 4} L 336 ${isSeg ? 326 : fxY + 4} L 340 426 C 360 442 364 472 344 484 C 322 492 294 492 274 484 C 254 472 258 442 280 426 Z`}
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
        {(visibleLines.hVarus || visibleLines.hBow) && (
          <line x1={310} y1={fxY - 30} x2={310} y2={486} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 4" />
        )}
      </g>

      {/* FRACTURE CRACK & RADIAL NERVE COURSE (Holstein-Lewis) */}
      {hasFx && (
        <path
          d={
            isHolstein
              ? 'M 278 302 L 310 330 L 344 358'
              : `M 278 ${fxY} L 302 ${fxY - 8} L 320 ${fxY + 8} L 344 ${fxY}`
          }
          fill="none"
          stroke={p.fractureStroke}
          strokeWidth={3}
        />
      )}
      {isHolstein && (
        <g>
          <path d="M 342 246 Q 354 316 266 376" fill="none" stroke="#eab308" strokeWidth={2.2} strokeDasharray="4 3" />
          <SvgCallout x={162} y={376} text="Radial Nerve (Spiral Groove)" color="#eab308" mode={mode} />
        </g>
      )}

      {visibleLines.hVarus && params.view === 'ap' && (
        <SvgCallout x={476} y={248} text={`Varus ${varusMetric?.valueLabel ?? '0°'}`} color="#f59e0b" mode={mode} />
      )}
      {visibleLines.hBow && params.view === 'lateral' && (
        <SvgCallout x={476} y={248} text={`Bow ${bowMetric?.valueLabel ?? '0°'}`} color="#0ea5e9" mode={mode} />
      )}
      {visibleLines.hShorten && (
        <SvgCallout x={476} y={306} text={`Shortening ${shortMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={242} y={84} text="Humeral Head" mode={mode} anchor="end" />
          <BoneLabel x={252} y={208} text="Diaphysis" mode={mode} anchor="end" />
          <BoneLabel x={242} y={468} text="Distal Condyles" mode={mode} anchor="end" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   4. ELBOW & DISTAL HUMERUS (LATERAL & AP · AO 13 / 2U1 / 2R1)
============================================================================ */
export function ElbowScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const varusTilt = params.secondary;

  const isExtSupra = params.presetId === 'supracondylar-ext';
  const isIntercond = params.presetId === 'intercondylar-ty';
  const isRadialDisloc = params.presetId === 'radial-head-disloc';
  const isOlecranon = params.presetId === 'olecranon-mayo';
  const isMason = params.presetId === 'radial-head-mason';

  const ahlMetric = metrics.find((m) => m.lineKey === 'ahl');
  const rclMetric = metrics.find((m) => m.lineKey === 'rcl');
  const baumannMetric = metrics.find((m) => m.lineKey === 'baumann');
  const carryingMetric = metrics.find((m) => m.lineKey === 'carrying');
  const olecMetric = metrics.find((m) => m.lineKey === 'olecranonGap');

  if (params.view === 'ap') {
    const distalRot = varusTilt * 0.85;
    const radShiftX = isRadialDisloc ? disp * 28 : isMason ? disp * 10 : 0;
    const radShiftY = isRadialDisloc ? -disp * 16 : 0;

    return (
      <g>
        <path d="M 278 46 L 344 46 L 344 202 L 278 202 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <rect x={298} y={50} width={26} height={146} rx={6} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.55 : 0.4} />

        <g transform={`rotate(${distalRot.toFixed(1)}, 311, 206)`}>
          <path
            d="M 278 202 C 256 218 242 238 246 260 C 250 278 274 282 292 276 C 312 284 342 286 364 274 C 380 264 382 240 368 224 C 358 214 348 208 344 202 Z"
            fill={p.boneFill}
            stroke={p.cortexStroke}
            strokeWidth={2.2}
          />
          <line x1={252} y1={242} x2={300} y2={258} stroke={p.cortexStroke} strokeWidth={1.6} strokeDasharray="4 3" />
          {(isExtSupra || isIntercond) && (
            <path d="M 264 206 L 290 198 L 318 208 L 352 200" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
          )}
          {isIntercond && (
            <path d="M 311 206 L 311 280" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
          )}

          <path d="M 326 286 C 344 282 368 286 374 304 L 382 486 L 340 486 L 334 328 C 332 308 322 296 326 286 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />

          <g transform={`translate(${(-radShiftX).toFixed(1)}, ${radShiftY.toFixed(1)})`}>
            <path d="M 250 288 L 296 288 L 292 308 L 286 326 L 288 486 L 252 486 L 256 326 L 252 308 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
            {isMason && (
              <path d="M 260 286 L 274 302 L 286 288 M 274 302 L 270 316" fill="none" stroke={p.fractureStroke} strokeWidth={2.6} />
            )}
            {visibleLines.rcl && (
              <line x1={272} y1={460} x2={272} y2={212} stroke="#ef4444" strokeWidth={2.2} strokeDasharray="6 4" />
            )}
          </g>

          {visibleLines.baumann && (
            <g>
              <line x1={222} y1={232} x2={334} y2={270} stroke="#f59e0b" strokeWidth={2.2} />
              <line x1={311} y1={76} x2={311} y2={310} stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 4" />
              <path d={describeArcPath(311, 262, 34, 198, 270)} fill="none" stroke="#f59e0b" strokeWidth={2.4} />
            </g>
          )}
          {visibleLines.carrying && (
            <line x1={346} y1={256} x2={364} y2={486} stroke="#10b981" strokeWidth={2.2} strokeDasharray="6 4" />
          )}
        </g>

        {visibleLines.baumann && <SvgCallout x={168} y={230} text={`Baumann ${baumannMetric?.valueLabel ?? '72°'}`} color="#f59e0b" mode={mode} />}
        {visibleLines.carrying && <SvgCallout x={474} y={404} text={`Carrying ${carryingMetric?.valueLabel ?? '12.5°'}`} color="#10b981" mode={mode} />}
        {visibleLines.rcl && <SvgCallout x={166} y={356} text={`RCL: ${rclMetric?.statusText ?? 'Normal'}`} color="#ef4444" mode={mode} />}
        {showLabels && (
          <g>
            <BoneLabel x={311} y={118} text="Humerus" mode={mode} />
            <BoneLabel x={228} y={266} text="Capitellum" mode={mode} anchor="end" />
            <BoneLabel x={392} y={266} text="Trochlea" mode={mode} anchor="start" />
            <BoneLabel x={238} y={420} text="Radius" mode={mode} anchor="end" />
            <BoneLabel x={394} y={420} text="Ulna" mode={mode} anchor="start" />
          </g>
        )}
      </g>
    );
  }

  // LATERAL ELBOW
  const capShiftX = isExtSupra || isIntercond ? -disp * 36 : 0;
  const capShiftY = isExtSupra || isIntercond ? -disp * 12 : 0;
  const capRot = isExtSupra || isIntercond ? disp * 26 : 0;
  const radDislocY = isRadialDisloc ? -disp * 40 : 0;
  const radDislocX = isRadialDisloc ? disp * 12 : 0;
  const olecPullY = isOlecranon ? -disp * 22 : 0;

  return (
    <g>
      <path d="M 226 48 L 276 48 L 276 226 L 226 226 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
      <rect x={240} y={52} width={22} height={168} rx={5} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.55 : 0.4} />

      <g transform={`translate(${capShiftX.toFixed(1)}, ${capShiftY.toFixed(1)}) rotate(${capRot.toFixed(1)}, 252, 232)`}>
        <path d="M 226 222 L 276 222 C 292 246 308 272 296 300 C 284 324 250 326 234 306 C 222 290 220 254 226 222 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <circle cx={278} cy={286} r={22} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} />
        <circle cx={278} cy={286} r={3} fill={p.cortexStroke} opacity={0.6} />
        {(isExtSupra || isIntercond) && (
          <path d="M 218 228 L 244 218 L 260 230 L 284 220" fill="none" stroke={p.fractureStroke} strokeWidth={3} strokeLinecap="round" />
        )}
      </g>

      {/* PROXIMAL ULNA & OLECRANON */}
      {isOlecranon ? (
        <g>
          {/* Proximal Olecranon Fragment pulled superiorly by Triceps */}
          <g transform={`translate(-8, ${olecPullY.toFixed(1)})`}>
            <path d="M 220 278 L 246 278 L 246 322 L 218 322 Z" fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
          </g>
          <path d="M 224 334 C 232 356 244 364 264 364 L 486 364 L 486 326 L 304 326 C 292 326 286 312 276 316 C 254 326 236 328 224 334 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        </g>
      ) : (
        <path
          d="M 224 282 C 214 310 218 352 244 364 L 486 364 L 486 326 L 304 326 C 292 326 286 312 276 316 C 254 326 242 308 244 284 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      )}

      {/* RADIUS & RADIAL HEAD */}
      <g transform={`translate(${radDislocX.toFixed(1)}, ${radDislocY.toFixed(1)})`}>
        <path d="M 314 268 L 334 268 L 344 274 L 486 274 L 486 304 L 344 304 L 334 308 L 314 308 C 308 296 308 280 314 268 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        {isMason && <path d="M 312 274 L 332 290 L 314 306" fill="none" stroke={p.fractureStroke} strokeWidth={2.6} />}
        {visibleLines.rcl && <line x1={212} y1={288} x2={496} y2={288} stroke="#ef4444" strokeWidth={2.4} strokeDasharray="7 4" />}
      </g>

      {visibleLines.ahl && (
        <g>
          <line x1={276} y1={42} x2={276} y2={370} stroke="#0ea5e9" strokeWidth={2.6} />
          <SvgCallout x={148} y={144} text={`AHL: ${ahlMetric?.statusText ?? 'Normal'}`} color={ahlMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} mode={mode} />
        </g>
      )}
      {visibleLines.rcl && <SvgCallout x={468} y={228} text={`RCL: ${rclMetric?.statusText ?? 'Normal'}`} color="#ef4444" mode={mode} />}
      {visibleLines.olecranonGap && isOlecranon && (
        <SvgCallout x={136} y={310} text={`Gap ${olecMetric?.valueLabel ?? '0 mm'}`} color="#f59e0b" mode={mode} />
      )}
      {showLabels && (
        <g>
          <BoneLabel x={210} y={118} text="Humerus" mode={mode} anchor="end" />
          <BoneLabel x={278 + capShiftX} y={260 + capShiftY} text="Capitellum" mode={mode} />
          <BoneLabel x={198} y={356} text="Olecranon" mode={mode} anchor="end" />
          <BoneLabel x={410} y={266 + radDislocY} text="Radius" mode={mode} />
          <BoneLabel x={410} y={384} text="Ulna" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   5. FOREARM SHAFTS (AP FOREARM · AO 2R2/2U2 · MONTEGGIA / GALEAZZI)
============================================================================ */
export function ForearmScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const ang = params.secondary;

  const isBoth = params.presetId === 'both-bone';
  const isMonteggia = params.presetId === 'monteggia-bado1';
  const isGaleazzi = params.presetId === 'galeazzi';
  const isNightstick = params.presetId === 'nightstick-ulna';

  const radHeadShiftX = isMonteggia ? -disp * 28 : 0;
  const drujShiftX = isGaleazzi ? disp * 24 : 0;
  const midBend = isBoth ? ang * 0.7 : 0;

  const prujMetric = metrics.find((m) => m.lineKey === 'pruj');
  const drujMetric = metrics.find((m) => m.lineKey === 'druj');
  const bowMetric = metrics.find((m) => m.lineKey === 'radialBow');

  return (
    <g>
      {/* DISTAL HUMERUS CAPITELLUM & TROCHLEA REFERENCE (Top) */}
      <path d="M 244 46 L 376 46 L 376 86 C 350 96 270 96 244 86 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.85} />

      {/* RADIUS (Left / Lateral) */}
      <g transform={`translate(${radHeadShiftX.toFixed(1)}, 0)`}>
        <path
          d={`M 262 104 L 292 104 L 288 134 Q ${(266 - midBend).toFixed(1)} 264 268 416 L 298 416 Q ${(294 - midBend).toFixed(1)} 264 288 134`}
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
        {(isBoth || isGaleazzi) && (
          <path
            d={isGaleazzi ? 'M 256 356 L 284 344 L 306 360' : `M ${(254 - midBend * 0.6).toFixed(1)} 264 L ${(286 - midBend * 0.6).toFixed(1)} 256 L ${(304 - midBend * 0.6).toFixed(1)} 270`}
            fill="none"
            stroke={p.fractureStroke}
            strokeWidth={2.8}
          />
        )}
      </g>

      {/* ULNA (Right / Medial) */}
      <g>
        <path
          d={`M 326 98 L 362 98 L 354 168 L ${(352 + (isBoth ? midBend * 0.5 : 0)).toFixed(1)} 264 L ${(356 + drujShiftX).toFixed(1)} 416 L ${(332 + drujShiftX).toFixed(1)} 416 L ${(330 + (isBoth ? midBend * 0.5 : 0)).toFixed(1)} 264 L 326 168 Z`}
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
        {(isBoth || isMonteggia || isNightstick) && (
          <path
            d={
              isMonteggia
                ? 'M 322 184 L 344 174 L 364 190'
                : 'M 324 282 L 344 274 L 364 288'
            }
            fill="none"
            stroke={p.fractureStroke}
            strokeWidth={2.8}
          />
        )}
      </g>

      {/* CARPUS REFERENCE (Bottom) */}
      <rect x={256} y={428} width={108} height={42} rx={10} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.8} />

      {/* PRUJ LINE */}
      {visibleLines.pruj && (
        <g>
          <line x1={276 + radHeadShiftX} y1={54} x2={276 + radHeadShiftX} y2={164} stroke="#ef4444" strokeWidth={2.2} strokeDasharray="5 4" />
          <SvgCallout x={144} y={108} text={`PRUJ: ${prujMetric?.statusText ?? 'Normal'}`} color={prujMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'} mode={mode} />
        </g>
      )}

      {/* DRUJ LINE */}
      {visibleLines.druj && (
        <g>
          <line x1={298} y1={402} x2={332 + drujShiftX} y2={402} stroke="#0ea5e9" strokeWidth={2.6} />
          <SvgCallout x={486} y={402} text={`DRUJ: ${drujMetric?.statusText ?? 'Normal'}`} color={drujMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} mode={mode} />
        </g>
      )}

      {/* RADIAL BOW */}
      {visibleLines.radialBow && (
        <SvgCallout x={144} y={264} text={`Bow: ${bowMetric?.valueLabel ?? 'Preserved'}`} color="#f59e0b" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={236} y={216} text="Radius" mode={mode} anchor="end" />
          <BoneLabel x={382} y={216} text="Ulna" mode={mode} anchor="start" />
          <BoneLabel x={310} y={454} text="Carpus" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   6. DISTAL RADIUS (LATERAL & PA · AO 2R3 · COLLES / SMITH / BARTON)
============================================================================ */
export function DistalRadiusScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const shorten = params.secondary;

  const isColles = params.presetId === 'colles';
  const isSmith = params.presetId === 'smith';
  const isBarton = params.presetId === 'barton-volar';
  const isC3 = params.presetId === 'comminuted-c3';

  const tiltMetric = metrics.find((m) => m.lineKey === 'volarTilt');
  const inclMetric = metrics.find((m) => m.lineKey === 'radialIncl');
  const heightMetric = metrics.find((m) => m.lineKey === 'radialHeight');
  const ulnarMetric = metrics.find((m) => m.lineKey === 'ulnarVar');

  if (params.view === 'pa') {
    const radDropY = shorten * 2.4;
    const styloidDrop = shorten * 3.0 + (isC3 ? disp * 12 : 0);

    return (
      <g>
        {/* DISTAL ULNA (Stationary reference on Right) */}
        <path d="M 340 482 L 342 292 C 344 274 374 272 390 280 L 398 262 L 404 294 L 394 482 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />

        {/* DISTAL RADIUS SHAFT */}
        <path d="M 218 482 L 222 332 L 316 332 L 308 482 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />

        {/* DISTAL RADIAL METAPHYSIS (impacts & flattens radial inclination) */}
        <g transform={`translate(0, ${radDropY.toFixed(1)})`}>
          <path
            d={`M 216 332 L 204 ${(232 + styloidDrop).toFixed(1)} L 322 276 L 320 332 Z`}
            fill={p.boneFill}
            stroke={p.cortexStroke}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          {params.presetId !== 'normal' && (
            <path d="M 212 316 L 260 306 L 322 320" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
          )}
          {isC3 && (
            <path d="M 264 256 L 262 314 M 292 268 L 284 316" fill="none" stroke={p.fractureStroke} strokeWidth={2.4} />
          )}
        </g>

        {/* RADIAL INCLINATION ANGLE */}
        {visibleLines.radialIncl && (
          <g>
            <line x1={164} y1={276 + radDropY} x2={360} y2={276 + radDropY} stroke="#f59e0b" strokeWidth={1.8} strokeDasharray="5 4" />
            <line x1={204} y1={232 + styloidDrop + radDropY} x2={322} y2={276 + radDropY} stroke="#f59e0b" strokeWidth={2.4} />
            <SvgCallout x={136} y={214} text={`Incl. ${inclMetric?.valueLabel ?? '22.5°'}`} color="#f59e0b" mode={mode} />
          </g>
        )}

        {/* RADIAL HEIGHT */}
        {visibleLines.radialHeight && (
          <g>
            <line x1={180} y1={232 + styloidDrop + radDropY} x2={180} y2={278} stroke="#10b981" strokeWidth={2.4} />
            <SvgCallout x={122} y={292} text={`Height ${heightMetric?.valueLabel ?? '11.5 mm'}`} color="#10b981" mode={mode} />
          </g>
        )}

        {/* ULNAR VARIANCE */}
        {visibleLines.ulnarVar && (
          <g>
            <line x1={314} y1={276 + radDropY} x2={428} y2={276 + radDropY} stroke="#ef4444" strokeWidth={2} />
            <line x1={336} y1={276} x2={428} y2={276} stroke="#ef4444" strokeWidth={2} strokeDasharray="4 3" />
            <SvgCallout x={502} y={276} text={`Ulnar Var ${ulnarMetric?.valueLabel ?? '-0.5 mm'}`} color="#ef4444" mode={mode} />
          </g>
        )}

        {showLabels && (
          <g>
            <BoneLabel x={264} y={420} text="Distal Radius" mode={mode} />
            <BoneLabel x={372} y={420} text="Distal Ulna" mode={mode} />
          </g>
        )}
      </g>
    );
  }

  // LATERAL DISTAL RADIUS (Dorsal = Left, Volar = Right)
  const dorsalTiltDeg = isColles || isC3 ? -disp * 34 : isSmith || isBarton ? disp * 26 : 0;
  const distShiftX = isColles || isC3 ? -disp * 26 : isSmith || isBarton ? disp * 24 : 0;
  const distShiftY = shorten * 1.8;

  return (
    <g>
      {/* RADIAL SHAFT */}
      <path d="M 284 484 L 284 326 L 340 326 L 340 484 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
      <rect x={298} y={334} width={26} height={144} rx={5} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.5 : 0.35} />

      {/* DISTAL RADIAL METAPHYSIS + CARPUS (tilts dorsal in Colles / volar in Smith & Barton) */}
      <g transform={`translate(${distShiftX.toFixed(1)}, ${distShiftY.toFixed(1)}) rotate(${dorsalTiltDeg.toFixed(1)}, 312, 316)`}>
        <path
          d="M 282 326 C 276 298 268 278 272 266 L 350 282 C 348 298 342 314 340 326 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        {/* Lunate + Capitate + Metacarpal silhouette moving with articular surface */}
        <path d="M 288 242 C 292 266 334 266 338 242 C 324 252 302 252 288 242 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} />
        <rect x={298} y={96} width={28} height={134} rx={8} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} />

        {/* Articular Volar Tilt Line */}
        {visibleLines.volarTilt && (
          <line x1={232} y1={258} x2={394} y2={290} stroke="#0ea5e9" strokeWidth={2.4} />
        )}

        {isBarton && (
          <path d="M 316 276 L 344 316" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
        )}
      </g>

      {/* Fracture crack */}
      {params.presetId !== 'normal' && !isBarton && (
        <path d="M 274 324 L 306 314 L 326 328 L 350 318" fill="none" stroke={p.fractureStroke} strokeWidth={3} />
      )}

      {/* Horizontal perpendicular reference */}
      {visibleLines.volarTilt && (
        <g>
          <line x1={312} y1={210} x2={312} y2={474} stroke="#0ea5e9" strokeWidth={1.6} strokeDasharray="5 4" />
          <line x1={222} y1={276} x2={402} y2={276} stroke="#0ea5e9" strokeWidth={1.6} strokeDasharray="4 4" />
          <SvgCallout x={488} y={276} text={`Tilt: ${tiltMetric?.valueLabel ?? '11.5° Volar'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}
      {visibleLines.ulnarVar && (
        <SvgCallout x={144} y={326} text={`Ulnar Var ${ulnarMetric?.valueLabel ?? '-0.5 mm'}`} color="#ef4444" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={208} y={84} text="Dorsal" mode={mode} anchor="end" />
          <BoneLabel x={418} y={84} text="Volar (Palmar)" mode={mode} anchor="start" />
          <BoneLabel x={312} y={422} text="Distal Radius" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   7. WRIST & CARPUS (PA & LATERAL · AO 72–76 · SCAPHOID / MAYFIELD)
============================================================================ */
export function WristScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const tiltExtra = params.secondary;

  const isScaphoid = params.presetId === 'scaphoid-waist';
  const isSL = params.presetId === 'sl-dissociation';
  const isPerilunate = params.presetId === 'perilunate';
  const isLunate = params.presetId === 'lunate-disloc';

  const gilulaMetric = metrics.find((m) => m.lineKey === 'gilula');
  const slGapMetric = metrics.find((m) => m.lineKey === 'slGap');
  const coaxialMetric = metrics.find((m) => m.lineKey === 'coaxial');
  const slAngleMetric = metrics.find((m) => m.lineKey === 'slAngle');

  if (params.view === 'lateral') {
    const capitateShiftX = isPerilunate ? -disp * 46 : 0;
    const capitateShiftY = isPerilunate ? disp * 18 : 0;
    const lunateShiftX = isLunate ? disp * 44 : 0;
    const lunateRot = isLunate ? disp * 72 : isSL ? -disp * 22 : -tiltExtra * 0.4;
    const scaphoidRot = 46 + (isSL ? disp * 26 : isPerilunate ? disp * 18 : 0) + tiltExtra * 0.25;

    return (
      <g>
        <path d="M 284 484 L 284 342 C 280 318 272 296 276 286 Q 312 296 348 282 C 350 296 342 320 338 342 L 338 484 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <g transform={`rotate(${(scaphoidRot - 46).toFixed(1)}, 314, 248)`}>
          <ellipse cx={326} cy={246} rx={16} ry={38} transform="rotate(42, 326, 246)" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.78} />
          {visibleLines.slAngle && <line x1={276} y1={288} x2={374} y2={200} stroke="#f59e0b" strokeWidth={2.2} strokeDasharray="5 4" />}
        </g>

        <g transform={`translate(${lunateShiftX.toFixed(1)}, 0) rotate(${lunateRot.toFixed(1)}, 312, 258)`}>
          <path d="M 280 244 C 284 278 340 278 344 244 C 328 258 296 258 280 244 Z" fill={p.boneFill} stroke={isLunate && disp > 0.2 ? p.fractureStroke : p.cortexStroke} strokeWidth={2.5} strokeLinejoin="round" />
          {visibleLines.slAngle && <line x1={312} y1={194} x2={312} y2={318} stroke="#f59e0b" strokeWidth={2.2} />}
        </g>

        <g transform={`translate(${capitateShiftX.toFixed(1)}, ${capitateShiftY.toFixed(1)})`}>
          <path d="M 294 226 C 294 246 330 246 330 226 L 332 184 L 292 184 Z" fill={p.boneFill} stroke={isPerilunate && disp > 0.2 ? p.fractureStroke : p.cortexStroke} strokeWidth={2.2} />
          <path d="M 296 176 L 328 176 L 324 58 L 300 58 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        </g>

        {visibleLines.coaxial && (
          <g>
            <line x1={312} y1={54} x2={312} y2={474} stroke={coaxialMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'} strokeWidth={2.4} strokeDasharray="7 4" />
            <SvgCallout x={152} y={144} text={coaxialMetric?.valueLabel ?? 'Collinear'} color={coaxialMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'} mode={mode} />
          </g>
        )}
        {visibleLines.slAngle && <SvgCallout x={476} y={246} text={`SL Angle ${slAngleMetric?.valueLabel ?? '46°'}`} color="#f59e0b" mode={mode} />}
        {showLabels && (
          <g>
            <BoneLabel x={198} y={66} text="Dorsal" mode={mode} anchor="end" />
            <BoneLabel x={428} y={66} text="Volar (Palmar)" mode={mode} anchor="start" />
            <BoneLabel x={312 + capitateShiftX} y={118 + capitateShiftY} text="3rd Metacarpal" mode={mode} />
            <BoneLabel x={312 + capitateShiftX} y={208 + capitateShiftY} text="Capitate" mode={mode} />
            <BoneLabel x={312 + lunateShiftX} y={266} text="Lunate" mode={mode} />
            <BoneLabel x={312} y={396} text="Distal Radius" mode={mode} />
          </g>
        )}
      </g>
    );
  }

  // PA WRIST
  const slGapShift = isSL ? disp * 18 : isPerilunate || isLunate ? disp * 12 : 0;
  const capitateShiftY = isPerilunate ? disp * 26 : 0;
  const lunateShiftY = isLunate ? disp * 20 : 0;

  return (
    <g>
      <path d="M 192 484 L 196 364 C 194 338 186 318 192 304 C 202 318 224 328 260 330 L 314 330 L 314 374 L 292 484 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
      <path d="M 332 484 L 334 360 C 332 342 342 332 364 334 C 386 336 392 324 396 318 C 402 334 398 358 390 374 L 392 484 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />

      <g transform={`translate(${(-slGapShift).toFixed(1)}, 0)`}>
        <path d="M 206 270 C 214 252 246 252 254 272 C 260 294 250 318 226 318 C 202 318 196 292 206 270 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.1} />
        {isScaphoid && (
          <path d="M 202 288 L 228 282 L 256 292" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
        )}
        {showLabels && <BoneLabel x={228} y={290} text="S" mode={mode} />}
      </g>

      <g transform={`translate(0, ${lunateShiftY.toFixed(1)})`}>
        <path
          d={isLunate && disp > 0.35 ? 'M 272 276 L 324 276 L 298 326 Z' : 'M 272 268 C 288 260 312 260 326 270 L 322 316 C 306 322 288 322 274 314 Z'}
          fill={p.boneFill}
          stroke={isLunate && disp > 0.25 ? p.fractureStroke : p.cortexStroke}
          strokeWidth={2.1}
        />
        {showLabels && <BoneLabel x={298} y={294} text="L" mode={mode} />}
      </g>

      <path d="M 340 274 C 358 268 386 274 390 294 C 392 314 366 320 342 314 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.1} />
      {showLabels && <BoneLabel x={364} y={298} text="T" mode={mode} />}

      <g transform={`translate(0, ${capitateShiftY.toFixed(1)})`}>
        <path d="M 188 218 L 244 218 L 248 256 L 194 256 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        <path d="M 262 198 L 318 198 L 322 248 C 310 260 274 260 262 248 Z" fill={p.boneFill} stroke={isPerilunate && disp > 0.2 ? p.fractureStroke : p.cortexStroke} strokeWidth={2.1} />
        <path d="M 332 204 L 386 212 L 388 260 L 334 256 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        {[218, 274, 326, 372].map((mx, idx) => (
          <path key={idx} d={`M ${mx - 16} 188 L ${mx + 16} 188 L ${mx + 13} 74 L ${mx - 13} 74 Z`} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        ))}
        {showLabels && (
          <g>
            <BoneLabel x={290} y={232} text="Capitate" mode={mode} />
            <BoneLabel x={360} y={238} text="H" mode={mode} />
          </g>
        )}
      </g>

      {visibleLines.gilula && (
        <g>
          <path d={`M ${(202 - slGapShift).toFixed(1)} 314 Q 296 ${(332 + lunateShiftY * 0.6).toFixed(1)} 390 314`} fill="none" stroke={gilulaMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} strokeWidth={2.4} strokeDasharray={gilulaMetric?.status === 'disrupted' ? '6 4' : undefined} />
          <path d={`M ${(216 - slGapShift).toFixed(1)} 266 Q 298 ${(256 + lunateShiftY * 0.6).toFixed(1)} 384 274`} fill="none" stroke={gilulaMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} strokeWidth={2.2} strokeDasharray="5 3" />
          <path d={`M 256 ${(250 + capitateShiftY).toFixed(1)} Q 304 ${(264 + capitateShiftY).toFixed(1)} 386 ${(262 + capitateShiftY).toFixed(1)}`} fill="none" stroke={gilulaMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} strokeWidth={2.2} strokeDasharray="5 3" />
          <SvgCallout x={494} y={292} text={`Gilula: ${gilulaMetric?.statusText ?? 'Normal'}`} color={gilulaMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} mode={mode} />
        </g>
      )}
      {visibleLines.slGap && (
        <g>
          <rect x={255 - slGapShift} y={272} width={Math.max(12, 17 + slGapShift)} height={34} fill="#ef4444" opacity={slGapMetric?.status === 'abnormal' ? 0.34 : 0.14} />
          <line x1={255 - slGapShift} y1={289} x2={272} y2={289} stroke="#ef4444" strokeWidth={2.4} />
          <SvgCallout x={116} y={289} text={`SL Gap ${slGapMetric?.valueLabel ?? '1.8 mm'}`} color="#ef4444" mode={mode} />
        </g>
      )}
      {showLabels && (
        <g>
          <BoneLabel x={246} y={420} text="Radius" mode={mode} />
          <BoneLabel x={364} y={420} text="Ulna" mode={mode} />
          <BoneLabel x={294} y={118} text="Metacarpals" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   8. HAND — METACARPALS & PHALANGES (AO 77 / 78 · BOXER / BENNETT / ROLANDO)
============================================================================ */
export function HandScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const tilt = params.secondary;

  const isBoxer = params.presetId === 'boxers-5th';
  const isBennett = params.presetId === 'bennett';
  const isRolando = params.presetId === 'rolando';
  const isMallet = params.presetId === 'mallet-phalanx';

  const thumbShiftY = isBennett || isRolando ? disp * 16 : 0;
  const thumbShiftX = isBennett || isRolando ? -disp * 12 : 0;
  const boxerRot = isBoxer ? tilt * 0.55 : 0;
  const malletRot = isMallet ? tilt * 0.9 : 0;

  const mcMetric = metrics.find((m) => m.lineKey === 'mcAngle');
  const cmcMetric = metrics.find((m) => m.lineKey === 'cmcStep');
  const malletMetric = metrics.find((m) => m.lineKey === 'malletLag');

  const rays = [
    { x: 256, label: '2nd', mcLen: 146, p1: 72, p2: 46, p3: 32 },
    { x: 312, label: '3rd', mcLen: 156, p1: 80, p2: 52, p3: 34 },
    { x: 368, label: '4th', mcLen: 142, p1: 72, p2: 46, p3: 32 },
  ];

  return (
    <g>
      {/* CARPAL BASE */}
      <rect x={218} y={396} width={226} height={54} rx={14} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />

      {/* 1ST RAY — THUMB (Bennett / Rolando base) */}
      <g>
        {/* Volar ulnar beak stays seated at trapezium */}
        <path d="M 218 396 L 236 396 L 226 376 L 208 386 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
        <g transform={`translate(${thumbShiftX.toFixed(1)}, ${thumbShiftY.toFixed(1)}) rotate(-26, 206, 384)`}>
          <rect x={192} y={288} width={24} height={96} rx={7} fill={p.boneFill} stroke={isBennett || isRolando ? p.fractureStroke : p.cortexStroke} strokeWidth={2.1} />
          <rect x={194} y={224} width={20} height={56} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
          <rect x={196} y={180} width={16} height={36} rx={5} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
          {isBennett && <path d="M 192 370 L 216 382" stroke={p.fractureStroke} strokeWidth={2.8} />}
          {isRolando && <path d="M 192 366 L 204 378 L 216 366 M 204 378 L 204 386" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />}
        </g>
      </g>

      {/* 2ND – 4TH RAYS */}
      {rays.map((ray) => {
        const mcTop = 388 - ray.mcLen;
        const p1Top = mcTop - ray.p1 - 10;
        const p2Top = p1Top - ray.p2 - 8;
        const p3Top = p2Top - ray.p3 - 6;
        const isMidMallet = isMallet && ray.label === '3rd';
        return (
          <g key={ray.label}>
            <rect x={ray.x - 11} y={mcTop} width={22} height={ray.mcLen} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
            <rect x={ray.x - 10} y={p1Top} width={20} height={ray.p1} rx={5} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.9} />
            <rect x={ray.x - 9} y={p2Top} width={18} height={ray.p2} rx={5} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <g transform={isMidMallet ? `rotate(${malletRot.toFixed(1)}, ${ray.x}, ${p2Top - 4})` : undefined}>
              <rect
                x={ray.x - 7}
                y={p3Top}
                width={14}
                height={ray.p3}
                rx={4}
                fill={p.boneFill}
                stroke={isMidMallet ? p.fractureStroke : p.cortexStroke}
                strokeWidth={1.8}
              />
            </g>
          </g>
        );
      })}

      {/* 5TH RAY (Boxer's 5th MC Neck Fracture) */}
      <g>
        <rect x={412} y={290} width={20} height={98} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        <g transform={`rotate(${boxerRot.toFixed(1)}, 422, 290)`}>
          <rect x={411} y={258} width={22} height={30} rx={7} fill={p.boneFill} stroke={isBoxer ? p.fractureStroke : p.cortexStroke} strokeWidth={2.1} />
          <rect x={413} y={186} width={18} height={64} rx={5} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.9} />
          <rect x={414} y={138} width={16} height={40} rx={5} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
          <rect x={415} y={102} width={14} height={30} rx={4} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
          {visibleLines.mcAngle && <line x1={422} y1={180} x2={422} y2={290} stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 3" />}
        </g>
        {isBoxer && <path d="M 408 290 L 422 284 L 436 292" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />}
        {visibleLines.mcAngle && <line x1={422} y1={246} x2={422} y2={394} stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 4" />}
      </g>

      {/* OVERLAY CALLOUTS */}
      {visibleLines.mcAngle && (
        <SvgCallout x={516} y={272} text={`5th MC ${mcMetric?.valueLabel ?? '0°'}`} color="#f59e0b" mode={mode} />
      )}
      {visibleLines.cmcStep && (
        <SvgCallout x={118} y={376} text={`1st CMC ${cmcMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />
      )}
      {visibleLines.cascade && (
        <path d="M 244 236 Q 312 222 430 254" fill="none" stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 4" />
      )}
      {visibleLines.malletLag && isMallet && (
        <SvgCallout x={312} y={56} text={`DIP ${malletMetric?.valueLabel ?? '0°'}`} color="#10b981" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={136} y={248} text="1st Ray (Thumb)" mode={mode} anchor="end" />
          <BoneLabel x={332} y={428} text="Carpus" mode={mode} />
          <BoneLabel x={494} y={176} text="5th Ray" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}
