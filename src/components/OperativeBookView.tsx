import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  DISSECTION_REGIONS,
  DISSECTION_REGION_ORDER,
} from '../dissection/anatomyData';
import type { DissectionRegionId } from '../dissection/types';
import {
  getSurgicalPlanById,
  getSurgicalPlansForRegion,
  searchOperativeCatalog,
} from '../bodybook';
import { OperativeTextbookSection } from './OperativeTextbookSection';

interface OperativeBookViewProps {
  initialRegionId: DissectionRegionId;
  initialApproachId: string | null;
  onOpenIn3DDissection: (
    regionId: DissectionRegionId,
    approachId: string,
    stageIndex?: number,
  ) => void;
}

export function OperativeBookView({
  initialRegionId,
  initialApproachId,
  onOpenIn3DDissection,
}: OperativeBookViewProps) {
  const [regionId, setRegionId] = useState<DissectionRegionId>(initialRegionId);
  const [approachId, setApproachId] = useState<string | null>(() => {
    if (initialApproachId && getSurgicalPlanById(initialApproachId)) {
      return initialApproachId;
    }
    return getSurgicalPlansForRegion(initialRegionId)[0]?.approachId ?? null;
  });
  const [selectedProcedureId, setSelectedProcedureId] = useState<string | null>(null);
  const [query, setQuery] = useState<string>('');

  const activePlan = useMemo(
    () =>
      getSurgicalPlanById(approachId) ??
      getSurgicalPlansForRegion(regionId)[0] ??
      null,
    [approachId, regionId],
  );

  const searchHits = useMemo(
    () => (query.trim().length >= 2 ? searchOperativeCatalog(query, 8) : []),
    [query],
  );

  const handleSelectRegion = (rid: DissectionRegionId) => {
    setRegionId(rid);
    const first = getSurgicalPlansForRegion(rid)[0];
    setApproachId(first?.approachId ?? null);
    setSelectedProcedureId(null);
  };

  const handleSelectApproach = (nextApproachId: string) => {
    const plan = getSurgicalPlanById(nextApproachId);
    if (!plan) return;
    setRegionId(plan.regionId);
    setApproachId(plan.approachId);
    setSelectedProcedureId(null);
  };

  return (
    <main
      data-testid="operative-book-page"
      className="flex-1 bg-slate-50 flex flex-col min-h-0"
    >
      {/* Top 9-Region Filter + Procedure/Implant Search Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {DISSECTION_REGION_ORDER.map((rid) => {
              const meta = DISSECTION_REGIONS[rid];
              const active = rid === regionId;
              return (
                <button
                  key={rid}
                  type="button"
                  onClick={() => handleSelectRegion(rid)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {meta.shortName}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80 shrink-0">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search approaches, PHILOS, ACDF, TKA, Stoppa..."
              aria-label="Search surgical approaches, procedures, and implants"
              className="w-full pl-9 pr-8 py-1.5 text-xs rounded-md border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {query.trim().length >= 2 && (
              <div className="absolute right-0 top-full mt-1 w-full rounded-md border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 z-30 max-h-72 overflow-y-auto">
                {searchHits.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500">
                    No matching approaches or procedures.
                  </p>
                ) : (
                  searchHits.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => {
                        handleSelectApproach(hit.approachId);
                        if (hit.procedureId) {
                          setSelectedProcedureId(hit.procedureId);
                          setTimeout(() => {
                            document
                              .getElementById('operative-procedures-section')
                              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }, 80);
                        }
                        setQuery('');
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-sky-50 transition-colors"
                    >
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {hit.title}
                      </div>
                      <div className="text-[11px] text-sky-700 truncate">
                        {hit.subtitle}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Editorial Surgical Procedures & Implant Placement Reference */}
      <OperativeTextbookSection
        activeRegionId={regionId}
        activePlan={activePlan}
        stageIndex={0}
        selectedProcedureId={selectedProcedureId}
        onSelectApproach={(nextId) => handleSelectApproach(nextId)}
        onSelectStageIn3D={(stageIdx) => {
          if (activePlan) {
            onOpenIn3DDissection(activePlan.regionId, activePlan.approachId, stageIdx);
          }
        }}
        onSelectProcedure={setSelectedProcedureId}
        onScrollTo3D={() => {
          if (activePlan) {
            onOpenIn3DDissection(activePlan.regionId, activePlan.approachId, 0);
          }
        }}
      />
    </main>
  );
}
