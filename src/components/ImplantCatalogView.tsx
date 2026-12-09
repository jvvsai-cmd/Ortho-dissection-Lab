import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Filter,
  Grid2x2,
  Layers,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { DISSECTION_REGION_ORDER } from '../dissection/anatomyData';
import type { DissectionRegionId } from '../dissection/types';
import {
  IMPLANT_FAMILY_LABELS,
  ORTHOPAEDIC_IMPLANT_CATALOG,
  getFixationWorkflowForImplant,
  getFractureById,
  getInstrumentSetMetaForImplant,
  isImplantBilateral,
} from '../bodybook';
import type { ImplantDefinition, ImplantFamily, ImplantFinish } from '../bodybook';
import { ImplantProductVisual, getFinishMeta } from './ImplantProductVisual';

interface ImplantCatalogViewProps {
  onMountInStudio: (regionId: DissectionRegionId, implantId: string, variantId?: string) => void;
}

const REGION_META: Record<DissectionRegionId, { name: string; shortName: string }> = {
  shoulder: { name: 'Shoulder & Clavicle', shortName: 'Shoulder' },
  elbow: { name: 'Elbow Complex', shortName: 'Elbow' },
  wrist: { name: 'Wrist & Forearm', shortName: 'Wrist' },
  hand: { name: 'Hand & Carpus', shortName: 'Hand' },
  hip: { name: 'Hip & Pelvis', shortName: 'Hip & Pelvis' },
  knee: { name: 'Knee & Distal Femur', shortName: 'Knee' },
  ankle: { name: 'Ankle & Distal Tibia', shortName: 'Ankle' },
  foot: { name: 'Foot & Hindfoot', shortName: 'Foot' },
  spine: { name: 'Spine (Cervical & TL)', shortName: 'Spine' },
};

const FAMILY_TABS: { id: ImplantFamily | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'locking_plate', label: 'Plates' },
  { id: 'im_nail', label: 'IM Nails' },
  { id: 'external_fixator', label: 'Ex-Fix' },
  { id: 'screw', label: 'Screws' },
  { id: 'k_wire', label: 'K-Wires' },
  { id: 'prosthesis', label: 'Arthroplasty' },
];

const FINISH_FILTERS: { id: ImplantFinish | 'all'; label: string; swatch: string }[] = [
  { id: 'all', label: 'All Finishes', swatch: '#94a3b8' },
  { id: 'titanium', label: 'Titanium', swatch: '#b8c4d0' },
  { id: 'anodized_gold', label: 'Gold', swatch: '#d4ab5a' },
  { id: 'anodized_blue', label: 'Blue', swatch: '#4d82b8' },
  { id: 'stainless', label: '316L SS', swatch: '#cbd5e1' },
];

type SortOption = 'region' | 'name' | 'length_asc';

function getLengthRangeLabel(def: ImplantDefinition): string {
  const lengths = def.sizeVariants.map((v) => v.lengthMm).sort((a, b) => a - b);
  if (lengths.length === 0) return '';
  if (lengths.length === 1 || lengths[0] === lengths[lengths.length - 1]) {
    return `${lengths[0]} mm`;
  }
  return `${lengths[0]}–${lengths[lengths.length - 1]} mm`;
}

export function ImplantCatalogView({ onMountInStudio }: ImplantCatalogViewProps) {
  const [selectedRegion, setSelectedRegion] = useState<DissectionRegionId | 'all'>('all');
  const [selectedFamily, setSelectedFamily] = useState<ImplantFamily | 'all'>('all');
  const [selectedFinish, setSelectedFinish] = useState<ImplantFinish | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('region');
  const [visualMode, setVisualMode] = useState<'render2d' | 'photo'>('render2d');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Implant Specification Modal state
  const [detailImplant, setDetailImplant] = useState<ImplantDefinition | null>(null);
  const [detailVariantId, setDetailVariantId] = useState<string>('');
  const [detailFinish, setDetailFinish] = useState<ImplantFinish>('titanium');
  const [detailGalleryMode, setDetailGalleryMode] = useState<'render2d' | 'photo'>('render2d');

  const openProductDetail = (def: ImplantDefinition) => {
    setDetailImplant(def);
    setDetailVariantId(def.defaultVariantId);
    setDetailFinish(def.defaultFinish);
    setDetailGalleryMode(visualMode);
  };

  const regionCounts = useMemo(() => {
    const map = new Map<DissectionRegionId, number>();
    for (const r of DISSECTION_REGION_ORDER) map.set(r, 0);
    for (const d of ORTHOPAEDIC_IMPLANT_CATALOG) {
      map.set(d.regionId, (map.get(d.regionId) ?? 0) + 1);
    }
    return map;
  }, []);

  const filteredImplants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ORTHOPAEDIC_IMPLANT_CATALOG.filter((def) => {
      if (selectedRegion !== 'all' && def.regionId !== selectedRegion) return false;
      if (selectedFamily !== 'all' && def.family !== selectedFamily) return false;
      if (selectedFinish !== 'all' && def.defaultFinish !== selectedFinish) return false;
      if (!q) return true;
      const tray = getInstrumentSetMetaForImplant(def);
      const haystack = [
        def.name,
        def.shortName,
        def.targetBoneId,
        def.regionId,
        REGION_META[def.regionId]?.name ?? '',
        IMPLANT_FAMILY_LABELS[def.family],
        tray.name,
        tray.trayCode,
        def.clinicalNote,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...list];
    if (sortBy === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'length_asc') {
      sorted.sort(
        (a, b) => (a.sizeVariants[0]?.lengthMm ?? 0) - (b.sizeVariants[0]?.lengthMm ?? 0),
      );
    } else {
      const orderIdx = new Map(DISSECTION_REGION_ORDER.map((r, i) => [r, i]));
      sorted.sort(
        (a, b) => (orderIdx.get(a.regionId) ?? 99) - (orderIdx.get(b.regionId) ?? 99),
      );
    }
    return sorted;
  }, [selectedRegion, selectedFamily, selectedFinish, searchQuery, sortBy]);

  const groupedByRegion = useMemo(() => {
    const groups: { regionId: DissectionRegionId; items: ImplantDefinition[] }[] = [];
    for (const regionId of DISSECTION_REGION_ORDER) {
      const items = filteredImplants.filter((d) => d.regionId === regionId);
      if (items.length > 0) {
        groups.push({ regionId, items });
      }
    }
    return groups;
  }, [filteredImplants]);

  const hasActiveFilters =
    selectedRegion !== 'all' ||
    selectedFamily !== 'all' ||
    selectedFinish !== 'all' ||
    searchQuery.trim().length > 0;

  const clearAllFilters = () => {
    setSelectedRegion('all');
    setSelectedFamily('all');
    setSelectedFinish('all');
    setSearchQuery('');
  };

  const renderImplantCard = (def: ImplantDefinition) => {
    const tray = getInstrumentSetMetaForImplant(def);
    const finishMeta = getFinishMeta(def.defaultFinish);
    const lengthLabel = getLengthRangeLabel(def);
    const bilateral = isImplantBilateral(def);

    return (
      <article
        key={def.id}
        data-testid={`catalog-card-${def.id}`}
        className="group bg-white border border-slate-200 rounded-md overflow-hidden flex flex-col transition-colors hover:border-slate-300"
      >
        {/* Compact Landscape 2D Technical Hardware Stage */}
        <button
          type="button"
          onClick={() => openProductDetail(def)}
          className="relative aspect-[2.1/1] w-full bg-[#fafbfc] border-b border-slate-100 overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-sky-600"
        >
          <ImplantProductVisual def={def} mode={visualMode} />
          <span
            title={finishMeta.label}
            className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full border border-slate-300"
            style={{ backgroundColor: finishMeta.mid }}
          />
        </button>

        {/* Tight Clinical Spec Footer */}
        <div className="p-2.5 flex-1 flex flex-col gap-1.5">
          <div className="text-[10.5px] text-slate-500 flex items-center justify-between gap-1.5">
            <span className="truncate">
              {def.targetBoneId} · <span className="font-mono">{tray.trayCode}</span>
            </span>
            <span className="font-mono tabular-nums text-slate-700 font-medium shrink-0">
              {lengthLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openProductDetail(def)}
            className="text-left text-xs font-semibold text-slate-900 leading-snug line-clamp-2 hover:text-sky-700 transition-colors"
          >
            {def.name}
          </button>

          <div className="mt-auto pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1.5">
            <span className="text-[10.5px] font-mono tabular-nums text-slate-500 truncate">
              <span className="hidden sm:inline">
                {def.sizeVariants.length} {def.sizeVariants.length === 1 ? 'size' : 'sizes'} · {bilateral ? 'L/R' : 'Univ'}
              </span>
              <span className="sm:hidden">{bilateral ? 'L/R' : 'Univ'}</span>
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid={`catalog-inspect-${def.id}`}
                onClick={() => openProductDetail(def)}
                className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 transition-colors whitespace-nowrap"
              >
                Specs
              </button>
              <button
                type="button"
                data-testid={`catalog-mount-${def.id}`}
                onClick={() => onMountInStudio(def.regionId, def.id, def.defaultVariantId)}
                className="px-2 py-1 rounded bg-slate-900 hover:bg-sky-700 text-[11px] font-semibold text-white transition-colors inline-flex items-center gap-0.5 whitespace-nowrap"
              >
                3D
                <ArrowRight className="w-3 h-3 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const renderSidebarFilters = () => (
    <div className="space-y-4">
      <div>
        <div className="text-[11px] font-semibold text-slate-500 mb-1.5 px-1">
          Skeletal Region
        </div>
        <div className="space-y-0.5">
          <button
            type="button"
            data-testid="catalog-region-all"
            onClick={() => setSelectedRegion('all')}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-xs transition-colors ${
              selectedRegion === 'all'
                ? 'bg-slate-900 text-white font-semibold'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>All Regions</span>
            <span className="font-mono tabular-nums text-[11px] opacity-80">
              {ORTHOPAEDIC_IMPLANT_CATALOG.length}
            </span>
          </button>
          {DISSECTION_REGION_ORDER.map((r) => {
            const count = regionCounts.get(r) ?? 0;
            const active = selectedRegion === r;
            return (
              <button
                key={r}
                type="button"
                data-testid={`catalog-region-${r}`}
                onClick={() => setSelectedRegion(r)}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-xs transition-colors ${
                  active
                    ? 'bg-sky-700 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{REGION_META[r].name}</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80 shrink-0 ml-1.5">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-200">
        <div className="text-[11px] font-semibold text-slate-500 mb-1.5 px-1">
          Material Finish
        </div>
        <div className="space-y-0.5">
          {FINISH_FILTERS.map((fin) => {
            const active = selectedFinish === fin.id;
            return (
              <button
                key={fin.id}
                type="button"
                onClick={() => setSelectedFinish(fin.id)}
                className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs transition-colors ${
                  active
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                  style={{ backgroundColor: fin.swatch }}
                />
                <span className="truncate">{fin.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <main
      data-testid="implant-catalog-view"
      className="flex-1 bg-slate-50 text-slate-900"
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-4 space-y-4">
        {/* Compact Clinical Reference Toolbar (No oversized storefront hero) */}
        <section className="flex flex-col gap-3 pb-3 border-b border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                Orthopaedic Implants
              </h1>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {filteredImplants.length} / {ORTHOPAEDIC_IMPLANT_CATALOG.length} systems
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-44 sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  data-testid="catalog-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search implant or bone..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600"
                />
              </div>

              <div
                role="group"
                aria-label="Implant image view"
                className="inline-flex items-center p-0.5 bg-slate-200/75 rounded-md"
              >
                <button
                  type="button"
                  data-testid="catalog-mode-render2d"
                  onClick={() => setVisualMode('render2d')}
                  className={`px-2 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                    visualMode === 'render2d'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Grid2x2 className="w-3 h-3" />
                  2D Spec
                </button>
                <button
                  type="button"
                  data-testid="catalog-mode-photo"
                  onClick={() => setVisualMode('photo')}
                  className={`px-2 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                    visualMode === 'photo'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-3 h-3" />
                  Photo
                </button>
              </div>

              <select
                aria-label="Sort implants"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-sky-600"
              >
                <option value="region">By Region</option>
                <option value="name">A–Z</option>
                <option value="length_asc">Length</option>
              </select>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700"
              >
                <Filter className="w-3.5 h-3.5" />
                Regions
              </button>
            </div>
          </div>

          {/* Compact Hardware Category Segmented Bar */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/65 rounded-md">
              {FAMILY_TABS.map((tab) => {
                const active = selectedFamily === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`catalog-family-${tab.id}`}
                    onClick={() => setSelectedFamily(tab.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs text-sky-700 hover:text-sky-900 font-medium whitespace-nowrap shrink-0"
              >
                Reset filters
              </button>
            )}
          </div>
        </section>

        {/* Mobile Collapsible Region Drawer */}
        {mobileFiltersOpen && (
          <div className="lg:hidden bg-white border border-slate-200 rounded-md p-3">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
              <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filter by Region &amp; Finish
              </span>
              <button
                type="button"
                aria-label="Close region filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarFilters()}
          </div>
        )}

        {/* Slim Region Sidebar + Compact 4-Column Clinical Grid */}
        <div className="flex items-start gap-5">
          <aside className="hidden lg:block w-48 shrink-0 sticky top-18 bg-white border border-slate-200 rounded-md p-2.5">
            {renderSidebarFilters()}
          </aside>

          <div className="flex-1 min-w-0">
            {filteredImplants.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-md p-10 text-center space-y-2.5">
                <p className="text-sm font-semibold text-slate-900">
                  No implants match the current filter
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Show All Implants
                </button>
              </div>
            ) : sortBy === 'region' ? (
              <div className="space-y-6">
                {groupedByRegion.map(({ regionId, items }) => (
                  <section
                    key={regionId}
                    data-testid={`catalog-section-${regionId}`}
                    className="space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-slate-200">
                      <h2 className="font-display text-sm font-bold text-slate-900">
                        {REGION_META[regionId].name}
                      </h2>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">
                        {items.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                      {items.map(renderImplantCard)}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {filteredImplants.map(renderImplantCard)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Implant Specification & Direct 3D Mount Modal */}
      {detailImplant && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={detailImplant.name}
          data-testid="implant-detail-modal"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setDetailImplant(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-3xl w-full max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 sticky top-0 bg-white z-10">
              <div className="text-xs text-slate-500 truncate">
                <span>{REGION_META[detailImplant.regionId].name}</span>
                <span className="mx-1.5 text-slate-300">/</span>
                <span>{IMPLANT_FAMILY_LABELS[detailImplant.family]}</span>
                <span className="mx-1.5 text-slate-300">/</span>
                <span className="font-mono text-slate-700">{detailImplant.targetBoneId}</span>
              </div>
              <button
                type="button"
                aria-label="Close specifications"
                onClick={() => setDetailImplant(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const tray = getInstrumentSetMetaForImplant(detailImplant);
              const workflow = getFixationWorkflowForImplant(detailImplant);
              const selectedVar =
                detailImplant.sizeVariants.find((v) => v.id === detailVariantId) ??
                detailImplant.sizeVariants[0];
              const recFractures = (detailImplant.recommendedFractureIds ?? [])
                .map((fid) => getFractureById(fid))
                .filter((f): f is NonNullable<typeof f> => Boolean(f));

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 sm:p-5">
                  {/* Left: Compact Visual Stage + View Switch + Finish */}
                  <div className="space-y-3">
                    <div className="aspect-[16/10] w-full bg-[#fafbfc] border border-slate-200 rounded-md overflow-hidden">
                      <ImplantProductVisual
                        def={detailImplant}
                        mode={detailGalleryMode}
                        finishOverride={detailFinish}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailGalleryMode('render2d')}
                        className={`py-1.5 px-2.5 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                          detailGalleryMode === 'render2d'
                            ? 'border-sky-600 bg-sky-50 text-sky-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        2D Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailGalleryMode('photo')}
                        className={`py-1.5 px-2.5 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                          detailGalleryMode === 'photo'
                            ? 'border-sky-600 bg-sky-50 text-sky-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Hardware Photo
                      </button>
                    </div>

                    <div className="pt-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-600">
                        Finish: <span className="text-slate-900">{getFinishMeta(detailFinish).label}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {(['titanium', 'anodized_gold', 'anodized_blue', 'stainless'] as ImplantFinish[]).map(
                          (fin) => {
                            const fm = getFinishMeta(fin);
                            const active = detailFinish === fin;
                            return (
                              <button
                                key={fin}
                                type="button"
                                onClick={() => setDetailFinish(fin)}
                                title={fm.label}
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform ${
                                  active ? 'border-sky-600 scale-110' : 'border-slate-300'
                                }`}
                                style={{ backgroundColor: fm.mid }}
                              >
                                {active && <Check className="w-3 h-3 text-white drop-shadow-xs" />}
                              </button>
                            );
                          },
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Technical Specifications & Fixation Pathway */}
                  <div className="space-y-3.5">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 leading-tight">
                        {detailImplant.name}
                      </h2>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        {detailImplant.clinicalNote}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-700">Size / Configuration</div>
                      <div className="flex flex-wrap gap-1.5">
                        {detailImplant.sizeVariants.map((v) => {
                          const active = v.id === selectedVar.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setDetailVariantId(v.id)}
                              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                                active
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                              }`}
                            >
                              {v.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 py-2.5 border-y border-slate-200 text-xs">
                      <div>
                        <dt className="text-[11px] text-slate-500">Target Bone</dt>
                        <dd className="font-semibold text-slate-900">{detailImplant.targetBoneId}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">Dimensions (L×W×T)</dt>
                        <dd className="font-mono tabular-nums font-semibold text-slate-900">
                          {selectedVar.lengthMm}×{selectedVar.widthMm}×{selectedVar.thicknessMm} mm
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">Instrument Set</dt>
                        <dd className="font-semibold text-slate-900 truncate" title={tray.name}>
                          {tray.trayCode} · {tray.name}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">Laterality</dt>
                        <dd className="font-semibold text-slate-900">
                          {isImplantBilateral(detailImplant) ? 'Bilateral (L / R)' : 'Universal'}
                        </dd>
                      </div>
                    </dl>

                    {recFractures.length > 0 && (
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-semibold text-slate-700">Indicated Fractures</div>
                        <div className="text-xs text-slate-600">
                          {recFractures.map((f) => `${f.shortName} (${f.aoCode})`).join(' · ')}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-slate-700">{workflow.pathwayName}</div>
                      <ol className="text-[11.5px] text-slate-600 space-y-0.5">
                        {workflow.steps.map((st) => (
                          <li key={st.id} className="truncate">
                            <span className="font-mono font-semibold text-slate-800 mr-1">
                              {st.stepNumber}.
                            </span>
                            {st.shortTitle}
                          </li>
                        ))}
                      </ol>
                    </div>

                    <button
                      type="button"
                      data-testid="modal-mount-in-studio-btn"
                      onClick={() => {
                        const target = detailImplant;
                        setDetailImplant(null);
                        onMountInStudio(target.regionId, target.id, selectedVar.id);
                      }}
                      className="w-full py-2 px-4 rounded-md bg-slate-900 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      Mount in 3D Fracture Studio
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </main>
  );
}
