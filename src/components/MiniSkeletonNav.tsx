import { useEffect, useState } from 'react';
import { CATEGORY_ORDER, REGION_ORDER, REGIONS } from '../orthopedics/regions';
import type { RegionCategory, RegionId } from '../orthopedics/types';

interface MiniSkeletonNavProps {
  activeRegion: RegionId;
  onSelectRegion: (region: RegionId) => void;
}

const CATEGORY_SHORT_LABELS: Record<RegionCategory, string> = {
  'Axial Spine': 'Spine',
  'Upper Limb': 'Upper',
  'Lower Limb': 'Lower',
};

export function MiniSkeletonNav({ activeRegion, onSelectRegion }: MiniSkeletonNavProps) {
  const [activeCategory, setActiveCategory] = useState<RegionCategory>(
    REGIONS[activeRegion].category
  );

  useEffect(() => {
    setActiveCategory(REGIONS[activeRegion].category);
  }, [activeRegion]);

  const categoryRegions = REGION_ORDER.filter(
    (id) => REGIONS[id].category === activeCategory
  );

  return (
    <aside
      aria-label="Anatomical region selector"
      className="w-full lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:overflow-hidden"
    >
      {/* Interactive Mini Skeleton Map (Desktop) */}
      <div className="hidden lg:flex flex-col items-center px-4 pt-3.5 pb-2.5 border-b border-slate-100 shrink-0">
        <div className="w-full flex items-center justify-between mb-1">
          <h2 className="text-xs font-semibold text-slate-700">Skeletal Map</h2>
          <span className="text-[11px] text-slate-400">20 AO/OTA regions</span>
        </div>
        <svg
          viewBox="0 0 200 385"
          className="w-full max-w-[176px] h-[232px] select-none"
          role="img"
          aria-label="Interactive human skeleton locator"
        >
          {/* Cranium */}
          <ellipse cx={100} cy={30} rx={16} ry={19} fill="#f1f5f9" stroke="#64748b" strokeWidth={1.6} />
          {/* Cervical & Thoracic/Lumbar Spine */}
          <line x1={100} y1={50} x2={100} y2={174} stroke="#64748b" strokeWidth={5} strokeLinecap="round" />
          {[68, 84, 100, 116, 132, 148, 162].map((y) => (
            <line key={y} x1={94} y1={y} x2={106} y2={y} stroke="#cbd5e1" strokeWidth={1.5} />
          ))}
          {/* Clavicles */}
          <path d="M 62 72 Q 80 64 100 68 Q 120 64 138 72" fill="none" stroke="#64748b" strokeWidth={3} strokeLinecap="round" />
          {/* Ribcage */}
          <path
            d="M 74 78 C 66 102 70 128 84 138 L 116 138 C 130 128 134 102 126 78 Z"
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
          {[90, 102, 114, 126].map((y) => (
            <path key={y} d={`M 73 ${y} Q 100 ${y + 5} 127 ${y}`} fill="none" stroke="#cbd5e1" strokeWidth={1.2} />
          ))}
          {/* Pelvis */}
          <path
            d="M 70 166 C 64 180 70 198 86 202 L 100 194 L 114 202 C 130 198 136 180 130 166 C 118 160 82 160 70 166 Z"
            fill="#f1f5f9"
            stroke="#64748b"
            strokeWidth={1.6}
          />
          {/* Right Arm (Viewer's Left - hosts Upper Limb hotspots) */}
          <line x1={62} y1={76} x2={46} y2={148} stroke="#64748b" strokeWidth={4} strokeLinecap="round" />
          <line x1={46} y1={148} x2={34} y2={204} stroke="#64748b" strokeWidth={3.4} strokeLinecap="round" />
          <ellipse cx={30} cy={218} rx={5.5} ry={9} fill="#f1f5f9" stroke="#64748b" strokeWidth={1.4} />
          {/* Left Arm (Viewer's Right) */}
          <line x1={138} y1={76} x2={154} y2={148} stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />
          <line x1={154} y1={148} x2={166} y2={204} stroke="#94a3b8" strokeWidth={3.4} strokeLinecap="round" />
          <ellipse cx={170} cy={218} rx={5.5} ry={9} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.4} />
          {/* Right Leg (Viewer's Left) */}
          <line x1={82} y1={192} x2={84} y2={272} stroke="#94a3b8" strokeWidth={4.8} strokeLinecap="round" />
          <circle cx={84} cy={274} r={4.5} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.4} />
          <line x1={84} y1={276} x2={86} y2={346} stroke="#94a3b8" strokeWidth={3.8} strokeLinecap="round" />
          <path d="M 86 346 L 76 360 L 92 360 Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.3} />
          {/* Left Leg (Viewer's Right - hosts Lower Limb hotspots) */}
          <line x1={118} y1={192} x2={116} y2={272} stroke="#64748b" strokeWidth={4.8} strokeLinecap="round" />
          <circle cx={116} cy={274} r={4.5} fill="#f1f5f9" stroke="#64748b" strokeWidth={1.4} />
          <line x1={116} y1={276} x2={114} y2={346} stroke="#64748b" strokeWidth={3.8} strokeLinecap="round" />
          <path d="M 114 346 L 124 360 L 108 360 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth={1.3} />

          {/* Interactive Joint & Bone Hotspots (All 20 Regions) */}
          {REGION_ORDER.map((id) => {
            const region = REGIONS[id];
            const isSelected = activeRegion === id;
            const isInCategory = region.category === activeCategory;
            const { x, y } = region.hotspot;
            return (
              <g
                key={id}
                role="button"
                tabIndex={0}
                aria-label={`Select ${region.name}`}
                onClick={() => onSelectRegion(id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRegion(id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <title>{`${region.name} (${region.aoCode})`}</title>
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 10.5 : 7}
                  fill={isSelected ? 'rgba(2, 132, 199, 0.22)' : 'transparent'}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 5.2 : isInCategory ? 3.5 : 2.8}
                  fill={isSelected ? '#0284c7' : '#ffffff'}
                  stroke={isSelected ? '#0369a1' : isInCategory ? '#0284c7' : '#94a3b8'}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Category Switcher (Spine / Upper / Lower) */}
      <div className="px-3 pt-2.5 pb-2 border-b border-slate-100 shrink-0">
        <div
          role="tablist"
          aria-label="Anatomical region category"
          className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg border border-slate-200"
        >
          {CATEGORY_ORDER.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category)}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {CATEGORY_SHORT_LABELS[category]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtered Region List */}
      <div className="p-2.5 flex-1 overflow-x-auto lg:overflow-y-auto">
        <div className="hidden lg:flex items-center justify-between px-2 pb-1.5">
          <span className="text-[11px] font-semibold text-slate-500">
            {activeCategory}
          </span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {categoryRegions.length}
          </span>
        </div>
        <div className="flex lg:flex-col gap-1 min-w-max lg:min-w-0">
          {categoryRegions.map((id) => {
            const region = REGIONS[id];
            const isSelected = activeRegion === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectRegion(id)}
                aria-pressed={isSelected}
                className={`text-left px-2.5 py-2 rounded-lg transition-colors whitespace-nowrap lg:whitespace-normal focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  isSelected
                    ? 'bg-sky-50 text-sky-950 border border-sky-200'
                    : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="text-xs font-semibold leading-snug">{region.name}</div>
                <div className="hidden lg:block text-[11px] text-slate-500 mt-0.5 leading-snug truncate">
                  <span className="font-mono text-slate-400">{region.aoCode}</span>
                  <span aria-hidden="true" className="mx-1 text-slate-300">
                    ·
                  </span>
                  {region.anatomicalSubtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
