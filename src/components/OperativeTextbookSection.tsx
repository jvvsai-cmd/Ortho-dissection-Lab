import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Crosshair,
  Eye,
  Layers,
  Scissors,
  ShieldAlert,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import {
  DISSECTION_REGIONS,
  DISSECTION_REGION_ORDER,
} from '../dissection/anatomyData';
import type { DissectionRegionId } from '../dissection/types';
import {
  SURGICAL_APPROACH_PLANS,
  getOperativeReference,
  getSurgicalPlansForRegion,
} from '../bodybook';
import type { SurgicalApproachPlan } from '../bodybook';

interface OperativeTextbookSectionProps {
  activeRegionId: DissectionRegionId;
  activePlan: SurgicalApproachPlan | null;
  stageIndex: number;
  selectedProcedureId: string | null;
  onSelectApproach: (approachId: string, startStage?: number) => void;
  onSelectStageIn3D: (stageIdx: number) => void;
  onSelectProcedure: (procedureId: string | null) => void;
  onScrollTo3D: () => void;
}

export function OperativeTextbookSection({
  activeRegionId,
  activePlan,
  stageIndex,
  selectedProcedureId,
  onSelectApproach,
  onSelectStageIn3D,
  onSelectProcedure,
  onScrollTo3D,
}: OperativeTextbookSectionProps) {
  const regionPlans = useMemo(
    () => getSurgicalPlansForRegion(activeRegionId),
    [activeRegionId],
  );

  // Always show a valid textbook chapter (active approach or first approach of active region)
  const displayPlan = useMemo<SurgicalApproachPlan | null>(() => {
    if (activePlan) return activePlan;
    return regionPlans[0] ?? SURGICAL_APPROACH_PLANS[0] ?? null;
  }, [activePlan, regionPlans]);

  const reference = useMemo(
    () => getOperativeReference(displayPlan?.approachId),
    [displayPlan?.approachId],
  );

  const [expandedDirRegion, setExpandedDirRegion] =
    useState<DissectionRegionId>(activeRegionId);

  useEffect(() => {
    setExpandedDirRegion(activeRegionId);
  }, [activeRegionId]);

  const activeProcedure = useMemo(() => {
    if (!reference || reference.procedures.length === 0) return null;
    if (selectedProcedureId) {
      const found = reference.procedures.find(
        (p) => p.procedureId === selectedProcedureId,
      );
      if (found) return found;
    }
    return reference.procedures[0];
  }, [reference, selectedProcedureId]);

  const plansByRegion = useMemo(() => {
    const map = new Map<DissectionRegionId, SurgicalApproachPlan[]>();
    for (const rid of DISSECTION_REGION_ORDER) {
      map.set(rid, getSurgicalPlansForRegion(rid));
    }
    return map;
  }, []);

  if (!displayPlan || !reference) return null;

  const activeRegionMeta = DISSECTION_REGIONS[displayPlan.regionId];

  return (
    <section
      id="operative-textbook-section"
      data-testid="operative-textbook-section"
      aria-label="Orthopaedic Operative Manual and Implant Placement Textbook"
      className="w-full scroll-mt-14 bg-slate-50 border-t border-slate-200 text-slate-900"
    >
      {/* Editorial Monograph Header & Region Approach Switcher */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-1.5 max-w-4xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold uppercase tracking-wider text-sky-700">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Orthopaedic Surgical Reference &amp; Implant Manual
                </span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-600">{activeRegionMeta.name}</span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-500 font-mono">
                  {SURGICAL_APPROACH_PLANS.length} Approaches · 9 Regions
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                {displayPlan.name}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {displayPlan.corridorSummary}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onScrollTo3D}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                Return to 3D Dissection
              </button>
            </div>
          </div>

          {/* All Approaches in Active Region Switcher */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1.5">
              {activeRegionMeta.shortName} Approaches ({regionPlans.length}):
            </span>
            {regionPlans.map((plan) => {
              const isCurrent = plan.approachId === displayPlan.approachId;
              return (
                <button
                  key={plan.approachId}
                  type="button"
                  onClick={() => {
                    onSelectApproach(plan.approachId, 0);
                    onSelectProcedure(null);
                  }}
                  aria-pressed={isCurrent}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  {plan.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Centered Two-Column Textbook Body */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* MAIN TEXTBOOK NARRATIVE COLUMN (8/12) */}
          <div className="xl:col-span-8 space-y-8 min-w-0">
            {/* CHAPTER 1: INDICATIONS, POSITIONING & SURGICAL ANATOMY */}
            <article className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  1. Surgical Indications, Positioning &amp; Anatomical Exposure
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  Hoppenfeld / AO Reference
                </span>
              </div>

              <div className="p-6 space-y-6">
                {/* Clinical Indications */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Primary Operative Indications
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {reference.indications.map((ind) => (
                      <li
                        key={ind}
                        className="flex items-start gap-2 text-sm text-slate-800 leading-snug"
                      >
                        <CheckCircle2
                          className="w-4 h-4 text-sky-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{ind}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Operating Room Positioning & Setup Grid */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                    Operating Room Setup, Positioning &amp; Imaging
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Patient Position
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                        {reference.positioning.patientPosition}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Table &amp; C-Arm Fluoroscopy
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                        {reference.positioning.tableAndImaging}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Tourniquet &amp; Hemostasis
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                        {reference.positioning.tourniquet}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Prep, Draping &amp; Staging
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                        {reference.positioning.drapingNote}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Landmarks, Incision & Dissection Planes */}
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Surface Palpation Landmarks
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {reference.landmarksAndIncision.landmarks.map((lm) => (
                        <span
                          key={lm}
                          className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800"
                        >
                          {lm}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-sm leading-relaxed">
                    <div>
                      <span className="font-semibold text-slate-900">
                        Skin Incision Geometry:{' '}
                      </span>
                      <span className="text-slate-700">
                        {reference.landmarksAndIncision.incisionGeometry}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">
                        Superficial Dissection:{' '}
                      </span>
                      <span className="text-slate-700">
                        {reference.landmarksAndIncision.superficialDissection}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">
                        Deep Surgical Dissection:{' '}
                      </span>
                      <span className="text-slate-700">
                        {reference.landmarksAndIncision.deepDissection}
                      </span>
                    </div>
                  </div>

                  {/* Internervous Plane Box */}
                  <div className="p-4 rounded-lg border border-sky-200 bg-sky-50/60 space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-sky-900">
                      Internervous Planes &amp; Attending Surgeon Pearl
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                      <div>
                        <span className="font-semibold text-slate-900">
                          Superficial Plane:{' '}
                        </span>
                        <span className="text-slate-700">
                          {reference.internervousAnatomy.superficialPlane}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900">
                          Deep Plane:{' '}
                        </span>
                        <span className="text-slate-700">
                          {reference.internervousAnatomy.deepPlane}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-sky-950 pt-1.5 border-t border-sky-200/80 leading-relaxed">
                      <strong className="font-semibold">Clinical Pearl: </strong>
                      {reference.internervousAnatomy.anatomicalPearl}
                    </p>
                  </div>
                </div>
              </div>
            </article>

            {/* CHAPTER 2: SYNCHRONIZED 3D SURGICAL DISSECTION SEQUENCE */}
            <article className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  2. Step-by-Step Surgical Exposure Sequence ({displayPlan.stages.length} Layers)
                </h3>
                <span className="text-xs text-slate-500">
                  Synced with 3D Dissection Viewer above
                </span>
              </div>

              <ol className="divide-y divide-slate-200">
                {displayPlan.stages.map((st, idx) => {
                  const isActiveStage =
                    activePlan?.approachId === displayPlan.approachId &&
                    idx === stageIndex;
                  return (
                    <li
                      key={st.stageNumber}
                      className={`p-5 transition-colors ${
                        isActiveStage ? 'bg-sky-50/50' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-md text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                              isActiveStage
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-900 text-white'
                            }`}
                          >
                            {st.stageNumber}
                          </span>
                          <div className="space-y-1.5 min-w-0">
                            <h4 className="text-base font-semibold text-slate-950">
                              {st.title}
                            </h4>
                            <p className="text-sm font-medium text-sky-900">
                              {st.operativeAction}
                            </p>
                            <p className="text-sm text-slate-700 leading-relaxed">
                              {st.surgeonNote}
                            </p>
                            {(st.retracted.length > 0 || st.peeledIds.length > 0) && (
                              <div className="pt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                                {st.retracted.length > 0 && (
                                  <span>
                                    <strong className="text-slate-800">Retracted:</strong>{' '}
                                    {st.retracted.map((r) => r.id).join(', ')}
                                  </span>
                                )}
                                {st.peeledIds.length > 0 && (
                                  <span>
                                    <strong className="text-slate-800">
                                      Exposed / Incised ({st.peeledIds.length}):
                                    </strong>{' '}
                                    {st.peeledIds.slice(0, 5).join(', ')}
                                    {st.peeledIds.length > 5
                                      ? ` +${st.peeledIds.length - 5} more`
                                      : ''}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (activePlan?.approachId !== displayPlan.approachId) {
                              onSelectApproach(displayPlan.approachId, idx);
                            } else {
                              onSelectStageIn3D(idx);
                            }
                            onScrollTo3D();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-sky-600 hover:text-white hover:border-sky-600 transition-colors shrink-0 self-start"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          View Stage {st.stageNumber} in 3D
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </article>

            {/* CHAPTER 3: ORTHOPAEDIC SURGICAL PROCEDURES & IMPLANT PLACEMENT STEPS */}
            {activeProcedure && (
              <article
                id="operative-procedures-section"
                data-testid="operative-procedures-section"
                className="scroll-mt-16 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-sky-400" aria-hidden="true" />
                    3. Surgical Procedures &amp; Step-by-Step Implant Placement Protocol
                  </h3>
                  <span className="text-xs font-mono text-slate-300">
                    {reference.procedures.length}{' '}
                    {reference.procedures.length === 1 ? 'Procedure' : 'Procedures'} via{' '}
                    {displayPlan.name}
                  </span>
                </div>

                {/* Procedure Selector Tabs (when multiple procedures exist for this approach) */}
                {reference.procedures.length > 1 && (
                  <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-2">
                    {reference.procedures.map((proc) => {
                      const active = proc.procedureId === activeProcedure.procedureId;
                      return (
                        <button
                          key={proc.procedureId}
                          type="button"
                          onClick={() => onSelectProcedure(proc.procedureId)}
                          aria-pressed={active}
                          className={`px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {proc.title}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="p-6 space-y-6">
                  {/* Procedure Title & Classification Target */}
                  <div className="space-y-1.5 pb-4 border-b border-slate-200">
                    <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                      {activeProcedure.category}
                    </div>
                    <h4 className="text-xl font-bold text-slate-950">
                      {activeProcedure.title}
                    </h4>
                    <p className="text-sm text-slate-600">
                      <strong className="text-slate-800">Target Pathology / Classification: </strong>
                      {activeProcedure.classificationTarget}
                    </p>
                  </div>

                  {/* Implant Inventory & Reduction Strategy */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Implant &amp; Instrumentation Inventory
                      </h5>
                      <ul className="space-y-1.5">
                        {activeProcedure.implantInventory.map((item) => (
                          <li
                            key={item}
                            className="text-xs sm:text-sm text-slate-800 flex items-start gap-2 leading-snug"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0 mt-1.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Reduction &amp; Preparation Strategy
                      </h5>
                      <ol className="space-y-1.5">
                        {activeProcedure.reductionStrategy.map((strat, i) => (
                          <li
                            key={strat}
                            className="text-xs sm:text-sm text-slate-800 flex items-start gap-2 leading-snug"
                          >
                            <span className="font-mono text-xs font-bold text-sky-700 shrink-0">
                              {i + 1}.
                            </span>
                            <span>{strat}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* NUMBERED IMPLANT PLACEMENT STEPS WITH FLUOROSCOPY CHECKS */}
                  <div className="space-y-3">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Crosshair className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                      Step-by-Step Implant Placement &amp; Intraoperative Verification
                    </h5>

                    <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-200">
                      {activeProcedure.implantPlacementSteps.map((step) => (
                        <div
                          key={step.step}
                          className="p-4 bg-white grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
                        >
                          <div className="lg:col-span-8 flex items-start gap-3">
                            <span className="w-7 h-7 rounded-md bg-sky-600 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                              {step.step}
                            </span>
                            <div className="space-y-1 min-w-0">
                              <div className="text-sm font-bold text-slate-950">
                                {step.phase}
                              </div>
                              <p className="text-sm text-slate-700 leading-relaxed">
                                {step.action}
                              </p>
                            </div>
                          </div>

                          <div className="lg:col-span-4 p-3 rounded-md bg-slate-50 border border-slate-200 space-y-1">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
                              Fluoroscopy / Landmark Check
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {step.fluoroscopyCheck}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bailouts, Pitfalls & Post-Op Protocol */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/70 space-y-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                        Intraoperative Pitfalls &amp; Bailouts
                      </h5>
                      <ul className="space-y-1.5">
                        {activeProcedure.bailoutsAndPitfalls.map((pit) => (
                          <li
                            key={pit}
                            className="text-xs sm:text-sm text-amber-950 leading-relaxed"
                          >
                            • {pit}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <Stethoscope className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                        Post-Operative Rehabilitation Protocol
                      </h5>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {activeProcedure.postOpProtocol}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            )}
          </div>

          {/* RIGHT STICKY REFERENCE SIDEBAR (4/12) */}
          <aside className="xl:col-span-4 space-y-6 xl:sticky xl:top-20 min-w-0">
            {/* STRUCTURES AT RISK & SAFE ZONES */}
            <div className="bg-white rounded-xl border border-amber-300 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-amber-200 bg-amber-50 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-950">
                  Neurovascular Danger Zones &amp; Safe Limits
                </h3>
              </div>
              <div className="divide-y divide-amber-100">
                {reference.dangersAndSafeZones.map((dz) => (
                  <div key={dz.structure} className="p-4 space-y-1.5">
                    <div className="text-sm font-bold text-slate-950">
                      {dz.structure}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <strong className="text-slate-900">Course: </strong>
                      {dz.location}
                    </p>
                    <p className="text-xs text-amber-950 leading-relaxed">
                      <strong className="font-semibold">Protection: </strong>
                      {dz.protection}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* RADIOGRAPHIC TARGET BENCHMARKS */}
            {activeProcedure && activeProcedure.radiographicTargets.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Radiographic Target Benchmarks
                  </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {activeProcedure.radiographicTargets.map((rt) => (
                    <div
                      key={rt.metric}
                      className="px-5 py-3 flex flex-col gap-0.5"
                    >
                      <span className="text-xs font-semibold text-slate-600">
                        {rt.metric}
                      </span>
                      <span className="text-sm font-mono font-semibold text-sky-900 tabular-nums">
                        {rt.target}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* EXTENSILE EXPOSURE & CLOSURE PROTOCOL */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Extensile Exposure &amp; Closure Protocol
                </h3>
              </div>
              <div className="p-5 space-y-3.5 text-xs sm:text-sm leading-relaxed">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Proximal Extension
                  </div>
                  <p className="text-slate-800 mt-0.5">
                    {reference.extensileExposure.proximal}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-slate-100">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Distal Extension
                  </div>
                  <p className="text-slate-800 mt-0.5">
                    {reference.extensileExposure.distal}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-slate-100">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Layered Wound Closure
                  </div>
                  <p className="text-slate-800 mt-0.5">
                    {reference.closureProtocol}
                  </p>
                </div>
              </div>
            </div>

            {/* COMPLETE 9-REGION ORTHOPAEDIC APPROACH DIRECTORY (ALL 45 APPROACHES) */}
            <div
              data-testid="textbook-approach-directory"
              className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  Complete Approach Index ({SURGICAL_APPROACH_PLANS.length})
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  9 Regions
                </span>
              </div>

              <div className="divide-y divide-slate-200">
                {DISSECTION_REGION_ORDER.map((rid) => {
                  const region = DISSECTION_REGIONS[rid];
                  const plans = plansByRegion.get(rid) ?? [];
                  const expanded = expandedDirRegion === rid;
                  return (
                    <div key={rid}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDirRegion((prev) => (prev === rid ? activeRegionId : rid))
                        }
                        aria-expanded={expanded}
                        className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
                      >
                        <span className="text-xs font-semibold text-slate-900">
                          {region.name}
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                          {plans.length}
                          {expanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>

                      {expanded && (
                        <div className="px-3 pb-2.5 space-y-1 bg-slate-50/60">
                          {plans.map((p) => {
                            const selected = p.approachId === displayPlan.approachId;
                            return (
                              <button
                                key={p.approachId}
                                type="button"
                                onClick={() => {
                                  onSelectApproach(p.approachId, 0);
                                  onSelectProcedure(null);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                                  selected
                                    ? 'bg-sky-600 text-white font-semibold'
                                    : 'text-slate-700 hover:bg-white hover:text-slate-950'
                                }`}
                              >
                                {p.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
