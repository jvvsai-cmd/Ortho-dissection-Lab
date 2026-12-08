import { useMemo, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { DissectionLabView } from './components/DissectionLabView';
import { FractureStage } from './components/FractureStage';
import { FullSkeletonView } from './components/FullSkeletonView';
import { MiniSkeletonNav } from './components/MiniSkeletonNav';
import { OperativeBookView } from './components/OperativeBookView';
import { ReferenceView } from './components/ReferenceView';
import { TopBar } from './components/TopBar';
import type { DissectionRegionId } from './dissection/types';
import { computeRegionMetrics } from './orthopedics/geometry';
import { REGION_ORDER, REGIONS } from './orthopedics/regions';
import type {
  AppSection,
  CanvasAnnotation,
  DisplayMode,
  RegionId,
  RegionParams,
  ViewProjection,
} from './orthopedics/types';

function createInitialRegionParams(): Record<RegionId, RegionParams> {
  const initial = {} as Record<RegionId, RegionParams>;
  for (const id of REGION_ORDER) {
    const def = REGIONS[id];
    const first = def.presets[0];
    initial[id] = {
      presetId: first.id,
      view: def.defaultView,
      displacement: first.defaultDisplacement,
      secondary: first.defaultSecondary,
    };
  }
  // Start on a displaced femoral neck fracture so radiological lines are immediately illustrative
  initial.hip = {
    presetId: 'garden-3',
    view: 'ap',
    displacement: 54,
    secondary: 48,
  };
  return initial;
}

function createInitialAnnotations(): Record<RegionId, CanvasAnnotation[]> {
  const initial = {} as Record<RegionId, CanvasAnnotation[]>;
  for (const id of REGION_ORDER) {
    initial[id] = [];
  }
  return initial;
}

function createInitialVisibleLines(): Record<string, boolean> {
  return {
    // Cervical Spine
    adi: true,
    avl: true,
    spinolaminar: true,
    cKyphosis: true,
    // Thoracolumbar Spine
    cobb: true,
    heightRatio: true,
    anteriorLine: true,
    middleLine: true,
    // Pelvis & Acetabulum
    symphysis: true,
    iliopectineal: true,
    ilioischial: true,
    siSymmetry: true,
    // Clavicle & Scapula
    ccDist: true,
    clavShorten: true,
    acLine: true,
    gpa: true,
    // Shoulder & Proximal Humerus
    moloney: true,
    congruence: true,
    ahi: true,
    humeralNsa: false,
    // Humeral Shaft
    hVarus: true,
    hBow: true,
    hShorten: true,
    hContact: true,
    // Elbow & Proximal Forearm
    ahl: true,
    rcl: true,
    olecranonGap: true,
    baumann: true,
    carrying: true,
    // Forearm Shafts
    radialBow: true,
    pruj: true,
    druj: true,
    forearmAxis: true,
    // Distal Radius & Ulna
    volarTilt: true,
    radialIncl: true,
    radialHeight: true,
    ulnarVar: true,
    // Wrist & Carpus
    gilula: true,
    slGap: true,
    coaxial: true,
    slAngle: true,
    // Hand & Phalanges
    mcAngle: true,
    cmcStep: true,
    cascade: true,
    malletLag: true,
    // Hip & Proximal Femur
    shenton: true,
    nsa: true,
    pauwels: true,
    klein: false,
    // Femoral Shaft
    fVarus: true,
    fShorten: true,
    fMad: true,
    fContact: true,
    // Distal Femur
    aldfa: true,
    articularStep: true,
    extTilt: true,
    // Patella
    insall: true,
    patGap: true,
    patStep: true,
    // Tibial Plateau
    mpta: true,
    tpStep: true,
    tpWide: true,
    // Tibial & Fibular Shaft
    tVarus: true,
    tShorten: true,
    tContact: true,
    // Tibial Pilon
    ldta: true,
    pilonStep: true,
    pilonImpact: true,
    // Ankle & Mortise
    mcs: true,
    tfcs: true,
    talocrural: true,
    shentonAnkle: true,
    // Foot
    bohler: true,
    gissane: true,
    subtalar: true,
    lisfrancLine: true,
    tmtGap: true,
  };
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('studio');
  const [activeRegion, setActiveRegion] = useState<RegionId>('hip');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('bone');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [dissectionLink, setDissectionLink] = useState<{
    regionId: DissectionRegionId;
    approachId: string | null;
    stageIndex: number;
    seq: number;
  }>({
    regionId: 'hip',
    approachId: 'hp-app-hardinge',
    stageIndex: 0,
    seq: 0,
  });

  const [regionParams, setRegionParams] = useState<Record<RegionId, RegionParams>>(
    createInitialRegionParams
  );
  const [visibleLines, setVisibleLines] = useState<Record<string, boolean>>(
    createInitialVisibleLines
  );
  const [annotationsByRegion, setAnnotationsByRegion] = useState<
    Record<RegionId, CanvasAnnotation[]>
  >(createInitialAnnotations);

  const stageSvgRef = useRef<SVGSVGElement | null>(null);
  const fullSkeletonSvgRef = useRef<SVGSVGElement | null>(null);
  const dissectionCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentRegionDef = REGIONS[activeRegion];
  const currentParams = regionParams[activeRegion];
  const currentAnnotations = annotationsByRegion[activeRegion];

  const currentMetrics = useMemo(
    () => computeRegionMetrics(activeRegion, currentParams),
    [activeRegion, currentParams]
  );

  const updateCurrentRegion = (updater: (prev: RegionParams) => RegionParams) => {
    setRegionParams((prev) => ({
      ...prev,
      [activeRegion]: updater(prev[activeRegion]),
    }));
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = currentRegionDef.presets.find((p) => p.id === presetId);
    if (!preset) return;
    updateCurrentRegion((prev) => ({
      ...prev,
      presetId: preset.id,
      displacement: preset.defaultDisplacement,
      secondary: preset.defaultSecondary,
      view: preset.recommendedView ?? prev.view,
    }));
  };

  const handleResetRegion = () => {
    const normalPreset = currentRegionDef.presets[0];
    updateCurrentRegion(() => ({
      presetId: normalPreset.id,
      view: currentRegionDef.defaultView,
      displacement: normalPreset.defaultDisplacement,
      secondary: normalPreset.defaultSecondary,
    }));
  };

  const handleToggleLine = (lineKey: string) => {
    setVisibleLines((prev) => ({ ...prev, [lineKey]: !prev[lineKey] }));
  };

  const handleToggleAllLines = (show: boolean) => {
    const applicable = currentMetrics.filter(
      (m) => !m.applicableViews || m.applicableViews.includes(currentParams.view)
    );
    setVisibleLines((prev) => {
      const next = { ...prev };
      for (const m of applicable) {
        next[m.lineKey] = show;
      }
      return next;
    });
  };

  const handleAddAnnotation = (item: CanvasAnnotation) => {
    setAnnotationsByRegion((prev) => ({
      ...prev,
      [activeRegion]: [...prev[activeRegion], item],
    }));
  };

  const handleUndoAnnotation = () => {
    setAnnotationsByRegion((prev) => ({
      ...prev,
      [activeRegion]: prev[activeRegion].slice(0, -1),
    }));
  };

  const handleClearAnnotations = () => {
    setAnnotationsByRegion((prev) => ({
      ...prev,
      [activeRegion]: [],
    }));
  };

  const handleOpenReferenceExample = (
    regionId: RegionId,
    presetId: string,
    view: ViewProjection
  ) => {
    const def = REGIONS[regionId];
    const preset = def.presets.find((p) => p.id === presetId) ?? def.presets[0];
    setActiveRegion(regionId);
    setRegionParams((prev) => ({
      ...prev,
      [regionId]: {
        presetId: preset.id,
        view,
        displacement: preset.defaultDisplacement,
        secondary: preset.defaultSecondary,
      },
    }));
    setActiveSection('studio');
  };

  const handleExportPng = () => {
    if (activeSection === 'dissection') {
      const glCanvas = dissectionCanvasRef.current;
      if (!glCanvas) return;
      const link = document.createElement('a');
      link.download = 'orthoatlas-surgical-dissection.png';
      link.href = glCanvas.toDataURL('image/png');
      link.click();
      return;
    }

    const targetSvg =
      activeSection === 'skeleton' ? fullSkeletonSvgRef.current : stageSvgRef.current;
    if (!targetSvg) return;

    const vb = targetSvg.viewBox.baseVal;
    const width = (vb.width || 620) * 2;
    const height = (vb.height || 530) * 2;

    const serializer = new XMLSerializer();
    const cloned = targetSvg.cloneNode(true) as SVGSVGElement;
    cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    cloned.setAttribute('width', String(width));
    cloned.setAttribute('height', String(height));

    const svgBlob = new Blob([serializer.serializeToString(cloned)], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = displayMode === 'xray' ? '#090e16' : '#f8fafc';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const link = document.createElement('a');
        link.download = `orthoatlas-${
          activeSection === 'skeleton' ? 'full-skeleton' : `${activeRegion}-${currentParams.presetId}`
        }.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const lockDesktopViewport = activeSection === 'studio';

  return (
    <div
      className={`min-h-screen flex flex-col bg-slate-50 text-slate-900 ${
        lockDesktopViewport ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
    >
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onExportPng={handleExportPng}
        exportDisabled={activeSection === 'reference' || activeSection === 'operative'}
      />

      {activeSection === 'studio' && (
        <main className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden">
          {!focusMode && (
            <MiniSkeletonNav
              activeRegion={activeRegion}
              onSelectRegion={setActiveRegion}
            />
          )}

          <FractureStage
            region={currentRegionDef}
            params={currentParams}
            metrics={currentMetrics}
            mode={displayMode}
            visibleLines={visibleLines}
            showLabels={showLabels}
            focusMode={focusMode}
            annotations={currentAnnotations}
            onChangeMode={setDisplayMode}
            onChangeView={(view) => updateCurrentRegion((prev) => ({ ...prev, view }))}
            onToggleLabels={() => setShowLabels((prev) => !prev)}
            onToggleFocusMode={() => setFocusMode((prev) => !prev)}
            onAddAnnotation={handleAddAnnotation}
            onUndoAnnotation={handleUndoAnnotation}
            onClearAnnotations={handleClearAnnotations}
            svgRef={stageSvgRef}
          />

          {!focusMode && (
            <ControlPanel
              region={currentRegionDef}
              params={currentParams}
              metrics={currentMetrics}
              visibleLines={visibleLines}
              onSelectPreset={handleSelectPreset}
              onChangeDisplacement={(displacement) =>
                updateCurrentRegion((prev) => ({ ...prev, displacement }))
              }
              onChangeSecondary={(secondary) =>
                updateCurrentRegion((prev) => ({ ...prev, secondary }))
              }
              onToggleLine={handleToggleLine}
              onToggleAllLines={handleToggleAllLines}
              onResetRegion={handleResetRegion}
            />
          )}
        </main>
      )}

      {activeSection === 'skeleton' && (
        <FullSkeletonView
          mode={displayMode}
          onChangeMode={setDisplayMode}
          selectedRegion={activeRegion}
          onSelectRegion={setActiveRegion}
          onOpenInStudio={(region) => {
            setActiveRegion(region);
            setActiveSection('studio');
          }}
          svgRef={fullSkeletonSvgRef}
        />
      )}

      {activeSection === 'dissection' && (
        <DissectionLabView
          initialRegionId={dissectionLink.regionId}
          initialApproachId={dissectionLink.approachId}
          initialStageIndex={dissectionLink.stageIndex}
          navigationSeq={dissectionLink.seq}
          onOpenOperativeBook={(regionId, approachId) => {
            setDissectionLink((prev) => ({
              regionId,
              approachId,
              stageIndex: 0,
              seq: prev.seq + 1,
            }));
            setActiveSection('operative');
          }}
          canvasRef={dissectionCanvasRef}
        />
      )}

      {activeSection === 'operative' && (
        <OperativeBookView
          initialRegionId={dissectionLink.regionId}
          initialApproachId={dissectionLink.approachId}
          onOpenIn3DDissection={(regionId, approachId, stageIndex = 0) => {
            setDissectionLink((prev) => ({
              regionId,
              approachId,
              stageIndex,
              seq: prev.seq + 1,
            }));
            setActiveSection('dissection');
          }}
        />
      )}

      {activeSection === 'reference' && (
        <ReferenceView onOpenExample={handleOpenReferenceExample} />
      )}
    </div>
  );
}
