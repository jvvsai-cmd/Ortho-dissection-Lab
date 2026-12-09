import { useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Save,
  Scissors,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  REDUCTION_MANEUVER_PRESETS,
  ZERO_FRAGMENT_DELTA,
  computeEffectiveFragmentDelta,
  evaluateReductionTelemetry,
  getAllFragmentsForFracture,
} from '../bodybook';
import type {
  FragmentTransformDelta,
  OrthopaedicFracturePattern,
  RadiographicViewKey,
  ReductionManeuverId,
  SavedFractureCase,
} from '../bodybook';

interface FractureWorkbenchPanelProps {
  regionName: string;
  regionFractures: readonly OrthopaedicFracturePattern[];
  activeFracture: OrthopaedicFracturePattern | null;
  reductionProgress: number;
  fragmentOverrides: Readonly<Record<string, Partial<FragmentTransformDelta>>>;
  selectedFragmentId: string | null;
  showFractureLines: boolean;
  compareGhost: boolean;
  tintFragments: boolean;
  ghostSoftTissue: boolean;
  hideSoftTissueToggle?: boolean;
  activeViewKey: RadiographicViewKey | null;
  reductionLocked: boolean;
  activeDemoId: ReductionManeuverId | null;
  demoPlaying: boolean;
  demoProgress: number;
  demoPhaseLabel: string | null;
  demoPhaseDetail: string | null;
  savedCases: readonly SavedFractureCase[];
  onSelectFracture: (fractureId: string) => void;
  onClearFracture: () => void;
  onChangeReduction: (progress: number) => void;
  onToggleReductionLock: () => void;
  onStartReductionDemo: (maneuverId: ReductionManeuverId) => void;
  onJumpReductionDemoPhase: (maneuverId: ReductionManeuverId, targetT: number) => void;
  onToggleDemoPlay: () => void;
  onStopReductionDemo: () => void;
  onSelectFragment: (fragmentId: string | null) => void;
  onChangeFragmentOverride: (
    fragmentId: string,
    axis: keyof FragmentTransformDelta,
    value: number,
  ) => void;
  onResetFragment: (fragmentId: string) => void;
  onResetAllOverrides: () => void;
  onToggleFractureLines: () => void;
  onToggleCompareGhost: () => void;
  onToggleTintFragments: () => void;
  onToggleGhostSoftTissue: () => void;
  onSelectRadiographicView: (view: RadiographicViewKey) => void;
  onOpenRecommendedApproach?: (approachId: string) => void;
  onSaveCase: (name: string) => void;
  onLoadCase: (saved: SavedFractureCase) => void;
  onDeleteCase: (id: string) => void;
}

const TRANSLATION_AXES: {
  key: keyof FragmentTransformDelta;
  label: string;
  negLabel: string;
  posLabel: string;
}[] = [
  { key: 'txMm', label: 'Medial / Lateral', negLabel: 'Lat', posLabel: 'Med' },
  { key: 'tyMm', label: 'Anterior / Posterior', negLabel: 'Ant', posLabel: 'Post' },
  { key: 'tzMm', label: 'Proximal / Distal', negLabel: 'Dist', posLabel: 'Prox' },
];

const ROTATION_AXES: {
  key: keyof FragmentTransformDelta;
  label: string;
}[] = [
  { key: 'rxDeg', label: 'Flexion / Extension' },
  { key: 'ryDeg', label: 'Varus / Valgus' },
  { key: 'rzDeg', label: 'Axial Rotation' },
];

export function FractureWorkbenchPanel({
  regionName,
  regionFractures,
  activeFracture,
  reductionProgress,
  fragmentOverrides,
  selectedFragmentId,
  showFractureLines,
  compareGhost,
  tintFragments,
  ghostSoftTissue,
  hideSoftTissueToggle = false,
  activeViewKey,
  reductionLocked,
  activeDemoId,
  demoPlaying,
  demoProgress,
  demoPhaseLabel,
  demoPhaseDetail,
  savedCases,
  onSelectFracture,
  onClearFracture,
  onChangeReduction,
  onToggleReductionLock,
  onStartReductionDemo,
  onJumpReductionDemoPhase,
  onToggleDemoPlay,
  onStopReductionDemo,
  onSelectFragment,
  onChangeFragmentOverride,
  onResetFragment,
  onResetAllOverrides,
  onToggleFractureLines,
  onToggleCompareGhost,
  onToggleTintFragments,
  onToggleGhostSoftTissue,
  onSelectRadiographicView,
  onOpenRecommendedApproach,
  onSaveCase,
  onLoadCase,
  onDeleteCase,
}: FractureWorkbenchPanelProps) {
  const [caseName, setCaseName] = useState('');

  if (!activeFracture) {
    return (
      <div data-testid="fracture-lab-empty" className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-slate-900">
            3D Orthopaedic Fracture Engine · {regionName}
          </h3>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Select a fracture pattern below or from the left sidebar to split the authentic
            Z-Anatomy bone into manipulable 3D fragments with cancellous cross-sections,
            cortical fracture lines, and anatomic reduction comparison.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {regionName} Patterns ({regionFractures.length})
          </div>
          {regionFractures.map((fx) => (
            <button
              key={fx.id}
              type="button"
              data-testid={`fracture-card-${fx.id}`}
              onClick={() => onSelectFracture(fx.id)}
              className="w-full text-left px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 hover:border-sky-400 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 truncate">
                  {fx.shortName}
                </span>
                <span className="text-[10px] font-mono text-sky-700 shrink-0">
                  {fx.aoCode}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {fx.classification}
              </p>
            </button>
          ))}
        </div>

        {savedCases.length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Saved Configurations ({savedCases.length})
            </div>
            {savedCases.map((sc) => (
              <div
                key={sc.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onLoadCase(sc)}
                  className="flex-1 min-w-0 text-left hover:text-sky-700"
                >
                  <div className="font-medium text-slate-900 truncate">{sc.name}</div>
                  <div className="text-[10px] font-mono text-slate-500 tabular-nums">
                    {Math.round(sc.reductionProgress * 100)}% reduced{sc.reductionLocked ? ' · Locked' : ''}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCase(sc.id)}
                  aria-label={`Delete saved configuration ${sc.name}`}
                  className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const allFragments = getAllFragmentsForFracture(activeFracture);
  const telemetry = evaluateReductionTelemetry(
    allFragments,
    reductionProgress,
    fragmentOverrides,
    activeFracture.articular,
  );
  const preOpTelemetry = evaluateReductionTelemetry(
    allFragments,
    0,
    {},
    activeFracture.articular,
  );
  const telemetryById = new Map(telemetry.perFragment.map((p) => [p.id, p]));
  const activeDemoPreset = activeDemoId
    ? REDUCTION_MANEUVER_PRESETS.find((p) => p.id === activeDemoId) ?? null
    : null;

  const activeFragMeta =
    allFragments.find((f) => f.id === selectedFragmentId) ??
    allFragments.find((f) => f.role !== 'reference') ??
    allFragments[0] ??
    null;

  const activeFragOverride = activeFragMeta
    ? fragmentOverrides[activeFragMeta.id] ?? {}
    : {};
  const activeFragEffective = activeFragMeta
    ? computeEffectiveFragmentDelta(
        activeFragMeta.defaultDisplacement,
        reductionProgress,
        activeFragOverride,
      )
    : ZERO_FRAGMENT_DELTA;

  const hasAnyOverride = Object.keys(fragmentOverrides).length > 0;
  const reductionPct = Math.round(reductionProgress * 100);

  const statusColorClass =
    telemetry.status === 'Anatomic'
      ? 'text-emerald-700'
      : telemetry.status === 'Acceptable'
        ? 'text-amber-700'
        : 'text-red-700';

  const handleSaveSubmit = () => {
    const trimmed = caseName.trim() || `${activeFracture.shortName} (${reductionPct}%)`;
    onSaveCase(trimmed);
    setCaseName('');
  };

  return (
    <div data-testid="fracture-lab-active" className="space-y-4">
      {/* Header & Unboxed Clinical Metadata */}
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-slate-900 leading-snug">
              {activeFracture.name}
            </h3>
            <p className="text-[11px] font-mono text-slate-600 mt-0.5">
              {activeFracture.aoCode} · {activeFracture.articular ? 'Intra-Articular' : 'Extra-Articular'} · {allFragments.length} Fragments
            </p>
          </div>
          <button
            type="button"
            onClick={onClearFracture}
            aria-label="Exit fracture simulation"
            title="Restore intact bone"
            className="p-1 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clinical Radiographic Views: AP / Lateral / Oblique */}
        <div className="flex items-center gap-1 pt-0.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1 mr-1">
            <Camera className="w-3 h-3" />
            Views
          </span>
          {(['ap', 'lateral', 'oblique'] as RadiographicViewKey[]).map((vk) => (
            <button
              key={vk}
              type="button"
              data-testid={`radiographic-view-${vk}`}
              onClick={() => onSelectRadiographicView(vk)}
              className={`flex-1 px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                activeViewKey === vk
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {vk === 'ap' ? 'AP' : vk === 'lateral' ? 'Lateral' : 'Oblique'}
            </button>
          ))}
        </div>
      </div>

      {/* Live Tabular Alignment Telemetry */}
      <div
        data-testid="fracture-alignment-telemetry"
        className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2"
      >
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold uppercase tracking-wider text-slate-500">
            Alignment Telemetry
          </span>
          <span
            data-testid="fracture-alignment-status"
            className={`font-semibold ${statusColorClass}`}
          >
            {telemetry.status}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-0.5 border-t border-slate-200/80">
          <div>
            <div className="text-[10px] text-slate-500">Max Disp</div>
            <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
              {telemetry.maxDisplacementMm.toFixed(1)} mm
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Max Ang</div>
            <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
              {telemetry.maxAngulationDeg.toFixed(1)}°
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Shortening</div>
            <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
              {telemetry.shorteningMm.toFixed(1)} mm
            </div>
          </div>
        </div>
        {(reductionPct > 0 || compareGhost) && (
          <div
            data-testid="fracture-prepost-delta"
            className="grid grid-cols-3 gap-2 pt-1.5 border-t border-slate-200/80 text-[10px] font-mono tabular-nums"
          >
            <div className="text-slate-600">
              Pre: {preOpTelemetry.maxDisplacementMm.toFixed(1)}
              <span className="text-emerald-700 font-semibold">
                {' '}
                (
                {telemetry.maxDisplacementMm - preOpTelemetry.maxDisplacementMm <= 0
                  ? `${(telemetry.maxDisplacementMm - preOpTelemetry.maxDisplacementMm).toFixed(1)}`
                  : `+${(telemetry.maxDisplacementMm - preOpTelemetry.maxDisplacementMm).toFixed(1)}`}
                )
              </span>
            </div>
            <div className="text-slate-600">
              Pre: {preOpTelemetry.maxAngulationDeg.toFixed(1)}°
              <span className="text-emerald-700 font-semibold">
                {' '}
                (
                {telemetry.maxAngulationDeg - preOpTelemetry.maxAngulationDeg <= 0
                  ? `${(telemetry.maxAngulationDeg - preOpTelemetry.maxAngulationDeg).toFixed(1)}°`
                  : `+${(telemetry.maxAngulationDeg - preOpTelemetry.maxAngulationDeg).toFixed(1)}°`}
                )
              </span>
            </div>
            <div className="text-slate-600">
              Pre: {preOpTelemetry.shorteningMm.toFixed(1)}
              <span className="text-emerald-700 font-semibold">
                {' '}
                (
                {telemetry.shorteningMm - preOpTelemetry.shorteningMm <= 0
                  ? `${(telemetry.shorteningMm - preOpTelemetry.shorteningMm).toFixed(1)}`
                  : `+${(telemetry.shorteningMm - preOpTelemetry.shorteningMm).toFixed(1)}`}
                )
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Master Fracture Reduction Slider, Lock & Predefined Demonstrations */}
      <div className="p-3 rounded-lg border border-sky-200 bg-sky-50/60 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="master-reduction-slider"
            className="text-xs font-semibold text-slate-900"
          >
            Fracture Reduction
          </label>
          <div className="flex items-center gap-2">
            <span
              data-testid="reduction-percent-readout"
              className="text-xs font-mono font-semibold text-sky-800 tabular-nums"
            >
              {reductionPct}%
            </span>
            <button
              type="button"
              data-testid="toggle-reduction-lock-btn"
              aria-pressed={reductionLocked}
              onClick={onToggleReductionLock}
              className={`px-2 py-0.5 rounded border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                reductionLocked
                  ? 'bg-emerald-700 border-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {reductionLocked ? (
                <>
                  <Lock className="w-3 h-3 shrink-0" />
                  Locked
                </>
              ) : (
                <>
                  <Unlock className="w-3 h-3 shrink-0" />
                  Lock
                </>
              )}
            </button>
          </div>
        </div>

        {reductionLocked && (
          <p
            data-testid="reduction-locked-banner"
            className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1 leading-snug"
          >
            Reduction Locked — fragment transforms frozen for plate &amp; IM nail fixation. Unlock to adjust.
          </p>
        )}

        <input
          id="master-reduction-slider"
          data-testid="master-reduction-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          disabled={reductionLocked}
          value={reductionPct}
          onChange={(e) => onChangeReduction(Number(e.target.value) / 100)}
          className="w-full accent-sky-600 disabled:opacity-45 disabled:cursor-not-allowed"
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="btn-preop-displaced"
            disabled={reductionLocked}
            onClick={() => {
              onStopReductionDemo();
              onResetAllOverrides();
              onChangeReduction(0);
            }}
            className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
              reductionPct === 0 && !hasAnyOverride
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Pre-Op Displaced
          </button>
          <button
            type="button"
            data-testid="btn-anatomic-reduced"
            disabled={reductionLocked}
            onClick={() => {
              onStopReductionDemo();
              onResetAllOverrides();
              onChangeReduction(1);
            }}
            className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
              reductionPct === 100 && !hasAnyOverride
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Anatomic Reduced
          </button>
        </div>

        {/* Predefined Staged Reduction Demonstrations */}
        <div
          data-testid="reduction-demo-controls"
          className="pt-2 border-t border-sky-200/70 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              Reduction Demonstrations
            </span>
            {activeDemoId && (
              <button
                type="button"
                data-testid="play-reduction-demo-btn"
                disabled={reductionLocked}
                onClick={onToggleDemoPlay}
                className="text-[11px] font-medium text-sky-700 hover:text-sky-900 flex items-center gap-1 whitespace-nowrap disabled:opacity-45"
              >
                {demoPlaying ? (
                  <>
                    <Pause className="w-3 h-3" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    {reductionPct >= 99 ? 'Replay' : 'Resume'}
                  </>
                )}
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1">
            {REDUCTION_MANEUVER_PRESETS.map((preset) => {
              const isSelected = activeDemoId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`demo-${preset.id}`}
                  disabled={reductionLocked}
                  title={preset.name}
                  onClick={() => onStartReductionDemo(preset.id)}
                  className={`px-1.5 py-1 rounded border text-[10px] font-medium transition-colors whitespace-nowrap truncate disabled:opacity-45 disabled:cursor-not-allowed ${
                    isSelected
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {preset.shortName}
                </button>
              );
            })}
          </div>
          {activeDemoId && activeDemoPreset && demoPhaseLabel && (
            <div
              data-testid="reduction-demo-phase"
              className="text-[11px] bg-white border border-sky-200 rounded px-2 py-1.5 space-y-1.5"
            >
              <div className="grid grid-cols-3 gap-1">
                {activeDemoPreset.phases.map((ph, idx) => {
                  const targetT = ph.endT;
                  const isCurrent =
                    demoProgress >= ph.startT &&
                    (demoProgress <= ph.endT || idx === activeDemoPreset.phases.length - 1);
                  const isDone = demoProgress > ph.endT;
                  return (
                    <button
                      key={ph.label}
                      type="button"
                      data-testid={`demo-phase-step-${idx}`}
                      disabled={reductionLocked}
                      onClick={() => onJumpReductionDemoPhase(activeDemoId, targetT)}
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap truncate transition-colors disabled:opacity-45 ${
                        isCurrent
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : isDone
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Phase {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-0.5">
                <div className="font-semibold text-sky-900">{demoPhaseLabel}</div>
                {demoPhaseDetail && (
                  <div className="text-[10px] text-slate-600 leading-snug">{demoPhaseDetail}</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Visual Overlay Toggles */}
        <div
          className={`grid gap-1.5 pt-1 border-t border-sky-200/70 ${
            hideSoftTissueToggle ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          <button
            type="button"
            data-testid="btn-compare-ghost"
            aria-pressed={compareGhost}
            onClick={onToggleCompareGhost}
            className={`px-2 py-1 rounded border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
              compareGhost
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3 h-3 shrink-0" />
            {hideSoftTissueToggle ? 'Ghost' : 'Compare Ghost'}
          </button>
          <button
            type="button"
            data-testid="btn-fracture-lines"
            aria-pressed={showFractureLines}
            onClick={onToggleFractureLines}
            className={`px-2 py-1 rounded border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
              showFractureLines
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {showFractureLines ? <Eye className="w-3 h-3 shrink-0" /> : <EyeOff className="w-3 h-3 shrink-0" />}
            {hideSoftTissueToggle ? 'Lines' : 'Fracture Lines'}
          </button>
          <button
            type="button"
            aria-pressed={tintFragments}
            onClick={onToggleTintFragments}
            className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
              tintFragments
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {hideSoftTissueToggle ? 'Tint' : 'Fragment Tint'}
          </button>
          {!hideSoftTissueToggle && (
            <button
              type="button"
              aria-pressed={ghostSoftTissue}
              onClick={onToggleGhostSoftTissue}
              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                ghostSoftTissue
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Ghost Muscles
            </button>
          )}
        </div>
      </div>

      {/* Bone Fragments List (Click in list or 3D to select) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Bone Fragments ({allFragments.length})
          </h4>
          {hasAnyOverride && !reductionLocked && (
            <button
              type="button"
              onClick={onResetAllOverrides}
              className="text-[11px] font-medium text-sky-700 hover:underline"
            >
              Reset Offsets
            </button>
          )}
        </div>
        <div
          data-testid="fracture-fragment-list"
          className="border border-slate-200 rounded-lg divide-y divide-slate-100 overflow-hidden bg-white"
        >
          {allFragments.map((frag) => {
            const isSel = activeFragMeta?.id === frag.id;
            const stats = telemetryById.get(frag.id);
            return (
              <button
                key={frag.id}
                type="button"
                data-fragment-id={frag.id}
                aria-pressed={isSel}
                onClick={() => onSelectFragment(frag.id)}
                className={`w-full px-2.5 py-2 text-left transition-colors flex items-center justify-between gap-2 ${
                  isSel ? 'bg-amber-50 text-slate-950' : 'bg-white hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-sm border border-slate-400/50 shrink-0 ${
                      frag.role === 'reference'
                        ? 'bg-[#e6dfd1]'
                        : frag.role === 'articular'
                          ? 'bg-[#f4c686]'
                          : frag.role === 'wedge'
                            ? 'bg-[#a7d4e8]'
                            : frag.role === 'avulsion'
                              ? 'bg-[#d9b8e6]'
                              : 'bg-[#e8b698]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className={`text-xs truncate ${isSel ? 'font-semibold' : 'font-medium'}`}>
                      {frag.label}
                    </div>
                    <div className="text-[10px] text-slate-500 capitalize">
                      {frag.role}
                    </div>
                  </div>
                </div>
                {stats && (
                  <div className="text-[10px] font-mono text-slate-600 tabular-nums shrink-0 text-right">
                    <div>{stats.displacementMm.toFixed(1)} mm</div>
                    <div>{stats.angulationDeg.toFixed(0)}°</div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Fragment 6-DOF Surgeon Manipulation Sliders */}
      {activeFragMeta && (
        <div
          data-testid="fragment-6dof-controls"
          className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900 truncate">
              Manipulate · {activeFragMeta.label}
            </span>
            <button
              type="button"
              disabled={reductionLocked}
              onClick={() => onResetFragment(activeFragMeta.id)}
              className="text-[11px] font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3 h-3" />
              Zero
            </button>
          </div>

          {activeFragMeta.deformingForce && (
            <p className="text-[11px] text-slate-600 leading-snug">
              <strong className="text-slate-800">Deforming pull:</strong>{' '}
              {activeFragMeta.deformingForce}
            </p>
          )}

          <div className="space-y-1.5 pt-1 border-t border-slate-200">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Translation Offset (mm)
            </div>
            {TRANSLATION_AXES.map((ax) => {
              const overrideVal = activeFragOverride[ax.key] ?? 0;
              const effectiveVal = activeFragEffective[ax.key];
              return (
                <div key={ax.key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-700">{ax.label}</span>
                    <span className="font-mono text-slate-800 tabular-nums">
                      {effectiveVal >= 0 ? `+${effectiveVal.toFixed(1)}` : effectiveVal.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-25}
                    max={25}
                    step={0.5}
                    disabled={reductionLocked}
                    value={overrideVal}
                    aria-label={`${activeFragMeta.label} ${ax.label}`}
                    onChange={(e) =>
                      onChangeFragmentOverride(
                        activeFragMeta.id,
                        ax.key,
                        Number(e.target.value),
                      )
                    }
                    className="w-full accent-amber-600 disabled:opacity-45 disabled:cursor-not-allowed"
                  />
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-200">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Angulation &amp; Rotation (°)
            </div>
            {ROTATION_AXES.map((ax) => {
              const overrideVal = activeFragOverride[ax.key] ?? 0;
              const effectiveVal = activeFragEffective[ax.key];
              return (
                <div key={ax.key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-700">{ax.label}</span>
                    <span className="font-mono text-slate-800 tabular-nums">
                      {effectiveVal >= 0 ? `+${effectiveVal.toFixed(0)}` : effectiveVal.toFixed(0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    disabled={reductionLocked}
                    value={overrideVal}
                    aria-label={`${activeFragMeta.label} ${ax.label}`}
                    onChange={(e) =>
                      onChangeFragmentOverride(
                        activeFragMeta.id,
                        ax.key,
                        Number(e.target.value),
                      )
                    }
                    className="w-full accent-amber-600 disabled:opacity-45 disabled:cursor-not-allowed"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Clinical Mechanism, Forces, Pearl & Approach Bridge */}
      <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-2 text-[11px]">
        <div>
          <span className="font-semibold text-slate-900">Mechanism: </span>
          <span className="text-slate-700 leading-relaxed">{activeFracture.mechanism}</span>
        </div>
        <div>
          <span className="font-semibold text-slate-900">Deforming Forces: </span>
          <span className="text-slate-700 leading-relaxed">{activeFracture.deformingForces}</span>
        </div>
        <div>
          <span className="font-semibold text-slate-900">Surgical Pearl: </span>
          <span className="text-slate-700 leading-relaxed">{activeFracture.clinicalPearl}</span>
        </div>
        {activeFracture.recommendedApproachId && onOpenRecommendedApproach && (
          <button
            type="button"
            onClick={() => onOpenRecommendedApproach(activeFracture.recommendedApproachId!)}
            className="w-full mt-1 px-2.5 py-1.5 rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <Scissors className="w-3.5 h-3.5 shrink-0" />
            Overlay Recommended Surgical Approach
          </button>
        )}
      </div>

      {/* Save / Restore Custom Fracture Configurations (Local Browser Storage) */}
      <div
        data-testid="saved-fracture-cases"
        className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2"
      >
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Saved Configurations (Local Browser)
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={caseName}
            onChange={(e) => setCaseName(e.target.value)}
            placeholder="Preset name (e.g. Pilon Pre-Op)..."
            aria-label="Fracture configuration name"
            className="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-sky-600"
          />
          <button
            type="button"
            data-testid="btn-save-fracture-case"
            onClick={handleSaveSubmit}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1 shrink-0"
          >
            <Save className="w-3 h-3" />
            Save
          </button>
        </div>

        {savedCases.length > 0 && (
          <div className="space-y-1 max-h-36 overflow-y-auto pt-1">
            {savedCases.map((sc) => (
              <div
                key={sc.id}
                className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white border border-slate-200 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => onLoadCase(sc)}
                  className="flex-1 min-w-0 text-left hover:text-sky-700"
                >
                  <div className="font-medium text-slate-900 truncate">{sc.name}</div>
                  <div className="text-[10px] font-mono text-slate-500 tabular-nums">
                    {Math.round(sc.reductionProgress * 100)}% reduced{sc.reductionLocked ? ' · Locked' : ''}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCase(sc.id)}
                  aria-label={`Delete ${sc.name}`}
                  className="p-0.5 text-slate-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Educational Provenance Notice */}
      <p className="text-[10px] text-slate-500 leading-relaxed">
        Educational orthopaedic simulation on Z-Anatomy meshes (CC BY-SA 4.0) — not intended for clinical treatment decisions.
      </p>
    </div>
  );
}
