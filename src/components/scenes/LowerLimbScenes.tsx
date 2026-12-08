import {
  BoneLabel,
  describeArcPath,
  getBonePalette,
  type SceneProps,
  SvgCallout,
} from './bonePalette';

/* ============================================================================
   1. HIP & PROXIMAL FEMUR (AP · AO 31 · GARDEN / INTERTROCH / SUBTROCH)
============================================================================ */
export function HipScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const isValgus = params.presetId === 'garden-1';
  const isIntertroch = params.presetId === 'intertrochanteric';
  const isSubtroch = params.presetId === 'subtrochanteric';
  const hasFracture = params.presetId !== 'normal' || params.displacement > 4;
  const pauwelsDeg = params.secondary;

  const shaftDx = isValgus ? -disp * 8 : disp * 6;
  const shaftDy = isValgus ? disp * 4 : -disp * 34;
  const shaftRot = isValgus ? -disp * 11 : disp * 10;

  const nsaMetric = metrics.find((m) => m.lineKey === 'nsa');
  const shentonMetric = metrics.find((m) => m.lineKey === 'shenton');
  const pauwelsMetric = metrics.find((m) => m.lineKey === 'pauwels');
  const kleinMetric = metrics.find((m) => m.lineKey === 'klein');

  const fxCx = 348;
  const fxCy = 254;
  const fxRad = ((90 - pauwelsDeg) * Math.PI) / 180;
  const fxLen = 36;
  const fx1 = { x: fxCx - Math.sin(fxRad) * fxLen, y: fxCy - Math.cos(fxRad) * fxLen };
  const fx2 = { x: fxCx + Math.sin(fxRad) * fxLen, y: fxCy + Math.cos(fxRad) * fxLen };

  return (
    <g>
      <g>
        <path
          d="M 105 68 C 152 58 228 66 278 104 C 308 128 326 156 322 186 C 286 184 264 208 264 242 C 264 274 282 294 314 298 C 304 328 282 374 244 382 C 194 392 150 362 124 326 C 100 292 96 250 110 208 C 120 178 92 122 105 68 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <path
          d="M 158 268 C 188 254 234 264 240 296 C 246 328 214 356 180 350 C 148 344 132 284 158 268 Z"
          fill={mode === 'xray' ? '#090e16' : '#f8fafc'}
          stroke={p.cortexStroke}
          strokeWidth={2}
        />
        <path d="M 320 189 C 288 189 268 210 268 242 C 268 272 284 290 312 294" fill="none" stroke={p.cartilageStroke} strokeWidth={3.5} strokeLinecap="round" />
      </g>

      <g>
        <circle cx={316} cy={242} r={40} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <path d="M 277 234 C 283 238 283 246 277 250" fill="none" stroke={p.cortexStroke} strokeWidth={1.6} />
      </g>

      <g transform={`translate(${shaftDx.toFixed(1)}, ${shaftDy.toFixed(1)}) rotate(${shaftRot.toFixed(1)}, 422, 316)`}>
        <path
          d="M 342 226 C 365 224 388 226 404 218 C 418 210 434 202 454 210 C 476 218 486 246 482 280 C 479 304 474 332 474 366 L 474 494 L 402 494 L 402 368 C 402 352 390 344 380 338 C 374 334 374 320 384 314 C 392 308 388 292 372 282 C 356 272 344 268 332 264 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <path d="M 424 330 L 452 330 L 452 490 L 424 490 Z" fill={p.medullaryFill} opacity={mode === 'xray' ? 0.6 : 0.45} />
        <path d="M 454 234 Q 430 278 394 316" fill="none" stroke={p.cortexStroke} strokeWidth={1.2} strokeDasharray="4 4" opacity={0.55} />

        {/* Intertrochanteric & Subtrochanteric fracture lines */}
        {isIntertroch && (
          <path d="M 476 232 L 436 274 L 386 322" fill="none" stroke={p.fractureStroke} strokeWidth={3.2} strokeLinecap="round" />
        )}
        {isSubtroch && (
          <path d="M 396 362 L 434 352 L 480 374" fill="none" stroke={p.fractureStroke} strokeWidth={3.2} strokeLinecap="round" />
        )}

        {visibleLines.nsa && (
          <g>
            <line x1={438} y1={230} x2={438} y2={486} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" />
            <line x1={308} y1={236} x2={468} y2={330} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" />
            <path d={describeArcPath(438, 312, 42, 90, 210)} fill="none" stroke="#f59e0b" strokeWidth={2.4} />
            <circle cx={438} cy={312} r={3.5} fill="#f59e0b" />
          </g>
        )}
        {visibleLines.klein && <line x1={274} y1={211} x2={446} y2={227} stroke="#10b981" strokeWidth={2.2} strokeDasharray="7 4" />}
      </g>

      {hasFracture && !isIntertroch && !isSubtroch && (
        <path
          d={`M ${fx1.x.toFixed(1)} ${fx1.y.toFixed(1)} L ${(fxCx - 4).toFixed(1)} ${(fxCy - 9).toFixed(1)} L ${(fxCx + 5).toFixed(1)} ${(fxCy + 2).toFixed(1)} L ${fx2.x.toFixed(1)} ${fx2.y.toFixed(1)}`}
          fill="none"
          stroke={p.fractureStroke}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
      )}

      {visibleLines.shenton && (
        <g>
          <path d="M 164 274 C 194 252 246 254 282 268 C 304 276 322 278 338 272" fill="none" stroke="#0ea5e9" strokeWidth={3} strokeLinecap="round" />
          <path
            d={`M ${(338 + shaftDx).toFixed(1)} ${(272 + shaftDy).toFixed(1)} C ${(364 + shaftDx).toFixed(1)} ${(278 + shaftDy).toFixed(1)} ${(386 + shaftDx).toFixed(1)} ${(296 + shaftDy).toFixed(1)} ${(400 + shaftDx).toFixed(1)} ${(338 + shaftDy).toFixed(1)}`}
            fill="none"
            stroke={shentonMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'}
            strokeWidth={3}
            strokeDasharray={shentonMetric?.status === 'disrupted' ? '6 4' : undefined}
            strokeLinecap="round"
          />
          <SvgCallout x={245} y={374} text={`Shenton: ${shentonMetric?.statusText ?? 'Normal'}`} color={shentonMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} mode={mode} />
        </g>
      )}

      {visibleLines.pauwels && hasFracture && !isIntertroch && !isSubtroch && (
        <g>
          <line x1={fxCx - 66} y1={fxCy} x2={fxCx + 76} y2={fxCy} stroke="#ef4444" strokeWidth={1.6} strokeDasharray="4 4" />
          <line x1={fxCx - Math.sin(fxRad) * 62} y1={fxCy - Math.cos(fxRad) * 62} x2={fxCx + Math.sin(fxRad) * 62} y2={fxCy + Math.cos(fxRad) * 62} stroke="#ef4444" strokeWidth={2} />
          <SvgCallout x={355} y={170} text={`Pauwels ${pauwelsMetric?.valueLabel ?? ''}`} color="#ef4444" mode={mode} />
        </g>
      )}
      {visibleLines.nsa && <SvgCallout x={522} y={336} text={`NSA ${nsaMetric?.valueLabel ?? '130°'}`} color="#f59e0b" mode={mode} />}
      {visibleLines.klein && <SvgCallout x={252} y={192} text={`Klein: ${kleinMetric?.statusText ?? 'Normal'}`} color="#10b981" mode={mode} />}

      {showLabels && (
        <g>
          <BoneLabel x={194} y={138} text="Ilium" mode={mode} />
          <BoneLabel x={198} y={310} text="Obturator Foramen" mode={mode} />
          <BoneLabel x={316} y={246} text="Femoral Head" mode={mode} />
          <BoneLabel x={494} y={208 + shaftDy * 0.5} text="Greater Trochanter" mode={mode} anchor="start" />
          <BoneLabel x={360} y={346 + shaftDy * 0.5} text="Lesser Trochanter" mode={mode} anchor="end" />
          <BoneLabel x={492} y={448} text="Femoral Shaft" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   2. FEMORAL SHAFT (AP · AO 32 · WINQUIST-HANSEN)
============================================================================ */
export function FemoralShaftScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const shorten = params.secondary;

  const isSpiral = params.presetId === 'spiral-32a1';
  const isWedge = params.presetId === 'butterfly-32b2';
  const isComm = params.presetId === 'comminuted-32c3';
  const hasFx = params.presetId !== 'normal' || params.displacement > 4;

  const varusDeg = disp * 18;
  const distShiftX = -disp * 22;
  const distShiftY = -shorten * 0.7;

  const varusMetric = metrics.find((m) => m.lineKey === 'fVarus');
  const shortMetric = metrics.find((m) => m.lineKey === 'fShorten');
  const madMetric = metrics.find((m) => m.lineKey === 'fMad');

  return (
    <g>
      {/* PROXIMAL FEMUR */}
      <g transform={`rotate(${(-varusDeg * 0.45).toFixed(1)}, 312, 260)`}>
        <circle cx={256} cy={78} r={24} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        <path d="M 272 78 L 306 96 C 322 86 344 92 344 114 L 338 258 L 284 258 L 284 128 L 260 98 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <rect x={298} y={134} width={26} height={118} rx={5} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.5 : 0.35} />
        {visibleLines.fVarus && <line x1={311} y1={96} x2={311} y2={304} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" />}
      </g>

      {/* BUTTERFLY / COMMINUTED FRAGMENTS */}
      {isWedge && disp > 0.12 && (
        <path d={`M ${(342 + disp * 14).toFixed(1)} 230 L ${(378 + disp * 20).toFixed(1)} 264 L ${(342 + disp * 12).toFixed(1)} 298 Z`} fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
      )}
      {isComm && disp > 0.12 && (
        <g>
          <path d={`M ${(260 - disp * 16).toFixed(1)} 242 L ${(286 - disp * 10).toFixed(1)} 258 L ${(264 - disp * 14).toFixed(1)} 296 Z`} fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
          <path d={`M ${(338 + disp * 14).toFixed(1)} 234 L ${(372 + disp * 18).toFixed(1)} 274 L ${(334 + disp * 12).toFixed(1)} 304 Z`} fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
        </g>
      )}

      {/* DISTAL FEMUR */}
      <g transform={`translate(${distShiftX.toFixed(1)}, ${distShiftY.toFixed(1)}) rotate(${(varusDeg * 0.55).toFixed(1)}, 312, 260)`}>
        <path d="M 284 264 L 338 264 L 344 426 C 368 442 370 474 348 486 C 328 492 318 476 310 476 C 302 476 292 492 272 486 C 250 474 252 442 276 426 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        {visibleLines.fVarus && <line x1={311} y1={226} x2={311} y2={486} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 4" />}
      </g>

      {hasFx && (
        <path
          d={isSpiral ? 'M 280 226 L 312 262 L 342 296' : 'M 278 260 L 306 254 L 324 268 L 346 258'}
          fill="none"
          stroke={p.fractureStroke}
          strokeWidth={3}
        />
      )}

      {visibleLines.fMad && (
        <g>
          <line x1={256} y1={78} x2={310 + distShiftX} y2={478 + distShiftY} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="5 4" />
          <SvgCallout x={148} y={310} text={`MAD ${madMetric?.valueLabel ?? '0 mm'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}
      {visibleLines.fVarus && <SvgCallout x={482} y={248} text={`Varus ${varusMetric?.valueLabel ?? '0°'}`} color="#f59e0b" mode={mode} />}
      {visibleLines.fShorten && <SvgCallout x={482} y={304} text={`Shortening ${shortMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />}

      {showLabels && (
        <g>
          <BoneLabel x={218} y={78} text="Femoral Head" mode={mode} anchor="end" />
          <BoneLabel x={410} y={176} text="Femoral Shaft" mode={mode} anchor="start" />
          <BoneLabel x={410} y={462} text="Condyles" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   3. DISTAL FEMUR (AP & LATERAL · AO 33 · SUPRACONDYLAR / HOFFA / T-Y)
============================================================================ */
export function DistalFemurScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const tilt = params.secondary;

  const isSupra = params.presetId === 'supracondylar-33a';
  const isHoffa = params.presetId === 'hoffa-33b3';
  const isC2 = params.presetId === 'intercondylar-33c2';

  const aldfaMetric = metrics.find((m) => m.lineKey === 'aldfa');
  const stepMetric = metrics.find((m) => m.lineKey === 'articularStep');
  const extMetric = metrics.find((m) => m.lineKey === 'extTilt');

  if (params.view === 'lateral') {
    const condRot = isSupra ? disp * 26 + tilt * 0.4 : tilt * 0.5;
    const hoffaShiftX = isHoffa ? -disp * 18 : 0;
    const hoffaShiftY = isHoffa ? -disp * 14 : 0;

    return (
      <g>
        {/* FEMORAL SHAFT (Anterior = Right, Posterior = Left) */}
        <path d="M 278 46 L 340 46 L 340 242 L 278 242 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        {/* DISTAL CONDYLES (Gastrocnemius pulls apex-posterior) */}
        <g transform={`rotate(${condRot.toFixed(1)}, 310, 242)`}>
          <path d="M 278 242 C 236 266 226 322 252 356 C 276 382 332 380 352 346 C 364 324 352 276 340 242 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
          {isSupra && <path d="M 272 246 L 306 236 L 344 248" fill="none" stroke={p.fractureStroke} strokeWidth={3} />}
        </g>
        {/* HOFFA CORONAL POSTERIOR CONDYLE FRAGMENT */}
        {isHoffa && (
          <g transform={`translate(${hoffaShiftX.toFixed(1)}, ${hoffaShiftY.toFixed(1)})`}>
            <path d="M 276 262 C 236 276 226 328 256 360 L 284 364 Z" fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.6} />
          </g>
        )}
        {/* TIBIA & PATELLA REFERENCE */}
        <path d="M 262 394 L 352 394 L 346 486 L 268 486 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.8} />
        <ellipse cx={386} cy={314} rx={16} ry={34} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.8} />

        {visibleLines.extTilt && (
          <g>
            <line x1={309} y1={52} x2={309} y2={380} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" />
            <SvgCallout x={488} y={248} text={`Recurvatum ${extMetric?.valueLabel ?? '0°'}`} color="#f59e0b" mode={mode} />
          </g>
        )}
        {visibleLines.articularStep && <SvgCallout x={144} y={332} text={`Step-Off ${stepMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />}
        {showLabels && (
          <g>
            <BoneLabel x={212} y={76} text="Posterior" mode={mode} anchor="end" />
            <BoneLabel x={412} y={76} text="Anterior" mode={mode} anchor="start" />
            <BoneLabel x={414} y={316} text="Patella" mode={mode} anchor="start" />
          </g>
        )}
      </g>
    );
  }

  // AP DISTAL FEMUR
  const condRot = tilt * 0.7;
  const splitGap = isC2 ? disp * 16 : 0;

  return (
    <g>
      <path d="M 278 46 L 344 46 L 344 218 L 278 218 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
      <g transform={`rotate(${condRot.toFixed(1)}, 311, 218)`}>
        {/* Lateral Condyle (Left) */}
        <path
          d={`M 278 218 C 244 242 232 288 242 332 C 250 356 286 356 308 338 L 308 218 Z`}
          transform={`translate(${(-splitGap * 0.6).toFixed(1)}, ${(-splitGap * 0.4).toFixed(1)})`}
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
        {/* Medial Condyle (Right) */}
        <path
          d={`M 314 218 L 314 338 C 336 356 372 356 380 332 C 390 288 378 242 344 218 Z`}
          transform={`translate(${(splitGap * 0.6).toFixed(1)}, ${(splitGap * 0.25).toFixed(1)})`}
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
        {(isSupra || isC2) && <path d="M 262 224 L 311 214 L 360 226" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />}
        {isC2 && <path d="M 311 218 L 311 344" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />}
      </g>

      {/* PROXIMAL TIBIA REFERENCE */}
      <path d="M 242 372 L 380 372 L 362 486 L 260 486 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.8} />

      {visibleLines.aldfa && (
        <g>
          <line x1={311} y1={52} x2={311} y2={370} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 4" />
          <line x1={206} y1={352} x2={416} y2={352 + tilt * 0.7} stroke="#0ea5e9" strokeWidth={2.4} />
          <SvgCallout x={144} y={288} text={`aLDFA ${aldfaMetric?.valueLabel ?? '81°'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}
      {visibleLines.articularStep && <SvgCallout x={488} y={330} text={`Step-Off ${stepMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />}
      {showLabels && (
        <g>
          <BoneLabel x={311} y={118} text="Distal Femur" mode={mode} />
          <BoneLabel x={311} y={432} text="Proximal Tibia" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   4. PATELLA & KNEE EXTENSOR (LATERAL KNEE · AO 34)
============================================================================ */
export function PatellaScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const isTrans = params.presetId === 'transverse-34c1';
  const isStellate = params.presetId === 'stellate-34c3';
  const isInf = params.presetId === 'inferior-pole';

  const gapPx = disp * 34;
  const insallMetric = metrics.find((m) => m.lineKey === 'insall');
  const gapMetric = metrics.find((m) => m.lineKey === 'patGap');
  const stepMetric = metrics.find((m) => m.lineKey === 'patStep');

  return (
    <g>
      {/* FEMUR & TIBIA IN 30° FLEXION (Anterior on Right) */}
      <path d="M 224 48 L 288 48 L 316 226 C 330 278 296 322 254 316 C 216 310 202 264 226 224 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />
      <path d="M 218 332 L 328 332 L 318 486 L 226 486 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />
      {/* Tibial Tubercle */}
      <path d="M 328 364 C 344 374 344 398 326 410" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />

      {/* PATELLAR TENDON */}
      <line x1={356} y1={274 - (isInf ? gapPx * 0.2 : 0)} x2={336} y2={386} stroke={p.guideMuted} strokeWidth={5} strokeLinecap="round" opacity={0.55} />

      {/* PATELLA SUPERIOR FRAGMENT (pulled up by quadriceps) */}
      <g transform={`translate(0, ${(-gapPx).toFixed(1)})`}>
        <path
          d={
            isInf
              ? 'M 336 178 C 362 174 382 204 374 246 L 336 246 Z'
              : 'M 336 178 C 362 174 380 198 376 224 L 336 224 Z'
          }
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
        />
      </g>

      {/* PATELLA INFERIOR FRAGMENT */}
      <path
        d={
          isInf
            ? 'M 336 254 L 372 254 L 354 282 Z'
            : 'M 336 232 L 376 232 C 374 256 362 276 346 280 L 336 266 Z'
        }
        fill={p.boneFill}
        stroke={p.cortexStroke}
        strokeWidth={2.2}
      />

      {isStellate && (
        <path d={`M 338 228 L 374 228 M 356 ${(206 - gapPx * 0.5).toFixed(1)} L 356 266`} fill="none" stroke={p.fractureStroke} strokeWidth={2.6} />
      )}
      {(isTrans || isInf) && (
        <path d={`M 332 ${(isInf ? 250 : 228 - gapPx * 0.4).toFixed(1)} L 382 ${(isInf ? 250 : 228 - gapPx * 0.4).toFixed(1)}`} fill="none" stroke={p.fractureStroke} strokeWidth={2.6} strokeDasharray="4 3" />
      )}

      {/* INSALL-SALVATI RATIO LINES */}
      {visibleLines.insall && (
        <g>
          <line x1={408} y1={178 - gapPx} x2={408} y2={280} stroke="#0ea5e9" strokeWidth={2.4} />
          <line x1={408} y1={284} x2={408} y2={388} stroke="#10b981" strokeWidth={2.4} />
          <SvgCallout x={504} y={292} text={`Insall ${insallMetric?.valueLabel ?? '1.00'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}
      {visibleLines.patGap && (
        <SvgCallout x={504} y={214} text={`Gap ${gapMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />
      )}
      {visibleLines.patStep && (
        <SvgCallout x={128} y={232} text={`Step-Off ${stepMetric?.valueLabel ?? '0 mm'}`} color="#f59e0b" mode={mode} />
      )}
      {showLabels && (
        <g>
          <BoneLabel x={254} y={146} text="Femur" mode={mode} />
          <BoneLabel x={274} y={422} text="Tibia" mode={mode} />
          <BoneLabel x={392} y={154} text="Patella" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   5. TIBIAL PLATEAU (AP KNEE · AO 41 · SCHATZKER I–VI)
============================================================================ */
export function TibialPlateauScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const stepMm = params.secondary;

  const isS1 = params.presetId === 'schatzker-1';
  const isS2 = params.presetId === 'schatzker-2';
  const isS4 = params.presetId === 'schatzker-4';
  const isS6 = params.presetId === 'schatzker-6';

  const latSplitX = isS1 || isS2 || isS6 ? -disp * 18 : 0;
  const latDepressY = isS2 || isS6 ? stepMm * 2.2 : 0;
  const medDropY = isS4 || isS6 ? stepMm * 2.0 : 0;
  const medShiftX = isS4 || isS6 ? disp * 16 : 0;

  const mptaMetric = metrics.find((m) => m.lineKey === 'mpta');
  const stepMetric = metrics.find((m) => m.lineKey === 'tpStep');
  const wideMetric = metrics.find((m) => m.lineKey === 'tpWide');

  return (
    <g>
      {/* DISTAL FEMUR REFERENCE (Top; Lateral = Left, Medial = Right) */}
      <path d="M 276 48 L 348 48 L 354 114 C 384 134 392 178 370 198 C 344 214 324 198 312 198 C 300 198 280 214 254 198 C 232 178 240 134 270 114 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />

      {/* FIBULAR HEAD (Left / Lateral) */}
      <path d="M 204 252 C 216 242 238 248 238 274 L 234 484 L 204 484 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />

      {/* PROXIMAL TIBIAL SHAFT */}
      <path d="M 268 308 L 356 308 L 352 484 L 272 484 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />

      {/* CENTRAL / INTERCONDYLAR PLATEAU */}
      <path d="M 284 222 L 340 222 L 356 308 L 268 308 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />

      {/* LATERAL PLATEAU (Left - Splits/Depresses in Schatzker I, II, VI) */}
      <g transform={`translate(${latSplitX.toFixed(1)}, ${latDepressY.toFixed(1)})`}>
        <path d="M 232 222 L 284 222 L 284 308 L 268 308 C 242 288 228 258 232 222 Z" fill={p.boneFill} stroke={isS1 || isS2 || isS6 ? p.fractureStroke : p.cortexStroke} strokeWidth={2.2} />
      </g>

      {/* MEDIAL PLATEAU (Right - Collapses in Schatzker IV, VI) */}
      <g transform={`translate(${medShiftX.toFixed(1)}, ${medDropY.toFixed(1)})`}>
        <path d="M 340 222 L 392 222 C 396 258 382 288 356 308 L 340 308 Z" fill={p.boneFill} stroke={isS4 || isS6 ? p.fractureStroke : p.cortexStroke} strokeWidth={2.2} />
      </g>

      {/* SCHATZKER VI METAPHYSEAL-DIAPHYSEAL DISSOCIATION */}
      {isS6 && <path d="M 254 316 L 312 304 L 370 318" fill="none" stroke={p.fractureStroke} strokeWidth={3} />}

      {/* MPTA ANGLE */}
      {visibleLines.mpta && (
        <g>
          <line x1={312} y1={174} x2={312} y2={480} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 4" />
          <line x1={212} y1={222 + latDepressY} x2={412} y2={222 + medDropY} stroke="#0ea5e9" strokeWidth={2.4} />
          <SvgCallout x={496} y={222} text={`MPTA ${mptaMetric?.valueLabel ?? '87.5°'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}
      {visibleLines.tpStep && (
        <SvgCallout x={126} y={240} text={`Depression ${stepMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />
      )}
      {visibleLines.tpWide && (
        <SvgCallout x={496} y={292} text={`Widening ${wideMetric?.valueLabel ?? '+0 mm'}`} color="#f59e0b" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={196} y={182} text="Lateral" mode={mode} anchor="end" />
          <BoneLabel x={428} y={182} text="Medial" mode={mode} anchor="start" />
          <BoneLabel x={312} y={422} text="Tibia" mode={mode} />
          <BoneLabel x={182} y={422} text="Fibula" mode={mode} anchor="end" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   6. TIBIAL & FIBULAR SHAFT (AP LEG · AO 42)
============================================================================ */
export function TibialShaftScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const shorten = params.secondary;

  const isSpiral = params.presetId === 'spiral-42a1';
  const isWedge = params.presetId === 'wedge-42b2';
  const isSeg = params.presetId === 'segmental-42c2';
  const hasFx = params.presetId !== 'normal' || params.displacement > 4;

  const fxY = isSpiral ? 336 : 264;
  const angDeg = disp * 16;
  const shiftX = disp * 20;
  const shiftY = -shorten * 0.7;

  const varusMetric = metrics.find((m) => m.lineKey === 'tVarus');
  const shortMetric = metrics.find((m) => m.lineKey === 'tShorten');

  return (
    <g>
      {/* PROXIMAL TIBIA & FIBULA */}
      <g transform={`rotate(${(-angDeg * 0.4).toFixed(1)}, 296, ${fxY})`}>
        <path d={`M 244 58 L 348 58 C 344 88 326 108 324 134 L 320 ${fxY} L 272 ${fxY} L 268 134 C 266 108 248 88 244 58 Z`} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <path d={`M 366 96 L 386 96 L 384 ${fxY - 24} L 368 ${fxY - 24} Z`} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} />
        {visibleLines.tVarus && <line x1={296} y1={62} x2={296} y2={fxY + 50} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" />}
      </g>

      {isWedge && disp > 0.12 && (
        <path d={`M ${(266 - disp * 12).toFixed(1)} 234 L ${(236 - disp * 16).toFixed(1)} 264 L ${(266 - disp * 10).toFixed(1)} 296 Z`} fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
      )}
      {isSeg && disp > 0.12 && (
        <rect x={272 + disp * 14} y={248} width={48} height={74} fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
      )}

      {/* DISTAL TIBIA & FIBULA */}
      <g transform={`translate(${shiftX.toFixed(1)}, ${shiftY.toFixed(1)}) rotate(${(angDeg * 0.55).toFixed(1)}, 296, ${fxY})`}>
        <path d={`M 272 ${isSeg ? 326 : fxY + 4} L 320 ${isSeg ? 326 : fxY + 4} L 330 468 L 258 468 L 266 430 Z`} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <path d={`M 368 ${fxY - 16} L 384 ${fxY - 16} L 390 480 L 368 480 Z`} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} />
        {visibleLines.tVarus && <line x1={296} y1={fxY - 30} x2={296} y2={480} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 4" />}
      </g>

      {hasFx && (
        <path d={isSpiral ? 'M 268 308 L 296 338 L 326 364' : `M 268 ${fxY} L 296 ${fxY - 8} L 326 ${fxY + 4}`} fill="none" stroke={p.fractureStroke} strokeWidth={3} />
      )}

      {visibleLines.tVarus && <SvgCallout x={146} y={252} text={`Angulation ${varusMetric?.valueLabel ?? '0°'}`} color="#f59e0b" mode={mode} />}
      {visibleLines.tShorten && <SvgCallout x={496} y={286} text={`Shortening ${shortMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />}
      {showLabels && (
        <g>
          <BoneLabel x={232} y={168} text="Tibia" mode={mode} anchor="end" />
          <BoneLabel x={410} y={168} text="Fibula" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   7. TIBIAL PILON / PLAFOND (AP · AO 43 · RÜEDI-ALLGÖWER I–III)
============================================================================ */
export function PilonScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const stepMm = params.secondary;

  const isR1 = params.presetId === 'ruedi-1';
  const isR2 = params.presetId === 'ruedi-2';
  const isR3 = params.presetId === 'ruedi-3';
  const hasFx = params.presetId !== 'normal' || params.displacement > 4;

  const impactY = disp * 18;
  const stepPx = stepMm * 2.2;

  const ldtaMetric = metrics.find((m) => m.lineKey === 'ldta');
  const stepMetric = metrics.find((m) => m.lineKey === 'pilonStep');
  const impactMetric = metrics.find((m) => m.lineKey === 'pilonImpact');

  return (
    <g>
      {/* DISTAL TIBIAL SHAFT */}
      <path d="M 244 48 L 344 48 L 344 216 L 244 216 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
      <rect x={270} y={54} width={48} height={154} rx={8} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.5 : 0.35} />

      {/* MEDIAL PLAFOND FRAGMENT */}
      <g transform={`translate(${(-disp * 8).toFixed(1)}, ${(-stepPx * 0.4).toFixed(1)})`}>
        <path d="M 244 216 L 298 216 L 298 310 L 246 310 L 242 362 C 232 372 214 368 214 352 L 220 278 Z" fill={p.boneFill} stroke={hasFx ? p.fractureStroke : p.cortexStroke} strokeWidth={2.2} />
      </g>

      {/* CENTRAL DIE-PUNCH / IMPACTION FRAGMENT */}
      <g transform={`translate(0, ${(-impactY).toFixed(1)})`}>
        <path d="M 298 216 L 352 216 L 372 310 L 298 310 Z" fill={p.boneFill} stroke={isR2 || isR3 ? p.fractureStroke : p.cortexStroke} strokeWidth={2.2} />
        {isR3 && (
          <path d="M 304 252 L 358 264 M 328 218 L 324 308 M 298 282 L 366 286" fill="none" stroke={p.fractureStroke} strokeWidth={2.4} />
        )}
      </g>

      {(isR1 || isR2 || isR3) && (
        <path d="M 232 222 L 298 210 L 358 224" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
      )}

      {/* FIBULA */}
      <path d="M 390 48 L 424 48 L 432 374 C 424 396 396 396 390 374 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
      {isR3 && <path d="M 386 244 L 428 232" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />}

      {/* TALUS DRIVEN PROXIMALLY BY AXIAL LOAD */}
      <g transform={`translate(0, ${(-impactY * 0.8).toFixed(1)})`}>
        <path d="M 262 324 C 292 316 344 316 372 324 L 380 398 L 254 398 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2.1} />
      </g>

      {visibleLines.ldta && (
        <g>
          <line x1={294} y1={62} x2={294} y2={382} stroke="#0ea5e9" strokeWidth={2} strokeDasharray="6 4" />
          <line x1={202} y1={310 - stepPx * 0.4} x2={412} y2={310 - impactY} stroke="#0ea5e9" strokeWidth={2.4} />
          <SvgCallout x={136} y={248} text={`LDTA ${ldtaMetric?.valueLabel ?? '89°'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}
      {visibleLines.pilonStep && <SvgCallout x={136} y={310} text={`Step-Off ${stepMetric?.valueLabel ?? '0 mm'}`} color="#ef4444" mode={mode} />}
      {visibleLines.pilonImpact && <SvgCallout x={508} y={268} text={`Impaction ${impactMetric?.valueLabel ?? '0 mm'}`} color="#f59e0b" mode={mode} />}
      {showLabels && (
        <g>
          <BoneLabel x={294} y={134} text="Distal Tibia" mode={mode} />
          <BoneLabel x={316} y={364 - impactY * 0.8} text="Talus" mode={mode} />
          <BoneLabel x={464} y={134} text="Fibula" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   8. ANKLE & MORTISE (AP MORTISE · AO 44 · WEBER A/B/C & BIMALLEOLAR)
============================================================================ */
export function AnkleScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const synd = params.secondary / 100;

  const isWeberA = params.presetId === 'weber-a';
  const isWeberB = params.presetId === 'weber-b';
  const isWeberC = params.presetId === 'weber-c';
  const isBimal = params.presetId === 'bimalleolar';

  const talusShiftX = disp * 22;
  const fibShiftX = synd * 18 + disp * 10;
  const fibShortenY = disp * 11;

  const mcsMetric = metrics.find((m) => m.lineKey === 'mcs');
  const tfcsMetric = metrics.find((m) => m.lineKey === 'tfcs');
  const tcMetric = metrics.find((m) => m.lineKey === 'talocrural');
  const shentonMetric = metrics.find((m) => m.lineKey === 'shentonAnkle');

  return (
    <g>
      <g>
        <path
          d="M 244 48 L 336 48 L 336 226 C 338 256 356 276 376 286 L 374 304 L 250 304 L 246 356 C 244 370 226 374 216 364 C 208 354 206 320 212 288 C 220 254 242 232 244 196 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <rect x={268} y={52} width={44} height={186} rx={8} fill={p.medullaryFill} opacity={mode === 'xray' ? 0.55 : 0.4} />
        <line x1={250} y1={306} x2={372} y2={306} stroke={p.cartilageStroke} strokeWidth={3.5} strokeLinecap="round" />
        {/* Medial malleolar fracture line in Bimalleolar */}
        {isBimal && <path d="M 206 318 L 228 310 L 252 320" fill="none" stroke={p.fractureStroke} strokeWidth={3} />}
      </g>

      <path d="M 390 48 L 422 48 L 422 254 L 390 254 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />

      <g transform={`translate(${fibShiftX.toFixed(1)}, ${(-fibShortenY).toFixed(1)})`}>
        <path d="M 388 250 L 424 250 C 430 288 438 334 432 372 C 428 394 406 402 396 388 C 388 376 384 342 384 308 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} strokeLinejoin="round" />
        {isWeberA && <path d="M 382 350 L 404 344 L 418 352 L 434 348" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />}
        {(isWeberB || isBimal) && <path d="M 384 316 L 402 304 L 414 296 L 428 282" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />}
      </g>

      {isWeberC && <path d="M 386 192 L 402 184 L 412 194 L 428 182" fill="none" stroke={p.fractureStroke} strokeWidth={3} strokeLinecap="round" />}

      <g transform={`translate(${talusShiftX.toFixed(1)}, 0)`}>
        <path d="M 264 318 C 286 312 344 312 368 318 C 380 322 382 352 382 376 C 382 394 366 406 346 408 L 282 408 C 262 406 254 390 254 372 C 254 346 254 322 264 318 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        <path d="M 266 320 Q 316 314 366 320" fill="none" stroke={p.cartilageStroke} strokeWidth={3} />
        <path d="M 252 418 L 382 418 C 394 434 398 468 386 486 L 246 486 C 238 466 240 434 252 418 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.85} />
      </g>

      {visibleLines.mcs && (
        <g>
          <rect x={247} y={324} width={Math.max(8, 13 + talusShiftX)} height={36} fill="#ef4444" opacity={mcsMetric?.status === 'abnormal' ? 0.28 : 0.14} />
          <line x1={247} y1={342} x2={260 + talusShiftX} y2={342} stroke="#ef4444" strokeWidth={2.4} />
          <SvgCallout x={145} y={342} text={`MCS ${mcsMetric?.valueLabel ?? '3.0 mm'}`} color="#ef4444" mode={mode} />
        </g>
      )}
      {visibleLines.tfcs && (
        <g>
          <rect x={354} y={254} width={Math.max(12, 34 + fibShiftX)} height={22} fill="#f59e0b" opacity={tfcsMetric?.status === 'abnormal' ? 0.28 : 0.14} />
          <line x1={354} y1={265} x2={388 + fibShiftX} y2={265} stroke="#f59e0b" strokeWidth={2.4} />
          <SvgCallout x={515} y={265} text={`TFCS ${tfcsMetric?.valueLabel ?? '4.0 mm'}`} color="#f59e0b" mode={mode} />
        </g>
      )}
      {visibleLines.talocrural && (
        <g>
          <line x1={196} y1={305} x2={458} y2={305} stroke="#0ea5e9" strokeWidth={1.6} strokeDasharray="5 4" />
          <line x1={314} y1={220} x2={314} y2={420} stroke="#0ea5e9" strokeWidth={2} />
          <line x1={228} y1={368} x2={410 + fibShiftX} y2={394 - fibShortenY} stroke="#0ea5e9" strokeWidth={2.2} />
          <SvgCallout x={516} y={394} text={`Talocrural ${tcMetric?.valueLabel ?? '83°'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}
      {visibleLines.shentonAnkle && (
        <g>
          <path d="M 250 304 L 368 304" fill="none" stroke="#10b981" strokeWidth={2.6} />
          <path d={`M ${(386 + fibShiftX).toFixed(1)} ${(318 - fibShortenY).toFixed(1)} Q ${(386 + fibShiftX).toFixed(1)} ${(350 - fibShortenY).toFixed(1)} ${(392 + fibShiftX).toFixed(1)} ${(374 - fibShortenY).toFixed(1)}`} fill="none" stroke={shentonMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'} strokeWidth={2.6} strokeDasharray={shentonMetric?.status === 'disrupted' ? '5 4' : undefined} />
          <SvgCallout x={145} y={292} text={`Ankle Arc: ${shentonMetric?.statusText ?? 'Normal'}`} color={shentonMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'} mode={mode} />
        </g>
      )}
      {showLabels && (
        <g>
          <BoneLabel x={290} y={134} text="Distal Tibia" mode={mode} />
          <BoneLabel x={464} y={134} text="Fibula" mode={mode} anchor="start" />
          <BoneLabel x={198} y={386} text="Medial Malleolus" mode={mode} anchor="end" />
          <BoneLabel x={452 + fibShiftX} y={362} text="Lateral Malleolus" mode={mode} anchor="start" />
          <BoneLabel x={316 + talusShiftX} y={364} text="Talus" mode={mode} />
          <BoneLabel x={316 + talusShiftX} y={456} text="Calcaneus" mode={mode} />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   9. FOOT — CALCANEUS, TALUS, LISFRANC & JONES (LATERAL & AP · AO 81–87)
============================================================================ */
export function FootScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const gapMm = params.secondary;

  const isCalc = params.presetId === 'calcaneus-sanders';
  const isTalus = params.presetId === 'talus-hawkins';
  const isLisfranc = params.presetId === 'lisfranc';
  const isJones = params.presetId === 'jones-5th-mt';

  const bohlerMetric = metrics.find((m) => m.lineKey === 'bohler');
  const gissaneMetric = metrics.find((m) => m.lineKey === 'gissane');
  const subtalarMetric = metrics.find((m) => m.lineKey === 'subtalar');
  const lisfrancMetric = metrics.find((m) => m.lineKey === 'lisfrancLine');
  const tmtMetric = metrics.find((m) => m.lineKey === 'tmtGap');

  if (params.view === 'ap') {
    const lateralShiftX = isLisfranc ? disp * 20 + gapMm * 1.4 : 0;

    return (
      <g>
        {/* TARSALS: Navicular, Cuboid, Medial/Middle/Lateral Cuneiforms */}
        <rect x={218} y={388} width={116} height={44} rx={8} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />
        {/* Medial Cuneiform (Left) */}
        <rect x={216} y={326} width={44} height={54} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        {/* Middle Cuneiform */}
        <rect x={264} y={336} width={34} height={44} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        {/* Lateral Cuneiform */}
        <rect x={302} y={332} width={34} height={48} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
        {/* Cuboid (Right / Lateral) */}
        <rect x={342} y={338} width={64} height={74} rx={8} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />

        {/* 1ST METATARSAL (Stationary Medial) */}
        <rect x={220} y={142} width={36} height={176} rx={9} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />

        {/* 2ND–5TH METATARSALS (Shift laterally as unit in Homolateral Lisfranc) */}
        <g transform={`translate(${lateralShiftX.toFixed(1)}, 0)`}>
          <rect x={266} y={122} width={22} height={206} rx={6} fill={p.boneFill} stroke={isLisfranc ? p.fractureStroke : p.cortexStroke} strokeWidth={2.1} />
          <rect x={302} y={134} width={22} height={192} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
          <rect x={338} y={148} width={22} height={184} rx={6} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
          {/* 5th Metatarsal with styloid tuberosity */}
          <path d="M 374 166 L 396 166 L 404 338 L 386 354 L 372 332 Z" fill={p.boneFill} stroke={isJones ? p.fractureStroke : p.cortexStroke} strokeWidth={2.1} />
          {isJones && <path d="M 370 318 L 390 312 L 408 322" fill="none" stroke={p.fractureStroke} strokeWidth={3} />}
        </g>

        {/* LISFRANC ALIGNMENT LINE (Medial 2nd MT = Medial Middle Cuneiform) */}
        {visibleLines.lisfrancLine && (
          <g>
            <line x1={264} y1={328} x2={264} y2={420} stroke="#0ea5e9" strokeWidth={2.6} />
            <line
              x1={266 + lateralShiftX}
              y1={116}
              x2={266 + lateralShiftX}
              y2={328}
              stroke={lisfrancMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'}
              strokeWidth={2.6}
              strokeDasharray={lisfrancMetric?.status === 'disrupted' ? '6 4' : undefined}
            />
            <SvgCallout x={132} y={248} text={`2nd MT: ${lisfrancMetric?.statusText ?? 'Normal'}`} color={lisfrancMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'} mode={mode} />
          </g>
        )}

        {/* 1ST-2ND MT GAP CALIPER */}
        {visibleLines.tmtGap && (
          <g>
            <line x1={256} y1={302} x2={266 + lateralShiftX} y2={302} stroke="#ef4444" strokeWidth={2.8} />
            <SvgCallout x={132} y={302} text={`1-2 Gap ${tmtMetric?.valueLabel ?? '1.4 mm'}`} color="#ef4444" mode={mode} />
          </g>
        )}

        {showLabels && (
          <g>
            <BoneLabel x={238} y={108} text="1st MT" mode={mode} />
            <BoneLabel x={278 + lateralShiftX} y={108} text="2nd MT" mode={mode} />
            <BoneLabel x={392 + lateralShiftX} y={150} text="5th MT" mode={mode} />
            <BoneLabel x={464} y={372} text="Cuboid" mode={mode} anchor="start" />
          </g>
        )}
      </g>
    );
  }

  // LATERAL HINDFOOT (Calcaneus Böhler's & Gissane + Hawkins Talus; Posterior Heel = Left, Forefoot = Right)
  const facetDropY = isCalc ? disp * 34 : 0;
  const talusBodyShiftX = isTalus ? -disp * 22 : 0;
  const talusBodyShiftY = isTalus ? -disp * 14 : 0;

  return (
    <g>
      {/* DISTAL TIBIA (Top) */}
      <path d="M 228 48 L 308 48 L 314 216 L 222 216 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={2} />

      {/* TALUS (Body + Neck + Head) */}
      <g>
        {/* Talar Body */}
        <g transform={`translate(${talusBodyShiftX.toFixed(1)}, ${talusBodyShiftY.toFixed(1)})`}>
          <path d="M 222 248 C 236 222 296 222 314 248 L 312 296 L 224 296 Z" fill={p.boneFill} stroke={isTalus ? p.fractureStroke : p.cortexStroke} strokeWidth={2.2} />
        </g>
        {/* Talar Neck & Head */}
        <path d="M 312 252 L 382 258 C 396 272 392 302 374 306 L 312 298 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2.2} />
        {isTalus && <path d="M 312 244 L 320 272 L 310 304" fill="none" stroke={p.fractureStroke} strokeWidth={3} />}
      </g>

      {/* NAVICULAR, CUNEIFORMS & METATARSALS (Forefoot Right) */}
      <path d="M 396 264 L 434 268 L 430 332 L 392 328 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} />
      <path d="M 442 276 L 548 318 L 542 356 L 436 334 Z" fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} />

      {/* CALCANEUS (Posterior Tuberosity = Left, Posterior Facet = Center, Anterior Process = Right) */}
      <path
        d={`M 118 330
            C 146 312 184 316 218 308
            L 266 ${(286 + facetDropY).toFixed(1)}
            L 312 ${(322 + facetDropY * 0.4).toFixed(1)}
            L 382 314
            L 386 382
            L 296 392
            C 234 406 146 416 116 386
            C 104 370 106 344 118 330 Z`}
        fill={p.boneFill}
        stroke={isCalc ? p.fractureStroke : p.cortexStroke}
        strokeWidth={2.3}
        strokeLinejoin="round"
      />
      {isCalc && (
        <path d={`M 232 312 L 268 ${(338 + facetDropY * 0.4).toFixed(1)} L 316 376 M 272 ${(292 + facetDropY).toFixed(1)} L 298 346`} fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
      )}

      {/* BÖHLER'S ANGLE (Tuberosity -> Posterior Facet -> Anterior Process) */}
      {visibleLines.bohler && (
        <g>
          <line x1={134} y1={322} x2={340} y2={266 + facetDropY * 1.3} stroke="#0ea5e9" strokeWidth={2.4} />
          <line x1={266} y1={286 + facetDropY} x2={382} y2={314} stroke="#0ea5e9" strokeWidth={2.4} />
          <circle cx={266} cy={286 + facetDropY} r={3.5} fill="#0ea5e9" />
          <SvgCallout x={488} y={226} text={`Böhler ${bohlerMetric?.valueLabel ?? '32°'}`} color="#0ea5e9" mode={mode} />
        </g>
      )}

      {/* CRITICAL ANGLE OF GISSANE */}
      {visibleLines.gissane && (
        <g>
          <line x1={266} y1={286 + facetDropY} x2={312} y2={322 + facetDropY * 0.4} stroke="#f59e0b" strokeWidth={2.4} />
          <line x1={312} y1={322 + facetDropY * 0.4} x2={382} y2={314} stroke="#f59e0b" strokeWidth={2.4} />
          <SvgCallout x={488} y={422} text={`Gissane ${gissaneMetric?.valueLabel ?? '130°'}`} color="#f59e0b" mode={mode} />
        </g>
      )}

      {visibleLines.subtalar && isTalus && (
        <SvgCallout x={144} y={244} text={`Talus: ${subtalarMetric?.statusText ?? 'Normal'}`} color="#ef4444" mode={mode} />
      )}

      {showLabels && (
        <g>
          <BoneLabel x={268} y={136} text="Tibia" mode={mode} />
          <BoneLabel x={268 + talusBodyShiftX} y={266 + talusBodyShiftY} text="Talus" mode={mode} />
          <BoneLabel x={218} y={378} text="Calcaneus" mode={mode} />
          <BoneLabel x={494} y={326} text="Forefoot" mode={mode} />
        </g>
      )}
    </g>
  );
}
