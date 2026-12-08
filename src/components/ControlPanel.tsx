import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type {
  RadiologicalMetric,
  RegionDefinition,
  RegionParams,
} from '../orthopedics/types';

interface ControlPanelProps {
  region: RegionDefinition;
  params: RegionParams;
  metrics: RadiologicalMetric[];
  visibleLines: Record<string, boolean>;
  onSelectPreset: (presetId: string) => void;
  onChangeDisplacement: (value: number) => void;
  onChangeSecondary: (value: number) => void;
  onToggleLine: (lineKey: string) => void;
  onToggleAllLines: (show: boolean) => void;
  onResetRegion: () => void;
}

export function ControlPanel({
  region,
  params,
  metrics,
  visibleLines,
  onSelectPreset,
  onChangeDisplacement,
  onChangeSecondary,
  onToggleLine,
  onToggleAllLines,
  onResetRegion,
}: ControlPanelProps) {
  const [expandedMetricId, setExpandedMetricId] = useState<string | null>(null);

  const activePreset =
    region.presets.find((p) => p.id === params.presetId) ?? region.presets[0];

  const applicableMetrics = metrics.filter(
    (m) => !m.applicableViews || m.applicableViews.includes(params.view)
  );
  const allShown =
    applicableMetrics.length > 0 &&
    applicableMetrics.every((m) => visibleLines[m.lineKey]);

  return (
    <aside
      aria-label="Fracture controls and radiological measurements"
      className="w-full lg:w-[356px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col lg:overflow-y-auto"
    >
      {/* Section 1: Injury Presets */}
      <section className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Fracture & Dislocation Pattern
          </h2>
          <button
            type="button"
            onClick={onResetRegion}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 rounded px-1.5 py-0.5"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {region.presets.map((preset) => {
            const isSelected = preset.id === params.presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                aria-pressed={isSelected}
                className={`px-3 py-2 text-left rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  isSelected
                    ? 'bg-sky-50 border-sky-300 text-sky-950'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold truncate">{preset.shortName}</div>
                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                  {preset.classification}
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          {activePreset.summary}
        </p>
      </section>

      {/* Section 2: Kinematic Sliders */}
      <section className="p-4 border-b border-slate-200 space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="displacement-slider"
              className="text-xs font-medium text-slate-700"
            >
              {region.displacementLabel}
            </label>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
              {params.displacement}
              {region.displacementUnit}
            </span>
          </div>
          <input
            id="displacement-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={params.displacement}
            onChange={(e) => onChangeDisplacement(Number(e.target.value))}
            className="ortho-slider w-full"
          />
          <div className="flex justify-between text-[11px] text-slate-400 mt-1">
            <span>Anatomic (0%)</span>
            <span>Displaced (100%)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="secondary-slider"
              className="text-xs font-medium text-slate-700"
            >
              {region.secondaryLabel}
            </label>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
              {params.secondary}
              {region.secondaryUnit}
            </span>
          </div>
          <input
            id="secondary-slider"
            type="range"
            min={region.secondaryMin}
            max={region.secondaryMax}
            step={region.secondaryStep}
            value={params.secondary}
            onChange={(e) => onChangeSecondary(Number(e.target.value))}
            className="ortho-slider w-full"
          />
          <div className="flex justify-between text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
            <span>
              {region.secondaryMin}
              {region.secondaryUnit}
            </span>
            <span>
              {region.secondaryMax}
              {region.secondaryUnit}
            </span>
          </div>
        </div>
      </section>

      {/* Section 3: Radiological Lines & Live Angles */}
      <section className="p-4 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Radiological Lines & Angles
          </h2>
          <button
            type="button"
            onClick={() => onToggleAllLines(!allShown)}
            className="text-xs font-medium text-sky-700 hover:text-sky-900 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 rounded px-1.5 py-0.5"
          >
            {allShown ? 'Hide All' : 'Show All'}
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {applicableMetrics.map((metric) => {
            const checked = Boolean(visibleLines[metric.lineKey]);
            const isExpanded = expandedMetricId === metric.id;
            const statusColor =
              metric.status === 'normal'
                ? 'text-emerald-700'
                : metric.status === 'disrupted'
                  ? 'text-rose-700'
                  : 'text-amber-700';
            const statusGlyph = metric.status === 'normal' ? '●' : '▲';

            return (
              <div key={metric.id} className="py-3 first:pt-1">
                <div className="flex items-start justify-between gap-2">
                  <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleLine(metric.lineKey)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-block w-2.5 h-0.5 rounded-full shrink-0"
                          style={{ backgroundColor: metric.color }}
                        />
                        <span className="text-xs font-semibold text-slate-900 leading-snug">
                          {metric.name}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                          {metric.valueLabel}
                        </span>
                        <span className={`text-xs font-medium ${statusColor}`}>
                          <span aria-hidden="true">{statusGlyph} </span>
                          {metric.statusText}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        Normal: {metric.normalRange}
                      </div>
                    </div>
                  </label>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={`Teaching note for ${metric.name}`}
                    onClick={() =>
                      setExpandedMetricId(isExpanded ? null : metric.id)
                    }
                    className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <p className="mt-2 ml-6 text-xs leading-relaxed text-slate-600 bg-slate-50 p-2.5 rounded-md border border-slate-100">
                    {metric.clinicalNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
