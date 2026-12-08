import { ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_ORDER, RADIOLOGICAL_REFERENCE_TABLE } from '../orthopedics/regions';
import type { RegionCategory, RegionId, ViewProjection } from '../orthopedics/types';

interface ReferenceViewProps {
  onOpenExample: (regionId: RegionId, presetId: string, view: ViewProjection) => void;
}

export function ReferenceView({ onOpenExample }: ReferenceViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RegionCategory>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RADIOLOGICAL_REFERENCE_TABLE.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.regionName.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.normalValue.toLowerCase().includes(q) ||
        entry.pathologyMeaning.toLowerCase().includes(q)
      );
    });
  }, [query, categoryFilter]);

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            Orthopedic Radiological Lines & Angles
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            Quick chairside reference of normal radiographic alignment parameters and fracture disruption signs. Select any row to load its interactive model.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="ref-search" className="sr-only">
            Search lines, angles, or fracture signs
          </label>
          <input
            id="ref-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Shenton, Böhler, Cobb, ADI..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
          />
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            categoryFilter === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
          }`}
        >
          All Regions ({RADIOLOGICAL_REFERENCE_TABLE.length})
        </button>
        {CATEGORY_ORDER.map((category) => {
          const count = RADIOLOGICAL_REFERENCE_TABLE.filter(
            (item) => item.category === category
          ).length;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === category
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {category} ({count})
            </button>
          );
        })}
      </div>

      {/* Reference Table */}
      <div className="mt-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No radiological parameters match "{query}".
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryFilter('all');
              }}
              className="mt-3 text-xs font-semibold text-sky-700 hover:text-sky-900"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Line / Angle</th>
                  <th className="py-3 px-4">Region · View</th>
                  <th className="py-3 px-4">Normal Range</th>
                  <th className="py-3 px-4">Pathology & Clinical Significance</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {entry.name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      <span>{entry.regionName}</span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-300">
                        ·
                      </span>
                      <span>{entry.projection}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-medium tabular-nums text-emerald-800 whitespace-nowrap">
                      {entry.normalValue}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 leading-relaxed max-w-md">
                      {entry.pathologyMeaning}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenExample(
                            entry.regionId,
                            entry.recommendedPresetId,
                            entry.recommendedView
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 focus-visible:outline-2 focus-visible:outline-sky-600 rounded px-2 py-1"
                      >
                        Inspect Model
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
