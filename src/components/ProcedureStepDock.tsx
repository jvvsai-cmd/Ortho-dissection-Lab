import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { SurgicalProcedureDefinition } from '../bodybook';

interface ProcedureStepDockProps {
  procedure: SurgicalProcedureDefinition;
  stepIndex: number;
  isPlaying: boolean;
  fluoroscopyMode: boolean;
  onSelectStep: (index: number) => void;
  onTogglePlay: () => void;
  onReplayStep: () => void;
  onExit: () => void;
}

/**
 * Collapsible Bottom Surgical Procedure Dock (Phase 5 & 6).
 * Uses solid/opaque dark backing (zero `backdrop-filter` over WebGL) and collapses cleanly
 * so the central 3D surgical specimen remains 100% unobstructed.
 */
export function ProcedureStepDock({
  procedure,
  stepIndex,
  isPlaying,
  fluoroscopyMode,
  onSelectStep,
  onTogglePlay,
  onReplayStep,
  onExit,
}: ProcedureStepDockProps) {
  const [collapsed, setCollapsed] = useState(false);
  const total = procedure.steps.length;
  const step = procedure.steps[Math.max(0, Math.min(total - 1, stepIndex))];

  if (collapsed) {
    return (
      <div
        data-testid="procedure-dock-collapsed"
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0f172a] border border-slate-700 text-slate-100 shadow-lg"
      >
        <span className="text-xs font-mono tabular-nums text-sky-400 whitespace-nowrap">
          Step {stepIndex + 1}/{total}
        </span>
        <span className="text-xs font-medium text-slate-100 truncate max-w-[220px]">
          {step.title}
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand surgical procedure controls"
          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <ChevronUp className="w-3.5 h-3.5" />
          Show Controls
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="procedure-step-dock"
      className={`absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(680px,calc(100%-24px))] rounded-lg border shadow-xl px-3.5 py-2.5 ${
        fluoroscopyMode
          ? 'bg-slate-950/95 border-slate-700 text-slate-100'
          : 'bg-[#0f172a]/95 border-slate-700/90 text-slate-100'
      }`}
    >
      {/* Top Row: Step Title + Playback Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="font-mono tabular-nums text-sky-400 font-semibold whitespace-nowrap">
              Step {stepIndex + 1} / {total}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-300 whitespace-nowrap">
              {step.phaseLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-400 truncate">
              {procedure.aoCode}
            </span>
          </div>
          <h4 className="text-xs font-semibold text-white truncate mt-0.5">
            {step.title}
          </h4>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="procedure-prev-btn"
            aria-label="Previous surgical step"
            disabled={stepIndex <= 0}
            onClick={() => onSelectStep(Math.max(0, stepIndex - 1))}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="procedure-play-btn"
            aria-label={isPlaying ? 'Pause procedure' : 'Play procedure'}
            onClick={onTogglePlay}
            className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            data-testid="procedure-next-btn"
            aria-label="Next surgical step"
            disabled={stepIndex >= total - 1}
            onClick={() => onSelectStep(Math.min(total - 1, stepIndex + 1))}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="procedure-replay-btn"
            aria-label="Replay current step"
            onClick={onReplayStep}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
            title="Replay step"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Collapse procedure controls"
            onClick={() => setCollapsed(true)}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
            title="Hide controls"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Exit surgical procedure"
            onClick={onExit}
            className="p-1.5 rounded bg-slate-800 hover:bg-red-900/70 text-slate-400 hover:text-white"
            title="Exit guided procedure"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Step Objective, Assessment Checkpoint & Structures at Risk */}
      <p className="text-[11px] text-slate-300 leading-snug mt-1.5 line-clamp-2">
        {step.clinicalObjective}
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[10px]">
        <div className="flex items-center gap-1 text-emerald-300 min-w-0">
          <span className="font-semibold whitespace-nowrap">Checkpoint:</span>
          <span className="text-emerald-200/90 truncate">{step.assessmentCheckpoint}</span>
        </div>
        {step.structuresAtRisk.length > 0 && (
          <div className="flex items-center gap-1 text-amber-300 min-w-0">
            <AlertTriangle className="w-3 h-3 shrink-0" />
            <span className="font-semibold whitespace-nowrap">At Risk:</span>
            <span className="text-amber-200/90 truncate">
              {step.structuresAtRisk.join(' · ')}
            </span>
          </div>
        )}
      </div>

      {/* 7-Step Interactive Scrub Timeline */}
      <div className="grid grid-cols-7 gap-1 mt-2">
        {procedure.steps.map((s, idx) => {
          const isCurrent = idx === stepIndex;
          const isDone = idx < stepIndex;
          return (
            <button
              key={s.stepIndex}
              type="button"
              data-testid={`procedure-step-dot-${idx}`}
              onClick={() => onSelectStep(idx)}
              className={`px-1 py-1 rounded text-[10px] font-medium text-center truncate transition-colors ${
                isCurrent
                  ? 'bg-sky-600 text-white'
                  : isDone
                    ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                    : 'bg-slate-800/90 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }`}
              title={`${idx + 1}. ${s.phaseLabel}: ${s.title}`}
            >
              <span className="sm:hidden">{idx + 1}</span>
              <span className="hidden sm:inline">
                {idx + 1}. {s.phaseLabel.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
