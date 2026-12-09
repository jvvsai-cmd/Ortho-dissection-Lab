import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Crosshair,
  Eye,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  Target,
  Trash2,
} from 'lucide-react';
import {
  IM_NAILING_STAGES,
  REAMER_DIAMETER_STEPS_MM,
  getActiveHolesForVariant,
  getImplantDefinitionById,
} from '../bodybook';
import type {
  ConstructSafetySummary,
  EntryPointEvaluation,
  ImNailingSessionState,
  ImNailingStageId,
  ImplantFinish,
  NailSeatingTelemetry,
  ProcedureCameraPreset,
  ReamingClearanceEvaluation,
  SavedImNailingCase,
  ScrewSafetyReport,
  TibialCanalAnatomyMetrics,
} from '../bodybook';

interface ImNailingStudioPanelProps {
  session: ImNailingSessionState;
  metrics: TibialCanalAnatomyMetrics | null;
  entryEval: EntryPointEvaluation | null;
  reamingEval: ReamingClearanceEvaluation | null;
  seatingTelemetry: NailSeatingTelemetry | null;
  safetySummary: ConstructSafetySummary | null;
  activeFractureName: string | null;
  reductionProgress: number;
  reductionLocked: boolean;
  showTrajectoryRays: boolean;
  fluoroscopyMode: boolean;
  activeCameraPreset: ProcedureCameraPreset | null;
  animatingKind: 'guidewire' | 'reamer' | 'nail' | null;
  savedCases: readonly SavedImNailingCase[];
  onSelectStage: (stage: ImNailingStageId) => void;
  onUpdateSession: (updater: (prev: ImNailingSessionState) => ImNailingSessionState) => void;
  onToggleBoltEnabled: (holeId: string) => void;
  onChangeBoltLength: (holeId: string, lengthMm: number) => void;
  onChangeBoltAngle: (holeId: string, axis: 'pitchDeg' | 'yawDeg', value: number) => void;
  onRunAnimation: (kind: 'guidewire' | 'reamer' | 'nail') => void;
  onToggleTrajectoryRays: () => void;
  onToggleFluoroscopy: () => void;
  onSelectCameraPreset: (preset: ProcedureCameraPreset) => void;
  onResetSession: () => void;
  onSaveCase: (name: string) => void;
  onLoadCase: (saved: SavedImNailingCase) => void;
  onDeleteCase: (id: string) => void;
}

const NAIL_FINISH_OPTIONS: { key: ImplantFinish; label: string }[] = [
  { key: 'anodized_blue', label: 'Anodized Blue' },
  { key: 'titanium', label: 'Ti-6Al-4V Satin' },
  { key: 'anodized_gold', label: 'Anodized Gold' },
  { key: 'stainless', label: '316L Steel' },
];

function boltStatusTone(status: ScrewSafetyReport['status']): string {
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

export function ImNailingStudioPanel({
  session,
  metrics,
  entryEval,
  reamingEval,
  seatingTelemetry,
  safetySummary,
  activeFractureName,
  reductionProgress,
  reductionLocked,
  showTrajectoryRays,
  fluoroscopyMode,
  activeCameraPreset,
  animatingKind,
  savedCases,
  onSelectStage,
  onUpdateSession,
  onToggleBoltEnabled,
  onChangeBoltLength,
  onChangeBoltAngle,
  onRunAnimation,
  onToggleTrajectoryRays,
  onToggleFluoroscopy,
  onSelectCameraPreset,
  onResetSession,
  onSaveCase,
  onLoadCase,
  onDeleteCase,
}: ImNailingStudioPanelProps) {
  const [selectedBoltHoleId, setSelectedBoltHoleId] = useState<string | null>(null);
  const [caseName, setCaseName] = useState('');

  const nailDef = getImplantDefinitionById('imp-tib-im-nail');
  const stageIdx = IM_NAILING_STAGES.findIndex((s) => s.id === session.stage);
  const currentStageMeta = IM_NAILING_STAGES[Math.max(0, stageIdx)] ?? IM_NAILING_STAGES[0];

  const nailHoles = nailDef ? getActiveHolesForVariant(nailDef, session.nailVariantId) : [];
  const reportByHole = new Map(
    (safetySummary?.reports ?? []).map((r) => [r.holeId, r]),
  );

  const proximalBolts = session.bolts.filter((b) => b.holeId.includes('prox'));
  const distalBolts = session.bolts.filter((b) => !b.holeId.includes('prox'));

  const selectedBolt = selectedBoltHoleId
    ? session.bolts.find((b) => b.holeId === selectedBoltHoleId) ?? null
    : null;
  const selectedBoltSpec = selectedBolt
    ? nailHoles.find((h) => h.holeId === selectedBolt.holeId) ?? null
    : null;
  const selectedBoltReport = selectedBolt ? reportByHole.get(selectedBolt.holeId) ?? null : null;

  const reductionPct = Math.round(reductionProgress * 100);

  return (
    <div data-testid="im-nailing-studio" className="space-y-4">
      {/* Header & Session Reset */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Tibial Intramedullary Nailing Studio
            </h3>
            <p className="text-[11px] text-slate-500">
              Dedicated 6-stage canal workflow · Real Z-Anatomy Tibia
            </p>
          </div>
          <button
            type="button"
            onClick={onResetSession}
            aria-label="Reset IM nailing workflow"
            className="text-[11px] font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        {reductionLocked && (
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
            <Lock className="w-3 h-3 shrink-0 text-emerald-700" />
            <span>Reduction Locked ({reductionPct}%) · Ready for intramedullary nailing</span>
          </div>
        )}
      </div>

      {/* 6-Stage Procedural Stepper */}
      <section className="space-y-2">
        <div
          role="tablist"
          aria-label="Intramedullary nailing stages"
          className="grid grid-cols-3 gap-1"
        >
          {IM_NAILING_STAGES.map((st, idx) => {
            const isActive = st.id === session.stage;
            const isDone = idx < stageIdx;
            return (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`im-stage-btn-${st.id}`}
                onClick={() => onSelectStage(st.id)}
                className={`px-2 py-1.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap truncate ${
                  isActive
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : isDone
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100/70'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {st.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              {currentStageMeta.number}. {currentStageMeta.title}
            </span>
            <span className="text-[10px] font-mono tabular-nums text-sky-700 shrink-0">
              Stage {currentStageMeta.number}/6
            </span>
          </div>
          <p className="text-[11px] text-slate-600 leading-snug">
            {currentStageMeta.clinicalGoal}
          </p>
        </div>

        {/* Canal Visualization Controls */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="im-translucent-bone-btn"
            aria-pressed={session.translucentCanalBone}
            onClick={() =>
              onUpdateSession((prev) => ({
                ...prev,
                translucentCanalBone: !prev.translucentCanalBone,
              }))
            }
            className={`px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
              session.translucentCanalBone
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-3 h-3 shrink-0" />
            Translucent Canal
          </button>
          <button
            type="button"
            data-testid="im-toggle-fluoro-btn"
            aria-pressed={fluoroscopyMode}
            onClick={onToggleFluoroscopy}
            className={`px-2 py-1.5 rounded-md border text-[11px] font-medium whitespace-nowrap transition-colors ${
              fluoroscopyMode
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {fluoroscopyMode ? 'Exit C-Arm' : 'C-Arm Fluoro'}
          </button>
        </div>
      </section>

      {/* STAGE 1: PROXIMAL TIBIAL ENTRY POINT */}
      {session.stage === 'entry_point' && (
        <section
          data-testid="im-stage-entry-panel"
          className="pt-3 border-t border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              Entry Point Coordinates
            </span>
            <button
              type="button"
              data-testid="im-snap-ideal-entry-btn"
              onClick={() =>
                onUpdateSession((prev) => ({ ...prev, entryMlMm: 0, entryApMm: 0 }))
              }
              className="text-[11px] font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 whitespace-nowrap"
            >
              <Target className="w-3 h-3" />
              Snap Ideal
            </button>
          </div>

          <div className="space-y-2">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-700">AP Plane (Lateral / Medial)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {session.entryMlMm === 0
                    ? '0.0 mm (Ideal)'
                    : session.entryMlMm > 0
                      ? `+${session.entryMlMm.toFixed(1)} mm Med`
                      : `${session.entryMlMm.toFixed(1)} mm Lat`}
                </span>
              </div>
              <input
                type="range"
                data-testid="im-entry-ml-slider"
                min={-10}
                max={10}
                step={0.5}
                value={session.entryMlMm}
                aria-label="Entry point medial lateral offset in millimeters"
                onChange={(e) =>
                  onUpdateSession((prev) => ({ ...prev, entryMlMm: Number(e.target.value) }))
                }
                className="w-full h-1.5 accent-sky-600 cursor-pointer"
              />
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-700">Lateral Plane (Anterior / Posterior)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {session.entryApMm === 0
                    ? '0.0 mm (Ideal)'
                    : session.entryApMm < 0
                      ? `${session.entryApMm.toFixed(1)} mm Ant`
                      : `+${session.entryApMm.toFixed(1)} mm Post`}
                </span>
              </div>
              <input
                type="range"
                data-testid="im-entry-ap-slider"
                min={-10}
                max={10}
                step={0.5}
                value={session.entryApMm}
                aria-label="Entry point anterior posterior offset in millimeters"
                onChange={(e) =>
                  onUpdateSession((prev) => ({ ...prev, entryApMm: Number(e.target.value) }))
                }
                className="w-full h-1.5 accent-sky-600 cursor-pointer"
              />
            </div>
          </div>

          {entryEval && (
            <div
              data-testid="im-entry-evaluation"
              className={`p-2.5 rounded-md border space-y-1.5 text-[11px] ${
                entryEval.grade === 'optimal'
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : entryEval.grade === 'caution'
                    ? 'border-amber-200 bg-amber-50/80'
                    : 'border-red-200 bg-red-50/80'
              }`}
            >
              <div
                className={`font-semibold flex items-center gap-1.5 ${
                  entryEval.grade === 'optimal'
                    ? 'text-emerald-800'
                    : entryEval.grade === 'caution'
                      ? 'text-amber-800'
                      : 'text-red-800'
                }`}
              >
                {entryEval.grade === 'optimal' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : entryEval.grade === 'caution' ? (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{entryEval.statusLabel}</span>
              </div>
              <p className="text-slate-700 leading-snug">{entryEval.consequence}</p>
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/70 font-mono tabular-nums text-[10px] text-slate-700">
                <div>
                  Coronal Drift: {entryEval.expectedVarusValgusDeg > 0 ? '+' : ''}
                  {entryEval.expectedVarusValgusDeg.toFixed(1)}°
                </div>
                <div>
                  Sagittal Tilt: {entryEval.expectedProcurvatumDeg > 0 ? '+' : ''}
                  {entryEval.expectedProcurvatumDeg.toFixed(1)}°
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* STAGE 2: BALL-TIPPED GUIDEWIRE */}
      {session.stage === 'guidewire' && (
        <section
          data-testid="im-stage-guidewire-panel"
          className="pt-3 border-t border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              Ball-Tipped Guidewire Advancement
            </span>
            <button
              type="button"
              data-testid="im-advance-wire-btn"
              onClick={() => onRunAnimation('guidewire')}
              className="text-[11px] font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 whitespace-nowrap"
            >
              {animatingKind === 'guidewire' ? (
                <>
                  <Pause className="w-3 h-3" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  Advance Wire
                </>
              )}
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-600">Canal Depth</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {Math.round(session.guidewireProgress * 100)}%
                {metrics ? ` · ${Math.round(session.guidewireProgress * metrics.canalLengthMm)} mm` : ''}
              </span>
            </div>
            <input
              type="range"
              data-testid="im-guidewire-slider"
              min={0}
              max={100}
              step={2}
              value={Math.round(session.guidewireProgress * 100)}
              aria-label="Ball-tipped guidewire canal insertion depth"
              onChange={(e) =>
                onUpdateSession((prev) => ({
                  ...prev,
                  guidewireProgress: Number(e.target.value) / 100,
                }))
              }
              className="w-full h-1.5 accent-sky-600 cursor-pointer"
            />
          </div>

          {activeFractureName && reductionPct < 80 && (
            <div className="p-2 rounded border border-amber-200 bg-amber-50 text-[11px] text-amber-900 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
              <span>
                {activeFractureName} is only {reductionPct}% reduced. Reduce &amp; lock the fracture in the Fractures tab so the guidewire crosses center-center.
              </span>
            </div>
          )}

          {metrics && (
            <div className="grid grid-cols-3 gap-1.5 p-2.5 rounded-md border border-slate-200 bg-slate-50 text-[11px]">
              <div>
                <div className="text-[10px] text-slate-500">Usable Canal</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900">
                  {metrics.canalLengthMm} mm
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Isthmus</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900">
                  Ø {metrics.measuredIsthmusMm.toFixed(1)} mm
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">To Plafond</div>
                <div
                  data-testid="im-wire-plafond-readout"
                  className={`font-mono tabular-nums font-semibold ${
                    seatingTelemetry && seatingTelemetry.wireTipToPlafondMm <= 16
                      ? 'text-emerald-700'
                      : 'text-slate-900'
                  }`}
                >
                  {seatingTelemetry ? `${seatingTelemetry.wireTipToPlafondMm.toFixed(0)} mm` : '—'}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* STAGE 3: SEQUENTIAL CANAL REAMING */}
      {session.stage === 'reaming' && (
        <section
          data-testid="im-stage-reaming-panel"
          className="pt-3 border-t border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              Canal Reaming Technique
            </span>
            <div className="grid grid-cols-2 rounded border border-slate-200 overflow-hidden text-[10px]">
              <button
                type="button"
                data-testid="im-technique-reamed"
                onClick={() => onUpdateSession((prev) => ({ ...prev, reamingEnabled: true }))}
                className={`px-2 py-0.5 font-medium whitespace-nowrap ${
                  session.reamingEnabled
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Reamed
              </button>
              <button
                type="button"
                data-testid="im-technique-unreamed"
                onClick={() => onUpdateSession((prev) => ({ ...prev, reamingEnabled: false }))}
                className={`px-2 py-0.5 font-medium whitespace-nowrap ${
                  !session.reamingEnabled
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Unreamed
              </button>
            </div>
          </div>

          {metrics && (
            <div className="grid grid-cols-2 gap-2 p-2 rounded-md border border-slate-200 bg-slate-50 text-[11px]">
              <div>
                <div className="text-[10px] text-slate-500">Z-Anatomy Isthmus</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900">
                  Ø {metrics.measuredIsthmusMm.toFixed(1)} mm
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Planned Nail</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900">
                  {nailDef?.sizeVariants.find((v) => v.id === session.nailVariantId)?.label ??
                    session.nailVariantId}
                </div>
              </div>
            </div>
          )}

          {session.reamingEnabled && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Flexible Reamer Head Diameter (mm)
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {REAMER_DIAMETER_STEPS_MM.map((diam) => {
                    const isSel = Math.abs(session.reamerDiameterMm - diam) < 0.05;
                    return (
                      <button
                        key={diam}
                        type="button"
                        data-testid={`im-reamer-size-${diam}`}
                        aria-pressed={isSel}
                        onClick={() =>
                          onUpdateSession((prev) => ({
                            ...prev,
                            reamerDiameterMm: diam,
                            reamerProgress: Math.max(0.65, prev.reamerProgress),
                          }))
                        }
                        className={`px-1 py-1 rounded border font-mono tabular-nums text-[11px] font-medium transition-colors ${
                          isSel
                            ? 'border-amber-600 bg-amber-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {diam.toFixed(1)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-600">Reamer Pass Depth</span>
                  <button
                    type="button"
                    data-testid="im-run-reamer-btn"
                    onClick={() => onRunAnimation('reamer')}
                    className="text-[11px] font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 whitespace-nowrap"
                  >
                    {animatingKind === 'reamer' ? (
                      <>
                        <Pause className="w-3 h-3" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        Run Reamer
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="range"
                  data-testid="im-reamer-progress-slider"
                  min={0}
                  max={100}
                  step={2}
                  value={Math.round(session.reamerProgress * 100)}
                  aria-label="Flexible canal reamer advancement"
                  onChange={(e) =>
                    onUpdateSession((prev) => ({
                      ...prev,
                      reamerProgress: Number(e.target.value) / 100,
                    }))
                  }
                  className="w-full h-1.5 accent-amber-600 cursor-pointer"
                />
              </div>
            </>
          )}

          {reamingEval && (
            <div
              data-testid="im-reaming-evaluation"
              className={`p-2.5 rounded-md border space-y-1 text-[11px] ${
                reamingEval.status === 'optimal' || reamingEval.status === 'unreamed_ok'
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : reamingEval.status === 'over_reamed'
                    ? 'border-amber-200 bg-amber-50/80'
                    : 'border-red-200 bg-red-50/80'
              }`}
            >
              <div
                className={`font-semibold flex items-center gap-1.5 ${
                  reamingEval.status === 'optimal' || reamingEval.status === 'unreamed_ok'
                    ? 'text-emerald-800'
                    : reamingEval.status === 'over_reamed'
                      ? 'text-amber-800'
                      : 'text-red-800'
                }`}
              >
                {reamingEval.status === 'optimal' || reamingEval.status === 'unreamed_ok' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{reamingEval.statusLabel}</span>
              </div>
              <p className="text-slate-700 leading-snug">{reamingEval.detail}</p>
            </div>
          )}
        </section>
      )}

      {/* STAGE 4: CONTROURED 10° HERZOG-BEND NAIL INSERTION */}
      {session.stage === 'nail_insertion' && (
        <section
          data-testid="im-stage-nail-panel"
          className="pt-3 border-t border-slate-200 space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500 mb-1">
                Tibial Nail Size
              </label>
              <select
                aria-label="Tibial intramedullary nail size"
                data-testid="im-nail-size-select"
                value={session.nailVariantId}
                onChange={(e) =>
                  onUpdateSession((prev) => ({ ...prev, nailVariantId: e.target.value }))
                }
                className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-[11px] text-slate-900"
              >
                {(nailDef?.sizeVariants ?? []).map((v) => (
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
                aria-label="Tibial nail finish"
                value={session.nailFinish}
                onChange={(e) =>
                  onUpdateSession((prev) => ({
                    ...prev,
                    nailFinish: e.target.value as ImplantFinish,
                  }))
                }
                className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-[11px] text-slate-900"
              >
                {NAIL_FINISH_OPTIONS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-700 font-medium">Nail Seating Depth</span>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums font-semibold text-sky-800">
                  {Math.round(session.nailInsertionProgress * 100)}%
                </span>
                <button
                  type="button"
                  data-testid="im-seat-nail-btn"
                  onClick={() => onRunAnimation('nail')}
                  className="text-[11px] font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 whitespace-nowrap"
                >
                  {animatingKind === 'nail' ? (
                    <>
                      <Pause className="w-3 h-3" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      Seat Nail
                    </>
                  )}
                </button>
              </div>
            </div>
            <input
              type="range"
              data-testid="im-nail-depth-slider"
              min={8}
              max={100}
              step={2}
              value={Math.round(session.nailInsertionProgress * 100)}
              aria-label="Intramedullary nail insertion seating depth"
              onChange={(e) =>
                onUpdateSession((prev) => ({
                  ...prev,
                  nailInsertionProgress: Number(e.target.value) / 100,
                }))
              }
              className="w-full h-1.5 accent-sky-600 cursor-pointer"
            />
          </div>

          {seatingTelemetry && (
            <div
              data-testid="im-nail-seating-telemetry"
              className={`p-2.5 rounded-md border space-y-1.5 text-[11px] ${
                seatingTelemetry.seatingStatus === 'optimal'
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : seatingTelemetry.seatingStatus === 'under_seated'
                    ? 'border-amber-200 bg-amber-50/80'
                    : 'border-red-200 bg-red-50/80'
              }`}
            >
              <div
                className={`font-semibold flex items-center gap-1.5 ${
                  seatingTelemetry.seatingStatus === 'optimal'
                    ? 'text-emerald-800'
                    : seatingTelemetry.seatingStatus === 'under_seated'
                      ? 'text-amber-800'
                      : 'text-red-800'
                }`}
              >
                {seatingTelemetry.seatingStatus === 'optimal' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : seatingTelemetry.seatingStatus === 'under_seated' ? (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{seatingTelemetry.statusLabel}</span>
              </div>
              <p className="text-slate-700 leading-snug">{seatingTelemetry.detail}</p>
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/70 font-mono tabular-nums text-[10px] text-slate-800">
                <div>Tip-to-Plafond: {seatingTelemetry.nailTipToPlafondMm.toFixed(1)} mm</div>
                <div>
                  Prox Recess:{' '}
                  {seatingTelemetry.proximalRecessMm >= 0
                    ? `+${seatingTelemetry.proximalRecessMm.toFixed(1)}`
                    : seatingTelemetry.proximalRecessMm.toFixed(1)}{' '}
                  mm
                </div>
              </div>
            </div>
          )}

          {reamingEval && (
            <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
              <strong className="text-slate-900">Canal Fit:</strong> {reamingEval.statusLabel} (
              {reamingEval.clearanceMm >= 0 ? `+${reamingEval.clearanceMm.toFixed(1)}` : reamingEval.clearanceMm.toFixed(1)}{' '}
              mm)
            </div>
          )}
        </section>
      )}

      {/* STAGE 5: PROXIMAL AIMING-JIG & DISTAL MULTIPLANAR LOCKING */}
      {session.stage === 'locking' && (
        <section
          data-testid="im-stage-locking-panel"
          className="pt-3 border-t border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">
              Interlocking Bolts
            </span>
            {safetySummary && (
              <span
                data-testid="im-locking-safety-summary"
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

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="im-toggle-rays-btn"
              aria-pressed={showTrajectoryRays}
              onClick={onToggleTrajectoryRays}
              className={`px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                showTrajectoryRays
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
              {showTrajectoryRays ? 'Rays On' : 'Show Rays'}
            </button>
            <button
              type="button"
              data-testid="im-perfect-circles-btn"
              onClick={() => onSelectCameraPreset(activeCameraPreset === 'lateral' ? 'ap' : 'lateral')}
              className="px-2 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
            >
              <Camera className="w-3 h-3 shrink-0" />
              {activeCameraPreset === 'lateral' ? 'AP Circles' : 'Lat Circles'}
            </button>
          </div>

          {/* Proximal Bolts Group */}
          <div className="space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Proximal Aiming-Jig Bolts (5.0 mm)
            </div>
            {proximalBolts.map((b) => {
              const rep = reportByHole.get(b.holeId);
              const isSel = selectedBoltHoleId === b.holeId;
              return (
                <div
                  key={b.holeId}
                  className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border text-[11px] ${
                    isSel ? 'border-sky-500 bg-sky-50/70' : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={b.enabled}
                    aria-label={`Toggle ${b.label}`}
                    onChange={() => onToggleBoltEnabled(b.holeId)}
                    className="accent-sky-600 shrink-0"
                  />
                  <button
                    type="button"
                    data-testid={`im-bolt-${b.holeId}`}
                    onClick={() => setSelectedBoltHoleId(isSel ? null : b.holeId)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="font-medium text-slate-900 truncate">{b.label}</div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500 flex items-center gap-1.5">
                      <span>{b.lengthMm} mm</span>
                      <span aria-hidden="true">·</span>
                      <span className={rep ? boltStatusTone(rep.status) : 'text-slate-400'}>
                        {b.enabled ? (rep?.statusLabel ?? 'Active') : 'Unlocked'}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Distal Multiplanar Bolts Group */}
          <div className="space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Distal Multiplanar Bolts (4.0 mm)
            </div>
            {distalBolts.map((b) => {
              const rep = reportByHole.get(b.holeId);
              const isSel = selectedBoltHoleId === b.holeId;
              return (
                <div
                  key={b.holeId}
                  className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border text-[11px] ${
                    isSel ? 'border-sky-500 bg-sky-50/70' : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={b.enabled}
                    aria-label={`Toggle ${b.label}`}
                    onChange={() => onToggleBoltEnabled(b.holeId)}
                    className="accent-sky-600 shrink-0"
                  />
                  <button
                    type="button"
                    data-testid={`im-bolt-${b.holeId}`}
                    onClick={() => setSelectedBoltHoleId(isSel ? null : b.holeId)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="font-medium text-slate-900 truncate">{b.label}</div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500 flex items-center gap-1.5">
                      <span>{b.lengthMm} mm</span>
                      <span aria-hidden="true">·</span>
                      <span className={rep ? boltStatusTone(rep.status) : 'text-slate-400'}>
                        {b.enabled ? (rep?.statusLabel ?? 'Active') : 'Unlocked'}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Fine Bolt Length & Trajectory Controls */}
          {selectedBolt && selectedBoltSpec && (
            <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-900 truncate">{selectedBolt.label}</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {selectedBolt.lengthMm} mm
                </span>
              </div>
              <input
                type="range"
                min={selectedBoltSpec.minLengthMm}
                max={selectedBoltSpec.maxLengthMm}
                step={2}
                value={selectedBolt.lengthMm}
                aria-label={`${selectedBolt.label} length`}
                onChange={(e) => onChangeBoltLength(selectedBolt.holeId, Number(e.target.value))}
                className="w-full h-1.5 accent-sky-600 cursor-pointer"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-600">
                    <span>Pitch</span>
                    <span className="font-mono tabular-nums">{selectedBolt.pitchDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={1}
                    value={selectedBolt.pitchDeg}
                    aria-label={`${selectedBolt.label} pitch`}
                    onChange={(e) =>
                      onChangeBoltAngle(selectedBolt.holeId, 'pitchDeg', Number(e.target.value))
                    }
                    className="w-full h-1.5 accent-sky-600 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-600">
                    <span>Yaw</span>
                    <span className="font-mono tabular-nums">{selectedBolt.yawDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={1}
                    value={selectedBolt.yawDeg}
                    aria-label={`${selectedBolt.label} yaw`}
                    onChange={(e) =>
                      onChangeBoltAngle(selectedBolt.holeId, 'yawDeg', Number(e.target.value))
                    }
                    className="w-full h-1.5 accent-sky-600 cursor-pointer"
                  />
                </div>
              </div>
              {selectedBoltReport && (
                <div className="pt-1 border-t border-slate-200 text-[10px] space-y-0.5">
                  <div className={`font-semibold ${boltStatusTone(selectedBoltReport.status)}`}>
                    {selectedBoltReport.statusLabel} — {selectedBoltReport.detailMessage}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* STAGE 6: FINAL ALIGNMENT & C-ARM FLUOROSCOPIC INSPECTION */}
      {session.stage === 'inspection' && (
        <section
          data-testid="im-stage-inspection-panel"
          className="pt-3 border-t border-slate-200 space-y-3"
        >
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-900">
              C-Arm Radiograph Verification
            </span>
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
                  data-testid={`im-carm-view-${v.key}`}
                  onClick={() => onSelectCameraPreset(v.key)}
                  className={`px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1 whitespace-nowrap ${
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
          </div>

          {/* Complete Construct Audit Checklist */}
          <div
            data-testid="im-final-audit-checklist"
            className="p-2.5 rounded-md border border-slate-200 bg-slate-50 space-y-1.5 text-[11px]"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Final Construct Verification
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Proximal Entry</span>
              <span
                className={`font-medium ${
                  entryEval?.grade === 'optimal'
                    ? 'text-emerald-700'
                    : entryEval?.grade === 'caution'
                      ? 'text-amber-700'
                      : 'text-red-700'
                }`}
              >
                {entryEval?.statusLabel ?? 'Optimal'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Canal Fit</span>
              <span
                className={`font-medium ${
                  reamingEval?.status === 'optimal' || reamingEval?.status === 'unreamed_ok'
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {reamingEval?.statusLabel ?? 'Verified'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Nail Seating</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {Math.round(session.nailInsertionProgress * 100)}%
                {seatingTelemetry
                  ? ` · ${seatingTelemetry.nailTipToPlafondMm.toFixed(1)} mm to plafond`
                  : ''}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Interlocking Bolts</span>
              <span
                data-testid="im-final-bolt-status"
                className={`font-mono tabular-nums font-semibold ${
                  safetySummary?.overallStatus === 'critical'
                    ? 'text-red-700'
                    : safetySummary?.overallStatus === 'warning'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {safetySummary
                  ? `${safetySummary.safeCount}/${safetySummary.totalActiveScrews} Safe`
                  : `${session.bolts.filter((b) => b.enabled).length} Active`}
              </span>
            </div>
          </div>

          {/* Save IM Nailing Case Locally */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <span className="text-xs font-semibold text-slate-900">
              Saved IM Nailing Cases (Local)
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={caseName}
                onChange={(e) => setCaseName(e.target.value)}
                placeholder="Name this IM nail construct..."
                aria-label="IM nailing case name"
                className="flex-1 min-w-0 px-2 py-1.5 rounded border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                data-testid="save-im-case-btn"
                onClick={() => {
                  const trimmed = caseName.trim();
                  onSaveCase(trimmed || `Tibial IM Nail (${session.nailVariantId})`);
                  setCaseName('');
                }}
                className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Save className="w-3 h-3" />
                Save
              </button>
            </div>
            {savedCases.length > 0 && (
              <div className="space-y-1">
                {savedCases.map((sc) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded border border-slate-200 bg-white text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onLoadCase(sc)}
                      className="flex-1 min-w-0 text-left hover:text-sky-700"
                    >
                      <div className="font-medium text-slate-900 truncate">{sc.name}</div>
                      <div className="text-[10px] font-mono tabular-nums text-slate-500">
                        {sc.session.nailVariantId} · Ø{sc.session.reamerDiameterMm}mm ream
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete saved IM case ${sc.name}`}
                      onClick={() => onDeleteCase(sc.id)}
                      className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Stage Prev / Next Step Footer */}
      <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={stageIdx <= 0}
          onClick={() => onSelectStage(IM_NAILING_STAGES[Math.max(0, stageIdx - 1)].id)}
          className="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 disabled:opacity-40 whitespace-nowrap"
        >
          Previous Stage
        </button>
        <button
          type="button"
          data-testid="im-next-stage-btn"
          disabled={stageIdx >= IM_NAILING_STAGES.length - 1}
          onClick={() =>
            onSelectStage(
              IM_NAILING_STAGES[Math.min(IM_NAILING_STAGES.length - 1, stageIdx + 1)].id,
            )
          }
          className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium disabled:opacity-40 whitespace-nowrap"
        >
          {stageIdx < IM_NAILING_STAGES.length - 1
            ? `Next: ${IM_NAILING_STAGES[stageIdx + 1].shortLabel}`
            : 'Completed'}
        </button>
      </div>
    </div>
  );
}
