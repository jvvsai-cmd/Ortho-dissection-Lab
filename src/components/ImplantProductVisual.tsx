import type { ImplantDefinition, ImplantFinish } from '../bodybook';
import { buildImplant2DSpec } from '../bodybook/implant2dLayout';
import type { Hole2D } from '../bodybook/implant2dLayout';
import imgLockingPlate from '../assets/images/implant_locking_plate_1796840954616.jpg';
import imgImNail from '../assets/images/implant_im_nail_1796840954842.jpg';
import imgExternalFixator from '../assets/images/implant_external_fixator_1796840955982.jpg';
import imgLagScrews from '../assets/images/implant_lag_screws_1796840955905.jpg';
import imgProsthesis from '../assets/images/implant_prosthesis_1796840957460.jpg';
import imgSpineSystem from '../assets/images/implant_spine_system_1796840958286.jpg';

export const IMPLANT_CATEGORY_PHOTOS = {
  locking_plate: imgLockingPlate,
  im_nail: imgImNail,
  external_fixator: imgExternalFixator,
  screw: imgLagScrews,
  k_wire: imgLagScrews,
  prosthesis: imgProsthesis,
  spine: imgSpineSystem,
} as const;

export function getImplantStudioPhoto(def: ImplantDefinition): string {
  if (def.plateStyle === 'pedicle_rod' || def.plateStyle === 'cervical_acdf' || def.regionId === 'spine') {
    return imgSpineSystem;
  }
  if (def.family === 'external_fixator') return imgExternalFixator;
  if (def.family === 'im_nail') return imgImNail;
  if (def.family === 'prosthesis') return imgProsthesis;
  if (def.family === 'screw' || def.family === 'k_wire') return imgLagScrews;
  return imgLockingPlate;
}

const FINISH_GRADIENT_STOPS: Record<
  ImplantFinish,
  { light: string; mid: string; dark: string; stroke: string; accent: string; label: string }
> = {
  titanium: {
    light: '#e2e8f0',
    mid: '#b8c4d0',
    dark: '#7c8b9c',
    stroke: '#64748b',
    accent: '#94a3b8',
    label: 'Titanium Satin',
  },
  anodized_gold: {
    light: '#f3d999',
    mid: '#d4ab5a',
    dark: '#9b742c',
    stroke: '#8a6522',
    accent: '#e2be6e',
    label: 'Anodized Gold',
  },
  anodized_blue: {
    light: '#93c5fd',
    mid: '#4d82b8',
    dark: '#234a78',
    stroke: '#1e3a5f',
    accent: '#60a5fa',
    label: 'Anodized Blue',
  },
  stainless: {
    light: '#f8fafc',
    mid: '#cbd5e1',
    dark: '#8d9baa',
    stroke: '#64748b',
    accent: '#e2e8f0',
    label: '316L Stainless',
  },
};

export function getFinishMeta(finish: ImplantFinish) {
  return FINISH_GRADIENT_STOPS[finish];
}

interface ImplantProductVisualProps {
  def: ImplantDefinition;
  mode?: 'render2d' | 'photo';
  finishOverride?: ImplantFinish;
  className?: string;
}

function renderHole(h: Hole2D, key: number) {
  if (h.kind === 'combi') {
    // Classic AO figure-8 / slotted dynamic compression + threaded locking combi-hole
    const w = h.r * 2.55;
    const hh = h.r * 1.75;
    return (
      <g key={key} transform={h.angleDeg ? `rotate(${h.angleDeg} ${h.x} ${h.y})` : undefined}>
        <rect
          x={h.x - w / 2}
          y={h.y - hh / 2}
          width={w}
          height={hh}
          rx={hh / 2}
          fill="#1e293b"
          stroke="#f8fafc"
          strokeWidth={1.1}
        />
        <circle cx={h.x - w * 0.16} cy={h.y} r={h.r * 0.45} fill="#0f172a" />
      </g>
    );
  }
  return (
    <g key={key}>
      <circle
        cx={h.x}
        cy={h.y}
        r={h.r}
        fill="#1e293b"
        stroke="#f8fafc"
        strokeWidth={1.15}
      />
      <circle
        cx={h.x}
        cy={h.y}
        r={h.r * 0.52}
        fill="none"
        stroke="#64748b"
        strokeWidth={0.6}
        opacity={0.7}
      />
    </g>
  );
}

/**
 * Compact, precision-calibrated 2D orthopaedic implant illustration renderer (320×150).
 * Every plate, nail, external fixator, screw, wire, and prosthesis is rendered from
 * geometrically verified non-overlapping specifications in `implant2dLayout.ts`.
 */
export function ImplantProductVisual({
  def,
  mode = 'render2d',
  finishOverride,
  className = '',
}: ImplantProductVisualProps) {
  if (mode === 'photo') {
    return (
      <div
        className={`relative w-full h-full bg-white flex items-center justify-center overflow-hidden ${className}`}
      >
        <img
          src={getImplantStudioPhoto(def)}
          alt={def.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain p-1.5 transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const finish = finishOverride ?? def.defaultFinish;
  const pal = FINISH_GRADIENT_STOPS[finish];
  const uid = `imp2d-${def.id.replace(/[^a-zA-Z0-9]/g, '')}-${finish}`;
  const spec = buildImplant2DSpec(def);

  const renderHardwareGeometry = () => {
    switch (spec.archetype) {
      /* ─── EXTERNAL FIXATORS (ZERO FLOATING PINS, CONNECTED FRAMES) ─── */
      case 'exfix_delta_ankle': {
        // 2 Proximal Tibial Schanz Pins -> Anterior Carbon Bar -> Dual Delta Struts -> Trans-Calcaneal Pin
        const tibialPins = [62, 108];
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Proximal tibial Schanz half-pins */}
            {tibialPins.map((px, i) => (
              <g key={i}>
                <line x1={px} y1={132} x2={px} y2={102} stroke="#475569" strokeWidth={4.5} strokeDasharray="2.2 1.6" strokeLinecap="round" />
                <line x1={px} y1={104} x2={px} y2={26} stroke={`url(#${uid}-steel)`} strokeWidth={4} strokeLinecap="round" />
                <circle cx={px} cy={24} r={3.2} fill="#d97706" stroke="#92400e" strokeWidth={0.7} />
              </g>
            ))}
            {/* Anterior tibial carbon rod */}
            <rect x={44} y={44} width={116} height={9.5} rx={4.75} fill={`url(#${uid}-carbon)`} stroke="#0f172a" strokeWidth={0.8} />
            {/* Triangular Delta Struts from distal tibial clamp to calcaneal bar */}
            <line x1={148} y1={49} x2={208} y2={116} stroke={`url(#${uid}-carbon)`} strokeWidth={8} strokeLinecap="round" />
            <line x1={148} y1={49} x2={272} y2={116} stroke={`url(#${uid}-carbon)`} strokeWidth={8} strokeLinecap="round" />
            {/* Horizontal Trans-Calcaneal Steinmann Pin connecting both delta ends */}
            <line x1={188} y1={116} x2={292} y2={116} stroke={`url(#${uid}-steel)`} strokeWidth={5.2} strokeLinecap="round" />
            <line x1={222} y1={116} x2={258} y2={116} stroke="#475569" strokeWidth={5.6} strokeDasharray="2.2 1.8" />
            {/* Anodized Articulation Clamps */}
            {[62, 108, 148].map((cx, i) => (
              <g key={`c-${i}`}>
                <rect x={cx - 8} y={39} width={16} height={20} rx={3.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
                <circle cx={cx} cy={49} r={3.5} fill="#eab308" stroke="#854d0e" strokeWidth={0.8} />
              </g>
            ))}
            {[208, 272].map((cx, i) => (
              <g key={`dc-${i}`}>
                <circle cx={cx} cy={116} r={7.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
                <circle cx={cx} cy={116} r={3} fill="#eab308" stroke="#854d0e" strokeWidth={0.7} />
              </g>
            ))}
          </g>
        );
      }

      case 'exfix_monoplanar':
      case 'exfix_spanning_knee':
      case 'exfix_spanning_small': {
        const isDual = spec.archetype === 'exfix_spanning_knee';
        const isSmall = spec.archetype === 'exfix_spanning_small';
        const pinXs = isSmall ? [74, 114, 206, 246] : [60, 104, 216, 260];
        const barY = isDual ? 60 : 54;
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {pinXs.map((px, i) => (
              <g key={i}>
                <line x1={px} y1={134} x2={px} y2={104} stroke="#475569" strokeWidth={isSmall ? 3.6 : 4.5} strokeDasharray="2.2 1.6" strokeLinecap="round" />
                <line x1={px} y1={106} x2={px} y2={26} stroke={`url(#${uid}-steel)`} strokeWidth={isSmall ? 3.2 : 4} strokeLinecap="round" />
                <circle cx={px} cy={24} r={3} fill="#d97706" stroke="#92400e" strokeWidth={0.7} />
              </g>
            ))}
            {/* Primary Carbon-Fiber Rod */}
            <rect x={42} y={barY} width={236} height={isSmall ? 7.5 : 9.5} rx={4.5} fill={`url(#${uid}-carbon)`} stroke="#0f172a" strokeWidth={0.8} />
            {/* Secondary Stacked Bar for Knee-Spanning Dual-Rod Frame */}
            {isDual && (
              <rect x={48} y={38} width={224} height={8.5} rx={4.25} fill={`url(#${uid}-carbon)`} stroke="#0f172a" strokeWidth={0.8} />
            )}
            {/* Anodized Pin-to-Bar Clamps */}
            {pinXs.map((px, i) => (
              <g key={`c-${i}`}>
                <rect
                  x={px - 8}
                  y={isDual ? 34 : barY - 5}
                  width={16}
                  height={isDual ? 40 : 19}
                  rx={3.5}
                  fill={`url(#${uid}-metal)`}
                  stroke={pal.stroke}
                  strokeWidth={0.9}
                />
                <circle cx={px} cy={barY + 4.5} r={3.4} fill="#eab308" stroke="#854d0e" strokeWidth={0.75} />
                {isDual && <circle cx={px} cy={42.2} r={3.1} fill="#eab308" stroke="#854d0e" strokeWidth={0.75} />}
              </g>
            ))}
          </g>
        );
      }

      case 'exfix_pelvic_arch': {
        const pinXs = [72, 248];
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Bilateral Convergent Supra-Acetabular Schanz Pins */}
            <line x1={92} y1={134} x2={72} y2={58} stroke={`url(#${uid}-steel)`} strokeWidth={4.5} strokeLinecap="round" />
            <line x1={92} y1={134} x2={83} y2={100} stroke="#475569" strokeWidth={5} strokeDasharray="2.2 1.6" strokeLinecap="round" />
            <line x1={228} y1={134} x2={248} y2={58} stroke={`url(#${uid}-steel)`} strokeWidth={4.5} strokeLinecap="round" />
            <line x1={228} y1={134} x2={237} y2={100} stroke="#475569" strokeWidth={5} strokeDasharray="2.2 1.6" strokeLinecap="round" />
            {/* Anterior Carbon-Fiber Arch + Horizontal Tie-Bar */}
            <path d="M 72 64 Q 160 12 248 64" fill="none" stroke={`url(#${uid}-carbon)`} strokeWidth={9} strokeLinecap="round" />
            <rect x={68} y={60} width={184} height={8.5} rx={4.25} fill={`url(#${uid}-carbon)`} stroke="#0f172a" strokeWidth={0.8} />
            {/* Central Rod-to-Rod Connector Clamp */}
            <circle cx={160} cy={38} r={7.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
            <circle cx={160} cy={38} r={3} fill="#eab308" />
            {/* Bilateral Pin-to-Bar Clamps */}
            {pinXs.map((px, i) => (
              <g key={i}>
                <rect x={px - 9} y={54} width={18} height={21} rx={4} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
                <circle cx={px} cy={64.5} r={3.6} fill="#eab308" stroke="#854d0e" strokeWidth={0.8} />
              </g>
            ))}
          </g>
        );
      }

      /* ─── INTRAMEDULLARY NAILS ─── */
      case 'nail_pfna_blade':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Proximal Femoral Nail Shaft */}
            <path d="M 38 66 L 274 68 L 288 73 L 288 79 L 274 84 L 38 86 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
            <line x1={48} y1={72} x2={270} y2={73} stroke="#ffffff" strokeWidth={1.8} opacity={0.45} strokeLinecap="round" />
            {/* 130° Helical Blade */}
            <g transform="translate(86, 76) rotate(-48)">
              <rect x={-36} y={-7.5} width={104} height={15} rx={3.5} fill={`url(#${uid}-gold)`} stroke="#854d0e" strokeWidth={0.9} />
              <path d="M 16 -6.5 L 60 -1 M 12 2 L 60 6" stroke="#fef08a" strokeWidth={1.4} opacity={0.75} />
            </g>
            {spec.holes.map(renderHole)}
          </g>
        );

      case 'nail_femoral_recon':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Antegrade Femoral Reconstruction Nail with gentle bow */}
            <path d="M 36 66 Q 162 60 278 70 L 290 74 L 290 80 L 278 84 Q 162 76 36 84 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
            {/* Dual Parallel Cephalic Reconstruction Lag Screws */}
            {[-46].map((deg) => (
              <g key={deg}>
                <g transform={`translate(74, 74) rotate(${deg})`}>
                  <rect x={-26} y={-4.2} width={88} height={8.4} rx={2.5} fill={`url(#${uid}-steel)`} stroke="#475569" strokeWidth={0.8} />
                  <line x1={26} y1={0} x2={58} y2={0} stroke="#334155" strokeWidth={4} strokeDasharray="2.2 1.8" />
                </g>
                <g transform={`translate(94, 74) rotate(${deg})`}>
                  <rect x={-26} y={-4.2} width={88} height={8.4} rx={2.5} fill={`url(#${uid}-steel)`} stroke="#475569" strokeWidth={0.8} />
                  <line x1={26} y1={0} x2={58} y2={0} stroke="#334155" strokeWidth={4} strokeDasharray="2.2 1.8" />
                </g>
              </g>
            ))}
            {spec.holes.map(renderHole)}
          </g>
        );

      case 'nail_tibial_herzog':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Tibial Nail with Proximal Herzog Bend */}
            <path
              d="M 36 60 L 106 60 L 282 75 L 292 79 L 292 87 L 282 91 L 102 78 L 36 78 Z"
              fill={`url(#${uid}-metal)`}
              stroke={pal.stroke}
              strokeWidth={1}
            />
            <line x1={46} y1={66} x2={278} y2={81} stroke="#ffffff" strokeWidth={1.8} opacity={0.45} strokeLinecap="round" />
            {spec.holes.map(renderHole)}
          </g>
        );

      case 'nail_retrograde_femur':
      case 'nail_humeral_multiloc':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path
              d="M 40 66 L 276 66 L 288 71 L 288 79 L 276 84 L 40 84 C 32 84, 32 66, 40 66 Z"
              fill={`url(#${uid}-metal)`}
              stroke={pal.stroke}
              strokeWidth={1}
            />
            <line x1={50} y1={71} x2={272} y2={71} stroke="#ffffff" strokeWidth={1.8} opacity={0.45} strokeLinecap="round" />
            {spec.holes.map(renderHole)}
          </g>
        );

      /* ─── ARTHROPLASTY / PROSTHESES ─── */
      case 'prosthesis_tha':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path d="M 196 34 A 38 38 0 1 1 196 110 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
            <path d="M 196 43 A 29 29 0 1 1 196 101 Z" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={0.9} />
            <circle cx={182} cy={72} r={21} fill={`url(#${uid}-chrome)`} stroke="#475569" strokeWidth={0.9} />
            <ellipse cx={175} cy={64} rx={6} ry={3.2} fill="#ffffff" opacity={0.75} transform="rotate(-25 175 64)" />
            <path d="M 164 78 L 136 88 L 76 130 L 66 123 L 114 68 L 138 56 L 160 68 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
          </g>
        );

      case 'prosthesis_tka':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path
              d="M 96 36 C 96 18, 138 18, 144 38 L 150 66 C 154 76, 166 76, 170 66 L 176 38 C 182 18, 224 18, 224 36 L 220 78 C 216 90, 186 94, 170 86 L 150 86 C 134 94, 104 90, 100 78 Z"
              fill={`url(#${uid}-chrome)`}
              stroke="#475569"
              strokeWidth={1}
            />
            <rect x={98} y={96} width={124} height={11} rx={4} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
            <path d="M 94 107 L 226 107 L 224 116 L 170 116 L 166 138 L 154 138 L 150 116 L 96 116 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
          </g>
        );

      case 'prosthesis_radial_head':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <ellipse cx={160} cy={38} rx={36} ry={12} fill={`url(#${uid}-chrome)`} stroke="#475569" strokeWidth={1} />
            <rect x={124} y={38} width={72} height={22} rx={5} fill={`url(#${uid}-chrome)`} stroke="#475569" strokeWidth={0.9} />
            <path d="M 146 60 L 174 60 L 169 132 L 151 132 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
          </g>
        );

      case 'prosthesis_ankle':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Distal Tibial Flat Metallic Tray + Pegs */}
            <path d="M 102 48 L 218 48 L 218 60 L 102 60 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
            <rect x={124} y={26} width={12} height={22} rx={3} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
            <rect x={184} y={26} width={12} height={22} rx={3} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
            {/* UHMWPE Mobile-Bearing Liner */}
            <rect x={106} y={62} width={108} height={14} rx={4} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
            {/* Cobalt-Chrome Talar Dome Component */}
            <path d="M 106 108 C 110 78, 210 78, 214 108 L 210 120 L 110 120 Z" fill={`url(#${uid}-chrome)`} stroke="#475569" strokeWidth={1} />
          </g>
        );

      case 'prosthesis_shoulder_hemi':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path d="M 184 34 A 38 38 0 1 1 184 110 Z" fill={`url(#${uid}-chrome)`} stroke="#475569" strokeWidth={1} />
            <path d="M 184 52 L 130 62 L 66 94 L 72 106 L 140 94 L 184 96 Z" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
          </g>
        );

      /* ─── SCREWS & K-WIRES ─── */
      case 'screw_headless_hcs':
        // Variable-Pitch Headless Compression Screw (Herbert): threads on BOTH ends, NO protruding head
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <polygon points="54,67 108,67 108,83 54,83 46,75" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
            <rect x={108} y={70} width={96} height={10} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.8} />
            <polygon points="204,67 266,67 278,75 266,83 204,83" fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
            {/* Proximal fine-pitch trailing threads */}
            {[0, 1, 2, 3, 4, 5].map((t) => (
              <line key={`p-${t}`} x1={60 + t * 7.5} y1={67} x2={63 + t * 7.5} y2={83} stroke={pal.dark} strokeWidth={1.4} />
            ))}
            {/* Distal coarse-pitch leading threads */}
            {[0, 1, 2, 3, 4, 5].map((t) => (
              <line key={`d-${t}`} x1={210 + t * 9.5} y1={67} x2={214 + t * 9.5} y2={83} stroke={pal.dark} strokeWidth={1.6} />
            ))}
          </g>
        );

      case 'screw_cannulated_single':
      case 'screw_cannulated_pair':
      case 'screw_cannulated_triad': {
        const ys =
          spec.archetype === 'screw_cannulated_single'
            ? [75]
            : spec.archetype === 'screw_cannulated_pair'
              ? [54, 96]
              : [42, 75, 108];
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {ys.map((y, idx) => (
              <g key={idx}>
                <rect x={48} y={y - 9.5} width={16} height={19} rx={3.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
                <rect x={64} y={y - 4.8} width={120} height={9.6} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.8} />
                <polygon
                  points={`184,${y - 6.8} 262,${y - 6.8} 276,${y} 262,${y + 6.8} 184,${y + 6.8}`}
                  fill={`url(#${uid}-metal)`}
                  stroke={pal.stroke}
                  strokeWidth={0.9}
                />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((t) => (
                  <line key={t} x1={190 + t * 9} y1={y - 6.4} x2={194 + t * 9} y2={y + 6.4} stroke={pal.dark} strokeWidth={1.4} />
                ))}
              </g>
            ))}
          </g>
        );
      }

      case 'kwire_tbw':
        // Olecranon Tension-Band Wiring: 2 Parallel K-Wires + Figure-of-8 Cerclage Loop
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {[54, 96].map((y, i) => (
              <polygon
                key={i}
                points={`44,${y} 58,${y - 3.6} 276,${y - 3.6} 276,${y + 3.6} 58,${y + 3.6}`}
                fill={`url(#${uid}-steel)`}
                stroke="#475569"
                strokeWidth={0.85}
              />
            ))}
            {/* Figure-of-8 Stainless Steel Cerclage Wire */}
            <path
              d="M 88 46 C 72 46, 72 104, 88 104 L 228 46 C 244 46, 244 104, 228 104 Z"
              fill="none"
              stroke="#64748b"
              strokeWidth={3.2}
              strokeLinejoin="round"
            />
            <path
              d="M 88 46 C 72 46, 72 104, 88 104 L 228 46 C 244 46, 244 104, 228 104 Z"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={1.1}
              strokeLinejoin="round"
            />
          </g>
        );

      case 'kwire_parallel':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {[56, 94].map((y, i) => (
              <g key={i}>
                <polygon
                  points={`44,${y} 60,${y - 3.8} 276,${y - 3.8} 276,${y + 3.8} 60,${y + 3.8}`}
                  fill={`url(#${uid}-steel)`}
                  stroke="#475569"
                  strokeWidth={0.85}
                />
                <line x1={48} y1={y} x2={68} y2={y} stroke="#ffffff" strokeWidth={1.1} />
              </g>
            ))}
          </g>
        );

      /* ─── SPINE & SPECIALIZED PLATES ─── */
      case 'plate_pedicle_rod':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {[44, 106].map((sy, i) => (
              <g key={i}>
                <rect x={54} y={sy - 4.5} width={68} height={9} rx={2.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.85} />
                <line x1={60} y1={sy} x2={112} y2={sy} stroke="#1e293b" strokeWidth={1.3} strokeDasharray="2.5 1.8" opacity={0.5} />
                <rect x={198} y={sy - 4.5} width={68} height={9} rx={2.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.85} />
                <line x1={208} y1={sy} x2={260} y2={sy} stroke="#1e293b" strokeWidth={1.3} strokeDasharray="2.5 1.8" opacity={0.5} />
              </g>
            ))}
            <rect x={123} y={20} width={10} height={110} rx={5} fill={`url(#${uid}-steel)`} stroke="#475569" strokeWidth={0.9} />
            <rect x={187} y={20} width={10} height={110} rx={5} fill={`url(#${uid}-steel)`} stroke="#475569" strokeWidth={0.9} />
            <rect x={128} y={70} width={64} height={10} rx={3} fill={`url(#${uid}-steel)`} stroke="#475569" strokeWidth={0.9} />
            {spec.holes.map((h, i) => (
              <g key={i}>
                <circle cx={h.x} cy={h.y} r={10.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
                <circle cx={h.x} cy={h.y} r={4.5} fill="#0f172a" opacity={0.78} />
              </g>
            ))}
          </g>
        );

      case 'plate_cervical_acdf':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {/* PEEK Interbody Cage */}
            <rect x={208} y={48} width={48} height={54} rx={8} fill="#e5d9b8" stroke="#a6956c" strokeWidth={1.1} />
            <rect x={220} y={60} width={24} height={30} rx={4} fill="#ffffff" stroke="#b9a882" strokeWidth={0.9} />
            {/* Anterior Cervical Plate */}
            <rect x={76} y={26} width={92} height={98} rx={20} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1.1} />
            <rect x={108} y={56} width={28} height={38} rx={8} fill="#ffffff" stroke={pal.stroke} strokeWidth={0.9} />
            {spec.holes.map((h, i) => (
              <g key={i}>
                <circle cx={h.x} cy={h.y} r={7.5} fill="#1e293b" stroke="#f8fafc" strokeWidth={1.3} />
                <circle cx={h.x} cy={h.y} r={3.2} fill="#d4ab5a" />
              </g>
            ))}
          </g>
        );

      case 'plate_dhs_barrel':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <g transform="translate(106, 84) rotate(-45)">
              <rect x={-8} y={-9.5} width={64} height={19} rx={3.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.95} />
              <rect x={56} y={-6.5} width={62} height={13} rx={2.5} fill={`url(#${uid}-steel)`} stroke="#475569" strokeWidth={0.85} />
              {[0, 1, 2, 3, 4].map((t) => (
                <line key={t} x1={78 + t * 7.5} y1={-6.5} x2={82 + t * 7.5} y2={6.5} stroke="#475569" strokeWidth={1.4} />
              ))}
            </g>
            <rect x={74} y={69} width={202} height={30} rx={12} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1.05} />
            {spec.holes.map(renderHole)}
          </g>
        );

      case 'plate_clavicle_hook':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path
              d="M 80 66 L 48 66 L 48 106 L 88 106"
              fill="none"
              stroke={`url(#${uid}-metal)`}
              strokeWidth={11}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x={76} y={52} width={208} height={28} rx={12} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1.05} />
            {spec.holes.map(renderHole)}
          </g>
        );

      case 'plate_clavicle_s':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path
              d={spec.platePath}
              fill="none"
              stroke={pal.stroke}
              strokeWidth={24}
              strokeLinecap="round"
            />
            <path
              d={spec.platePath}
              fill="none"
              stroke={`url(#${uid}-metal)`}
              strokeWidth={21.5}
              strokeLinecap="round"
            />
            {spec.holes.map(renderHole)}
          </g>
        );

      case 'plate_recon_curved':
        // Authentic Pelvic / Acetabular Curved Reconstruction Plate with scalloped inter-hole notches
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path
              d="M 44 88 Q 160 32 276 88"
              fill="none"
              stroke={pal.stroke}
              strokeWidth={15}
              strokeLinecap="round"
            />
            <path
              d="M 44 88 Q 160 32 276 88"
              fill="none"
              stroke={`url(#${uid}-metal)`}
              strokeWidth={12.5}
              strokeLinecap="round"
            />
            {spec.holes.map((h, i) => (
              <g key={i}>
                <circle cx={h.x} cy={h.y} r={10.2} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
                {renderHole(h, i)}
              </g>
            ))}
          </g>
        );

      case 'plate_calcaneal':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <path
              d="M 64 88 L 118 42 L 196 42 L 254 74 L 242 112 L 136 112 Z"
              fill="none"
              stroke={`url(#${uid}-metal)`}
              strokeWidth={12}
              strokeLinejoin="round"
            />
            <line x1={118} y1={42} x2={136} y2={112} stroke={`url(#${uid}-metal)`} strokeWidth={8.5} />
            <line x1={196} y1={42} x2={136} y2={112} stroke={`url(#${uid}-metal)`} strokeWidth={8} />
            {spec.holes.map((h, i) => (
              <g key={i}>
                <circle cx={h.x} cy={h.y} r={9.5} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1} />
                {renderHole(h, i)}
              </g>
            ))}
          </g>
        );

      case 'plate_patella_mesh':
        return (
          <g filter={`url(#${uid}-shadow)`}>
            <ellipse cx={160} cy={75} rx={60} ry={42} fill="none" stroke={`url(#${uid}-metal)`} strokeWidth={11} />
            <line x1={100} y1={75} x2={220} y2={75} stroke={`url(#${uid}-metal)`} strokeWidth={8.5} />
            <line x1={160} y1={33} x2={160} y2={117} stroke={`url(#${uid}-metal)`} strokeWidth={8.5} />
            {spec.holes.map((h, i) => (
              <g key={i}>
                <circle cx={h.x} cy={h.y} r={8.2} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={0.9} />
                {renderHole(h, i)}
              </g>
            ))}
          </g>
        );

      /* ─── ANATOMIC & STRAIGHT LOCKING PLATES ─── */
      default:
        return (
          <g filter={`url(#${uid}-shadow)`}>
            {spec.platePath && (
              <>
                <path d={spec.platePath} fill={`url(#${uid}-metal)`} stroke={pal.stroke} strokeWidth={1.1} />
                <path
                  d={spec.platePath}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={1.1}
                  opacity={0.42}
                  transform="translate(0, -1.2) scale(0.985, 0.94)"
                  style={{ transformOrigin: '160px 75px' }}
                />
              </>
            )}
            {spec.holes.map(renderHole)}
          </g>
        );
    }
  };

  return (
    <div
      className={`relative w-full h-full bg-white flex items-center justify-center overflow-hidden select-none ${className}`}
    >
      <svg
        viewBox={`0 0 ${spec.viewBoxWidth} ${spec.viewBoxHeight}`}
        className="w-full h-full transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        role="img"
        aria-label={def.name}
      >
        <defs>
          <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={pal.light} />
            <stop offset="50%" stopColor={pal.mid} />
            <stop offset="100%" stopColor={pal.dark} />
          </linearGradient>
          <linearGradient id={`${uid}-steel`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#7c8b9c" />
          </linearGradient>
          <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#d4ab5a" />
            <stop offset="100%" stopColor="#926b20" />
          </linearGradient>
          <linearGradient id={`${uid}-chrome`} x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor="#cbd5e1" />
            <stop offset="68%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id={`${uid}-carbon`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="45%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <filter id={`${uid}-shadow`} x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#0f172a" floodOpacity="0.14" />
          </filter>
        </defs>

        {/* Clean technical studio surface */}
        <rect x={0} y={0} width={spec.viewBoxWidth} height={spec.viewBoxHeight} fill="#fafbfc" />

        {/* Subtle technical centerline ticks (clinical precision cue) */}
        <line x1={14} y1={75} x2={22} y2={75} stroke="#cbd5e1" strokeWidth={0.9} />
        <line x1={298} y1={75} x2={306} y2={75} stroke="#cbd5e1" strokeWidth={0.9} />

        {/* Hardware Product Illustration */}
        {renderHardwareGeometry()}
      </svg>
    </div>
  );
}
