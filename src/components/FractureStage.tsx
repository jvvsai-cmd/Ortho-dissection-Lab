import {
  Compass,
  Maximize2,
  Minimize2,
  MousePointer2,
  PenTool,
  Ruler,
  Tag,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AnnotationTool,
  CanvasAnnotation,
  DisplayMode,
  Point2D,
  RadiologicalMetric,
  RegionDefinition,
  RegionId,
  RegionParams,
  ViewProjection,
} from '../orthopedics/types';
import { AnnotationLayer } from './AnnotationLayer';
import type { SceneProps } from './scenes/bonePalette';
import {
  AnkleScene,
  DistalFemurScene,
  FemoralShaftScene,
  FootScene,
  HipScene,
  PatellaScene,
  PilonScene,
  TibialPlateauScene,
  TibialShaftScene,
} from './scenes/LowerLimbScenes';
import { CervicalSpineScene, PelvisScene, SpineScene } from './scenes/SpineAndPelvisScenes';
import {
  ClavicleScene,
  DistalRadiusScene,
  ElbowScene,
  ForearmScene,
  HandScene,
  HumeralShaftScene,
  ShoulderScene,
  WristScene,
} from './scenes/UpperLimbScenes';

const SCENE_COMPONENTS: Record<RegionId, React.ComponentType<SceneProps>> = {
  'cervical-spine': CervicalSpineScene,
  spine: SpineScene,
  pelvis: PelvisScene,
  clavicle: ClavicleScene,
  shoulder: ShoulderScene,
  'humeral-shaft': HumeralShaftScene,
  elbow: ElbowScene,
  forearm: ForearmScene,
  'distal-radius': DistalRadiusScene,
  wrist: WristScene,
  hand: HandScene,
  hip: HipScene,
  'femoral-shaft': FemoralShaftScene,
  'distal-femur': DistalFemurScene,
  patella: PatellaScene,
  'tibial-plateau': TibialPlateauScene,
  'tibial-shaft': TibialShaftScene,
  pilon: PilonScene,
  ankle: AnkleScene,
  foot: FootScene,
};

interface FractureStageProps {
  region: RegionDefinition;
  params: RegionParams;
  metrics: RadiologicalMetric[];
  mode: DisplayMode;
  visibleLines: Record<string, boolean>;
  showLabels: boolean;
  focusMode: boolean;
  annotations: CanvasAnnotation[];
  onChangeMode: (mode: DisplayMode) => void;
  onChangeView: (view: ViewProjection) => void;
  onToggleLabels: () => void;
  onToggleFocusMode: () => void;
  onAddAnnotation: (item: CanvasAnnotation) => void;
  onUndoAnnotation: () => void;
  onClearAnnotations: () => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

const INK_COLORS = [
  { id: 'cyan', label: 'Cyan Ink', hex: '#0ea5e9' },
  { id: 'amber', label: 'Amber Ink', hex: '#f59e0b' },
  { id: 'crimson', label: 'Crimson Ink', hex: '#ef4444' },
];

export function FractureStage({
  region,
  params,
  metrics,
  mode,
  visibleLines,
  showLabels,
  focusMode,
  annotations,
  onChangeMode,
  onChangeView,
  onToggleLabels,
  onToggleFocusMode,
  onAddAnnotation,
  onUndoAnnotation,
  onClearAnnotations,
  svgRef,
}: FractureStageProps) {
  const [tool, setTool] = useState<AnnotationTool>('select');
  const [inkColor, setInkColor] = useState<string>('#0ea5e9');
  const [activeStroke, setActiveStroke] = useState<Point2D[]>([]);
  const [activeRuler, setActiveRuler] = useState<{ start: Point2D; end: Point2D } | null>(null);
  const [pendingAngle, setPendingAngle] = useState<Point2D[]>([]);
  const [hoverPoint, setHoverPoint] = useState<Point2D | null>(null);

  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>): Point2D | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const vb = svg.viewBox.baseVal;
    const scaleX = vb.width / rect.width;
    const scaleY = vb.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool === 'select') return;
    const pt = getSvgCoords(e);
    if (!pt) return;

    if (tool === 'draw') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setActiveStroke([pt]);
    } else if (tool === 'ruler') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setActiveRuler({ start: pt, end: pt });
    } else if (tool === 'angle') {
      if (pendingAngle.length < 2) {
        setPendingAngle([...pendingAngle, pt]);
      } else {
        onAddAnnotation({
          id: `ang-${Date.now()}`,
          type: 'angle',
          color: inkColor,
          a: pendingAngle[0],
          vertex: pendingAngle[1],
          b: pt,
        });
        setPendingAngle([]);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool === 'select') return;
    const pt = getSvgCoords(e);
    if (!pt) return;
    setHoverPoint(pt);

    if (tool === 'draw' && activeStroke.length > 0) {
      setActiveStroke((prev) => [...prev, pt]);
    } else if (tool === 'ruler' && activeRuler) {
      setActiveRuler({ start: activeRuler.start, end: pt });
    }
  };

  const handlePointerUp = () => {
    if (tool === 'draw' && activeStroke.length > 1) {
      onAddAnnotation({
        id: `stroke-${Date.now()}`,
        type: 'draw',
        color: inkColor,
        points: activeStroke,
      });
    }
    if (tool === 'ruler' && activeRuler) {
      const dist = Math.hypot(
        activeRuler.end.x - activeRuler.start.x,
        activeRuler.end.y - activeRuler.start.y
      );
      if (dist > 6) {
        onAddAnnotation({
          id: `ruler-${Date.now()}`,
          type: 'ruler',
          color: inkColor,
          start: activeRuler.start,
          end: activeRuler.end,
        });
      }
    }
    setActiveStroke([]);
    setActiveRuler(null);
  };

  const handleSelectTool = (nextTool: AnnotationTool) => {
    setTool(nextTool);
    setPendingAngle([]);
    setActiveStroke([]);
    setActiveRuler(null);
  };

  const viewLabel =
    region.availableViews.find((v) => v.id === params.view)?.label ?? 'AP View';

  const toolHint =
    tool === 'draw'
      ? 'Drag directly on the skeletal model to annotate fracture lines or forces.'
      : tool === 'ruler'
        ? 'Click and drag between two bony landmarks to measure distance in millimeters.'
        : tool === 'angle'
          ? pendingAngle.length === 0
            ? 'Angle Protractor: Click point 1 (first ray) on the bone.'
            : pendingAngle.length === 1
              ? 'Angle Protractor: Click point 2 (angle vertex).'
              : 'Angle Protractor: Click point 3 (second ray) to complete angle.'
          : null;

  return (
    <section
      aria-label={`${region.name} interactive model stage`}
      className="flex-1 flex flex-col min-w-0 bg-slate-50"
    >
      {/* Stage Top Toolbar */}
      <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 px-4 py-2.5 bg-white border-b border-slate-200 shrink-0">
        {/* Left: Active Region Title & Projection Switch */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <h1
            title={region.name}
            className="font-display text-base font-bold text-slate-900 truncate"
          >
            {region.name}
          </h1>
          <span aria-hidden="true" className="hidden xl:inline text-slate-300 shrink-0">
            ·
          </span>
          <span className="hidden xl:inline font-mono text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            {region.aoCode}
          </span>

          {region.availableViews.length > 1 ? (
            <div
              role="group"
              aria-label="Radiographic projection"
              className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200 shrink-0"
            >
              {region.availableViews.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChangeView(v.id)}
                  aria-pressed={params.view === v.id}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    params.view === v.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
              {viewLabel}
            </span>
          )}
        </div>

        {/* Right: Bone/X-Ray, Labels, Focus */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Display style"
            className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200"
          >
            <button
              type="button"
              onClick={() => onChangeMode('bone')}
              aria-pressed={mode === 'bone'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'bone'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bone Model
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('xray')}
              aria-pressed={mode === 'xray'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'xray'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              X-Ray
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleLabels}
            aria-pressed={showLabels}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showLabels
                ? 'bg-sky-50 border-sky-200 text-sky-900'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            Labels
          </button>

          <button
            type="button"
            onClick={onToggleFocusMode}
            aria-pressed={focusMode}
            aria-label={focusMode ? 'Exit focus presentation mode' : 'Expand stage for presentation'}
            title={focusMode ? 'Show panels' : 'Presentation focus mode'}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
          >
            {focusMode ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Main Interactive SVG Canvas */}
      <div
        className={`relative flex-1 flex items-center justify-center p-3 md:p-4 overflow-hidden min-h-[380px] lg:min-h-0 ${
          mode === 'xray' ? 'stage-grid-xray' : 'stage-grid-bone'
        }`}
      >
        {/* Top-left Radiograph Orientation Marker */}
        <div
          className={`pointer-events-none absolute top-3.5 left-4 font-mono text-xs font-semibold tracking-wide ${
            mode === 'xray' ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {viewLabel.toUpperCase()} · {mode === 'xray' ? 'RADIOGRAPH' : 'SCHEMATIC'}
        </div>

        {/* Bottom-left Active Tool Instruction */}
        {toolHint && (
          <div
            className={`pointer-events-none absolute bottom-3.5 left-4 px-3 py-1.5 rounded-md text-xs font-medium border ${
              mode === 'xray'
                ? 'bg-slate-900/90 border-slate-700 text-slate-200'
                : 'bg-white/95 border-slate-200 text-slate-700'
            }`}
          >
            {toolHint}
          </div>
        )}

        <svg
          ref={svgRef}
          viewBox="0 0 620 530"
          data-testid="fracture-stage-svg"
          data-region={region.id}
          data-mode={mode}
          data-tool={tool}
          data-annotations-count={annotations.length}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => setHoverPoint(null)}
          className={`w-full h-full max-w-[660px] max-h-full select-none touch-none ${
            tool === 'select' ? 'cursor-default' : 'cursor-crosshair'
          }`}
          role="img"
          aria-label={`Interactive ${region.name} skeletal diagram in ${viewLabel}`}
        >
          <defs>
            <linearGradient id="clinicalBoneGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#faf8f3" />
              <stop offset="100%" stopColor="#e6dfd1" />
            </linearGradient>
            <linearGradient id="xrayBoneGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(226, 232, 240, 0.30)" />
              <stop offset="100%" stopColor="rgba(148, 163, 184, 0.12)" />
            </linearGradient>
          </defs>

          {(() => {
            const SceneComponent = SCENE_COMPONENTS[region.id];
            return (
              <SceneComponent
                params={params}
                mode={mode}
                visibleLines={visibleLines}
                showLabels={showLabels}
                metrics={metrics}
              />
            );
          })()}

          {/* User Teaching & Measurement Overlay */}
          <AnnotationLayer
            annotations={annotations}
            activeStrokePoints={activeStroke}
            activeRuler={activeRuler}
            pendingAnglePoints={pendingAngle}
            hoverPoint={hoverPoint}
            activeColor={inkColor}
            pxPerMm={region.pxPerMm}
            mode={mode}
          />
        </svg>
      </div>

      {/* Bottom Teaching & Measurement Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-white border-t border-slate-200 shrink-0">
        <div className="flex items-center gap-1 flex-wrap" role="toolbar" aria-label="Teaching annotation tools">
          {(
            [
              { id: 'select', label: 'Inspect', icon: MousePointer2 },
              { id: 'draw', label: 'Draw', icon: PenTool },
              { id: 'ruler', label: 'Ruler (mm)', icon: Ruler },
              { id: 'angle', label: 'Angle (3-pt)', icon: Compass },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectTool(id)}
              aria-pressed={tool === id}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                tool === id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}

          {tool !== 'select' && (
            <div className="flex items-center gap-1.5 pl-2 ml-1 border-l border-slate-200">
              {INK_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  aria-pressed={inkColor === c.hex}
                  onClick={() => setInkColor(c.hex)}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    inkColor === c.hex
                      ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndoAnnotation}
            disabled={annotations.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => {
              onClearAnnotations();
              setPendingAngle([]);
            }}
            disabled={annotations.length === 0 && pendingAngle.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>
    </section>
  );
}
