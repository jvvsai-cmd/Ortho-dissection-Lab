import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORY_ORDER, REGION_ORDER, REGIONS } from '../orthopedics/regions';
import type { DisplayMode, RegionCategory, RegionId } from '../orthopedics/types';
import { getBonePalette } from './scenes/bonePalette';

interface FullSkeletonViewProps {
  mode: DisplayMode;
  onChangeMode: (mode: DisplayMode) => void;
  selectedRegion: RegionId;
  onSelectRegion: (region: RegionId) => void;
  onOpenInStudio: (region: RegionId) => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

interface FullSkeletonHotspot {
  id: RegionId;
  x: number;
  y: number;
  lx: number;
  ly: number;
}

const FULL_SKELETON_HOTSPOTS: FullSkeletonHotspot[] = [
  // Axial Spine & Pelvis (Right side callouts)
  { id: 'cervical-spine', x: 280, y: 122, lx: 432, ly: 120 },
  { id: 'spine', x: 280, y: 244, lx: 432, ly: 244 },
  { id: 'pelvis', x: 280, y: 344, lx: 432, ly: 344 },
  // Upper Limb (Viewer's left arm -> Left side callouts, well-spaced vertically)
  { id: 'clavicle', x: 224, y: 135, lx: 112, ly: 118 },
  { id: 'shoulder', x: 192, y: 156, lx: 112, ly: 160 },
  { id: 'humeral-shaft', x: 185, y: 214, lx: 112, ly: 214 },
  { id: 'elbow', x: 177, y: 276, lx: 112, ly: 274 },
  { id: 'forearm', x: 165, y: 326, lx: 112, ly: 326 },
  { id: 'distal-radius', x: 157, y: 368, lx: 112, ly: 372 },
  { id: 'wrist', x: 156, y: 386, lx: 112, ly: 416 },
  { id: 'hand', x: 152, y: 412, lx: 112, ly: 460 },
  // Lower Limb (Viewer's right leg -> Right side callouts, well-spaced vertically)
  { id: 'hip', x: 326, y: 364, lx: 432, ly: 366 },
  { id: 'femoral-shaft', x: 326, y: 444, lx: 432, ly: 412 },
  { id: 'distal-femur', x: 323, y: 500, lx: 432, ly: 458 },
  { id: 'patella', x: 322, y: 526, lx: 432, ly: 502 },
  { id: 'tibial-plateau', x: 322, y: 544, lx: 432, ly: 544 },
  { id: 'tibial-shaft', x: 321, y: 594, lx: 432, ly: 586 },
  { id: 'pilon', x: 321, y: 638, lx: 432, ly: 626 },
  { id: 'ankle', x: 322, y: 656, lx: 432, ly: 662 },
  { id: 'foot', x: 332, y: 676, lx: 432, ly: 698 },
];

const CATEGORY_SHORT_LABELS: Record<RegionCategory, string> = {
  'Axial Spine': 'Spine',
  'Upper Limb': 'Upper Limb',
  'Lower Limb': 'Lower Limb',
};

export function FullSkeletonView({
  mode,
  onChangeMode,
  selectedRegion,
  onSelectRegion,
  onOpenInStudio,
  svgRef,
}: FullSkeletonViewProps) {
  const [showMechanicalAxis, setShowMechanicalAxis] = useState(true);
  const [showPlumbLine, setShowPlumbLine] = useState(true);
  const [showPelvicLine, setShowPelvicLine] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [activeCategory, setActiveCategory] = useState<RegionCategory>(
    REGIONS[selectedRegion].category
  );

  useEffect(() => {
    setActiveCategory(REGIONS[selectedRegion].category);
  }, [selectedRegion]);

  const p = getBonePalette(mode);
  const active = REGIONS[selectedRegion];
  const categoryRegions = REGION_ORDER.filter(
    (id) => REGIONS[id].category === activeCategory
  );

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-[calc(100vh-3.5rem)]">
      {/* Main Full Skeleton Stage */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 md:px-6 py-2.5 bg-white border-b border-slate-200">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-base font-semibold text-slate-900">
              Full Human Skeletal Model
            </h1>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-xs text-slate-500">
              All 20 AO/OTA & Koval Regions
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Visual display mode"
              className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200"
            >
              <button
                type="button"
                onClick={() => onChangeMode('bone')}
                aria-pressed={mode === 'bone'}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'bone'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bone Model
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('xray')}
                aria-pressed={mode === 'xray'}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'xray'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                X-Ray Mode
              </button>
            </div>
          </div>
        </div>

        {/* SVG Viewport */}
        <div
          className={`relative flex-1 flex items-center justify-center p-4 md:p-6 overflow-hidden ${
            mode === 'xray' ? 'stage-grid-xray' : 'stage-grid-bone'
          }`}
        >
          <svg
            ref={svgRef}
            viewBox="-110 0 780 725"
            className="w-full max-w-[740px] max-h-[calc(100vh-11rem)] select-none"
            role="img"
            aria-label="Interactive full human skeletal model with orthopedic alignment lines"
            data-testid="full-skeleton-svg"
          >
            <defs>
              <linearGradient id="clinicalBoneGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#faf8f3" />
                <stop offset="100%" stopColor="#e7e1d4" />
              </linearGradient>
              <linearGradient id="xrayBoneGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(226, 232, 240, 0.30)" />
                <stop offset="100%" stopColor="rgba(148, 163, 184, 0.12)" />
              </linearGradient>
            </defs>

            {/* CRANIUM & MANDIBLE */}
            <path
              d="M 280 28 C 254 28 242 50 246 74 C 248 88 258 98 264 104 L 296 104 C 302 98 312 88 314 74 C 318 50 306 28 280 28 Z"
              fill={p.boneFill}
              stroke={p.cortexStroke}
              strokeWidth={2}
            />
            {/* Cervical + Thoracic + Lumbar Spine */}
            <rect
              x={270}
              y={106}
              width={20}
              height={208}
              rx={6}
              fill={p.boneFill}
              stroke={p.cortexStroke}
              strokeWidth={2}
            />
            {[124, 144, 164, 184, 204, 224, 244, 264, 284, 300].map((y) => (
              <line
                key={y}
                x1={270}
                y1={y}
                x2={290}
                y2={y}
                stroke={p.cortexStroke}
                strokeWidth={1.2}
                opacity={0.65}
              />
            ))}

            {/* CLAVICLES & STERNUM */}
            <path
              d="M 196 142 Q 238 128 280 138 Q 322 128 364 142"
              fill="none"
              stroke={p.cortexStroke}
              strokeWidth={6}
              strokeLinecap="round"
            />
            <path
              d="M 196 142 Q 238 128 280 138 Q 322 128 364 142"
              fill="none"
              stroke={mode === 'xray' ? '#94a3b8' : '#f4f0e6'}
              strokeWidth={2.5}
              strokeLinecap="round"
            />

            {/* RIBCAGE */}
            <path
              d="M 222 150 C 204 190 212 246 244 268 L 316 268 C 348 246 356 190 338 150 Z"
              fill={p.boneFillSecondary}
              stroke={p.cortexStroke}
              strokeWidth={1.8}
              opacity={0.78}
            />
            {[170, 190, 210, 230, 248].map((y) => (
              <path
                key={y}
                d={`M 218 ${y} Q 280 ${y + 12} 342 ${y}`}
                fill="none"
                stroke={p.cortexStroke}
                strokeWidth={1.4}
                opacity={0.65}
              />
            ))}
            <rect
              x={273}
              y={144}
              width={14}
              height={84}
              rx={4}
              fill={p.boneFill}
              stroke={p.cortexStroke}
              strokeWidth={1.6}
            />

            {/* PELVIS & SACRUM */}
            <path
              d="M 216 312
                 C 202 336 212 376 244 388
                 L 280 374
                 L 316 388
                 C 348 376 358 336 344 312
                 C 324 298 236 298 216 312 Z"
              fill={p.boneFill}
              stroke={p.cortexStroke}
              strokeWidth={2}
            />
            {/* Obturator openings */}
            <ellipse
              cx={254}
              cy={364}
              rx={10}
              ry={13}
              fill={mode === 'xray' ? '#090e16' : '#f8fafc'}
              stroke={p.cortexStroke}
              strokeWidth={1.5}
            />
            <ellipse
              cx={306}
              cy={364}
              rx={10}
              ry={13}
              fill={mode === 'xray' ? '#090e16' : '#f8fafc'}
              stroke={p.cortexStroke}
              strokeWidth={1.5}
            />

            {/* RIGHT UPPER LIMB (Viewer Left) */}
            <circle cx={192} cy={156} r={12} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
            <path d="M 186 168 L 198 168 L 184 268 L 172 268 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <ellipse cx={177} cy={276} rx={11} ry={8} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <line x1={171} y1={284} x2={152} y2={376} stroke={p.cortexStroke} strokeWidth={5.5} strokeLinecap="round" />
            <line x1={182} y1={284} x2={164} y2={376} stroke={p.cortexStroke} strokeWidth={5} strokeLinecap="round" />
            <line x1={171} y1={284} x2={152} y2={376} stroke={mode === 'xray' ? '#94a3b8' : '#f3efe6'} strokeWidth={2.2} strokeLinecap="round" />
            <line x1={182} y1={284} x2={164} y2={376} stroke={mode === 'xray' ? '#94a3b8' : '#f3efe6'} strokeWidth={2} strokeLinecap="round" />
            <path d="M 146 382 L 170 386 L 164 428 L 138 422 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.6} />

            {/* LEFT UPPER LIMB (Viewer Right) */}
            <circle cx={368} cy={156} r={12} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
            <path d="M 362 168 L 374 168 L 388 268 L 376 268 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <ellipse cx={383} cy={276} rx={11} ry={8} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <line x1={389} y1={284} x2={408} y2={376} stroke={p.cortexStroke} strokeWidth={5.5} strokeLinecap="round" />
            <line x1={378} y1={284} x2={396} y2={376} stroke={p.cortexStroke} strokeWidth={5} strokeLinecap="round" />
            <line x1={389} y1={284} x2={408} y2={376} stroke={mode === 'xray' ? '#94a3b8' : '#f3efe6'} strokeWidth={2.2} strokeLinecap="round" />
            <line x1={378} y1={284} x2={396} y2={376} stroke={mode === 'xray' ? '#94a3b8' : '#f3efe6'} strokeWidth={2} strokeLinecap="round" />
            <path d="M 390 386 L 414 382 L 422 422 L 396 428 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.6} />

            {/* RIGHT LOWER LIMB (Viewer Left) */}
            <circle cx={234} cy={364} r={13} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
            <path d="M 222 368 L 238 378 L 246 516 L 230 516 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
            <ellipse cx={238} cy={526} rx={12} ry={10} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <path d="M 232 538 L 246 538 L 244 654 L 234 654 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <line x1={226} y1={542} x2={228} y2={654} stroke={p.cortexStroke} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M 224 658 L 250 658 L 244 684 L 210 684 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.6} />

            {/* LEFT LOWER LIMB (Viewer Right) */}
            <circle cx={326} cy={364} r={13} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
            <path d="M 322 378 L 338 368 L 330 516 L 314 516 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={2} />
            <ellipse cx={322} cy={526} rx={12} ry={10} fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <path d="M 314 538 L 328 538 L 326 654 L 316 654 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.8} />
            <line x1={334} y1={542} x2={332} y2={654} stroke={p.cortexStroke} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M 310 658 L 336 658 L 350 684 L 316 684 Z" fill={p.boneFill} stroke={p.cortexStroke} strokeWidth={1.6} />

            {/* WHOLE-BODY RADIOLOGICAL ALIGNMENT OVERLAYS */}
            {showPlumbLine && (
              <g pointerEvents="none">
                <line
                  x1={280}
                  y1={108}
                  x2={280}
                  y2={394}
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                {showLabels && (
                  <text
                    x={288}
                    y={104}
                    fontSize={11}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    fill="#0ea5e9"
                  >
                    C7 Plumb Line
                  </text>
                )}
              </g>
            )}

            {showPelvicLine && (
              <g pointerEvents="none">
                <line
                  x1={182}
                  y1={364}
                  x2={378}
                  y2={364}
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                />
                {showLabels && (
                  <text
                    x={176}
                    y={356}
                    textAnchor="end"
                    fontSize={11}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    fill="#10b981"
                  >
                    Inter-Teardrop (0°)
                  </text>
                )}
              </g>
            )}

            {showMechanicalAxis && (
              <g pointerEvents="none">
                <line
                  x1={326}
                  y1={364}
                  x2={322}
                  y2={658}
                  stroke="#f59e0b"
                  strokeWidth={2.2}
                />
                <circle cx={326} cy={364} r={3.5} fill="#f59e0b" />
                <circle cx={322} cy={526} r={3.5} fill="#f59e0b" />
                <circle cx={322} cy={658} r={3.5} fill="#f59e0b" />
                {showLabels && (
                  <text
                    x={204}
                    y={584}
                    textAnchor="end"
                    fontSize={11}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    fill="#f59e0b"
                  >
                    Mikulicz Axis
                  </text>
                )}
              </g>
            )}

            {/* INTERACTIVE ANATOMICAL HOTSPOTS (ALL 20 REGIONS) */}
            {FULL_SKELETON_HOTSPOTS.map((spot) => {
              const reg = REGIONS[spot.id];
              const isSelected = selectedRegion === spot.id;
              const isInActiveCategory = reg.category === activeCategory;
              const showCallout = showLabels && (isInActiveCategory || isSelected);

              return (
                <g
                  key={spot.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${reg.name}`}
                  onClick={() => onSelectRegion(spot.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRegion(spot.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <title>{`${reg.name} (${reg.aoCode})`}</title>
                  {showCallout && (
                    <line
                      x1={spot.x}
                      y1={spot.y}
                      x2={spot.lx}
                      y2={spot.ly}
                      stroke={isSelected ? '#0284c7' : p.guideMuted}
                      strokeWidth={isSelected ? 1.8 : 1.1}
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={spot.x}
                    cy={spot.y}
                    r={isSelected ? 13 : isInActiveCategory ? 9 : 7}
                    fill={
                      isSelected
                        ? 'rgba(2, 132, 199, 0.22)'
                        : isInActiveCategory
                          ? 'rgba(2, 132, 199, 0.08)'
                          : 'transparent'
                    }
                  />
                  <circle
                    cx={spot.x}
                    cy={spot.y}
                    r={isSelected ? 6 : isInActiveCategory ? 4.5 : 3.4}
                    fill={isSelected ? '#0284c7' : '#ffffff'}
                    stroke={isSelected || isInActiveCategory ? '#0284c7' : '#94a3b8'}
                    strokeWidth={isSelected ? 2 : 1.6}
                  />
                  {showCallout && (
                    <text
                      x={spot.lx + (spot.lx < 280 ? -6 : 6)}
                      y={spot.ly + 4}
                      textAnchor={spot.lx < 280 ? 'end' : 'start'}
                      fontSize={12}
                      fontWeight={isSelected ? 700 : 500}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill={
                        isSelected
                          ? mode === 'xray'
                            ? '#38bdf8'
                            : '#0369a1'
                          : p.labelText
                      }
                    >
                      {reg.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Right Summary & Alignment Control Column */}
      <aside className="w-full lg:w-[356px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-5 flex flex-col gap-5 lg:overflow-y-auto">
        {/* Selected Joint Card */}
        <div>
          <p className="text-xs font-medium text-slate-500">
            {active.category}
            <span aria-hidden="true" className="mx-1.5 text-slate-300">
              ·
            </span>
            <span className="font-mono">{active.aoCode}</span>
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            {active.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">
            {active.overviewSummary}
          </p>
          <button
            type="button"
            onClick={() => onOpenInStudio(active.id)}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Open Regional Fracture Model
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Whole-Body Alignment Toggles */}
        <div className="pt-4 border-t border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Whole-Body Alignment Lines
          </h3>
          <div className="space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showMechanicalAxis}
                onChange={(e) => setShowMechanicalAxis(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-sky-600"
              />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Mikulicz Mechanical Axis
                </div>
                <div className="text-xs text-slate-500">
                  Femoral head center through knee center to ankle plafond center.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showPlumbLine}
                onChange={(e) => setShowPlumbLine(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-sky-600"
              />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  C7 Coronal Plumb Line (CSVL)
                </div>
                <div className="text-xs text-slate-500">
                  Vertical reference dropped from C7 body to center of sacrum.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showPelvicLine}
                onChange={(e) => setShowPelvicLine(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-sky-600"
              />
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Inter-Teardrop Pelvic Line
                </div>
                <div className="text-xs text-slate-500">
                  Horizontal pelvic baseline for leg-length and obliquity checks.
                </div>
              </div>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-sky-600"
              />
              <span className="text-xs font-medium text-slate-700">
                Show Region & Axis Labels
              </span>
            </label>
          </div>
        </div>

        {/* Categorized Quick Jump List (All 20 Models) */}
        <div className="pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-slate-500">
              Fracture Models ({REGION_ORDER.length})
            </h3>
          </div>
          <div
            role="tablist"
            aria-label="Full skeleton category filter"
            className="grid grid-cols-3 gap-1 p-0.5 mb-2.5 bg-slate-100 rounded-lg border border-slate-200"
          >
            {CATEGORY_ORDER.map((category) => {
              const isTabActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isTabActive}
                  onClick={() => setActiveCategory(category)}
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    isTabActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {CATEGORY_SHORT_LABELS[category]}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {categoryRegions.map((id) => {
              const r = REGIONS[id];
              const activeBtn = id === selectedRegion;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectRegion(id)}
                  className={`px-2.5 py-2 text-left rounded-md border transition-colors ${
                    activeBtn
                      ? 'bg-sky-50 border-sky-300 text-sky-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{r.name}</div>
                  <div className="font-mono text-[10px] text-slate-400 mt-0.5 truncate">
                    {r.aoCode}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
