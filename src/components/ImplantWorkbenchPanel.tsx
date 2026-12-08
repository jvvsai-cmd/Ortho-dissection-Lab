import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Crosshair,
  Eye,
  EyeOff,
  Lock,
  Magnet,
  Pause,
  Play,
  Plus,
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
  getImplantDefinitionById,
} from '../bodybook';
import type {
  ActiveHoleInstrumentState,
  ConstructSafetySummary,
  HoleInstrumentTool,
  ImplantFinish,
  ImplantTransformDelta,
  PlacedImplantInstance,
  ProcedureCameraPreset,
  SavedImplantConstruct,
  ScrewKind,
  ScrewSafetyReport,
  SurgicalProcedureDefinition,
} from '../bodybook';

const PLATE_AND_HARDWARE_CATALOG = ORTHOPAEDIC_IMPLANT_CATALOG.filter(
  (d) => d.family !== 'im_nail',
);

const HOLE_TOOL_OPTIONS: { id: Exclude<HoleInstrumentTool, 'none'>; label: string }[] = [
  { id: 'drill_sleeve', label: 'Sleeve' },
  { id: 'power_drill', label: 'Drill' },
  { id: 'depth_gauge', label: 'Gauge' },
  { id: 'screwdriver', label: 'Driver' },
];

interface ImplantWorkbenchPanelProps {
  activeRegionId: string;
  activePackKey: string;
  activeProcedure: SurgicalProcedureDefinition | null;
  procedureStepIndex: number;
  placedImplants: readonly PlacedImplantInstance[];
  selectedImplantId: string | null;
  selectedHoleId: string | null;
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
  { key: 'rxDeg', label: 'Sagittal Tilt', min: -20, max: 20 },
  { key: 'ryDeg', label: 'Coronal Varus/Valgus', min: -20, max: 20 },
  { key: 'rzDeg', label: 'Axial Rotation', min: -25, max: 25 },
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
  activePackKey,
  activeProcedure,
  procedureStepIndex,
  placedImplants,
  selectedImplantId,
  selectedHoleId,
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
  const [addCatalogId, setAddCatalogId] = useState<string>(
    PLATE_AND_HARDWARE_CATALOG[0]?.id ?? ORTHOPAEDIC_IMPLANT_CATALOG[0].id,
  );

  const isAnklePack = activeRegionId === 'ankle' || activePackKey === 'ankle';
  const activeImplant =
    placedImplants.find((i) => i.instanceId === selectedImplantId) ?? placedImplants[0] ?? null;
  const activeDef = activeImplant ? getImplantDefinitionById(activeImplant.definitionId) : null;
  const activeHoles =
    activeImplant && activeDef
      ? getActiveHolesForVariant(activeDef, activeImplant.variantId)
      : [];

  const reportByKey = new Map(
    (safetySummary?.reports ?? []).map((r) => [`${r.instanceId}:${r.holeId}`, r]),
  );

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

      {/* 1. Guided Surgical Procedure Launcher (Phase 5 & 6 Distal Tibia Prototype) */}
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

        {!isAnklePack && (
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Selecting any Distal Tibia procedure automatically loads the authentic Z-Anatomy Ankle &amp; Distal Tibia 3D specimen.
          </p>
        )}
      </section>

      {/* 2. Intraoperative C-Arm Fluoroscopy & Verification Controls */}
      <section className="pt-3 border-t border-slate-200 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-900">
            Intraoperative Imaging &amp; Rays
          </span>
          <span className="text-[11px] font-mono tabular-nums text-slate-500">
            {fluoroscopyMode ? 'C-Arm Active' : '3D Theatre'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { key: 'ap', label: 'AP' },
              { key: 'mortise', label: 'Mortise' },
              { key: 'lateral', label: 'Lateral' },
            ] as const
          ).map((v) => (
            <button
              key={v.key}
              type="button"
              data-testid={`carm-view-${v.key}`}
              onClick={() => onSelectCameraPreset(v.key)}
              className={`px-2 py-1.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1 ${
                activeCameraPreset === v.key
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Camera className="w-3 h-3 shrink-0" />
              {v.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="toggle-fluoroscopy-btn"
            onClick={onToggleFluoroscopy}
            className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              fluoroscopyMode
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {fluoroscopyMode ? 'Exit C-Arm View' : 'C-Arm Fluoroscopy'}
          </button>
          <button
            type="button"
            data-testid="toggle-trajectory-rays-btn"
            onClick={onToggleTrajectoryRays}
            className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1 ${
              showTrajectoryRays
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Crosshair className="w-3 h-3 shrink-0" />
            Trajectory Rays
          </button>
        </div>
      </section>

      {/* 3. Modular Implant Library Builder (Phase 4) */}
      <section className="pt-3 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-900">
            Modular Implant Library
          </span>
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

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Select modular orthopaedic implant to add"
            data-testid="implant-catalog-select"
            value={addCatalogId}
            onChange={(e) => setAddCatalogId(e.target.value)}
            className="flex-1 min-w-0 px-2 py-1.5 rounded-md border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-sky-500"
          >
            {PLATE_AND_HARDWARE_CATALOG.map((d) => (
              <option key={d.id} value={d.id}>
                {d.shortName}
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
            Add
          </button>
        </div>

        {placedImplants.length > 0 && (
          <div className="space-y-1.5">
            {placedImplants.map((inst) => {
              const def = getImplantDefinitionById(inst.definitionId);
              if (!def) return null;
              const isSelected = activeImplant?.instanceId === inst.instanceId;
              const enabledScrews = inst.screws.filter((s) => s.enabled).length;
              return (
                <div
                  key={inst.instanceId}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md border text-xs ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/60'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectImplant(inst.instanceId)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="font-semibold text-slate-900 truncate">
                      {def.shortName}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500">
                      {def.sizeVariants.find((v) => v.id === inst.variantId)?.label ?? inst.variantId}
                      {inst.screws.length > 0 ? ` · ${enabledScrews}/${inst.screws.length} screws` : ''}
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

      {/* 4. Active Implant Sizing, Anatomic Snap & 6-DOF Positioning */}
      {activeImplant && activeDef && (
        <section className="pt-3 border-t border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900 truncate">
              {activeDef.shortName}
            </span>
            <button
              type="button"
              data-testid="snap-implant-btn"
              onClick={() => onSnapImplantToBone(activeImplant.instanceId)}
              className="text-[11px] font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Magnet className="w-3 h-3" />
              Snap to Bone
            </button>
          </div>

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

          <button
            type="button"
            data-testid="toggle-implant-6dof-btn"
            onClick={() => setShow6Dof((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700"
          >
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              6-DOF Position &amp; Rotation
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              {show6Dof ? 'Hide' : 'Adjust'}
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

          {/* 5. Per-Hole Screw / Interlocking Bolt Matrix + Real-Time Safety Telemetry */}
          {activeImplant.screws.length > 0 && (
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  Screws &amp; Trajectory Safety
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
                          <span>Plafond: {activeScrewReport.jointMarginMm} mm</span>
                        )}
                        {activeScrewReport.nearestNvName && activeScrewReport.nearestNvClearanceMm !== null && (
                          <span>
                            {activeScrewReport.nearestNvName}: {activeScrewReport.nearestNvClearanceMm} mm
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

      {/* 6. Save / Restore Custom Implant Constructs Locally */}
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
                onSaveConstruct(trimmed || `${activeDef?.shortName ?? 'Distal Tibia'} Construct`);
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
            Save any active plate, IM nail, and screw configuration locally in this browser.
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
              : 'Mount manufacturer CAD locking plates, nails, or prostheses (.glb/.gltf) directly into Layer 6.'}
          </p>
        </section>
      )}

      {activeProcedure?.missingAnatomyNote && (
        <p className="pt-2 border-t border-slate-200 text-[10px] text-slate-500 leading-relaxed">
          <strong className="font-semibold text-slate-700">Anatomy Scope:</strong>{' '}
          {activeProcedure.missingAnatomyNote}
        </p>
      )}

      <p className="pt-2 border-t border-slate-200 text-[10px] text-slate-400 leading-relaxed">
        Educational surgical simulation only — not for clinical templating or patient-specific treatment decisions.
      </p>
    </div>
  );
}
