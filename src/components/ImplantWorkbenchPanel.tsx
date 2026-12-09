import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Layers,
  Lock,
  Magnet,
  Move3d,
  Pause,
  Play,
  Plus,
  Rotate3d,
  RotateCcw,
  Ruler,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  ORTHOPAEDIC_IMPLANT_CATALOG,
  SCREW_KIND_META,
  SURGICAL_PROCEDURES,
  getActiveHolesForVariant,
  getFixationWorkflowForImplant,
  getImplantDefinitionById,
  getInstrumentSetMetaForImplant,
  getLandmarkPresetsForImplant,
  getRecommendedImplantsForFracture,
  isImplantBilateral,
} from '../bodybook';
import type { DissectionRegionId } from '../dissection/types';
import type {
  ActiveHoleInstrumentState,
  AnatomicalSide,
  ConstructSafetySummary,
  HoleInstrumentTool,
  ImplantFinish,
  ImplantLandmarkPreset,
  ImplantTransformDelta,
  PlacedImplantInstance,
  ProcedureCameraPreset,
  SavedImplantConstruct,
  ScrewKind,
  ScrewSafetyReport,
  SurgicalProcedureDefinition,
} from '../bodybook';

const ANKLE_PLATE_HARDWARE_CATALOG = ORTHOPAEDIC_IMPLANT_CATALOG.filter(
  (d) => d.regionId === 'ankle' && d.family !== 'im_nail',
);

const REGION_DISPLAY_NAMES: Record<string, string> = {
  hip: 'Hip & Pelvis',
  knee: 'Knee & Distal Femur',
  ankle: 'Ankle & Distal Tibia',
  foot: 'Foot & Hindfoot',
  shoulder: 'Shoulder & Clavicle',
  elbow: 'Elbow Complex',
  forearm: 'Forearm',
  wrist: 'Wrist & Forearm',
  hand: 'Hand & Carpus',
  spine: 'Cervical & Thoracolumbar Spine',
};

const HOLE_TOOL_OPTIONS: { id: Exclude<HoleInstrumentTool, 'none'>; label: string }[] = [
  { id: 'drill_sleeve', label: 'Sleeve' },
  { id: 'power_drill', label: 'Drill' },
  { id: 'depth_gauge', label: 'Gauge' },
  { id: 'screwdriver', label: 'Driver' },
];

interface ImplantWorkbenchPanelProps {
  activeRegionId: DissectionRegionId;
  activePackKey: string;
  activeFractureId?: string | null;
  activeProcedure: SurgicalProcedureDefinition | null;
  procedureStepIndex: number;
  placedImplants: readonly PlacedImplantInstance[];
  selectedImplantId: string | null;
  selectedHoleId: string | null;
  implantGizmoMode: 'off' | 'translate' | 'rotate';
  translucentBone: boolean;
  showFractureLines: boolean;
  workflowStepIndex: number | null;
  showTrajectoryRays: boolean;
  fluoroscopyMode: boolean;
  activeCameraPreset: ProcedureCameraPreset | null;
  safetySummary: ConstructSafetySummary | null;
  savedConstructs: readonly SavedImplantConstruct[];
  reductionLocked: boolean;
  activeHoleInstrument: ActiveHoleInstrumentState | null;
  holeToolRunning: boolean;
  measuredHoleDepth: {
    rawFarCortexMm: number | null;
    recommendedScrewMm: number | null;
  } | null;
  onStartProcedure: (procedureId: string) => void;
  onExitProcedure: () => void;
  onAddImplant: (definitionId: string) => void;
  onRemoveImplant: (instanceId: string) => void;
  onSelectImplant: (instanceId: string) => void;
  onToggleImplantVisible: (instanceId: string) => void;
  onChangeVariant: (instanceId: string, variantId: string) => void;
  onChangeFinish: (instanceId: string, finish: ImplantFinish) => void;
  onChangeAnatomicalSide: (instanceId: string, side: AnatomicalSide) => void;
  onChangeImplantGizmoMode: (mode: 'off' | 'translate' | 'rotate') => void;
  onToggleTranslucentBone: () => void;
  onToggleFractureLines: () => void;
  onSelectWorkflowStep: (instanceId: string, stepIndex: number) => void;
  onApplyLandmarkPreset: (instanceId: string, preset: ImplantLandmarkPreset) => void;
  onSnapImplantToBone: (instanceId: string) => void;
  onChangeImplantDelta: (
    instanceId: string,
    axis: keyof ImplantTransformDelta,
    value: number,
  ) => void;
  onSelectHole: (instanceId: string, holeId: string | null) => void;
  onToggleScrewEnabled: (instanceId: string, holeId: string) => void;
  onChangeScrewKind: (instanceId: string, holeId: string, kind: ScrewKind) => void;
  onChangeScrewLength: (instanceId: string, holeId: string, lengthMm: number) => void;
  onChangeScrewAngle: (
    instanceId: string,
    holeId: string,
    axis: 'pitchDeg' | 'yawDeg',
    value: number,
  ) => void;
  onSelectHoleTool: (instanceId: string, holeId: string, tool: HoleInstrumentTool) => void;
  onChangeHoleToolProgress: (progress: number) => void;
  onRunHoleToolAnimation: () => void;
  onToggleTrajectoryRays: () => void;
  onToggleFluoroscopy: () => void;
  onSelectCameraPreset: (preset: ProcedureCameraPreset) => void;
  onSaveConstruct: (name: string) => void;
  onLoadConstruct: (saved: SavedImplantConstruct) => void;
  onDeleteConstruct: (id: string) => void;
  onClearAllImplants: () => void;
  onImportCustomGlb?: () => void;
  customGlbName?: string | null;
}

const FINISH_OPTIONS: { key: ImplantFinish; label: string }[] = [
  { key: 'titanium', label: 'Ti Satin' },
  { key: 'anodized_gold', label: 'Gold LCP' },
  { key: 'anodized_blue', label: 'Blue IM' },
  { key: 'stainless', label: '316L Steel' },
];

const IMPLANT_TRANS_AXES: { key: keyof ImplantTransformDelta; label: string; min: number; max: number }[] = [
  { key: 'txMm', label: 'Medial / Lateral', min: -18, max: 18 },
  { key: 'tyMm', label: 'Ant / Posterior', min: -18, max: 18 },
  { key: 'tzMm', label: 'Proximal / Distal', min: -28, max: 28 },
];

const IMPLANT_ROT_AXES: { key: keyof ImplantTransformDelta; label: string; min: number; max: number }[] = [
  { key: 'rxDeg', label: 'Sagittal Tilt', min: -25, max: 25 },
  { key: 'ryDeg', label: 'Coronal Varus/Valgus', min: -25, max: 25 },
  { key: 'rzDeg', label: 'Axial Rotation', min: -30, max: 30 },
];

function statusToneClasses(status: ScrewSafetyReport['status']): string {
  switch (status) {
    case 'joint_breach':
    case 'nv_risk':
      return 'text-red-700';
    case 'hardware_collision':
    case 'overpenetrated':
      return 'text-orange-700';
    case 'unicortical':
      return 'text-amber-700';
    default:
      return 'text-emerald-700';
  }
}

export function ImplantWorkbenchPanel({
  activeRegionId,
  activeFractureId,
  activeProcedure,
  procedureStepIndex,
  placedImplants,
  selectedImplantId,
  selectedHoleId,
  implantGizmoMode,
  translucentBone,
  showFractureLines,
  workflowStepIndex,
  showTrajectoryRays,
  fluoroscopyMode,
  activeCameraPreset,
  safetySummary,
  savedConstructs,
  reductionLocked,
  activeHoleInstrument,
  holeToolRunning,
  measuredHoleDepth,
  onStartProcedure,
  onExitProcedure,
  onAddImplant,
  onRemoveImplant,
  onSelectImplant,
  onToggleImplantVisible,
  onChangeVariant,
  onChangeFinish,
  onChangeAnatomicalSide,
  onChangeImplantGizmoMode,
  onToggleTranslucentBone,
  onToggleFractureLines,
  onSelectWorkflowStep,
  onApplyLandmarkPreset,
  onSnapImplantToBone,
  onChangeImplantDelta,
  onSelectHole,
  onToggleScrewEnabled,
  onChangeScrewKind,
  onChangeScrewLength,
  onChangeScrewAngle,
  onSelectHoleTool,
  onChangeHoleToolProgress,
  onRunHoleToolAnimation,
  onToggleTrajectoryRays,
  onToggleFluoroscopy,
  onSelectCameraPreset,
  onSaveConstruct,
  onLoadConstruct,
  onDeleteConstruct,
  onClearAllImplants,
  onImportCustomGlb,
  customGlbName,
}: ImplantWorkbenchPanelProps) {
  const [show6Dof, setShow6Dof] = useState(false);
  const [constructName, setConstructName] = useState('');

  const regionCatalog = useMemo(() => {
    if (activeRegionId === 'ankle') {
      return ANKLE_PLATE_HARDWARE_CATALOG;
    }
    return ORTHOPAEDIC_IMPLANT_CATALOG.filter((d) => d.regionId === activeRegionId);
  }, [activeRegionId]);

  const recommendedImplants = useMemo(
    () => getRecommendedImplantsForFracture(activeFractureId, activeRegionId),
    [activeFractureId, activeRegionId],
  );

  const selectableCatalog = useMemo(
    () => (regionCatalog.length > 0 ? regionCatalog : ORTHOPAEDIC_IMPLANT_CATALOG),
    [regionCatalog],
  );

  const [addCatalogId, setAddCatalogId] = useState<string>(
    recommendedImplants[0]?.id ?? selectableCatalog[0]?.id ?? ORTHOPAEDIC_IMPLANT_CATALOG[0].id,
  );

  useEffect(() => {
    if (recommendedImplants.length > 0 && !recommendedImplants.some((d) => d.id === addCatalogId)) {
      if (!selectableCatalog.some((d) => d.id === addCatalogId)) {
        setAddCatalogId(recommendedImplants[0].id);
      }
      return;
    }
    if (!selectableCatalog.some((d) => d.id === addCatalogId)) {
      setAddCatalogId(selectableCatalog[0]?.id ?? ORTHOPAEDIC_IMPLANT_CATALOG[0].id);
    }
  }, [selectableCatalog, recommendedImplants, addCatalogId]);

  const isAnkleRegion = activeRegionId === 'ankle';
  const regionLabel = REGION_DISPLAY_NAMES[activeRegionId] ?? activeRegionId;
  const activeImplant =
    placedImplants.find((i) => i.instanceId === selectedImplantId) ?? placedImplants[0] ?? null;
  const activeDef = activeImplant ? getImplantDefinitionById(activeImplant.definitionId) : null;
  const activeHoles =
    activeImplant && activeDef
      ? getActiveHolesForVariant(activeDef, activeImplant.variantId)
      : [];
  const activePresets = activeDef ? getLandmarkPresetsForImplant(activeDef) : [];
  const activeInstrumentSet = activeDef ? getInstrumentSetMetaForImplant(activeDef) : null;
  const activeBilateral = activeDef ? isImplantBilateral(activeDef) : false;
  const activeWorkflowPlan = activeDef ? getFixationWorkflowForImplant(activeDef) : null;
  const activeWorkflowIdx = activeWorkflowPlan
    ? Math.max(
        0,
        Math.min(
          activeWorkflowPlan.steps.length - 1,
          workflowStepIndex ?? activeWorkflowPlan.steps.length - 1,
        ),
      )
    : 0;
  const activeWorkflowStep = activeWorkflowPlan ? activeWorkflowPlan.steps[activeWorkflowIdx] : null;

  const reportByKey = new Map(
    (safetySummary?.reports ?? []).map((r) => [`${r.instanceId}:${r.holeId}`, r]),
  );
  const activeFitAudit =
    activeImplant && safetySummary
      ? safetySummary.fitAudits.find((f) => f.instanceId === activeImplant.instanceId) ?? null
      : null;

  const activeScrew =
    activeImplant && selectedHoleId
      ? activeImplant.screws.find((s) => s.holeId === selectedHoleId) ?? null
      : null;
  const activeHoleSpec =
    activeScrew ? activeHoles.find((h) => h.holeId === activeScrew.holeId) ?? null : null;
  const activeScrewReport =
    activeImplant && activeScrew
      ? reportByKey.get(`${activeImplant.instanceId}:${activeScrew.holeId}`) ?? null
      : null;

  const currentHoleTool: HoleInstrumentTool =
    activeImplant &&
    activeScrew &&
    activeHoleInstrument &&
    activeHoleInstrument.instanceId === activeImplant.instanceId &&
    activeHoleInstrument.holeId === activeScrew.holeId
      ? activeHoleInstrument.tool
      : 'none';

  const selectedCatalogDef = getImplantDefinitionById(addCatalogId);
  const selectedCatalogTray = selectedCatalogDef
    ? getInstrumentSetMetaForImplant(selectedCatalogDef)
    : null;

  return (
    <div data-testid="implant-workbench-panel" className="space-y-4">
      {reductionLocked && (
        <div
          data-testid="plate-reduction-locked-notice"
          className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5"
        >
          <Lock className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
          <span>Reduction Locked · Bone fragments stabilized for fixation</span>
        </div>
      )}

      {/* 1. Guided Surgical Procedure Launcher (Ankle Pilon / Malleolar) */}
      {isAnkleRegion && (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900">
              Distal Tibia Fixation Procedures
            </h3>
            {activeProcedure && (
              <button
                type="button"
                data-testid="exit-procedure-btn"
                onClick={onExitProcedure}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Exit Guide
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {SURGICAL_PROCEDURES.map((proc) => {
              const isActive = activeProcedure?.id === proc.id;
              return (
                <button
                  key={proc.id}
                  type="button"
                  data-testid={`launch-procedure-${proc.id}`}
                  onClick={() => onStartProcedure(proc.id)}
                  className={`w-full text-left px-3 py-2 rounded-md border transition-colors ${
                    isActive
                      ? 'border-sky-500 bg-sky-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {proc.shortTitle}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-sky-700 shrink-0">
                      {isActive ? `Step ${procedureStepIndex + 1}/7` : proc.aoCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {proc.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Modular 9-Region Orthopaedic Trauma Implant Catalogue */}
      <section className={`${isAnkleRegion ? 'pt-3 border-t border-slate-200' : ''} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-slate-900 truncate">
              {regionLabel} Implants ({selectableCatalog.length})
            </h3>
            <p className="text-[10px] text-slate-500 truncate">
              {ORTHOPAEDIC_IMPLANT_CATALOG.length} clinical trauma systems · all 9 skeletal regions
            </p>
          </div>
          {placedImplants.length > 0 && (
            <button
              type="button"
              onClick={onClearAllImplants}
              className="text-[11px] text-slate-500 hover:text-red-600 whitespace-nowrap shrink-0"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Fracture-Specific Recommended Implants (1-Click Mount onto Fractured Bone) */}
        {recommendedImplants.length > 0 && (
          <div
            data-testid="recommended-implants-strip"
            className="p-2 rounded-md border border-amber-200 bg-amber-50/70 space-y-1.5"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-900">
              Recommended for Active Fracture
            </div>
            <div className="flex flex-wrap gap-1">
              {recommendedImplants.slice(0, 3).map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  data-testid={`quick-add-rec-${rec.id}`}
                  onClick={() => onAddImplant(rec.id)}
                  className="px-2 py-1 rounded border border-amber-300 bg-white hover:bg-amber-100/80 text-[11px] font-medium text-slate-900 flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3 text-amber-700 shrink-0" />
                  <span className="truncate max-w-[175px]">{rec.shortName}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Select modular orthopaedic implant to add"
              data-testid="implant-catalog-select"
              value={addCatalogId}
              onChange={(e) => setAddCatalogId(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1.5 rounded-md border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-sky-500"
            >
              {selectableCatalog.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortName} ({d.targetBoneId})
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="add-implant-btn"
              onClick={() => onAddImplant(addCatalogId)}
              className="px-2.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Mount
            </button>
          </div>
          {selectedCatalogDef && (
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 px-0.5">
              <span className="truncate">
                Target: <strong className="font-medium text-slate-700">{selectedCatalogDef.targetBoneId}</strong>
                {' · '}
                {selectedCatalogDef.side}
              </span>
              {selectedCatalogTray && (
                <span
                  title={selectedCatalogTray.name}
                  className="font-mono text-[10px] text-slate-600 shrink-0"
                >
                  Tray {selectedCatalogTray.trayCode}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Mounted Implants List */}
        {placedImplants.length > 0 && (
          <div className="space-y-1.5">
            {placedImplants.map((inst) => {
              const def = getImplantDefinitionById(inst.definitionId);
              if (!def) return null;
              const isSelected = activeImplant?.instanceId === inst.instanceId;
              const enabledScrews = inst.screws.filter((s) => s.enabled).length;
              const fit = safetySummary?.fitAudits.find((f) => f.instanceId === inst.instanceId);
              return (
                <div
                  key={inst.instanceId}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md border text-xs ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`select-placed-${inst.definitionId}`}
                    onClick={() => onSelectImplant(inst.instanceId)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-semibold text-slate-900 truncate">
                          {def.shortName}
                        </span>
                        <span className="text-[10px] font-mono uppercase text-slate-500 shrink-0">
                          {(inst.anatomicalSide ?? 'right') === 'left' ? 'L' : 'R'}
                        </span>
                      </div>
                      {fit && (
                        <span
                          className={`text-[10px] font-mono tabular-nums shrink-0 ${
                            fit.fitStatus === 'detached'
                              ? 'text-red-700 font-semibold'
                              : fit.fitStatus === 'elevated'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {fit.fitStatus === 'flush' ? 'Flush' : `${fit.meanLiftOffMm.toFixed(1)}mm`}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500 flex items-center gap-1 min-w-0">
                      <span className="truncate">
                        {def.sizeVariants.find((v) => v.id === inst.variantId)?.label ?? inst.variantId}
                      </span>
                      {inst.screws.length > 0 && (
                        <span className="shrink-0">· {enabledScrews}/{inst.screws.length}</span>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`${inst.visible ? 'Hide' : 'Show'} ${def.shortName}`}
                    onClick={() => onToggleImplantVisible(inst.instanceId)}
                    className="p-1 text-slate-500 hover:text-slate-900 shrink-0"
                  >
                    {inst.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${def.shortName}`}
                    onClick={() => onRemoveImplant(inst.instanceId)}
                    className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Implant-to-Bone Interaction Workspace (3D Gizmo, Landmark Snap, Side Mirroring, Sizing) */}
      {activeImplant && activeDef && (
        <section
          data-testid="implant-bone-interaction-section"
          className="pt-3 border-t border-slate-200 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-slate-900 truncate">
                {activeDef.shortName}
              </h4>
              <p className="text-[10px] text-slate-500 truncate">
                Host: {activeDef.targetBoneId}
                {activeInstrumentSet ? ` · ${activeInstrumentSet.trayCode}` : ''}
              </p>
            </div>
            <button
              type="button"
              data-testid="snap-implant-btn"
              onClick={() => onSnapImplantToBone(activeImplant.instanceId)}
              className="px-2 py-1 rounded border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[11px] font-medium text-sky-800 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Magnet className="w-3 h-3" />
              Snap Flush
            </button>
          </div>

          {/* Step-Wise Operative Fixation Sequence (Fracture → Reduction → Implant → Screw Fixation / Special Steps) */}
          {activeWorkflowPlan && activeWorkflowStep && (
            <div
              data-testid="stepwise-fixation-bar"
              className="p-2.5 rounded-md border border-sky-200 bg-sky-50/60 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-900 truncate">
                  {activeWorkflowPlan.pathwayName}
                </span>
                <span className="text-[10px] font-mono tabular-nums font-semibold text-sky-700 shrink-0">
                  Step {activeWorkflowIdx + 1}/{activeWorkflowPlan.steps.length}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1">
                {activeWorkflowPlan.steps.map((step, idx) => {
                  const isCurrent = idx === activeWorkflowIdx;
                  const isDone = idx < activeWorkflowIdx;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      data-testid={`workflow-step-${idx}`}
                      aria-pressed={isCurrent}
                      onClick={() => onSelectWorkflowStep(activeImplant.instanceId, idx)}
                      className={`px-2 py-1 rounded border text-left text-[10px] font-medium transition-colors truncate ${
                        isCurrent
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : isDone
                            ? 'border-sky-200 bg-white text-sky-900 hover:bg-sky-100/60'
                            : 'border-slate-200 bg-white/80 text-slate-600 hover:bg-white'
                      }`}
                    >
                      {step.stepNumber}. {step.shortTitle}
                    </button>
                  );
                })}
              </div>

              <div className="bg-white rounded border border-sky-100 px-2 py-1.5 space-y-1">
                <div className="text-[11px] font-semibold text-slate-900 leading-tight">
                  {activeWorkflowStep.title}
                </div>
                <p className="text-[10px] text-slate-600 leading-snug">
                  {activeWorkflowStep.instruction}
                </p>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  data-testid="workflow-prev-step-btn"
                  disabled={activeWorkflowIdx <= 0}
                  onClick={() =>
                    onSelectWorkflowStep(activeImplant.instanceId, Math.max(0, activeWorkflowIdx - 1))
                  }
                  className="flex-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1"
                >
                  <ChevronLeft className="w-3 h-3" />
                  Prev
                </button>
                <button
                  type="button"
                  data-testid="workflow-next-step-btn"
                  disabled={activeWorkflowIdx >= activeWorkflowPlan.steps.length - 1}
                  onClick={() =>
                    onSelectWorkflowStep(
                      activeImplant.instanceId,
                      Math.min(activeWorkflowPlan.steps.length - 1, activeWorkflowIdx + 1),
                    )
                  }
                  className="flex-1 px-2 py-1 rounded border border-sky-600 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-[11px] font-medium text-white flex items-center justify-center gap-1"
                >
                  Next Step
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* 3D Bone-Surface Gizmo & Translucent Bone Inspection Controls */}
          <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                3D Implant-to-Bone Manipulation
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                G Move · R Rotate
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                data-testid="gizmo-mode-off"
                aria-pressed={implantGizmoMode === 'off'}
                onClick={() => onChangeImplantGizmoMode('off')}
                className={`px-2 py-1.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                  implantGizmoMode === 'off'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Gizmo Off
              </button>
              <button
                type="button"
                data-testid="gizmo-mode-translate"
                aria-pressed={implantGizmoMode === 'translate'}
                onClick={() => onChangeImplantGizmoMode('translate')}
                className={`px-2 py-1.5 rounded border text-[11px] font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  implantGizmoMode === 'translate'
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Move3d className="w-3 h-3 shrink-0" />
                Move
              </button>
              <button
                type="button"
                data-testid="gizmo-mode-rotate"
                aria-pressed={implantGizmoMode === 'rotate'}
                onClick={() => onChangeImplantGizmoMode('rotate')}
                className={`px-2 py-1.5 rounded border text-[11px] font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  implantGizmoMode === 'rotate'
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Rotate3d className="w-3 h-3 shrink-0" />
                Rotate
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="toggle-translucent-bone-btn"
                aria-pressed={translucentBone}
                onClick={onToggleTranslucentBone}
                className={`px-2 py-1.5 rounded border text-[11px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                  translucentBone
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-3 h-3 shrink-0" />
                {translucentBone ? 'Bone Translucent' : 'Inspect Inside Bone'}
              </button>

              {activeBilateral ? (
                <div
                  role="group"
                  aria-label="Anatomical side mirroring"
                  className="grid grid-cols-2 rounded border border-slate-200 overflow-hidden bg-white"
                >
                  <button
                    type="button"
                    data-testid="implant-side-right"
                    aria-pressed={(activeImplant.anatomicalSide ?? 'right') === 'right'}
                    onClick={() => onChangeAnatomicalSide(activeImplant.instanceId, 'right')}
                    className={`px-1.5 py-1.5 text-[11px] font-medium flex items-center justify-center gap-0.5 ${
                      (activeImplant.anatomicalSide ?? 'right') === 'right'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Right
                  </button>
                  <button
                    type="button"
                    data-testid="implant-side-left"
                    aria-pressed={activeImplant.anatomicalSide === 'left'}
                    onClick={() => onChangeAnatomicalSide(activeImplant.instanceId, 'left')}
                    className={`px-1.5 py-1.5 text-[11px] font-medium flex items-center justify-center gap-0.5 ${
                      activeImplant.anatomicalSide === 'left'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3 h-3 shrink-0" />
                    Left
                  </button>
                </div>
              ) : (
                <div className="px-2 py-1.5 rounded border border-slate-200 bg-white text-[11px] text-slate-500 text-center">
                  Midline / Universal
                </div>
              )}
            </div>

            {activeFractureId && (
              <button
                type="button"
                data-testid="toggle-fracture-line-implant-btn"
                aria-pressed={showFractureLines}
                onClick={onToggleFractureLines}
                className={`w-full px-2 py-1.5 rounded border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  showFractureLines
                    ? 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${showFractureLines ? 'bg-red-500' : 'bg-slate-300'}`}
                />
                {showFractureLines ? 'Fracture Line Visible with Implant' : 'Show Fracture Line'}
              </button>
            )}
          </div>

          {/* Anatomical Landmark Alignment Presets */}
          {activePresets.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <Compass className="w-3 h-3 text-sky-700" />
                Anatomical Landmark Alignment
              </div>
              <div className="grid grid-cols-1 gap-1">
                {activePresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`landmark-preset-${preset.id}`}
                    onClick={() => onApplyLandmarkPreset(activeImplant.instanceId, preset)}
                    className="w-full text-left px-2.5 py-1.5 rounded border border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/50 transition-colors"
                  >
                    <div className="text-[11px] font-semibold text-slate-900 leading-tight">
                      {preset.label}
                    </div>
                    <div className="text-[10px] text-slate-500 leading-snug mt-0.5">
                      {preset.note}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Live Implant-to-Bone Fit & AO Construct Biomechanics Card */}
          {safetySummary && (
            <div
              data-testid="construct-biomechanics-card"
              className="p-2.5 rounded-md border border-slate-200 bg-white space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-900 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                  Bone Fit &amp; AO Biomechanics
                </span>
                <span
                  data-testid="biomechanics-grade-badge"
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide ${
                    safetySummary.biomechanics.stabilityGrade === 'optimal'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : safetySummary.biomechanics.stabilityGrade === 'adequate'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {safetySummary.biomechanics.stabilityGrade === 'optimal'
                    ? 'Optimal'
                    : safetySummary.biomechanics.stabilityGrade === 'adequate'
                      ? 'Adequate'
                      : 'Needs Fix'}
                </span>
              </div>

              <div className="text-[11px] font-medium text-slate-700 leading-snug">
                {safetySummary.biomechanics.principleLabel}
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="px-2 py-1.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Plate Lift-Off</div>
                  <div
                    data-testid="implant-liftoff-value"
                    className={`font-mono tabular-nums text-xs font-semibold ${
                      activeFitAudit?.fitStatus === 'detached'
                        ? 'text-red-700'
                        : activeFitAudit?.fitStatus === 'elevated'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {activeFitAudit ? `${activeFitAudit.meanLiftOffMm.toFixed(1)} mm` : '0.0 mm'}
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Cortex Contact</div>
                  <div className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                    {activeFitAudit ? `${activeFitAudit.cortexContactPct}%` : '—'}
                    {activeFitAudit && (
                      <span className="text-[10px] font-normal text-slate-500">
                        {' '}· {activeFitAudit.axisAlignmentDeg.toFixed(0)}°
                      </span>
                    )}
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Working Length</div>
                  <div className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                    {safetySummary.biomechanics.workingLengthMm.toFixed(0)} mm
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Cortices / Density</div>
                  <div className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                    {safetySummary.biomechanics.effectiveCortices} ·{' '}
                    {Math.round(safetySummary.biomechanics.screwDensityRatio * 100)}%
                  </div>
                </div>
              </div>

              {activeFitAudit && activeFitAudit.tipApexDistanceMm !== null && (
                <div
                  data-testid="hip-tad-metric"
                  className={`flex items-center justify-between px-2 py-1 rounded border text-[11px] font-mono tabular-nums ${
                    activeFitAudit.tipApexDistanceMm <= 25
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  <span className="font-sans font-medium">Tip-Apex Distance (TAD)</span>
                  <span className="font-semibold">
                    {activeFitAudit.tipApexDistanceMm.toFixed(1)} mm (target &lt;25)
                  </span>
                </div>
              )}

              {activeFitAudit && (
                <p
                  className={`text-[10px] leading-snug ${
                    activeFitAudit.fitStatus === 'detached'
                      ? 'text-red-700 font-medium'
                      : activeFitAudit.fitStatus === 'elevated'
                        ? 'text-amber-700'
                        : 'text-slate-600'
                  }`}
                >
                  {activeFitAudit.fitMessage}
                </p>
              )}

              {safetySummary.biomechanics.recommendations.length > 0 && (
                <div className="pt-1.5 border-t border-slate-100 space-y-1">
                  {safetySummary.biomechanics.recommendations.slice(0, 2).map((rec, idx) => (
                    <p key={idx} className="text-[10px] text-slate-600 leading-snug">
                      · {rec}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Size Variant & Alloy Finish */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500 mb-1">
                Size / Length
              </label>
              <select
                aria-label="Implant size variant"
                data-testid="implant-size-select"
                value={activeImplant.variantId}
                onChange={(e) => onChangeVariant(activeImplant.instanceId, e.target.value)}
                className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-[11px] text-slate-900"
              >
                {activeDef.sizeVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-medium text-slate-500 mb-1">
                Alloy Finish
              </label>
              <select
                aria-label="Implant alloy finish"
                value={activeImplant.finish}
                onChange={(e) =>
                  onChangeFinish(activeImplant.instanceId, e.target.value as ImplantFinish)
                }
                className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-[11px] text-slate-900"
              >
                {FINISH_OPTIONS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fine 6-DOF Precision Sliders */}
          <button
            type="button"
            data-testid="toggle-implant-6dof-btn"
            onClick={() => setShow6Dof((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700"
          >
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              Fine 6-DOF Position &amp; Rotation
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              {show6Dof ? 'Hide' : 'Sliders'}
            </span>
          </button>

          {show6Dof && (
            <div className="space-y-2 pt-1">
              {IMPLANT_TRANS_AXES.map((a) => (
                <div key={a.key} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-600">{a.label}</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {activeImplant.delta[a.key] > 0 ? '+' : ''}
                      {activeImplant.delta[a.key].toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={a.min}
                    max={a.max}
                    step={0.5}
                    value={activeImplant.delta[a.key]}
                    onChange={(e) =>
                      onChangeImplantDelta(activeImplant.instanceId, a.key, Number(e.target.value))
                    }
                    className="w-full h-1.5 accent-sky-600 cursor-pointer"
                  />
                </div>
              ))}
              {IMPLANT_ROT_AXES.map((a) => (
                <div key={a.key} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-600">{a.label}</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {activeImplant.delta[a.key] > 0 ? '+' : ''}
                      {activeImplant.delta[a.key].toFixed(0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={a.min}
                    max={a.max}
                    step={1}
                    value={activeImplant.delta[a.key]}
                    onChange={(e) =>
                      onChangeImplantDelta(activeImplant.instanceId, a.key, Number(e.target.value))
                    }
                    className="w-full h-1.5 accent-sky-600 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}

          {/* 4. Per-Hole Screw / Interlocking Bolt Matrix + Real-Time Safety Telemetry */}
          {activeImplant.screws.length > 0 && (
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  Screws &amp; Cortical Safety
                </span>
                {safetySummary && (
                  <span
                    data-testid="construct-safety-summary"
                    className={`text-[11px] font-mono tabular-nums font-medium flex items-center gap-1 ${
                      safetySummary.overallStatus === 'critical'
                        ? 'text-red-700'
                        : safetySummary.overallStatus === 'warning'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {safetySummary.overallStatus === 'critical' ? (
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    ) : safetySummary.overallStatus === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    {safetySummary.criticalCount > 0
                      ? `${safetySummary.criticalCount} Breach Alert`
                      : safetySummary.warningCount > 0
                        ? `${safetySummary.warningCount} Warning`
                        : `${safetySummary.safeCount}/${safetySummary.totalActiveScrews} Safe`}
                  </span>
                )}
              </div>

              <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                {activeImplant.screws.map((sc) => {
                  const rep = reportByKey.get(`${activeImplant.instanceId}:${sc.holeId}`);
                  const isHoleSel = selectedHoleId === sc.holeId;
                  return (
                    <div
                      key={sc.holeId}
                      className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border text-[11px] ${
                        isHoleSel
                          ? 'border-sky-500 bg-sky-50/70'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={sc.enabled}
                        aria-label={`Toggle ${sc.label}`}
                        onChange={() => onToggleScrewEnabled(activeImplant.instanceId, sc.holeId)}
                        className="accent-sky-600 shrink-0"
                      />
                      <button
                        type="button"
                        data-testid={`screw-hole-${sc.holeId}`}
                        onClick={() =>
                          onSelectHole(activeImplant.instanceId, isHoleSel ? null : sc.holeId)
                        }
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="font-medium text-slate-900 truncate">{sc.label}</div>
                        <div className="text-[10px] font-mono tabular-nums text-slate-500 flex items-center gap-1.5">
                          <span>{sc.lengthMm} mm</span>
                          <span aria-hidden="true">·</span>
                          <span className={rep ? statusToneClasses(rep.status) : 'text-slate-400'}>
                            {sc.enabled ? (rep?.statusLabel ?? 'Active') : 'Empty Hole'}
                          </span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Active Screw Fine Controls & Breach Readout */}
              {activeScrew && activeHoleSpec && (
                <div
                  data-testid="selected-screw-inspector"
                  className="p-2.5 rounded-md border border-slate-200 bg-slate-50 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-900 truncate">
                      {activeScrew.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeScrewLength(
                          activeImplant.instanceId,
                          activeScrew.holeId,
                          activeHoleSpec.defaultLengthMm,
                        );
                        onChangeScrewAngle(activeImplant.instanceId, activeScrew.holeId, 'pitchDeg', 0);
                        onChangeScrewAngle(activeImplant.instanceId, activeScrew.holeId, 'yawDeg', 0);
                      }}
                      className="text-[10px] text-slate-500 hover:text-slate-900 flex items-center gap-0.5 shrink-0"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Reset
                    </button>
                  </div>

                  {activeHoleSpec.allowedScrewKinds.length > 1 && (
                    <div className="flex items-center gap-1">
                      {activeHoleSpec.allowedScrewKinds.map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() =>
                            onChangeScrewKind(activeImplant.instanceId, activeScrew.holeId, kind)
                          }
                          className={`flex-1 px-1.5 py-1 rounded text-[10px] font-medium border whitespace-nowrap ${
                            activeScrew.kind === kind
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {SCREW_KIND_META[kind].shortLabel}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600">Screw Length</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {activeScrew.lengthMm} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="screw-length-slider"
                      min={activeHoleSpec.minLengthMm}
                      max={activeHoleSpec.maxLengthMm}
                      step={2}
                      value={activeScrew.lengthMm}
                      onChange={(e) =>
                        onChangeScrewLength(
                          activeImplant.instanceId,
                          activeScrew.holeId,
                          Number(e.target.value),
                        )
                      }
                      className="w-full h-1.5 accent-sky-600 cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600">Prox/Dist Pitch</span>
                        <span className="font-mono tabular-nums text-slate-800">
                          {activeScrew.pitchDeg > 0 ? '+' : ''}
                          {activeScrew.pitchDeg}°
                        </span>
                      </div>
                      <input
                        type="range"
                        data-testid="screw-pitch-slider"
                        min={-activeHoleSpec.maxPolyaxialDeg - 15}
                        max={activeHoleSpec.maxPolyaxialDeg}
                        step={1}
                        value={activeScrew.pitchDeg}
                        onChange={(e) =>
                          onChangeScrewAngle(
                            activeImplant.instanceId,
                            activeScrew.holeId,
                            'pitchDeg',
                            Number(e.target.value),
                          )
                        }
                        className="w-full h-1.5 accent-sky-600 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600">Ant/Post Yaw</span>
                        <span className="font-mono tabular-nums text-slate-800">
                          {activeScrew.yawDeg > 0 ? '+' : ''}
                          {activeScrew.yawDeg}°
                        </span>
                      </div>
                      <input
                        type="range"
                        data-testid="screw-yaw-slider"
                        min={-activeHoleSpec.maxPolyaxialDeg}
                        max={activeHoleSpec.maxPolyaxialDeg}
                        step={1}
                        value={activeScrew.yawDeg}
                        onChange={(e) =>
                          onChangeScrewAngle(
                            activeImplant.instanceId,
                            activeScrew.holeId,
                            'yawDeg',
                            Number(e.target.value),
                          )
                        }
                        className="w-full h-1.5 accent-sky-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Interactive Per-Hole OR Instrumentation: Drill Sleeve → Power Drill → Depth Gauge → Screwdriver */}
                  <div
                    data-testid="per-hole-instrument-bar"
                    className="pt-1.5 border-t border-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Hole Instruments
                      </span>
                      {currentHoleTool !== 'none' && (
                        <button
                          type="button"
                          data-testid="run-hole-tool-btn"
                          onClick={onRunHoleToolAnimation}
                          className="text-[10px] font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 whitespace-nowrap"
                        >
                          {holeToolRunning ? (
                            <>
                              <Pause className="w-2.5 h-2.5" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="w-2.5 h-2.5" />
                              Run
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-4 gap-1">
                      {HOLE_TOOL_OPTIONS.map((opt) => {
                        const isToolActive = currentHoleTool === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`hole-tool-${opt.id}`}
                            aria-pressed={isToolActive}
                            onClick={() =>
                              onSelectHoleTool(
                                activeImplant.instanceId,
                                activeScrew.holeId,
                                isToolActive ? 'none' : opt.id,
                              )
                            }
                            className={`px-1.5 py-1 rounded border text-[10px] font-medium whitespace-nowrap transition-colors ${
                              isToolActive
                                ? 'border-sky-600 bg-sky-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {currentHoleTool !== 'none' && activeHoleInstrument && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-600">
                            {currentHoleTool === 'drill_sleeve'
                              ? 'Sleeve Seating'
                              : currentHoleTool === 'power_drill'
                                ? 'Drill Bit Depth'
                                : currentHoleTool === 'depth_gauge'
                                  ? 'Far-Cortex Hook'
                                  : 'Screw Insertion'}
                          </span>
                          <span className="font-mono tabular-nums text-slate-800">
                            {Math.round(activeHoleInstrument.progress * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          data-testid="hole-tool-progress-slider"
                          min={0}
                          max={100}
                          step={2}
                          value={Math.round(activeHoleInstrument.progress * 100)}
                          aria-label="Instrument stroke progress"
                          onChange={(e) => onChangeHoleToolProgress(Number(e.target.value) / 100)}
                          className="w-full h-1.5 accent-sky-600 cursor-pointer"
                        />

                        {currentHoleTool === 'depth_gauge' && (
                          <div
                            data-testid="depth-gauge-readout"
                            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-white border border-amber-200 text-[11px]"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Ruler className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span className="font-mono tabular-nums text-slate-900 truncate">
                                {measuredHoleDepth?.rawFarCortexMm !== null &&
                                measuredHoleDepth?.rawFarCortexMm !== undefined
                                  ? `Far Cortex: ${measuredHoleDepth.rawFarCortexMm.toFixed(1)} mm`
                                  : 'No far cortex hit'}
                              </span>
                            </div>
                            {measuredHoleDepth?.recommendedScrewMm !== null &&
                              measuredHoleDepth?.recommendedScrewMm !== undefined && (
                                <button
                                  type="button"
                                  data-testid="apply-measured-depth-btn"
                                  onClick={() => {
                                    const clampedLen = Math.max(
                                      activeHoleSpec.minLengthMm,
                                      Math.min(
                                        activeHoleSpec.maxLengthMm,
                                        measuredHoleDepth.recommendedScrewMm!,
                                      ),
                                    );
                                    onChangeScrewLength(
                                      activeImplant.instanceId,
                                      activeScrew.holeId,
                                      clampedLen,
                                    );
                                  }}
                                  className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-medium whitespace-nowrap shrink-0"
                                >
                                  Apply {measuredHoleDepth.recommendedScrewMm} mm
                                </button>
                              )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {activeScrewReport && (
                    <div
                      data-testid="screw-safety-detail"
                      className="pt-1.5 border-t border-slate-200 space-y-1 text-[11px]"
                    >
                      <div className={`font-semibold ${statusToneClasses(activeScrewReport.status)}`}>
                        {activeScrewReport.statusLabel} — {activeScrewReport.detailMessage}
                      </div>
                      <div className="font-mono tabular-nums text-[10px] text-slate-600 flex flex-wrap gap-x-2 gap-y-0.5">
                        <span>Purchase: {activeScrewReport.bicorticalPurchaseMm} mm</span>
                        <span>Exit: +{activeScrewReport.protrusionMm} mm</span>
                        {activeScrewReport.jointMarginMm !== null && (
                          <span>
                            {activeScrewReport.breachedJointBoneName
                              ? `${activeScrewReport.breachedJointBoneName} Breach`
                              : 'Joint Margin'}
                            : {activeScrewReport.jointMarginMm} mm
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 5. Save / Restore Custom Implant Constructs Locally */}
      <section className="pt-3 border-t border-slate-200 space-y-2">
        <span className="text-xs font-semibold text-slate-900">
          Saved Local Constructs
        </span>
        {placedImplants.length > 0 && (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={constructName}
              onChange={(e) => setConstructName(e.target.value)}
              placeholder="Name this fixation construct..."
              className="flex-1 min-w-0 px-2 py-1.5 rounded border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-sky-500"
            />
            <button
              type="button"
              data-testid="save-construct-btn"
              onClick={() => {
                const trimmed = constructName.trim();
                onSaveConstruct(trimmed || `${activeDef?.shortName ?? regionLabel} Construct`);
                setConstructName('');
              }}
              className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Save className="w-3 h-3" />
              Save
            </button>
          </div>
        )}

        {savedConstructs.length > 0 ? (
          <div className="space-y-1">
            {savedConstructs.map((sc) => (
              <div
                key={sc.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onLoadConstruct(sc)}
                  className="flex-1 min-w-0 text-left hover:text-sky-700"
                >
                  <div className="font-medium text-slate-900 truncate">{sc.name}</div>
                  <div className="text-[10px] font-mono tabular-nums text-slate-500">
                    {sc.implants.length} implant{sc.implants.length === 1 ? '' : 's'}
                    {sc.fluoroscopyMode ? ' · C-Arm' : ''}
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Delete saved construct ${sc.name}`}
                  onClick={() => onDeleteConstruct(sc.id)}
                  className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">
            Save any active plate, nail, spine rod, and screw construct locally in this browser.
          </p>
        )}
      </section>

      {onImportCustomGlb && (
        <section className="pt-3 border-t border-slate-200 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              Custom CAD Implant (.glb)
            </span>
            <button
              type="button"
              onClick={onImportCustomGlb}
              className="text-[11px] font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
            >
              {customGlbName ? 'Replace GLB' : 'Import GLB'}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            {customGlbName
              ? `Loaded CAD overlay: ${customGlbName}`
              : 'Mount manufacturer CAD locking plates, nails, or prostheses (.glb/.gltf) directly into the 3D workspace.'}
          </p>
        </section>
      )}

      {activeProcedure?.missingAnatomyNote && (
        <p className="pt-2 border-t border-slate-200 text-[10px] text-slate-500 leading-relaxed">
          <strong className="font-semibold text-slate-700">Anatomy Scope:</strong>{' '}
          {activeProcedure.missingAnatomyNote}
        </p>
      )}
    </div>
  );
}
