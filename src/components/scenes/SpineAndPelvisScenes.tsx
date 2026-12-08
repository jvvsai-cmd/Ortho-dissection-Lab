import { BoneLabel, getBonePalette, type SceneProps, SvgCallout } from './bonePalette';

/* ============================================================================
   1. CERVICAL SPINE (LATERAL C1–C7 · AO 51)
============================================================================ */
export function CervicalSpineScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const kyph = params.secondary;

  const isOdontoid = params.presetId === 'odontoid-2';
  const isHangman = params.presetId === 'hangman';
  const isJefferson = params.presetId === 'jefferson';
  const isFacet = params.presetId === 'subaxial-facet';

  const adiShift = isJefferson ? disp * 16 : isOdontoid ? disp * 9 : 0;
  const odontoidShiftX = isOdontoid ? -disp * 16 : 0;
  const c2ShiftX = isHangman ? -disp * 22 : 0;
  const c5ShiftX = isFacet ? -disp * 28 : 0;

  const adiMetric = metrics.find((m) => m.lineKey === 'adi');
  const avlMetric = metrics.find((m) => m.lineKey === 'avl');
  const slMetric = metrics.find((m) => m.lineKey === 'spinolaminar');

  const subaxialY = [204, 260, 316, 372, 428]; // C3, C4, C5, C6, C7

  return (
    <g>
      {/* UPPER C-SPINE: C1 (Atlas) + C2 (Axis) */}
      <g transform={`translate(${c2ShiftX.toFixed(1)}, 0) rotate(${(-kyph * 0.35).toFixed(1)}, 300, 196)`}>
        {/* C1 Anterior Arch */}
        <path
          d={`M ${(242 - adiShift).toFixed(1)} 78 C ${(232 - adiShift).toFixed(1)} 88 ${(232 - adiShift).toFixed(1)} 106 ${(242 - adiShift).toFixed(1)} 114 L ${(258 - adiShift).toFixed(1)} 110 L ${(258 - adiShift).toFixed(1)} 82 Z`}
          fill={p.boneFill}
          stroke={isJefferson && disp > 0.15 ? p.fractureStroke : p.cortexStroke}
          strokeWidth={2.2}
        />
        {/* C1 Posterior Arch */}
        <path
          d={`M 326 86 L 398 92 C 406 96 406 110 396 112 L 326 108 Z`}
          fill={p.boneFillSecondary}
          stroke={isJefferson && disp > 0.15 ? p.fractureStroke : p.cortexStroke}
          strokeWidth={2}
        />
        {isJefferson && disp > 0.15 && (
          <path d="M 340 82 L 348 98 L 340 114" fill="none" stroke={p.fractureStroke} strokeWidth={2.6} />
        )}

        {/* C2 Body */}
        <path
          d="M 262 126 L 316 126 L 316 184 L 262 184 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        {/* Odontoid Process (Dens) */}
        <g transform={`translate(${odontoidShiftX.toFixed(1)}, 0)`}>
          <path
            d="M 272 126 L 274 74 C 276 62 300 62 302 74 L 304 126 Z"
            fill={p.boneFill}
            stroke={isOdontoid && disp > 0.15 ? p.fractureStroke : p.cortexStroke}
            strokeWidth={2.2}
          />
        </g>
        {isOdontoid && disp > 0.15 && (
          <path d="M 264 126 L 284 120 L 308 128" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
        )}

        {/* C2 Posterior Arch & Spinous Process (detaches posteriorly in Hangman's) */}
        <g transform={`translate(${(isHangman ? -c2ShiftX * 0.8 : 0).toFixed(1)}, 0)`}>
          <path
            d="M 316 138 L 358 140 L 408 164 L 402 182 L 354 168 L 316 164 Z"
            fill={p.boneFillSecondary}
            stroke={p.cortexStroke}
            strokeWidth={2}
          />
          {isHangman && disp > 0.15 && (
            <path d="M 326 132 L 336 150 L 328 172" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
          )}
        </g>

        {showLabels && (
          <g>
            <BoneLabel x={288} y={96} text="Dens" mode={mode} />
            <BoneLabel x={288} y={160} text="C2" mode={mode} />
          </g>
        )}
      </g>

      {/* SUBAXIAL C3–C7 */}
      {subaxialY.map((y, idx) => {
        const level = idx + 3;
        const shiftX = isFacet && level <= 5 ? c5ShiftX : 0;
        const tiltDeg = isFacet && level <= 5 ? -kyph * 0.45 : 0;
        return (
          <g
            key={level}
            transform={`translate(${shiftX.toFixed(1)}, 0) rotate(${tiltDeg.toFixed(1)}, 290, 358)`}
          >
            <rect
              x={262}
              y={y}
              width={56}
              height={42}
              rx={5}
              fill={p.boneFill}
              stroke={isFacet && level === 5 ? p.fractureStroke : p.cortexStroke}
              strokeWidth={2.1}
            />
            <path
              d={`M 318 ${y + 10} L 356 ${y + 12} L 402 ${y + 30} L 396 ${y + 44} L 352 ${y + 34} L 318 ${y + 32} Z`}
              fill={p.boneFillSecondary}
              stroke={p.cortexStroke}
              strokeWidth={1.9}
            />
            {showLabels && <BoneLabel x={290} y={y + 25} text={`C${level}`} mode={mode} />}
          </g>
        );
      })}

      {/* C5–C6 Facet Jump Indicator */}
      {isFacet && disp > 0.2 && (
        <path
          d={`M ${(322 + c5ShiftX * 0.5).toFixed(1)} 360 L ${(352 + c5ShiftX * 0.5).toFixed(1)} 354 L ${(370 + c5ShiftX * 0.5).toFixed(1)} 366`}
          fill="none"
          stroke={p.fractureStroke}
          strokeWidth={2.8}
        />
      )}

      {/* ADI CALIPER */}
      {visibleLines.adi && (
        <g>
          <line
            x1={258 - adiShift + c2ShiftX}
            y1={96}
            x2={274 + odontoidShiftX + c2ShiftX}
            y2={96}
            stroke="#ef4444"
            strokeWidth={2.6}
          />
          <SvgCallout
            x={152}
            y={96}
            text={`ADI ${adiMetric?.valueLabel ?? '2.0 mm'}`}
            color="#ef4444"
            mode={mode}
          />
        </g>
      )}

      {/* ANTERIOR & POSTERIOR VERTEBRAL LINES */}
      {visibleLines.avl && (
        <g>
          <path
            d={`M ${(260 + c2ShiftX).toFixed(1)} 126 L ${(260 + c2ShiftX).toFixed(1)} 188 L ${(260 + c5ShiftX).toFixed(1)} 356 L 260 374 L 260 472`}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth={2.4}
            strokeDasharray="6 4"
          />
          <path
            d={`M ${(318 + c2ShiftX).toFixed(1)} 126 L ${(318 + c2ShiftX).toFixed(1)} 188 L ${(318 + c5ShiftX).toFixed(1)} 356 L 318 374 L 318 472`}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth={2.2}
            strokeDasharray="6 4"
          />
          <SvgCallout
            x={146}
            y={316}
            text={`AVL: ${avlMetric?.statusText ?? 'Normal'}`}
            color={avlMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'}
            mode={mode}
          />
        </g>
      )}

      {/* SPINOLAMINAR LINE */}
      {visibleLines.spinolaminar && (
        <g>
          <path
            d={`M 358 100 L 358 166 L ${(358 + c5ShiftX).toFixed(1)} 356 L 358 380 L 358 470`}
            fill="none"
            stroke={slMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'}
            strokeWidth={2.4}
            strokeDasharray="5 4"
          />
          <SvgCallout
            x={498}
            y={254}
            text={`Spinolaminar: ${slMetric?.statusText ?? 'Normal'}`}
            color={slMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'}
            mode={mode}
          />
        </g>
      )}

      {showLabels && (
        <g>
          <BoneLabel x={208} y={62} text="Anterior" mode={mode} anchor="end" />
          <BoneLabel x={428} y={62} text="Posterior" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   2. THORACOLUMBAR SPINE (LATERAL T11–L2 · AO 52/53)
============================================================================ */
export function SpineScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const collapse = params.displacement / 100;
  const retropulsion = params.secondary / 100;

  const isWedge = params.presetId === 'anterior-wedge';
  const isBurst = params.presetId === 'burst-retropulsion';
  const isChance = params.presetId === 'flexion-distraction';
  const isDisloc = params.presetId === 'tl-dislocation';

  const antDrop =
    params.presetId === 'normal'
      ? collapse * 22
      : isWedge
        ? collapse * 34
        : isBurst || isDisloc
          ? collapse * 30
          : collapse * 22;

  const kyphosisDeg =
    params.presetId === 'normal'
      ? collapse * 12
      : collapse * 24 + (isChance || isDisloc ? collapse * 6 : 0);

  const upperShiftX = isDisloc ? -collapse * 32 : 0;
  const retroShiftX = isBurst || isDisloc ? 8 + retropulsion * 28 : 0;
  const posteriorGap = isChance || isDisloc ? collapse * 18 : 0;

  const cobbMetric = metrics.find((m) => m.lineKey === 'cobb');
  const heightMetric = metrics.find((m) => m.lineKey === 'heightRatio');
  const middleMetric = metrics.find((m) => m.lineKey === 'middleLine');

  const renderVertebra = (yTop: number, label: string) => (
    <g>
      <path
        d={`M 236 ${yTop + 4} Q 230 ${yTop + 34} 236 ${yTop + 64} L 332 ${yTop + 64} Q 328 ${yTop + 34} 332 ${yTop + 4} Z`}
        fill={p.boneFill}
        stroke={p.cortexStroke}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path
        d={`M 332 ${yTop + 14} L 378 ${yTop + 16} L 398 ${yTop + 34} L 442 ${yTop + 52} L 434 ${yTop + 68} L 382 ${yTop + 56} L 366 ${yTop + 42} L 332 ${yTop + 42} Z`}
        fill={p.boneFillSecondary}
        stroke={p.cortexStroke}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {showLabels && <BoneLabel x={284} y={yTop + 38} text={label} mode={mode} />}
    </g>
  );

  const l1Top = 264;
  const l1Bot = 328;
  const l1AntTop = l1Top + antDrop;
  const hasFracture = params.presetId !== 'normal' || params.displacement > 8;

  return (
    <g>
      <g transform={`translate(${upperShiftX.toFixed(1)}, 0) rotate(${(-kyphosisDeg).toFixed(1)}, 332, 264)`}>
        {renderVertebra(74, 'T11')}
        <rect x={242} y={144} width={86} height={18} rx={4} fill={p.cartilageStroke} opacity={mode === 'xray' ? 0.18 : 0.4} />
        {renderVertebra(168, 'T12')}
        <rect x={242} y={238} width={86} height={18} rx={4} fill={p.cartilageStroke} opacity={mode === 'xray' ? 0.18 : 0.4} />

        {visibleLines.cobb && <line x1={142} y1={172} x2={456} y2={172} stroke="#f59e0b" strokeWidth={2.2} />}
        {visibleLines.anteriorLine && (
          <path d="M 234 72 L 234 236" fill="none" stroke="#0ea5e9" strokeWidth={2.6} strokeDasharray="6 4" />
        )}
        {visibleLines.middleLine && (
          <path
            d="M 334 72 L 334 256"
            fill="none"
            stroke={middleMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'}
            strokeWidth={2.6}
            strokeDasharray="6 4"
          />
        )}
      </g>

      {/* FRACTURED L1 VERTEBRA */}
      <g>
        <path
          d={`M 232 ${l1AntTop.toFixed(1)} L 332 ${l1Top} Q 328 296 332 ${l1Bot} L 236 ${l1Bot} Q 226 ${((l1AntTop + l1Bot) / 2).toFixed(1)} 232 ${l1AntTop.toFixed(1)} Z`}
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        {(isBurst || isDisloc) && retropulsion > 0.08 && (
          <g transform={`translate(${retroShiftX.toFixed(1)}, 6)`}>
            <path d="M 312 266 L 336 266 L 338 296 L 316 290 Z" fill={p.boneFill} stroke={p.fractureStroke} strokeWidth={2.2} />
          </g>
        )}
        <g transform={`translate(0, ${posteriorGap.toFixed(1)})`}>
          <path
            d={`M 332 ${l1Top + 14} L 378 ${l1Top + 16} L 398 ${l1Top + 34} L 442 ${l1Top + 52} L 434 ${l1Top + 68} L 382 ${l1Top + 56} L 366 ${l1Top + 42} L 332 ${l1Top + 42} Z`}
            fill={p.boneFillSecondary}
            stroke={p.cortexStroke}
            strokeWidth={2}
          />
        </g>
        {hasFracture && (
          <path
            d={
              isChance || isDisloc
                ? `M 232 ${(l1AntTop + 14).toFixed(1)} L 284 294 L 332 290 L 408 ${296 + posteriorGap * 0.5}`
                : `M 234 ${(l1AntTop + 10).toFixed(1)} L 274 ${(l1AntTop + 22).toFixed(1)} L 312 284`
            }
            fill="none"
            stroke={p.fractureStroke}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
        )}
        {showLabels && <BoneLabel x={282} y={(l1AntTop + l1Bot) / 2 + 4} text="L1 (Fx)" mode={mode} />}
      </g>

      <rect x={242} y={334} width={86} height={18} rx={4} fill={p.cartilageStroke} opacity={mode === 'xray' ? 0.18 : 0.4} />
      {renderVertebra(358, 'L2')}

      {visibleLines.cobb && (
        <g>
          <line x1={142} y1={422} x2={456} y2={422} stroke="#f59e0b" strokeWidth={2.2} />
          <SvgCallout x={116} y={296} text={`Cobb ${cobbMetric?.valueLabel ?? '3.5°'}`} color="#f59e0b" mode={mode} />
        </g>
      )}
      {visibleLines.heightRatio && (
        <g>
          <line x1={214} y1={l1AntTop} x2={214} y2={l1Bot} stroke="#ef4444" strokeWidth={2.4} />
          <line x1={206} y1={l1AntTop} x2={222} y2={l1AntTop} stroke="#ef4444" strokeWidth={2} />
          <line x1={206} y1={l1Bot} x2={222} y2={l1Bot} stroke="#ef4444" strokeWidth={2} />
          <SvgCallout x={116} y={350} text={`Height Loss ${heightMetric?.valueLabel ?? '0%'}`} color="#ef4444" mode={mode} />
        </g>
      )}
      {visibleLines.anteriorLine && (
        <path d={`M 230 ${l1AntTop.toFixed(1)} L 234 328 L 234 426`} fill="none" stroke="#0ea5e9" strokeWidth={2.6} strokeDasharray="6 4" />
      )}
      {visibleLines.middleLine && (
        <g>
          <path
            d={`M 334 264 L ${(334 + retroShiftX).toFixed(1)} 280 L 334 328 L 334 426`}
            fill="none"
            stroke={middleMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'}
            strokeWidth={2.6}
            strokeDasharray="6 4"
          />
          <SvgCallout
            x={504}
            y={280}
            text={middleMetric?.status === 'disrupted' ? 'Middle Col. Disrupted' : 'Middle Col. Intact'}
            color={middleMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'}
            mode={mode}
          />
        </g>
      )}

      {showLabels && (
        <g>
          <BoneLabel x={198} y={66} text="Anterior" mode={mode} anchor="end" />
          <BoneLabel x={464} y={66} text="Posterior" mode={mode} anchor="start" />
          <BoneLabel x={358} y={456} text="Spinal Canal" mode={mode} anchor="start" />
        </g>
      )}
    </g>
  );
}

/* ============================================================================
   3. PELVIC RING & ACETABULUM (AP PELVIS · AO 61/62)
============================================================================ */
export function PelvisScene({ params, mode, visibleLines, showLabels, metrics }: SceneProps) {
  const p = getBonePalette(mode);
  const disp = params.displacement / 100;
  const elev = params.secondary;

  const isAPC = params.presetId === 'apc-open-book';
  const isLC = params.presetId === 'lc-compression';
  const isVS = params.presetId === 'vertical-shear';
  const isAcetab = params.presetId === 'acetabular-transverse';

  // Right hemipelvis (viewer's right) translates/rotates according to Young-Burgess mechanism
  const rightShiftX = isAPC ? disp * 26 : isLC ? -disp * 16 : isVS ? disp * 14 : 0;
  const rightShiftY = isVS ? -elev * 1.4 : 0;
  const rightRot = isAPC ? disp * 7 : isLC ? -disp * 6 : 0;

  const symphMetric = metrics.find((m) => m.lineKey === 'symphysis');
  const ilioPectMetric = metrics.find((m) => m.lineKey === 'iliopectineal');
  const ilioIschMetric = metrics.find((m) => m.lineKey === 'ilioischial');
  const siMetric = metrics.find((m) => m.lineKey === 'siSymmetry');

  return (
    <g>
      {/* SACRUM (Central Keystone) */}
      <path
        d="M 272 132 L 348 132 L 338 228 L 310 256 L 282 228 Z"
        fill={p.boneFillSecondary}
        stroke={p.cortexStroke}
        strokeWidth={2.1}
        strokeLinejoin="round"
      />

      {/* LEFT HEMIPELVIS (Viewer's Left - Stationary Reference) */}
      <g>
        <path
          d="M 272 140
             C 226 100 132 104 106 168
             C 92 206 116 254 142 284
             C 156 306 154 342 178 368
             C 208 396 266 392 302 362
             L 302 328
             C 256 324 226 304 224 266
             C 224 226 250 198 276 196 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <ellipse
          cx={232}
          cy={352}
          rx={30}
          ry={20}
          fill={mode === 'xray' ? '#090e16' : '#f8fafc'}
          stroke={p.cortexStroke}
          strokeWidth={1.8}
        />
        {/* Left Femoral Head */}
        <circle cx={142} cy={312} r={28} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.75} />
      </g>

      {/* RIGHT HEMIPELVIS (Viewer's Right - Displaces on Injury) */}
      <g transform={`translate(${rightShiftX.toFixed(1)}, ${rightShiftY.toFixed(1)}) rotate(${rightRot.toFixed(1)}, 348, 180)`}>
        <path
          d="M 348 140
             C 394 100 488 104 514 168
             C 528 206 504 254 478 284
             C 464 306 466 342 442 368
             C 412 396 354 392 318 362
             L 318 328
             C 364 324 394 304 396 266
             C 396 226 370 198 344 196 Z"
          fill={p.boneFill}
          stroke={p.cortexStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <ellipse
          cx={388}
          cy={352}
          rx={30}
          ry={20}
          fill={mode === 'xray' ? '#090e16' : '#f8fafc'}
          stroke={p.cortexStroke}
          strokeWidth={1.8}
        />
        <circle cx={478} cy={312} r={28} fill={p.boneFillSecondary} stroke={p.cortexStroke} strokeWidth={1.8} opacity={0.75} />

        {/* LC Pubic Rami Fracture Lines */}
        {isLC && disp > 0.15 && (
          <g>
            <path d="M 344 316 L 352 336" stroke={p.fractureStroke} strokeWidth={2.8} />
            <path d="M 342 370 L 354 388" stroke={p.fractureStroke} strokeWidth={2.8} />
          </g>
        )}

        {/* Acetabular Both-Column Fracture Lines */}
        {isAcetab && disp > 0.15 && (
          <g>
            <path d="M 412 246 L 444 282 L 474 300" fill="none" stroke={p.fractureStroke} strokeWidth={3} />
            <path d="M 436 278 L 434 344" fill="none" stroke={p.fractureStroke} strokeWidth={2.8} />
          </g>
        )}
      </g>

      {/* PUBIC SYMPHYSIS CALIPER */}
      {visibleLines.symphysis && (
        <g>
          <rect
            x={Math.min(302, 318 + rightShiftX)}
            y={326}
            width={Math.max(10, Math.abs(16 + rightShiftX))}
            height={36}
            fill="#ef4444"
            opacity={symphMetric?.status === 'abnormal' ? 0.3 : 0.12}
          />
          <line x1={302} y1={344} x2={318 + rightShiftX} y2={344} stroke="#ef4444" strokeWidth={2.4} />
          <SvgCallout
            x={310}
            y={426}
            text={`Symphysis: ${symphMetric?.valueLabel ?? '4.5 mm'}`}
            color="#ef4444"
            mode={mode}
          />
        </g>
      )}

      {/* ILIOPECTINEAL LINE (Anterior Column) */}
      {visibleLines.iliopectineal && (
        <g>
          <path
            d={`M ${(350 + rightShiftX).toFixed(1)} ${(196 + rightShiftY).toFixed(1)} Q ${(402 + rightShiftX).toFixed(1)} ${(254 + rightShiftY).toFixed(1)} ${(336 + rightShiftX).toFixed(1)} ${(330 + rightShiftY).toFixed(1)}`}
            fill="none"
            stroke={ilioPectMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'}
            strokeWidth={2.6}
            strokeDasharray={ilioPectMetric?.status === 'disrupted' ? '6 4' : undefined}
          />
          <SvgCallout
            x={504}
            y={220}
            text={`Ant. Col: ${ilioPectMetric?.statusText ?? 'Normal'}`}
            color={ilioPectMetric?.status === 'disrupted' ? '#ef4444' : '#0ea5e9'}
            mode={mode}
          />
        </g>
      )}

      {/* ILIOISCHIAL LINE (Posterior Column / Kohler's) */}
      {visibleLines.ilioischial && (
        <g>
          <path
            d={`M ${(384 + rightShiftX).toFixed(1)} ${(218 + rightShiftY).toFixed(1)} L ${(424 + rightShiftX).toFixed(1)} ${(368 + rightShiftY).toFixed(1)}`}
            fill="none"
            stroke={ilioIschMetric?.status === 'disrupted' ? '#ef4444' : '#f59e0b'}
            strokeWidth={2.4}
            strokeDasharray="5 4"
          />
          <SvgCallout
            x={506}
            y={386}
            text={`Post. Col: ${ilioIschMetric?.statusText ?? 'Normal'}`}
            color={ilioIschMetric?.status === 'disrupted' ? '#ef4444' : '#f59e0b'}
            mode={mode}
          />
        </g>
      )}

      {/* SI JOINT SYMMETRY */}
      {visibleLines.siSymmetry && (
        <g>
          <line x1={120} y1={134} x2={500} y2={134 + rightShiftY} stroke="#10b981" strokeWidth={2} strokeDasharray="6 4" />
          <SvgCallout
            x={310}
            y={94}
            text={`SI Ring: ${siMetric?.statusText ?? 'Normal'}`}
            color={siMetric?.status === 'disrupted' ? '#ef4444' : '#10b981'}
            mode={mode}
          />
        </g>
      )}

      {showLabels && (
        <g>
          <BoneLabel x={310} y={184} text="Sacrum" mode={mode} />
          <BoneLabel x={164} y={190} text="Ilium" mode={mode} />
          <BoneLabel x={454 + rightShiftX} y={190 + rightShiftY} text="Ilium" mode={mode} />
          <BoneLabel x={142} y={366} text="Acetabulum" mode={mode} />
        </g>
      )}
    </g>
  );
}
