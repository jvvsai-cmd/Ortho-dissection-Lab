import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Focus,
  HardDrive,
  Loader2,
  Moon,
  Move,
  Redo2,
  RotateCcw,
  Scissors,
  Search,
  Slice,
  SlidersHorizontal,
  Sun,
  Undo2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  DISSECTION_REGIONS,
  DISSECTION_REGION_ORDER,
} from '../dissection/anatomyData';
import type { DissectionRegionId } from '../dissection/types';
import {
  ASSET_DECODER_CAPABILITIES,
  IM_NAILING_STAGES,
  ORTHOPAEDIC_FRACTURE_CATALOG,
  REDUCTION_MANEUVER_PRESETS,
  REGION_TO_BODYBOOK_PACK,
  SurgicalDissectionViewer,
  analyzeTibialCanalGeometry,
  applyPolyaxialOffsets,
  applyWorkflowStepToImplant,
  blenderToThreePoint,
  buildImNailingImplantInstance,
  buildImplantsForProcedureStep,
  canRedo,
  canUndo,
  clearBodyBookPackCache,
  createDefaultImNailingSession,
  createPlacedImplantInstance,
  createUndoRedoHistory,
  deleteFractureCase,
  deleteImNailingCase,
  deleteImplantConstruct,
  evaluateConstructSafety,
  evaluateEntryPointAccuracy,
  evaluateNailSeatingTelemetry,
  evaluateReamingClearance,
  evaluateReductionManeuverAtTime,
  extractBoneGeometryData,
  getAllFragmentsForFracture,
  getFixationWorkflowForImplant,
  getFractureById,
  getFracturesForRegion,
  getImplantDefinitionById,
  getProcedureById,
  loadBodyBookPack,
  loadSavedFractureCases,
  loadSavedImNailingCases,
  loadSavedImplantConstructs,
  measureHoleDepthMm,
  performanceTelemetry,
  pushHistorySnapshot,
  redoHistory,
  saveFractureCase,
  saveImNailingCase,
  saveImplantConstruct,
  solveImplantPlacement,
  transitionImNailingStage,
  undoHistory,
} from '../bodybook';
import type {
  ActiveHoleInstrumentState,
  AnatomicalSide,
  BodyBookPackKey,
  BodyBookStructureJson,
  BoneGeometryData,
  CameraRequest,
  ClippingPlanesState,
  ConstructSafetySummary,
  DissectionCursorMode,
  DissectionDisplayMode,
  DissectionStageTheme,
  FractureStudioSnapshot,
  FragmentTransformDelta,
  HoleInstrumentTool,
  ImNailingSessionState,
  ImNailingStageId,
  ImplantFinish,
  ImplantLandmarkPreset,
  ImplantTransformDelta,
  LoadedBodyBookPack,
  OrthopaedicFracturePattern,
  PerformanceMetricsSnapshot,
  PlacedImplantInstance,
  ProcedureCameraPreset,
  RadiographicViewKey,
  ReductionManeuverId,
  SavedFractureCase,
  SavedImNailingCase,
  SavedImplantConstruct,
  ScrewKind,
  SurgicalInstrumentId,
  SurgicalProcedureDefinition,
  TissueFilterKey,
  TrackedPartAnchor,
  UndoRedoHistoryState,
} from '../bodybook';
import { DesktopPacksModal } from './DesktopPacksModal';
import { FractureWorkbenchPanel } from './FractureWorkbenchPanel';
import { ImNailingStudioPanel } from './ImNailingStudioPanel';
import { ImplantWorkbenchPanel } from './ImplantWorkbenchPanel';
import { ProcedureStepDock } from './ProcedureStepDock';

interface FractureStudioViewProps {
  initialRegionId?: DissectionRegionId;
  initialImplantId?: string | null;
  initialVariantId?: string | null;
  navigationSeq?: number;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

const DEFAULT_CLIPPING: ClippingPlanesState = {
  axial: { enabled: false, position: 0, invert: false },
  coronal: { enabled: false, position: 0, invert: false },
  sagittal: { enabled: false, position: 0, invert: false },
};

// Strictly skeletal system only: zero muscles, zero ligaments, zero nerves, zero vessels
const BONES_ONLY_TISSUES: Record<TissueFilterKey, boolean> = {
  bone: true,
  joint: false,
  muscle: false,
  nerve: false,
  vessel: false,
};

function computePackDefaultCamera(
  pack: LoadedBodyBookPack,
  offset: readonly [number, number, number],
  targetOffset: readonly [number, number, number] = [0, 0, 0],
): { position: [number, number, number]; target: [number, number, number] } {
  const jc = blenderToThreePoint(pack.meta.jointCenter);
  const scale = 1.38;
  const target: [number, number, number] = [
    jc[0] + targetOffset[0],
    jc[1] + targetOffset[1],
    jc[2] + targetOffset[2],
  ];
  const position: [number, number, number] = [
    target[0] + offset[0] * scale,
    target[1] + offset[1] * scale,
    target[2] + offset[2] * scale,
  ];
  return { position, target };
}

function computeFractureCamera(
  pack: LoadedBodyBookPack,
  fracture: OrthopaedicFracturePattern,
  viewKey: RadiographicViewKey,
): { position: [number, number, number]; target: [number, number, number] } {
  const focusBone =
    pack.meta.structures.find((s) => s.id === fracture.focusBoneId) ??
    pack.meta.structures.find((s) => s.id === fracture.bonePlans[0]?.boneId);

  let targetThree: [number, number, number];
  if (focusBone) {
    const [posOff, posBytes] = focusBone.positions;
    const pos = new Float32Array(pack.bin, posOff, posBytes / 4);
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i];
      const y = pos[i + 1];
      const z = pos[i + 2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const bx = focusBone.center[0] + (minX + maxX) * 0.5;
    const by = focusBone.center[1] + (minY + maxY) * 0.5;
    const bz = focusBone.center[2] + minZ + (maxZ - minZ) * fracture.focusHeightRatio;
    targetThree = blenderToThreePoint([bx, by, bz]);
  } else {
    targetThree = blenderToThreePoint(pack.meta.jointCenter);
  }

  const rawDir = fracture.views[viewKey];
  const len = Math.hypot(rawDir[0], rawDir[1], rawDir[2]) || 1;
  const dist = fracture.cameraDistance;
  return {
    target: targetThree,
    position: [
      targetThree[0] + (rawDir[0] / len) * dist,
      targetThree[1] + (rawDir[1] / len) * dist,
      targetThree[2] + (rawDir[2] / len) * dist,
    ],
  };
}

function computeProcedureCamera(
  pack: LoadedBodyBookPack,
  preset: ProcedureCameraPreset,
  implants: readonly PlacedImplantInstance[],
): { position: [number, number, number]; target: [number, number, number] } {
  const firstActiveDef = implants
    .filter((i) => i.visible)
    .map((i) => getImplantDefinitionById(i.definitionId))
    .find((d) => d && d.packKey === pack.packKey);

  const targetBoneId =
    firstActiveDef?.targetBoneId ??
    (pack.packKey === 'hip'
      ? 'Femur'
      : pack.packKey === 'knee'
        ? 'Tibia'
        : 'Tibia');
  const hostBone =
    pack.meta.structures.find((s) => s.id === targetBoneId) ??
    pack.meta.structures.find((s) => s.group === 'bone');

  const isHip = pack.packKey === 'hip';
  const isKnee = pack.packKey === 'knee';
  const isFoot = firstActiveDef?.regionId === 'foot';
  const hasImNail = implants.some((i) => i.visible && i.definitionId === 'imp-tib-im-nail');
  const hasLateralOnly =
    !implants.some((i) => i.visible && i.definitionId === 'imp-dt-am-lcp') &&
    implants.some(
      (i) =>
        i.visible &&
        (i.definitionId === 'imp-dt-al-lcp' || i.definitionId === 'imp-df-lat-lcp'),
    );

  let targetThree: [number, number, number];
  if (hostBone) {
    const [posOff, posBytes] = hostBone.positions;
    const pos = new Float32Array(pack.bin, posOff, posBytes / 4);
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i];
      const y = pos[i + 1];
      const z = pos[i + 2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const heightRatio = isHip
      ? 0.78
      : isKnee
        ? firstActiveDef?.targetBoneId === 'Femur'
          ? 0.22
          : 0.8
        : isFoot
          ? 0.5
          : hasImNail
            ? 0.44
            : 0.17;
    const bx = hostBone.center[0] + (minX + maxX) * 0.5;
    const by = hostBone.center[1] + (minY + maxY) * 0.5;
    const bz = hostBone.center[2] + minZ + (maxZ - minZ) * heightRatio;
    targetThree = blenderToThreePoint([bx, by, bz]);
  } else {
    targetThree = blenderToThreePoint(pack.meta.jointCenter);
  }

  let dir: [number, number, number];
  switch (preset) {
    case 'ap':
      dir = [0.04, 0.04, 1.0];
      break;
    case 'mortise':
      dir = [-0.26, 0.04, 0.96];
      break;
    case 'lateral':
      dir = [-1.0, 0.04, 0.06];
      break;
    case 'oblique':
    default:
      dir = isHip || isKnee || isFoot || hasLateralOnly ? [-0.66, 0.14, 0.74] : [0.58, 0.14, 0.8];
      break;
  }

  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const dist = isFoot ? 0.26 : isHip || isKnee ? 0.48 : hasImNail ? 0.62 : 0.41;
  return {
    target: targetThree,
    position: [
      targetThree[0] + (dir[0] / len) * dist,
      targetThree[1] + (dir[1] / len) * dist,
      targetThree[2] + (dir[2] / len) * dist,
    ],
  };
}

function computeImNailingCamera(
  pack: LoadedBodyBookPack,
  stage: ImNailingStageId,
  preset: ProcedureCameraPreset,
): { position: [number, number, number]; target: [number, number, number] } {
  const tibia = pack.meta.structures.find((s) => s.id === 'Tibia');
  const isEntryStage = stage === 'entry_point';
  let targetThree: [number, number, number];
  if (tibia) {
    const [posOff, posBytes] = tibia.positions;
    const pos = new Float32Array(pack.bin, posOff, posBytes / 4);
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i];
      const y = pos[i + 1];
      const z = pos[i + 2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const heightRatio = isEntryStage ? 0.86 : 0.46;
    const bx = tibia.center[0] + (minX + maxX) * 0.5;
    const by = tibia.center[1] + (minY + maxY) * 0.5;
    const bz = tibia.center[2] + minZ + (maxZ - minZ) * heightRatio;
    targetThree = blenderToThreePoint([bx, by, bz]);
  } else {
    targetThree = blenderToThreePoint(pack.meta.jointCenter);
  }

  let dir: [number, number, number];
  if (isEntryStage && preset === 'ap') {
    dir = [0.22, 0.42, 0.88];
  } else {
    switch (preset) {
      case 'ap':
        dir = [0.06, 0.06, 1.0];
        break;
      case 'mortise':
        dir = [-0.26, 0.05, 0.96];
        break;
      case 'lateral':
        dir = [-1.0, 0.05, 0.08];
        break;
      case 'oblique':
      default:
        dir = [0.46, 0.14, 0.88];
        break;
    }
  }
  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const dist = isEntryStage ? 0.27 : 0.62;
  return {
    target: targetThree,
    position: [
      targetThree[0] + (dir[0] / len) * dist,
      targetThree[1] + (dir[1] / len) * dist,
      targetThree[2] + (dir[2] / len) * dist,
    ],
  };
}

export function FractureStudioView({
  initialRegionId = 'hip',
  initialImplantId = null,
  initialVariantId = null,
  navigationSeq = 0,
  canvasRef,
}: FractureStudioViewProps) {
  // Skeletal Pack & Region State (Strictly Bones-Only, No Neurovascular Overlay)
  const [activeRegionId, setActiveRegionId] = useState<DissectionRegionId>(initialRegionId);
  const [activePackKey, setActivePackKey] = useState<BodyBookPackKey>(
    REGION_TO_BODYBOOK_PACK[initialRegionId].defaultPackKey,
  );
  const [loadedPack, setLoadedPack] = useState<LoadedBodyBookPack | null>(null);
  const [loadingPack, setLoadingPack] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Local Desktop / Browser Folder / Custom Implant GLB Overlay State
  const [desktopModalOpen, setDesktopModalOpen] = useState<boolean>(false);
  const [desktopFolderPath, setDesktopFolderPath] = useState<string | null>(null);
  const [localFolderFiles, setLocalFolderFiles] = useState<Map<string, File> | null>(null);
  const [customOverlayUrl, setCustomOverlayUrl] = useState<string | null>(null);
  const [customOverlayName, setCustomOverlayName] = useState<string | null>(null);

  // Interactive 3D Skeletal Viewport State
  const [angleDeg, setAngleDeg] = useState<number>(0);
  const [manualPeelStack, setManualPeelStack] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isolatedId, setIsolatedId] = useState<string | null>(null);
  const [trackedAnchor, setTrackedAnchor] = useState<TrackedPartAnchor | null>(null);
  const [displayMode, setDisplayMode] = useState<DissectionDisplayMode>('normal');
  const [stageTheme, setStageTheme] = useState<DissectionStageTheme>('theatre');
  const [cursorMode, setCursorMode] = useState<DissectionCursorMode>('inspect');
  const [clipping, setClipping] = useState<ClippingPlanesState>(DEFAULT_CLIPPING);
  const [slicePopoverOpen, setSlicePopoverOpen] = useState<boolean>(false);
  const [cameraRequest, setCameraRequest] = useState<CameraRequest | null>(null);

  // 3D Orthopaedic Fracture & Reduction Engine State
  const [activeFractureId, setActiveFractureId] = useState<string | null>(null);
  const [reductionProgress, setReductionProgress] = useState<number>(0);
  const [fragmentOverrides, setFragmentOverrides] = useState<
    Record<string, Partial<FragmentTransformDelta>>
  >({});
  const [selectedFragmentId, setSelectedFragmentId] = useState<string | null>(null);
  const [showFractureLines, setShowFractureLines] = useState<boolean>(true);
  const [compareGhost, setCompareGhost] = useState<boolean>(false);
  const [tintFragments, setTintFragments] = useState<boolean>(true);
  const [activeViewKey, setActiveViewKey] = useState<RadiographicViewKey | null>(null);
  const [rightWorkbenchTab, setRightWorkbenchTab] = useState<'fractures' | 'implants'>(
    'fractures',
  );
  const [savedFractureCases, setSavedFractureCases] = useState<SavedFractureCase[]>(() =>
    loadSavedFractureCases(),
  );
  const [fracturesCollapsed, setFracturesCollapsed] = useState<boolean>(false);
  const [reductionLocked, setReductionLocked] = useState<boolean>(false);
  const [activeDemoId, setActiveDemoId] = useState<ReductionManeuverId | null>(null);
  const [demoPlaying, setDemoPlaying] = useState<boolean>(false);
  const [demoProgress, setDemoProgress] = useState<number>(0);
  const [demoPhaseLabel, setDemoPhaseLabel] = useState<string | null>(null);
  const [demoPhaseDetail, setDemoPhaseDetail] = useState<string | null>(null);

  // Modular CAD Implant Engine, C-Arm Fluoroscopy, Per-Hole Tools & IM Nailing State
  const [fixationMode, setFixationMode] = useState<'plate' | 'im_nail'>('plate');
  const [activeProcedureId, setActiveProcedureId] = useState<string | null>(null);
  const [procedureStepIndex, setProcedureStepIndex] = useState<number>(0);
  const [procedurePlaying, setProcedurePlaying] = useState<boolean>(false);
  const [placedImplants, setPlacedImplants] = useState<PlacedImplantInstance[]>([]);
  const [selectedImplantId, setSelectedImplantId] = useState<string | null>(null);
  const [selectedHoleId, setSelectedHoleId] = useState<string | null>(null);
  const [activeHoleInstrument, setActiveHoleInstrument] =
    useState<ActiveHoleInstrumentState | null>(null);
  const [holeToolRunning, setHoleToolRunning] = useState<boolean>(false);
  const [imSession, setImSession] = useState<ImNailingSessionState>(() =>
    createDefaultImNailingSession(),
  );
  const [imAnimatingKind, setImAnimatingKind] = useState<'guidewire' | 'reamer' | 'nail' | null>(
    null,
  );
  const [savedImCases, setSavedImCases] = useState<SavedImNailingCase[]>(() =>
    loadSavedImNailingCases(),
  );
  const [showTrajectoryRays, setShowTrajectoryRays] = useState<boolean>(true);
  const [fluoroscopyMode, setFluoroscopyMode] = useState<boolean>(false);
  const [implantGizmoMode, setImplantGizmoMode] = useState<'off' | 'translate' | 'rotate'>('off');
  const [translucentBone, setTranslucentBone] = useState<boolean>(false);
  const [workflowStepIndex, setWorkflowStepIndex] = useState<number | null>(null);
  const [activeCameraPreset, setActiveCameraPreset] = useState<ProcedureCameraPreset | null>(null);
  const [savedConstructs, setSavedConstructs] = useState<SavedImplantConstruct[]>(() =>
    loadSavedImplantConstructs(),
  );

  // Undo / Redo History & Real-Time Performance Telemetry State
  const [studioHistory, setStudioHistory] = useState<UndoRedoHistoryState<FractureStudioSnapshot>>(
    () =>
      createUndoRedoHistory<FractureStudioSnapshot>(
        {
          activeFractureId: null,
          fractureReduction: 0,
          fragmentOverrides: {},
          placedImplants: [],
          selectedImplantInstanceId: null,
        },
        40,
      ),
  );
  const skipHistoryCommitRef = useRef<boolean>(false);
  const gizmoDraggingRef = useRef<boolean>(false);
  const [perfMetrics, setPerfMetrics] = useState<PerformanceMetricsSnapshot>(() =>
    performanceTelemetry.getSnapshot(),
  );
  const [perfPopoverOpen, setPerfPopoverOpen] = useState<boolean>(false);

  useEffect(() => {
    return performanceTelemetry.subscribe((snap) => setPerfMetrics(snap));
  }, []);

  // Panels, Adjustable Widths & Filters
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [leftPanelWidth, setLeftPanelWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('orthoatlas-studio-left-width'));
      return Number.isFinite(saved) && saved >= 180 && saved <= 440 ? saved : 268;
    } catch {
      return 268;
    }
  });
  const [rightPanelWidth, setRightPanelWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('orthoatlas-studio-right-width'));
      return Number.isFinite(saved) && saved >= 200 && saved <= 520 ? saved : 352;
    } catch {
      return 352;
    }
  });
  const [resizingPanel, setResizingPanel] = useState<'left' | 'right' | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [mobilePane, setMobilePane] = useState<'bones' | 'workbench'>('workbench');
  const [bonesCollapsed, setBonesCollapsed] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [boneFilter, setBoneFilter] = useState<string>('');

  // Sync resizable CSS custom properties
  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;
    el.style.setProperty('--left-panel-w', `${leftPanelWidth}px`);
    el.style.setProperty('--right-panel-w', `${rightPanelWidth}px`);
  }, [leftPanelWidth, rightPanelWidth]);

  // Auto-collapse Tools rail on narrow mobile viewports so the 3D skeleton gets full width
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        setDockCollapsed(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const startPanelResize = useCallback(
    (side: 'left' | 'right', e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const startX = e.clientX;
      const startW = side === 'left' ? leftPanelWidth : rightPanelWidth;
      setResizingPanel(side);

      const handleMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        if (side === 'left') {
          const next = Math.max(180, Math.min(440, Math.round(startW + dx)));
          setLeftPanelWidth(next);
          try {
            localStorage.setItem('orthoatlas-studio-left-width', String(next));
          } catch {
            // Ignore storage errors
          }
        } else {
          const next = Math.max(200, Math.min(520, Math.round(startW - dx)));
          setRightPanelWidth(next);
          try {
            localStorage.setItem('orthoatlas-studio-right-width', String(next));
          } catch {
            // Ignore storage errors
          }
        }
      };

      const handleUp = () => {
        setResizingPanel(null);
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [leftPanelWidth, rightPanelWidth],
  );

  // Sync external navigation (e.g. mounting an implant directly from Implant Catalogue)
  useEffect(() => {
    if (navigationSeq === 0) return;
    const def = initialImplantId ? getImplantDefinitionById(initialImplantId) : null;
    const targetRegion = def ? def.regionId : initialRegionId;
    const targetPack = def ? def.packKey : REGION_TO_BODYBOOK_PACK[initialRegionId].defaultPackKey;

    setActiveRegionId(targetRegion);
    setActivePackKey(targetPack);
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setSelectedFragmentId(null);
    setFragmentOverrides({});
    setSelectedHoleId(null);
    setActiveProcedureId(null);
    setProcedurePlaying(false);
    setFluoroscopyMode(Boolean(def)); // X-ray view by default when an implant is mounted

    if (def) {
      const created = createPlacedImplantInstance(def.id, {
        variantId: initialVariantId ?? def.defaultVariantId,
      });
      setPlacedImplants([created]);
      setSelectedImplantId(created.instanceId);
      setRightOpen(true);
      setRightWorkbenchTab('implants');
      setShowFractureLines(true);
      setWorkflowStepIndex(getFixationWorkflowForImplant(def).steps.length - 1);
      if (targetRegion === 'ankle' && def.family === 'im_nail') {
        setFixationMode('im_nail');
      } else {
        setFixationMode('plate');
      }

      const regionFx = getFracturesForRegion(def.regionId);
      const recFx =
        def.recommendedFractureIds
          ?.map((fid) => getFractureById(fid))
          .find((f) => Boolean(f)) ??
        regionFx.find((f) => f.bonePlans.some((bp) => bp.boneId === def.targetBoneId)) ??
        regionFx[0] ??
        null;
      if (recFx) {
        setActiveFractureId(recFx.id);
        setReductionProgress(1);
        setReductionLocked(true);
      } else {
        setActiveFractureId(null);
      }
    } else {
      setActiveFractureId(null);
      setPlacedImplants([]);
      setSelectedImplantId(null);
      setWorkflowStepIndex(null);
      if (targetRegion !== 'ankle') {
        setFixationMode('plate');
      }
    }
  }, [navigationSeq, initialRegionId, initialImplantId, initialVariantId]);

  // Check saved Electron local pack folder on mount
  useEffect(() => {
    if (!window.orthoDesktop?.isDesktop) return;
    window.orthoDesktop
      .getSavedPacksFolder()
      .then((res) => {
        if (res?.folderPath) setDesktopFolderPath(res.folderPath);
      })
      .catch(() => {
        // Ignore if not configured
      });
  }, []);

  // Revoke custom GLB URL on unmount
  useEffect(() => {
    return () => {
      if (customOverlayUrl) URL.revokeObjectURL(customOverlayUrl);
    };
  }, [customOverlayUrl]);

  // Load active BodyBook10 skeletal pack whenever packKey or local mount changes
  useEffect(() => {
    let cancelled = false;
    setLoadingPack(true);
    setLoadError(null);

    loadBodyBookPack(activePackKey, {
      localFiles: localFolderFiles,
      preferDesktopFolder: Boolean(desktopFolderPath),
    })
      .then((pack) => {
        if (cancelled) return;
        setLoadedPack(pack);
        setLoadingPack(false);

        const [minA, maxA] = pack.meta.range;
        setAngleDeg(0 >= minA && 0 <= maxA ? 0 : minA);

        if (pack.packKey === 'body') {
          setCameraRequest({
            position: [0, 0.92, 3.15],
            target: [0, 0.87, 0],
            key: Date.now(),
          });
        } else {
          const mapping = REGION_TO_BODYBOOK_PACK[activeRegionId];
          const cam = computePackDefaultCamera(pack, mapping.defaultCameraOffset);
          setCameraRequest({ ...cam, key: Date.now() });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadingPack(false);
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load skeletal anatomy pack.',
        );
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePackKey, localFolderFiles, desktopFolderPath]);

  const activeRegion = DISSECTION_REGIONS[activeRegionId];
  const regionMapping = REGION_TO_BODYBOOK_PACK[activeRegionId];

  // Region & Active 3D Orthopaedic Fracture Pattern
  const regionFractures = useMemo(
    () => getFracturesForRegion(activeRegionId),
    [activeRegionId],
  );
  const activeFracture: OrthopaedicFracturePattern | null = useMemo(
    () => getFractureById(activeFractureId),
    [activeFractureId],
  );

  // Frame camera onto fracture site whenever fracture or matching pack loads
  useEffect(() => {
    if (activeProcedureId) return;
    if (!loadedPack || !activeFracture) return;
    if (loadedPack.packKey !== activeFracture.packKey) return;
    const view: RadiographicViewKey = activeViewKey ?? 'oblique';
    const cam = computeFractureCamera(loadedPack, activeFracture, view);
    setCameraRequest({ ...cam, key: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFracture, loadedPack, activeProcedureId]);

  // Strictly bone structures only (filtered out muscles, ligaments, tendons)
  const boneStructures = useMemo(() => {
    if (!loadedPack) return [];
    return loadedPack.meta.structures.filter((s) => s.group === 'bone');
  }, [loadedPack]);

  const bonesById = useMemo(() => {
    const m = new Map<string, BodyBookStructureJson>();
    for (const s of boneStructures) m.set(s.id, s);
    return m;
  }, [boneStructures]);

  // Active 7-Step Surgical Procedure Definition & Current Step
  const activeProcedure: SurgicalProcedureDefinition | null = useMemo(
    () => (activeProcedureId ? getProcedureById(activeProcedureId) : null),
    [activeProcedureId],
  );
  const activeProcedureStep = useMemo(() => {
    if (!activeProcedure) return null;
    const clamped = Math.max(0, Math.min(activeProcedure.steps.length - 1, procedureStepIndex));
    return activeProcedure.steps[clamped] ?? null;
  }, [activeProcedure, procedureStepIndex]);

  const activeInstruments: readonly SurgicalInstrumentId[] = useMemo(
    () => (activeProcedureStep ? activeProcedureStep.instruments : []),
    [activeProcedureStep],
  );

  // Lazy bone geometry map for real-time screw safety audit, cortical depth gauge & tibial canal analysis
  const boneGeometryMap = useMemo(() => {
    const map = new Map<string, BoneGeometryData>();
    if (!loadedPack) return map;
    for (const struct of loadedPack.meta.structures) {
      if (struct.group === 'bone') {
        map.set(struct.id, extractBoneGeometryData(loadedPack.bin, struct));
      }
    }
    return map;
  }, [loadedPack]);

  // Dedicated Intramedullary Nailing real-bone canal analysis, entry grading & reaming fit
  const tibialCanalMetrics = useMemo(() => {
    const tibia = boneGeometryMap.get('Tibia');
    if (!tibia) return null;
    return analyzeTibialCanalGeometry(tibia);
  }, [boneGeometryMap]);

  const imEntryEval = useMemo(() => {
    if (!tibialCanalMetrics) return null;
    return evaluateEntryPointAccuracy(tibialCanalMetrics, imSession.entryMlMm, imSession.entryApMm);
  }, [tibialCanalMetrics, imSession.entryMlMm, imSession.entryApMm]);

  const imReamingEval = useMemo(() => {
    if (!tibialCanalMetrics) return null;
    return evaluateReamingClearance(imSession, tibialCanalMetrics);
  }, [imSession, tibialCanalMetrics]);

  const imSeatingTelemetry = useMemo(() => {
    if (!tibialCanalMetrics) return null;
    return evaluateNailSeatingTelemetry(imSession, tibialCanalMetrics);
  }, [imSession, tibialCanalMetrics]);

  const imStudioNailInstance = useMemo(
    () => buildImNailingImplantInstance(imSession),
    [imSession],
  );

  const isAnkleImNailingActive =
    fixationMode === 'im_nail' && activeRegionId === 'ankle' && activePackKey === 'ankle';

  const effectivePlacedImplants = useMemo<readonly PlacedImplantInstance[]>(() => {
    if (isAnkleImNailingActive) {
      return imStudioNailInstance ? [imStudioNailInstance] : [];
    }
    return placedImplants;
  }, [isAnkleImNailingActive, imStudioNailInstance, placedImplants]);

  // Bone-only cortical purchase, over-penetration, joint breach & screw collision audit
  const safetySummary: ConstructSafetySummary | null = useMemo(() => {
    if (!loadedPack || effectivePlacedImplants.length === 0) return null;
    if (boneGeometryMap.size === 0) return null;
    return evaluateConstructSafety({
      implants: effectivePlacedImplants,
      bonesById: boneGeometryMap,
      jointBone: loadedPack.packKey === 'ankle' ? (boneGeometryMap.get('Talus') ?? null) : null,
      nvSamples: [],
    });
  }, [loadedPack, effectivePlacedImplants, boneGeometryMap]);

  // Real Z-Anatomy far-cortex Depth Gauge measurement for the currently selected plate hole
  const measuredHoleDepth = useMemo(() => {
    if (isAnkleImNailingActive || !selectedImplantId || !selectedHoleId) return null;
    const inst = placedImplants.find((i) => i.instanceId === selectedImplantId);
    if (!inst) return null;
    const def = getImplantDefinitionById(inst.definitionId);
    if (!def) return null;
    const bone = boneGeometryMap.get(def.targetBoneId);
    if (!bone) return null;
    const placement = solveImplantPlacement(bone, inst, def, (id) => boneGeometryMap.get(id) ?? null);
    const hole = placement.holes.find((h) => h.holeId === selectedHoleId);
    const screw = inst.screws.find((s) => s.holeId === selectedHoleId);
    if (!hole || !screw) return null;
    const dir = applyPolyaxialOffsets(hole.direction, screw.pitchDeg, screw.yawDeg);
    return measureHoleDepthMm(bone, hole.origin, dir);
  }, [isAnkleImNailingActive, selectedImplantId, selectedHoleId, placedImplants, boneGeometryMap]);

  const imNailingOverlay = useMemo(() => {
    if (!isAnkleImNailingActive || !tibialCanalMetrics || !imEntryEval) return null;
    return {
      session: imSession,
      metrics: tibialCanalMetrics,
      entryEval: imEntryEval,
    };
  }, [isAnkleImNailingActive, imSession, tibialCanalMetrics, imEntryEval]);

  // Reframe C-Arm / Procedure camera when pack finishes loading during a procedure
  useEffect(() => {
    if (!loadedPack || !activeProcedure || !activeProcedureStep) return;
    if (loadedPack.packKey !== activeProcedure.packKey) return;
    const preset = activeCameraPreset ?? activeProcedureStep.cameraPreset;
    const cam = computeProcedureCamera(loadedPack, preset, placedImplants);
    setCameraRequest({ ...cam, key: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedPack, activeProcedureId]);

  // Reframe IM Nailing camera cleanly when ankle pack loads while IM Nailing studio is active
  useEffect(() => {
    if (fixationMode !== 'im_nail' || !loadedPack || loadedPack.packKey !== 'ankle') return;
    const stageMeta = IM_NAILING_STAGES.find((s) => s.id === imSession.stage);
    const preset = activeCameraPreset ?? stageMeta?.recommendedCamera ?? 'ap';
    const cam = computeImNailingCamera(loadedPack, imSession.stage, preset);
    setCameraRequest({ ...cam, key: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedPack, fixationMode]);

  // Smooth staged Reduction Demonstration playback
  useEffect(() => {
    if (!demoPlaying || !activeDemoId || !activeFracture || reductionLocked) return;
    const preset =
      REDUCTION_MANEUVER_PRESETS.find((p) => p.id === activeDemoId) ??
      REDUCTION_MANEUVER_PRESETS[0];
    const allFrags = getAllFragmentsForFracture(activeFracture);
    const stepT = 40 / Math.max(800, preset.durationMs);
    const timer = window.setInterval(() => {
      setDemoProgress((prev) => {
        const nextT = Math.min(1, prev + stepT);
        const evaluated = evaluateReductionManeuverAtTime(allFrags, activeDemoId, nextT);
        setReductionProgress(evaluated.reductionProgress);
        setFragmentOverrides(evaluated.fragmentOverrides);
        setDemoPhaseLabel(evaluated.activePhaseLabel);
        setDemoPhaseDetail(evaluated.activePhaseDetail);
        if (nextT >= 1) {
          setDemoPlaying(false);
        }
        return nextT;
      });
    }, 40);
    return () => window.clearInterval(timer);
  }, [demoPlaying, activeDemoId, activeFracture, reductionLocked]);

  // Smooth Per-Hole Instrument stroke playback
  useEffect(() => {
    if (!holeToolRunning || !activeHoleInstrument || activeHoleInstrument.tool === 'none') return;
    const timer = window.setInterval(() => {
      setActiveHoleInstrument((prev) => {
        if (!prev || prev.tool === 'none') {
          setHoleToolRunning(false);
          return prev;
        }
        const nextP = Math.min(1, Number((prev.progress + 0.045).toFixed(3)));
        if (prev.tool === 'screwdriver') {
          setPlacedImplants((impls) =>
            impls.map((item) =>
              item.instanceId !== prev.instanceId
                ? item
                : {
                    ...item,
                    screws: item.screws.map((s) =>
                      s.holeId === prev.holeId
                        ? { ...s, enabled: true, insertionProgress: nextP }
                        : s,
                    ),
                  },
            ),
          );
        }
        if (nextP >= 1) {
          setHoleToolRunning(false);
        }
        return { ...prev, progress: nextP };
      });
    }, 45);
    return () => window.clearInterval(timer);
  }, [
    holeToolRunning,
    activeHoleInstrument?.tool,
    activeHoleInstrument?.instanceId,
    activeHoleInstrument?.holeId,
  ]);

  // Smooth IM Nailing Guidewire / Flexible Reamer / Tibial Nail advancement playback
  useEffect(() => {
    if (!imAnimatingKind) return;
    const timer = window.setInterval(() => {
      setImSession((prev) => {
        const key =
          imAnimatingKind === 'guidewire'
            ? 'guidewireProgress'
            : imAnimatingKind === 'reamer'
              ? 'reamerProgress'
              : 'nailInsertionProgress';
        const nextVal = Math.min(1, Number((prev[key] + 0.04).toFixed(3)));
        if (nextVal >= 1) {
          setImAnimatingKind(null);
        }
        return { ...prev, [key]: nextVal };
      });
    }, 45);
    return () => window.clearInterval(timer);
  }, [imAnimatingKind]);

  // Automatic Undo / Redo Snapshot Tracking (skips active drags, playback & history replay)
  useEffect(() => {
    if (skipHistoryCommitRef.current) {
      skipHistoryCommitRef.current = false;
      return;
    }
    if (gizmoDraggingRef.current || demoPlaying || holeToolRunning) return;
    const timer = window.setTimeout(() => {
      setStudioHistory((prev) =>
        pushHistorySnapshot(prev, {
          activeFractureId,
          fractureReduction: reductionProgress,
          fragmentOverrides,
          placedImplants,
          selectedImplantInstanceId: selectedImplantId,
        }),
      );
    }, 110);
    return () => window.clearTimeout(timer);
  }, [
    activeFractureId,
    reductionProgress,
    fragmentOverrides,
    placedImplants,
    selectedImplantId,
    demoPlaying,
    holeToolRunning,
  ]);

  const applyStudioSnapshot = useCallback((snap: FractureStudioSnapshot) => {
    skipHistoryCommitRef.current = true;
    setActiveFractureId(snap.activeFractureId);
    setReductionProgress(snap.fractureReduction);
    setFragmentOverrides(snap.fragmentOverrides);
    setPlacedImplants(snap.placedImplants);
    setSelectedImplantId(snap.selectedImplantInstanceId);
    if (!snap.selectedImplantInstanceId) {
      setImplantGizmoMode('off');
    }
  }, []);

  const handleUndoStudio = useCallback(() => {
    setStudioHistory((prev) => {
      if (!canUndo(prev)) return prev;
      const next = undoHistory(prev);
      applyStudioSnapshot(next.present);
      return next;
    });
  }, [applyStudioSnapshot]);

  const handleRedoStudio = useCallback(() => {
    setStudioHistory((prev) => {
      if (!canRedo(prev)) return prev;
      const next = redoHistory(prev);
      applyStudioSnapshot(next.present);
      return next;
    });
  }, [applyStudioSnapshot]);

  // Global Studio Keyboard Shortcuts: Ctrl/Cmd+Z Undo, Ctrl/Cmd+Y Redo, G Move Gizmo, R Rotate Gizmo, Esc Off
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndoStudio();
        return;
      }
      if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedoStudio();
        return;
      }
      if (!mod && selectedImplantId && !isAnkleImNailingActive) {
        const k = e.key.toLowerCase();
        if (k === 'g') {
          setImplantGizmoMode((m) => (m === 'translate' ? 'off' : 'translate'));
        } else if (k === 'r') {
          setImplantGizmoMode((m) => (m === 'rotate' ? 'off' : 'rotate'));
        } else if (k === 'escape') {
          setImplantGizmoMode('off');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndoStudio, handleRedoStudio, selectedImplantId, isAnkleImNailingActive]);

  // Tracked Bone Callout State
  const trackedId = selectedId ?? hoveredId;
  const trackedBone = trackedId ? bonesById.get(trackedId) ?? null : null;
  const hasKinematics = Boolean(loadedPack && loadedPack.meta.angles.length > 1);
  const angleRange = loadedPack?.meta.range ?? [0, 0];

  // Region & Full Body Handlers
  const handleSelectRegion = (regionId: DissectionRegionId) => {
    setActiveRegionId(regionId);
    const mapping = REGION_TO_BODYBOOK_PACK[regionId];
    setActivePackKey(mapping.defaultPackKey);
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setClipping(DEFAULT_CLIPPING);
    setActiveFractureId(null);
    setSelectedFragmentId(null);
    setFragmentOverrides({});
    setCompareGhost(false);
    setActiveViewKey(null);
    if (regionId !== 'ankle') {
      setFixationMode('plate');
      setImAnimatingKind(null);
      setActiveProcedureId(null);
      setProcedurePlaying(false);
    }
    if (mapping.defaultPackKey !== activePackKey) {
      setPlacedImplants([]);
      setSelectedImplantId(null);
      setSelectedHoleId(null);
      setActiveHoleInstrument(null);
      setHoleToolRunning(false);
      setFluoroscopyMode(false);
      setActiveCameraPreset(null);
    }
  };

  const handleSelectFullBody = () => {
    setActivePackKey('body');
    setFixationMode('plate');
    setImAnimatingKind(null);
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setActiveFractureId(null);
    setSelectedFragmentId(null);
    setFragmentOverrides({});
    setActiveViewKey(null);
    setActiveProcedureId(null);
    setProcedurePlaying(false);
    setPlacedImplants([]);
    setSelectedImplantId(null);
    setSelectedHoleId(null);
    setActiveHoleInstrument(null);
    setHoleToolRunning(false);
    setFluoroscopyMode(false);
    setActiveCameraPreset(null);
  };

  // Fracture Engine Handlers
  const handleSelectFracture = (fractureId: string) => {
    const fx = getFractureById(fractureId);
    if (!fx) return;
    setActiveRegionId(fx.regionId);
    if (activePackKey !== fx.packKey) {
      setActivePackKey(fx.packKey);
    }
    setActiveFractureId(fx.id);
    setReductionLocked(false);
    setActiveDemoId(null);
    setDemoPlaying(false);
    setDemoProgress(0);
    setDemoPhaseLabel(null);
    setDemoPhaseDetail(null);
    setReductionProgress(0);
    setFragmentOverrides({});
    setCompareGhost(false);
    const frags = getAllFragmentsForFracture(fx);
    const firstDisplaced = frags.find((f) => f.role !== 'reference') ?? frags[0] ?? null;
    setSelectedFragmentId(firstDisplaced?.id ?? null);
    setActiveViewKey('oblique');
    setSelectedId(null);
    setIsolatedId(null);
    setRightOpen(true);
    setRightWorkbenchTab('fractures');
  };

  const handleClearFracture = () => {
    setActiveFractureId(null);
    setSelectedFragmentId(null);
    setFragmentOverrides({});
    setReductionLocked(false);
    setActiveDemoId(null);
    setDemoPlaying(false);
    setDemoPhaseLabel(null);
    setDemoPhaseDetail(null);
    setActiveViewKey(null);
  };

  const handleChangeReduction = (nextProgress: number) => {
    if (reductionLocked) return;
    setDemoPlaying(false);
    setReductionProgress(nextProgress);
  };

  const handleToggleReductionLock = () => {
    setDemoPlaying(false);
    setReductionLocked((v) => !v);
  };

  const handleStartReductionDemo = (maneuverId: ReductionManeuverId) => {
    if (reductionLocked || !activeFracture) return;
    const allFrags = getAllFragmentsForFracture(activeFracture);
    const initial = evaluateReductionManeuverAtTime(allFrags, maneuverId, 0);
    setActiveDemoId(maneuverId);
    setDemoProgress(0);
    setReductionProgress(initial.reductionProgress);
    setFragmentOverrides(initial.fragmentOverrides);
    setDemoPhaseLabel(initial.activePhaseLabel);
    setDemoPhaseDetail(initial.activePhaseDetail);
    setDemoPlaying(true);
  };

  const handleJumpReductionDemoPhase = (maneuverId: ReductionManeuverId, targetT: number) => {
    if (reductionLocked || !activeFracture) return;
    const allFrags = getAllFragmentsForFracture(activeFracture);
    const evaluated = evaluateReductionManeuverAtTime(allFrags, maneuverId, targetT);
    setDemoPlaying(false);
    setActiveDemoId(maneuverId);
    setDemoProgress(targetT);
    setReductionProgress(evaluated.reductionProgress);
    setFragmentOverrides(evaluated.fragmentOverrides);
    setDemoPhaseLabel(evaluated.activePhaseLabel);
    setDemoPhaseDetail(evaluated.activePhaseDetail);
  };

  const handleToggleDemoPlay = () => {
    if (reductionLocked || !activeDemoId || !activeFracture) return;
    if (demoPlaying) {
      setDemoPlaying(false);
      return;
    }
    if (demoProgress >= 0.99) {
      handleStartReductionDemo(activeDemoId);
    } else {
      setDemoPlaying(true);
    }
  };

  const handleStopReductionDemo = () => {
    setDemoPlaying(false);
    setActiveDemoId(null);
    setDemoPhaseLabel(null);
    setDemoPhaseDetail(null);
  };

  const handleSelectRadiographicView = (view: RadiographicViewKey) => {
    setActiveViewKey(view);
    if (loadedPack && activeFracture && loadedPack.packKey === activeFracture.packKey) {
      const cam = computeFractureCamera(loadedPack, activeFracture, view);
      setCameraRequest({ ...cam, key: Date.now() });
    }
  };

  const handleChangeFragmentOverride = (
    fragmentId: string,
    axis: keyof FragmentTransformDelta,
    value: number,
  ) => {
    if (reductionLocked) return;
    setDemoPlaying(false);
    setFragmentOverrides((prev) => ({
      ...prev,
      [fragmentId]: {
        ...(prev[fragmentId] ?? {}),
        [axis]: value,
      },
    }));
  };

  const handleResetFragment = (fragmentId: string) => {
    if (reductionLocked) return;
    setFragmentOverrides((prev) => {
      const next = { ...prev };
      delete next[fragmentId];
      return next;
    });
  };

  const handleResetAllFragmentOverrides = () => {
    if (reductionLocked) return;
    setFragmentOverrides({});
  };

  const handleSaveFractureCase = (name: string) => {
    if (!activeFracture) return;
    const next = saveFractureCase({
      name,
      fractureId: activeFracture.id,
      regionId: activeFracture.regionId,
      packKey: activeFracture.packKey,
      reductionProgress,
      reductionLocked,
      fragmentOverrides,
      showFractureLines,
      compareGhost,
      ghostSoftTissue: false,
    });
    setSavedFractureCases(next);
  };

  const handleLoadFractureCase = (saved: SavedFractureCase) => {
    const fx = getFractureById(saved.fractureId);
    if (!fx) return;
    setActiveRegionId(fx.regionId);
    if (activePackKey !== fx.packKey) {
      setActivePackKey(fx.packKey);
    }
    setActiveFractureId(fx.id);
    setDemoPlaying(false);
    setActiveDemoId(null);
    setDemoPhaseLabel(null);
    setDemoPhaseDetail(null);
    setReductionProgress(saved.reductionProgress);
    setReductionLocked(Boolean(saved.reductionLocked));
    setFragmentOverrides(saved.fragmentOverrides);
    setShowFractureLines(saved.showFractureLines);
    setCompareGhost(saved.compareGhost);
    const frags = getAllFragmentsForFracture(fx);
    const firstDisplaced = frags.find((f) => f.role !== 'reference') ?? frags[0] ?? null;
    setSelectedFragmentId(firstDisplaced?.id ?? null);
    setSelectedId(null);
    setIsolatedId(null);
    setRightOpen(true);
    setRightWorkbenchTab('fractures');
  };

  const handleDeleteFractureCase = (id: string) => {
    deleteFractureCase(id);
    setSavedFractureCases((prev) => prev.filter((c) => c.id !== id));
  };

  // Guided 7-Step Procedure & Modular Implant Handlers
  const applyProcedureStepState = useCallback(
    (proc: SurgicalProcedureDefinition, idx: number, packForCam: LoadedBodyBookPack | null) => {
      const clamped = Math.max(0, Math.min(proc.steps.length - 1, idx));
      const step = proc.steps[clamped];
      if (!step) return;

      setProcedureStepIndex(clamped);
      setReductionProgress(step.targetReductionProgress);
      setFragmentOverrides({});
      setShowTrajectoryRays(step.showTrajectoryRays);
      setFluoroscopyMode(step.enableFluoroscopy);
      setActiveCameraPreset(step.cameraPreset);

      const stepImplants = buildImplantsForProcedureStep(proc, clamped);
      setPlacedImplants(stepImplants);
      const primaryImplant =
        stepImplants.find((i) => {
          const d = getImplantDefinitionById(i.definitionId);
          return d?.family === 'locking_plate' || d?.family === 'im_nail';
        }) ?? stepImplants[0];
      setSelectedImplantId((prev) => {
        if (prev && stepImplants.some((i) => i.instanceId === prev)) {
          const prevDef = getImplantDefinitionById(
            stepImplants.find((i) => i.instanceId === prev)!.definitionId,
          );
          if (prevDef?.family === 'locking_plate' || prevDef?.family === 'im_nail') {
            return prev;
          }
        }
        return primaryImplant?.instanceId ?? null;
      });
      setSelectedHoleId(null);

      if (packForCam && packForCam.packKey === proc.packKey) {
        const cam = computeProcedureCamera(packForCam, step.cameraPreset, stepImplants);
        setCameraRequest({ ...cam, key: Date.now() });
      }
    },
    [],
  );

  const handleStartProcedure = useCallback(
    (procedureId: string) => {
      const proc = getProcedureById(procedureId);
      if (!proc) return;
      setActiveProcedureId(proc.id);
      setProcedurePlaying(false);
      setActiveRegionId(proc.regionId);
      if (activePackKey !== proc.packKey) {
        setActivePackKey(proc.packKey);
      }
      setActiveFractureId(proc.fractureId);
      setSelectedId(null);
      setIsolatedId(null);
      setManualPeelStack([]);
      setRightOpen(true);
      setRightWorkbenchTab('implants');
      applyProcedureStepState(proc, 0, loadedPack);
    },
    [activePackKey, loadedPack, applyProcedureStepState],
  );

  const handleSelectProcedureStep = useCallback(
    (nextIndex: number) => {
      if (!activeProcedure) return;
      setProcedurePlaying(false);
      applyProcedureStepState(activeProcedure, nextIndex, loadedPack);
    },
    [activeProcedure, loadedPack, applyProcedureStepState],
  );

  const handleReplayProcedureStep = useCallback(() => {
    if (!activeProcedure) return;
    setProcedurePlaying(false);
    applyProcedureStepState(activeProcedure, procedureStepIndex, loadedPack);
  }, [activeProcedure, procedureStepIndex, loadedPack, applyProcedureStepState]);

  const handleExitProcedure = useCallback(() => {
    setActiveProcedureId(null);
    setProcedurePlaying(false);
    setProcedureStepIndex(0);
    setFluoroscopyMode(false);
    setActiveCameraPreset(null);
  }, []);

  // Auto-advance timer when Play is active in ProcedureStepDock
  useEffect(() => {
    if (!procedurePlaying || !activeProcedure) return;
    if (procedureStepIndex >= activeProcedure.steps.length - 1) {
      setProcedurePlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      applyProcedureStepState(activeProcedure, procedureStepIndex + 1, loadedPack);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [procedurePlaying, activeProcedure, procedureStepIndex, loadedPack, applyProcedureStepState]);

  const handleSelectProcedureCamera = useCallback(
    (preset: ProcedureCameraPreset) => {
      setActiveCameraPreset(preset);
      if (loadedPack) {
        const cam = computeProcedureCamera(loadedPack, preset, placedImplants);
        setCameraRequest({ ...cam, key: Date.now() });
      }
    },
    [loadedPack, placedImplants],
  );

  const handleAddImplant = useCallback(
    (definitionId: string) => {
      const def = getImplantDefinitionById(definitionId);
      if (!def) return;
      if (activeRegionId !== def.regionId) {
        setActiveRegionId(def.regionId);
      }
      if (activePackKey !== def.packKey) {
        setActivePackKey(def.packKey);
      }
      const created = createPlacedImplantInstance(definitionId);
      if (!created) return;

      // Ensure a matching fracture pattern & cortical fracture line are always visible alongside placed hardware
      setShowFractureLines(true);
      const currentFx = activeFractureId ? getFractureById(activeFractureId) : null;
      if (!currentFx || currentFx.packKey !== def.packKey) {
        const regionFx = getFracturesForRegion(def.regionId);
        const recFx =
          def.recommendedFractureIds
            ?.map((fid) => getFractureById(fid))
            .find((f) => Boolean(f)) ??
          regionFx.find((f) => f.bonePlans.some((bp) => bp.boneId === def.targetBoneId)) ??
          regionFx[0] ??
          null;
        if (recFx) {
          setActiveFractureId(recFx.id);
          setFragmentOverrides({});
          setSelectedFragmentId(null);
          setReductionProgress(1);
          setReductionLocked(true);
        }
      }

      const plan = getFixationWorkflowForImplant(def);
      setWorkflowStepIndex(plan.steps.length - 1);
      setPlacedImplants((prev) => [...prev, created]);
      setFluoroscopyMode(true); // X-ray view is the default once an implant is selected
      setSelectedImplantId(created.instanceId);
      setSelectedHoleId(null);
      setRightOpen(true);
      setRightWorkbenchTab('implants');
    },
    [activeRegionId, activePackKey, activeFractureId],
  );

  const handleSelectWorkflowStep = useCallback(
    (instanceId: string, stepIndex: number) => {
      const target = placedImplants.find((i) => i.instanceId === instanceId);
      if (!target) return;
      const def = getImplantDefinitionById(target.definitionId);
      if (!def) return;
      const plan = getFixationWorkflowForImplant(def);
      const clampedIdx = Math.max(0, Math.min(plan.steps.length - 1, stepIndex));
      const step = plan.steps[clampedIdx];

      setWorkflowStepIndex(clampedIdx);
      setActiveDemoId(null);
      setDemoPlaying(false);
      setReductionProgress(step.targetReductionProgress);
      setReductionLocked(step.lockReduction);
      setShowFractureLines(step.showFractureLine);
      setShowTrajectoryRays(step.showTrajectoryRays);
      setTranslucentBone(step.enableTranslucentBone);

      setPlacedImplants((prev) =>
        prev.map((item) =>
          item.instanceId === instanceId ? applyWorkflowStepToImplant(item, step) : item,
        ),
      );

      if (step.highlightTool !== 'none' && target.screws.length > 0) {
        const holeId = selectedHoleId && target.screws.some((s) => s.holeId === selectedHoleId)
          ? selectedHoleId
          : target.screws[0].holeId;
        setActiveHoleInstrument({
          instanceId,
          holeId,
          tool: step.highlightTool,
          progress: 0.72,
        });
      } else {
        setActiveHoleInstrument(null);
        setHoleToolRunning(false);
      }
    },
    [placedImplants, selectedHoleId],
  );

  const handleRemoveImplant = useCallback((instanceId: string) => {
    setPlacedImplants((prev) => {
      const next = prev.filter((item) => item.instanceId !== instanceId);
      setSelectedImplantId((cur) =>
        cur === instanceId ? next[0]?.instanceId ?? null : cur,
      );
      return next;
    });
    setSelectedHoleId(null);
  }, []);

  const handleToggleImplantVisible = useCallback((instanceId: string) => {
    setPlacedImplants((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId ? { ...item, visible: !item.visible } : item,
      ),
    );
  }, []);

  const handleChangeImplantVariant = useCallback((instanceId: string, variantId: string) => {
    setPlacedImplants((prev) =>
      prev.map((item) => {
        if (item.instanceId !== instanceId) return item;
        const fresh = createPlacedImplantInstance(item.definitionId, { variantId });
        if (!fresh) return item;
        return {
          ...item,
          variantId,
          screws: fresh.screws,
        };
      }),
    );
    setSelectedHoleId(null);
  }, []);

  const handleChangeImplantFinish = useCallback((instanceId: string, finish: ImplantFinish) => {
    setPlacedImplants((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId ? { ...item, finish } : item,
      ),
    );
  }, []);

  const handleSnapImplantToBone = useCallback((instanceId: string) => {
    setPlacedImplants((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId
          ? {
              ...item,
              delta: { txMm: 0, tyMm: 0, tzMm: 0, rxDeg: 0, ryDeg: 0, rzDeg: 0 },
            }
          : item,
      ),
    );
  }, []);

  const handleChangeImplantDelta = useCallback(
    (instanceId: string, axis: keyof ImplantTransformDelta, value: number) => {
      setPlacedImplants((prev) =>
        prev.map((item) =>
          item.instanceId === instanceId
            ? { ...item, delta: { ...item.delta, [axis]: value } }
            : item,
        ),
      );
    },
    [],
  );

  const handleTransformImplantDelta = useCallback(
    (instanceId: string, nextDelta: ImplantTransformDelta, commit: boolean) => {
      gizmoDraggingRef.current = !commit;
      setPlacedImplants((prev) =>
        prev.map((item) =>
          item.instanceId === instanceId ? { ...item, delta: nextDelta } : item,
        ),
      );
    },
    [],
  );

  const handleChangeAnatomicalSide = useCallback((instanceId: string, side: AnatomicalSide) => {
    setPlacedImplants((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId ? { ...item, anatomicalSide: side } : item,
      ),
    );
  }, []);

  const handleApplyLandmarkPreset = useCallback(
    (instanceId: string, preset: ImplantLandmarkPreset) => {
      setPlacedImplants((prev) =>
        prev.map((item) =>
          item.instanceId === instanceId ? { ...item, delta: { ...preset.delta } } : item,
        ),
      );
    },
    [],
  );

  const handleToggleScrewEnabled = useCallback((instanceId: string, holeId: string) => {
    setPlacedImplants((prev) =>
      prev.map((item) => {
        if (item.instanceId !== instanceId) return item;
        return {
          ...item,
          screws: item.screws.map((s) =>
            s.holeId === holeId ? { ...s, enabled: !s.enabled } : s,
          ),
        };
      }),
    );
  }, []);

  const handleChangeScrewKind = useCallback(
    (instanceId: string, holeId: string, kind: ScrewKind) => {
      setPlacedImplants((prev) =>
        prev.map((item) => {
          if (item.instanceId !== instanceId) return item;
          return {
            ...item,
            screws: item.screws.map((s) =>
              s.holeId === holeId ? { ...s, kind } : s,
            ),
          };
        }),
      );
    },
    [],
  );

  const handleChangeScrewLength = useCallback(
    (instanceId: string, holeId: string, lengthMm: number) => {
      setPlacedImplants((prev) =>
        prev.map((item) => {
          if (item.instanceId !== instanceId) return item;
          return {
            ...item,
            screws: item.screws.map((s) =>
              s.holeId === holeId ? { ...s, lengthMm } : s,
            ),
          };
        }),
      );
    },
    [],
  );

  const handleChangeScrewAngle = useCallback(
    (
      instanceId: string,
      holeId: string,
      axis: 'pitchDeg' | 'yawDeg',
      value: number,
    ) => {
      setPlacedImplants((prev) =>
        prev.map((item) => {
          if (item.instanceId !== instanceId) return item;
          return {
            ...item,
            screws: item.screws.map((s) =>
              s.holeId === holeId ? { ...s, [axis]: value } : s,
            ),
          };
        }),
      );
    },
    [],
  );

  const handleSaveImplantConstruct = useCallback(
    (name: string) => {
      if (placedImplants.length === 0) return;
      const next = saveImplantConstruct({
        name,
        regionId: activeRegionId,
        packKey: activePackKey,
        fractureId: activeFractureId,
        reductionProgress,
        implants: placedImplants,
        fluoroscopyMode,
      });
      setSavedConstructs(next);
    },
    [
      placedImplants,
      activeRegionId,
      activePackKey,
      activeFractureId,
      reductionProgress,
      fluoroscopyMode,
    ],
  );

  const handleLoadImplantConstruct = useCallback((saved: SavedImplantConstruct) => {
    setActiveProcedureId(null);
    setProcedurePlaying(false);
    setActiveRegionId(saved.regionId);
    setActivePackKey(saved.packKey);
    setActiveFractureId(saved.fractureId);
    setReductionProgress(saved.reductionProgress);
    setPlacedImplants(saved.implants);
    setSelectedImplantId(saved.implants[0]?.instanceId ?? null);
    setSelectedHoleId(null);
    setRightOpen(true);
    setRightWorkbenchTab('implants');
  }, []);

  const handleDeleteImplantConstruct = useCallback((id: string) => {
    deleteImplantConstruct(id);
    setSavedConstructs((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const handleClearAllImplants = useCallback(() => {
    setPlacedImplants([]);
    setSelectedImplantId(null);
    setSelectedHoleId(null);
    setActiveHoleInstrument(null);
    setHoleToolRunning(false);
  }, []);

  // Per-Hole Interactive Plate Instrumentation Handlers
  const handleSelectHoleTool = useCallback(
    (instanceId: string, holeId: string, tool: HoleInstrumentTool) => {
      setHoleToolRunning(false);
      if (tool === 'none') {
        setActiveHoleInstrument(null);
        return;
      }
      const initialProgress = tool === 'depth_gauge' ? 1.0 : tool === 'drill_sleeve' ? 1.0 : 0.72;
      setActiveHoleInstrument({ instanceId, holeId, tool, progress: initialProgress });
      if (tool === 'screwdriver') {
        setPlacedImplants((prev) =>
          prev.map((item) =>
            item.instanceId !== instanceId
              ? item
              : {
                  ...item,
                  screws: item.screws.map((s) =>
                    s.holeId === holeId
                      ? { ...s, enabled: true, insertionProgress: initialProgress }
                      : s,
                  ),
                },
          ),
        );
      }
    },
    [],
  );

  const handleChangeHoleToolProgress = useCallback((progress: number) => {
    setHoleToolRunning(false);
    setActiveHoleInstrument((prev) => {
      if (!prev) return prev;
      if (prev.tool === 'screwdriver') {
        setPlacedImplants((impls) =>
          impls.map((item) =>
            item.instanceId !== prev.instanceId
              ? item
              : {
                  ...item,
                  screws: item.screws.map((s) =>
                    s.holeId === prev.holeId
                      ? { ...s, enabled: true, insertionProgress: progress }
                      : s,
                  ),
                },
          ),
        );
      }
      return { ...prev, progress };
    });
  }, []);

  const handleRunHoleToolAnimation = useCallback(() => {
    setActiveHoleInstrument((prev) => {
      if (!prev || prev.tool === 'none') return prev;
      if (holeToolRunning) {
        setHoleToolRunning(false);
        return prev;
      }
      const restartFrom = prev.progress >= 0.96 ? 0.05 : prev.progress;
      setHoleToolRunning(true);
      return { ...prev, progress: restartFrom };
    });
  }, [holeToolRunning]);

  // Dedicated 6-Stage Intramedullary Nailing Studio Handlers
  const handleSelectFixationMode = useCallback(
    (nextMode: 'plate' | 'im_nail') => {
      setFixationMode(nextMode);
      setHoleToolRunning(false);
      setImAnimatingKind(null);
      if (nextMode === 'im_nail') {
        setActiveProcedureId(null);
        setProcedurePlaying(false);
        setActiveHoleInstrument(null);
        setActiveRegionId('ankle');
        if (activePackKey !== 'ankle') {
          setActivePackKey('ankle');
        }
        const stageMeta = IM_NAILING_STAGES.find((s) => s.id === imSession.stage);
        const preset = stageMeta?.recommendedCamera ?? 'ap';
        setActiveCameraPreset(preset);
        setFluoroscopyMode(stageMeta?.recommendedFluoroscopy ?? false);
        if (loadedPack && loadedPack.packKey === 'ankle') {
          const cam = computeImNailingCamera(loadedPack, imSession.stage, preset);
          setCameraRequest({ ...cam, key: Date.now() });
        }
      }
    },
    [activePackKey, loadedPack, imSession.stage],
  );

  const handleSelectImStage = useCallback(
    (nextStage: ImNailingStageId) => {
      setImAnimatingKind(null);
      setImSession((prev) => transitionImNailingStage(prev, nextStage));
      const meta = IM_NAILING_STAGES.find((s) => s.id === nextStage);
      if (meta) {
        setActiveCameraPreset(meta.recommendedCamera);
        setFluoroscopyMode(meta.recommendedFluoroscopy);
        if (loadedPack && loadedPack.packKey === 'ankle') {
          const cam = computeImNailingCamera(loadedPack, nextStage, meta.recommendedCamera);
          setCameraRequest({ ...cam, key: Date.now() });
        }
      }
    },
    [loadedPack],
  );

  const handleRunImAnimation = useCallback(
    (kind: 'guidewire' | 'reamer' | 'nail') => {
      if (imAnimatingKind === kind) {
        setImAnimatingKind(null);
        return;
      }
      setImSession((prev) => {
        if (kind === 'guidewire' && prev.guidewireProgress >= 0.96) {
          return { ...prev, guidewireProgress: 0.05 };
        }
        if (kind === 'reamer' && prev.reamerProgress >= 0.96) {
          return { ...prev, reamerProgress: 0.05 };
        }
        if (kind === 'nail' && prev.nailInsertionProgress >= 0.96) {
          return { ...prev, nailInsertionProgress: 0.1 };
        }
        return prev;
      });
      setImAnimatingKind(kind);
    },
    [imAnimatingKind],
  );

  const handleToggleImBolt = useCallback((holeId: string) => {
    setImSession((prev) => ({
      ...prev,
      bolts: prev.bolts.map((b) =>
        b.holeId === holeId ? { ...b, enabled: !b.enabled } : b,
      ),
    }));
  }, []);

  const handleChangeImBoltLength = useCallback((holeId: string, lengthMm: number) => {
    setImSession((prev) => ({
      ...prev,
      bolts: prev.bolts.map((b) =>
        b.holeId === holeId ? { ...b, lengthMm } : b,
      ),
    }));
  }, []);

  const handleChangeImBoltAngle = useCallback(
    (holeId: string, axis: 'pitchDeg' | 'yawDeg', value: number) => {
      setImSession((prev) => ({
        ...prev,
        bolts: prev.bolts.map((b) =>
          b.holeId === holeId ? { ...b, [axis]: value } : b,
        ),
      }));
    },
    [],
  );

  const handleSelectImCameraPreset = useCallback(
    (preset: ProcedureCameraPreset) => {
      setActiveCameraPreset(preset);
      if (loadedPack && loadedPack.packKey === 'ankle') {
        const cam = computeImNailingCamera(loadedPack, imSession.stage, preset);
        setCameraRequest({ ...cam, key: Date.now() });
      }
    },
    [loadedPack, imSession.stage],
  );

  const handleSaveImCase = useCallback(
    (name: string) => {
      const next = saveImNailingCase({
        name,
        regionId: activeRegionId,
        packKey: activePackKey,
        fractureId: activeFractureId,
        reductionProgress,
        reductionLocked,
        session: imSession,
      });
      setSavedImCases(next);
    },
    [activeRegionId, activePackKey, activeFractureId, reductionProgress, reductionLocked, imSession],
  );

  const handleLoadImCase = useCallback((saved: SavedImNailingCase) => {
    setFixationMode('im_nail');
    setActiveProcedureId(null);
    setActiveRegionId(saved.regionId);
    setActivePackKey(saved.packKey);
    setActiveFractureId(saved.fractureId);
    setReductionProgress(saved.reductionProgress);
    setReductionLocked(saved.reductionLocked);
    setImSession(saved.session);
    setRightOpen(true);
    setRightWorkbenchTab('implants');
  }, []);

  const handleDeleteImCase = useCallback((id: string) => {
    deleteImNailingCase(id);
    setSavedImCases((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // Bone Hide / Isolate / Reset Handlers
  const handlePeelBone = useCallback((id: string) => {
    setManualPeelStack((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setSelectedId((prev) => (prev === id ? null : prev));
    setIsolatedId((prev) => (prev === id ? null : prev));
  }, []);

  const handleDoubleClickBone = useCallback((id: string) => {
    setManualPeelStack((prev) => prev.filter((x) => x !== id));
    setSelectedId(id);
    setIsolatedId((prev) => (prev === id ? null : id));
  }, []);

  const handleResetAll = () => {
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setDisplayMode('normal');
    setCursorMode('inspect');
    setClipping(DEFAULT_CLIPPING);
    setSlicePopoverOpen(false);
    setFragmentOverrides({});
    setReductionProgress(0);
    if (activeFracture && loadedPack && loadedPack.packKey === activeFracture.packKey) {
      const cam = computeFractureCamera(loadedPack, activeFracture, activeViewKey ?? 'oblique');
      setCameraRequest({ ...cam, key: Date.now() });
    } else if (loadedPack) {
      const [minA, maxA] = loadedPack.meta.range;
      setAngleDeg(0 >= minA && 0 <= maxA ? 0 : minA);
      const cam =
        loadedPack.packKey === 'body'
          ? {
              position: [0, 0.92, 3.15] as [number, number, number],
              target: [0, 0.87, 0] as [number, number, number],
            }
          : computePackDefaultCamera(loadedPack, regionMapping.defaultCameraOffset);
      setCameraRequest({ ...cam, key: Date.now() });
    }
  };

  const handleSelectDesktopFolder = async () => {
    if (!window.orthoDesktop?.selectPacksFolder) return;
    const res = await window.orthoDesktop.selectPacksFolder();
    if (res?.folderPath) {
      clearBodyBookPackCache();
      setDesktopFolderPath(res.folderPath);
    }
  };

  const handleMountBrowserFolder = (files: FileList) => {
    const map = new Map<string, File>();
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (f.name.endsWith('.json') || f.name.endsWith('.bin')) {
        map.set(f.name, f);
      }
    }
    if (map.size > 0) {
      clearBodyBookPackCache();
      setLocalFolderFiles(map);
    }
  };

  const handleUploadCustomGlb = (file: File) => {
    if (customOverlayUrl) URL.revokeObjectURL(customOverlayUrl);
    setCustomOverlayUrl(URL.createObjectURL(file));
    setCustomOverlayName(file.name);
  };

  // Search results (strictly bones & fractures)
  const boneSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return boneStructures.filter((s) => s.id.toLowerCase().includes(q)).slice(0, 6);
  }, [searchQuery, boneStructures]);

  const fractureSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return ORTHOPAEDIC_FRACTURE_CATALOG.filter(
      (fx) =>
        fx.name.toLowerCase().includes(q) ||
        fx.shortName.toLowerCase().includes(q) ||
        fx.aoCode.toLowerCase().includes(q) ||
        fx.classification.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [searchQuery]);

  const filteredBones = useMemo(() => {
    const q = boneFilter.trim().toLowerCase();
    const list = q
      ? boneStructures.filter((s) => s.id.toLowerCase().includes(q))
      : boneStructures;
    return list.slice(0, 90);
  }, [boneStructures, boneFilter]);

  const floatingLabelLayout = useMemo(() => {
    if (!trackedAnchor || !trackedAnchor.visible || !trackedBone) return null;
    const { x, y, viewportWidth, viewportHeight } = trackedAnchor;
    const cardW = 216;
    const cardH = selectedId ? 66 : 36;
    const margin = 12;
    const rightMin = Math.max(x + 40, Math.round(viewportWidth * 0.56));
    const left = Math.max(margin, Math.min(viewportWidth - cardW - margin, rightMin));
    const maxTop = Math.max(margin, viewportHeight - cardH - 16);
    const top = Math.max(margin, Math.min(maxTop, Math.round(y - cardH * 0.45)));
    const connectX = left;
    const connectY = Math.max(top + 16, Math.min(top + cardH - 16, y));
    return { left, top, cardW, connectX, connectY, anchorX: x, anchorY: y };
  }, [trackedAnchor, trackedBone, selectedId]);

  const hasActiveClipping =
    clipping.axial.enabled || clipping.coronal.enabled || clipping.sagittal.enabled;
  const isDarkStage = stageTheme === 'theatre';

  return (
    <main className="flex-1 flex flex-col bg-slate-50">
      <div
        ref={workspaceRef}
        id="fracture-studio-workspace"
        data-testid="fracture-studio-workspace"
        className={`w-full shrink-0 flex flex-col lg:flex-row lg:h-[calc(100vh-3.5rem)] lg:max-h-[calc(100vh-3.5rem)] lg:overflow-hidden bg-slate-100 ${
          resizingPanel ? 'select-none cursor-col-resize' : ''
        }`}
      >
        <div className="shrink-0 lg:shrink lg:flex-1 min-w-0 min-h-0 flex flex-col lg:flex-row lg:h-full lg:overflow-hidden">
          {/* Compact Skeletal Region Strip for mobile & tablet (<1024px) */}
          <div className="lg:hidden shrink-0 bg-white border-b border-slate-200 px-2.5 py-1.5 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {DISSECTION_REGION_ORDER.map((rid) => {
              const r = DISSECTION_REGIONS[rid];
              const active = rid === activeRegionId && activePackKey !== 'body';
              return (
                <button
                  key={rid}
                  type="button"
                  onClick={() => handleSelectRegion(rid)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {r.shortName}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleSelectFullBody}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${
                activePackKey === 'body'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              Full Skeleton
            </button>
          </div>

          {/* LEFT SIDEBAR: Skeletal Regions, 3D Fractures & Bone Explorer (Zero Muscles/NV) */}
          {leftOpen && (
            <>
              <aside
                data-testid="left-studio-sidebar"
                className={`${
                  mobilePane === 'bones' ? 'flex' : 'hidden'
                } lg:flex order-3 lg:order-1 w-full lg:w-[var(--left-panel-w,268px)] shrink-0 bg-white border-t lg:border-t-0 flex-col min-h-0 lg:h-full overflow-hidden`}
              >
                <div className="px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h1 className="text-sm font-semibold text-slate-900 truncate">
                      Fracture Studio
                    </h1>
                    <p className="text-[11px] text-slate-500 truncate">
                      {loadedPack
                        ? `${boneStructures.length} skeletal bones · ${loadedPack.packKey}`
                        : 'Loading skeletal pack...'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLeftOpen(false)}
                    aria-label="Collapse skeletal sidebar"
                    className="hidden lg:inline-flex p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
                  {/* Regions (Full Body Skeleton + 9 Regional Focus Packs) */}
                  <section data-testid="studio-region-selection" className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Skeletal Regions (10)
                      </h2>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        data-testid="studio-full-skeleton-btn"
                        onClick={handleSelectFullBody}
                        className={`col-span-3 px-2.5 py-1.5 text-xs font-medium rounded-md border text-center transition-colors flex items-center justify-between ${
                          activePackKey === 'body'
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span>Full Skeleton (3D Bones)</span>
                        <span
                          className={`text-[10px] font-mono ${
                            activePackKey === 'body' ? 'text-sky-100' : 'text-slate-500'
                          }`}
                        >
                          Z-Anatomy
                        </span>
                      </button>
                      {DISSECTION_REGION_ORDER.map((rid) => {
                        const r = DISSECTION_REGIONS[rid];
                        const active = rid === activeRegionId && activePackKey !== 'body';
                        return (
                          <button
                            key={rid}
                            type="button"
                            data-testid={`studio-region-${rid}`}
                            onClick={() => handleSelectRegion(rid)}
                            className={`px-1 py-1.5 text-[11px] font-medium rounded-md border text-center truncate transition-colors ${
                              active
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            {r.shortName}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* 3D Orthopaedic Fractures Catalog for Active Region */}
                  {activePackKey !== 'body' && (
                    <section data-testid="sidebar-fractures-section" className="p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setFracturesCollapsed((c) => !c)}
                          aria-expanded={!fracturesCollapsed}
                          className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                        >
                          {fracturesCollapsed ? (
                            <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                          Fractures ({regionFractures.length})
                        </button>
                        {activeFracture && (
                          <button
                            type="button"
                            onClick={handleClearFracture}
                            className="text-[11px] font-medium text-slate-500 hover:text-slate-900 hover:underline"
                          >
                            Intact
                          </button>
                        )}
                      </div>

                      {!fracturesCollapsed && (
                        <div className="space-y-1 max-h-60 overflow-y-auto pr-0.5">
                          {regionFractures.map((fx) => {
                            const selected = activeFractureId === fx.id;
                            return (
                              <button
                                key={fx.id}
                                type="button"
                                data-testid={`sidebar-fx-${fx.id}`}
                                onClick={() => handleSelectFracture(fx.id)}
                                aria-pressed={selected}
                                className={`w-full text-left px-2.5 py-1.5 rounded-md border transition-colors ${
                                  selected
                                    ? 'bg-amber-50 border-amber-600 text-slate-950'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-xs font-semibold truncate">
                                    {fx.shortName}
                                  </span>
                                  <span className="text-[10px] font-mono text-amber-800 shrink-0">
                                    {fx.aoCode}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                  {fx.classification}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  )}

                  {/* Skeletal Bones List (Strictly Bones Only) */}
                  <section data-testid="studio-bones-panel" className="p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <button
                        type="button"
                        onClick={() => setBonesCollapsed((c) => !c)}
                        aria-expanded={!bonesCollapsed}
                        className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 min-w-0"
                      >
                        {bonesCollapsed ? (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">Bones ({boneStructures.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDesktopModalOpen(true)}
                        className="text-[11px] font-medium text-sky-700 hover:underline flex items-center gap-1 shrink-0"
                      >
                        <HardDrive className="w-3 h-3" />
                        Packs / GLB
                      </button>
                    </div>

                    {!bonesCollapsed && (
                      <>
                        <input
                          type="text"
                          value={boneFilter}
                          onChange={(e) => setBoneFilter(e.target.value)}
                          placeholder="Filter bones..."
                          className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                        />
                        <div className="space-y-0.5 max-h-56 overflow-y-auto pr-0.5">
                          {filteredBones.map((s, idx) => {
                            const isSel = selectedId === s.id;
                            const isHidden = manualPeelStack.includes(s.id);
                            return (
                              <div
                                key={`${s.id}-${idx}`}
                                className={`flex items-center justify-between gap-1 px-2 py-1 rounded text-xs ${
                                  isSel
                                    ? 'bg-sky-100 text-sky-950 font-medium'
                                    : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isHidden) {
                                      setManualPeelStack((prev) =>
                                        prev.filter((x) => x !== s.id),
                                      );
                                    }
                                    setSelectedId(s.id);
                                  }}
                                  onDoubleClick={() => handleDoubleClickBone(s.id)}
                                  className={`flex-1 text-left truncate ${
                                    isHidden ? 'line-through text-slate-400' : ''
                                  }`}
                                  title={`${s.id} (Double-click to isolate)`}
                                >
                                  {s.id}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isHidden) {
                                      setManualPeelStack((prev) =>
                                        prev.filter((x) => x !== s.id),
                                      );
                                    } else {
                                      handlePeelBone(s.id);
                                    }
                                  }}
                                  aria-label={isHidden ? `Restore ${s.id}` : `Hide ${s.id}`}
                                  className="p-0.5 text-slate-400 hover:text-slate-900 shrink-0"
                                >
                                  {isHidden ? (
                                    <EyeOff className="w-3 h-3" />
                                  ) : (
                                    <Eye className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </section>
                </div>
              </aside>

              {/* Draggable Width Resize Handle for Left Panel */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize left sidebar"
                onPointerDown={(e) => startPanelResize('left', e)}
                onDoubleClick={() => {
                  setLeftPanelWidth(268);
                  try {
                    localStorage.setItem('orthoatlas-studio-left-width', '268');
                  } catch {
                    // Ignore storage errors
                  }
                }}
                className={`order-3 lg:order-1 hidden lg:flex w-1.5 shrink-0 cursor-col-resize select-none items-center justify-center transition-colors group ${
                  resizingPanel === 'left'
                    ? 'bg-sky-600'
                    : 'bg-slate-200/80 hover:bg-sky-500'
                }`}
              >
                <span
                  className={`w-0.5 h-8 rounded-full transition-colors ${
                    resizingPanel === 'left'
                      ? 'bg-white'
                      : 'bg-slate-400/70 group-hover:bg-white'
                  }`}
                />
              </div>
            </>
          )}

          {/* MOBILE / TABLET PANEL SWITCHER (<1024px): Bones & Cases | Reduction | Implants */}
          <div
            data-testid="studio-mobile-panel-switcher"
            className="order-2 lg:hidden shrink-0 bg-white border-y border-slate-200 px-2.5 py-2"
          >
            <div
              role="tablist"
              aria-label="Mobile fracture studio switcher"
              className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-xs"
            >
              <button
                type="button"
                role="tab"
                data-testid="studio-mobile-pane-bones"
                aria-selected={mobilePane === 'bones'}
                onClick={() => {
                  setMobilePane('bones');
                  setLeftOpen(true);
                }}
                className={`py-2 px-1.5 rounded-md font-medium transition-colors whitespace-nowrap truncate ${
                  mobilePane === 'bones'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bones &amp; Cases
              </button>
              <button
                type="button"
                role="tab"
                data-testid="studio-mobile-pane-fractures"
                aria-selected={mobilePane === 'workbench' && rightWorkbenchTab === 'fractures'}
                onClick={() => {
                  setMobilePane('workbench');
                  setRightWorkbenchTab('fractures');
                  setRightOpen(true);
                }}
                className={`py-2 px-1.5 rounded-md font-medium transition-colors whitespace-nowrap truncate ${
                  mobilePane === 'workbench' && rightWorkbenchTab === 'fractures'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Reduction
              </button>
              <button
                type="button"
                role="tab"
                data-testid="studio-mobile-pane-implants"
                aria-selected={mobilePane === 'workbench' && rightWorkbenchTab === 'implants'}
                onClick={() => {
                  setMobilePane('workbench');
                  setRightWorkbenchTab('implants');
                  setRightOpen(true);
                }}
                className={`py-2 px-1.5 rounded-md font-medium transition-colors whitespace-nowrap truncate ${
                  mobilePane === 'workbench' && rightWorkbenchTab === 'implants'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Implants
              </button>
            </div>
          </div>

          {/* CENTER: VERTICAL TOOLS RAIL + BONE-ONLY 3D SKELETAL STAGE + SEARCH BAR */}
          <section className="order-1 lg:order-2 w-full shrink-0 lg:shrink lg:flex-1 min-w-0 h-[52dvh] min-h-[340px] max-h-[500px] lg:h-full lg:min-h-0 lg:max-h-none flex flex-col overflow-hidden">
            <div className="relative flex-1 min-h-0 flex overflow-hidden">
              {/* VERTICAL TOOLS RAIL (Auto-collapsed on <768px) */}
              <div
                role="toolbar"
                aria-label="Fracture studio controls"
                aria-orientation="vertical"
                data-testid="studio-controls-rail"
                className={`shrink-0 flex flex-col min-h-0 ${
                  dockCollapsed
                    ? 'absolute top-2.5 left-2.5 z-20 rounded-lg border shadow-md sm:static sm:rounded-none sm:shadow-none sm:border-0 sm:border-r sm:w-10'
                    : 'absolute inset-y-0 left-0 z-20 w-[148px] border-r shadow-2xl sm:static sm:w-[134px] sm:shadow-none'
                } ${
                  isDarkStage
                    ? 'bg-slate-950 border-slate-800 text-slate-100'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                {dockCollapsed ? (
                  <div className="flex flex-col items-center p-1 sm:py-2.5 sm:px-0 gap-2">
                    {!leftOpen && (
                      <button
                        type="button"
                        onClick={() => setLeftOpen(true)}
                        aria-label="Open skeletal sidebar"
                        title="Open skeletal sidebar"
                        className={`p-1.5 rounded-md border ${
                          isDarkStage
                            ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDockCollapsed(false)}
                      aria-label="Expand studio tools"
                      title="Expand studio tools"
                      className={`p-1.5 rounded-md border ${
                        isDarkStage
                          ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div
                      className={`px-2.5 py-2 border-b flex items-center justify-between gap-1 shrink-0 ${
                        isDarkStage ? 'border-slate-800' : 'border-slate-200'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 ${
                          isDarkStage ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                        Tools
                      </span>
                      <button
                        type="button"
                        onClick={() => setDockCollapsed(true)}
                        aria-label="Hide studio tools"
                        className={`px-1 py-0.5 rounded text-[10px] font-medium ${
                          isDarkStage
                            ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                        }`}
                      >
                        Hide
                      </button>
                    </div>

                    {!leftOpen && (
                      <div className="px-2 pt-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setLeftOpen(true)}
                          aria-label="Open skeletal sidebar"
                          className={`w-full px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1 ${
                            isDarkStage
                              ? 'bg-slate-900 border-slate-700 text-slate-100 hover:bg-slate-800'
                              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                          Bones
                        </button>
                      </div>
                    )}

                    <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3 text-xs">
                      {/* Studio History Undo / Redo */}
                      <div
                        className={`pb-2.5 border-b grid grid-cols-2 gap-1 ${
                          isDarkStage ? 'border-slate-800' : 'border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          data-testid="studio-undo-btn"
                          disabled={!canUndo(studioHistory)}
                          onClick={handleUndoStudio}
                          title="Undo (Ctrl+Z)"
                          className={`px-1.5 py-1 rounded border text-[10px] font-medium flex items-center justify-center gap-1 disabled:opacity-35 ${
                            isDarkStage
                              ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Undo2 className="w-3 h-3 shrink-0" />
                          Undo
                        </button>
                        <button
                          type="button"
                          data-testid="studio-redo-btn"
                          disabled={!canRedo(studioHistory)}
                          onClick={handleRedoStudio}
                          title="Redo (Ctrl+Y)"
                          className={`px-1.5 py-1 rounded border text-[10px] font-medium flex items-center justify-center gap-1 disabled:opacity-35 ${
                            isDarkStage
                              ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Redo2 className="w-3 h-3 shrink-0" />
                          Redo
                        </button>
                      </div>
                      {/* C-Arm Fluoroscopy & Radiographic Views */}
                      <div
                        data-testid="tools-carm-section"
                        className={`pb-2.5 border-b space-y-1.5 ${
                          isDarkStage ? 'border-slate-800' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 ${
                              fluoroscopyMode
                                ? isDarkStage
                                  ? 'text-sky-400'
                                  : 'text-sky-700'
                                : isDarkStage
                                  ? 'text-amber-400'
                                  : 'text-amber-700'
                            }`}
                          >
                            <Camera className="w-3 h-3 shrink-0" />
                            X-Ray View
                          </span>
                          {activeFracture && (
                            <button
                              type="button"
                              onClick={handleClearFracture}
                              className={`text-[10px] hover:underline ${
                                isDarkStage
                                  ? 'text-slate-400 hover:text-slate-200'
                                  : 'text-slate-500 hover:text-slate-900'
                              }`}
                            >
                              Intact
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1">
                          {(activeRegionId === 'ankle'
                            ? ([
                                { key: 'ap', label: 'AP' },
                                { key: 'mortise', label: 'Mort' },
                                { key: 'lateral', label: 'Lat' },
                              ] as const)
                            : ([
                                { key: 'ap', label: 'AP' },
                                { key: 'oblique', label: 'Obl' },
                                { key: 'lateral', label: 'Lat' },
                              ] as const)
                          ).map((v) => {
                            const isSelected =
                              activeCameraPreset === v.key || activeViewKey === v.key;
                            return (
                              <button
                                key={v.key}
                                type="button"
                                data-testid={`carm-view-${v.key}`}
                                onClick={() => {
                                  if (fixationMode === 'im_nail' && activePackKey === 'ankle') {
                                    handleSelectImCameraPreset(v.key);
                                  } else if (placedImplants.length > 0 || v.key === 'mortise') {
                                    handleSelectProcedureCamera(v.key);
                                  } else if (activeFracture && (v.key === 'ap' || v.key === 'lateral' || v.key === 'oblique')) {
                                    handleSelectRadiographicView(v.key);
                                  } else {
                                    handleSelectProcedureCamera(v.key);
                                  }
                                }}
                                className={`px-1 py-1 rounded border text-[10px] font-medium transition-colors ${
                                  isSelected
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : isDarkStage
                                      ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {v.label}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          data-testid="toggle-fluoroscopy-btn"
                          onClick={() => setFluoroscopyMode((v) => !v)}
                          aria-pressed={fluoroscopyMode}
                          className={`w-full px-2 py-1 rounded border text-[10px] font-medium flex items-center justify-between transition-colors ${
                            fluoroscopyMode
                              ? 'bg-sky-600 border-sky-500 text-white'
                              : isDarkStage
                                ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>X-Ray</span>
                          <span className="font-mono">{fluoroscopyMode ? 'ON' : 'OFF'}</span>
                        </button>

                        <button
                          type="button"
                          data-testid="toggle-trajectory-rays-btn"
                          onClick={() => setShowTrajectoryRays((v) => !v)}
                          aria-pressed={showTrajectoryRays}
                          className={`w-full px-2 py-1 rounded border text-[10px] font-medium flex items-center justify-between transition-colors ${
                            showTrajectoryRays
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : isDarkStage
                                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>Screw Rays</span>
                          <span className="font-mono">{showTrajectoryRays ? 'ON' : 'OFF'}</span>
                        </button>
                      </div>

                      {/* Live Skeletal Joint ROM Slider */}
                      {hasKinematics && (
                        <div
                          className={`pb-2.5 border-b space-y-1.5 ${
                            isDarkStage ? 'border-slate-800' : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <label
                              htmlFor="studio-rom-slider"
                              className={`text-[10px] font-semibold uppercase tracking-wider ${
                                isDarkStage ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              ROM
                            </label>
                            <span className="text-[11px] font-mono tabular-nums font-medium">
                              {angleDeg}°
                            </span>
                          </div>
                          <input
                            id="studio-rom-slider"
                            type="range"
                            min={angleRange[0]}
                            max={angleRange[1]}
                            step={1}
                            value={angleDeg}
                            onChange={(e) => setAngleDeg(Number(e.target.value))}
                            className="w-full accent-sky-500"
                          />
                        </div>
                      )}

                      {/* Cursor Mode */}
                      <div className="space-y-1">
                        <span
                          className={`block text-[10px] font-semibold uppercase tracking-wider ${
                            isDarkStage ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          Cursor
                        </span>
                        <div
                          className={`grid grid-cols-3 rounded-md border overflow-hidden divide-x ${
                            isDarkStage
                              ? 'border-slate-700 divide-slate-700/80'
                              : 'border-slate-200 divide-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid="cursor-mode-inspect"
                            onClick={() => setCursorMode('inspect')}
                            className={`px-0.5 py-1.5 text-[9.5px] leading-none font-medium flex flex-col items-center justify-center gap-1 ${
                              cursorMode === 'inspect'
                                ? 'bg-sky-600 text-white'
                                : isDarkStage
                                  ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                  : 'bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Focus className="w-3 h-3 shrink-0" />
                            <span>Inspect</span>
                          </button>
                          <button
                            type="button"
                            data-testid="cursor-mode-pan"
                            onClick={() => setCursorMode('pan')}
                            title="Drag freely to move 3D model anywhere in space (or right-drag / WASD)"
                            className={`px-0.5 py-1.5 text-[9.5px] leading-none font-medium flex flex-col items-center justify-center gap-1 ${
                              cursorMode === 'pan'
                                ? 'bg-emerald-600 text-white'
                                : isDarkStage
                                  ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                  : 'bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Move className="w-3 h-3 shrink-0" />
                            <span>Move</span>
                          </button>
                          <button
                            type="button"
                            data-testid="cursor-mode-peel"
                            onClick={() => setCursorMode('peel')}
                            className={`px-0.5 py-1.5 text-[9.5px] leading-none font-medium flex flex-col items-center justify-center gap-1 ${
                              cursorMode === 'peel'
                                ? 'bg-amber-600 text-white'
                                : isDarkStage
                                  ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                  : 'bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Scissors className="w-3 h-3 shrink-0" />
                            <span>Hide</span>
                          </button>
                        </div>
                      </div>

                      {/* Cross-Section Clipping & Isolate */}
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => setSlicePopoverOpen((v) => !v)}
                          aria-expanded={slicePopoverOpen}
                          className={`w-full px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-between gap-1 ${
                            hasActiveClipping || slicePopoverOpen
                              ? 'bg-teal-600 text-white border-teal-600'
                              : isDarkStage
                                ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Slice className="w-3.5 h-3.5 shrink-0" />
                            Slice
                          </span>
                          {hasActiveClipping && (
                            <span className="text-[10px] font-mono opacity-90">ON</span>
                          )}
                        </button>

                        {slicePopoverOpen && (
                          <div
                            className={`p-2 rounded-md border space-y-2 text-[11px] ${
                              isDarkStage
                                ? 'bg-slate-900 border-slate-700'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[10px] uppercase tracking-wider opacity-75">
                                Planes
                              </span>
                              <button
                                type="button"
                                onClick={() => setClipping(DEFAULT_CLIPPING)}
                                className="text-[10px] text-sky-400 hover:underline"
                              >
                                Clear
                              </button>
                            </div>
                            {(['axial', 'coronal', 'sagittal'] as const).map((axis) => {
                              const cfg = clipping[axis];
                              return (
                                <div key={axis} className="space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <label className="flex items-center gap-1.5 capitalize font-medium cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={cfg.enabled}
                                        onChange={(e) =>
                                          setClipping((prev) => ({
                                            ...prev,
                                            [axis]: { ...prev[axis], enabled: e.target.checked },
                                          }))
                                        }
                                        className="accent-sky-500"
                                      />
                                      {axis}
                                    </label>
                                    {cfg.enabled && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setClipping((prev) => ({
                                            ...prev,
                                            [axis]: { ...prev[axis], invert: !prev[axis].invert },
                                          }))
                                        }
                                        className={`text-[10px] px-1 py-0.5 rounded ${
                                          isDarkStage
                                            ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                        }`}
                                      >
                                        Flip
                                      </button>
                                    )}
                                  </div>
                                  {cfg.enabled && (
                                    <input
                                      type="range"
                                      min={-0.95}
                                      max={0.95}
                                      step={0.05}
                                      value={cfg.position}
                                      onChange={(e) =>
                                        setClipping((prev) => ({
                                          ...prev,
                                          [axis]: {
                                            ...prev[axis],
                                            position: Number(e.target.value),
                                          },
                                        }))
                                      }
                                      aria-label={`${axis} slice position`}
                                      className="w-full accent-sky-500"
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={!selectedId && !isolatedId}
                          onClick={() =>
                            setIsolatedId((prev) => (prev ? null : selectedId))
                          }
                          className={`w-full px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center gap-1.5 disabled:opacity-35 ${
                            isolatedId
                              ? 'bg-sky-600 text-white border-sky-600'
                              : isDarkStage
                                ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Focus className="w-3.5 h-3.5 shrink-0" />
                          {isolatedId ? 'Show All' : 'Isolate'}
                        </button>
                      </div>
                    </div>

                    {/* Theme Toggle + Reset */}
                    <div
                      className={`p-2 border-t flex items-center gap-1.5 shrink-0 ${
                        isDarkStage ? 'border-slate-800' : 'border-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setStageTheme((t) => (t === 'theatre' ? 'clinical' : 'theatre'))
                        }
                        aria-label="Toggle surgical theatre or clinical daylight background"
                        title={
                          isDarkStage ? 'Switch to clinical daylight' : 'Switch to theatre dark'
                        }
                        className={`p-1.5 rounded-md border shrink-0 ${
                          isDarkStage
                            ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {isDarkStage ? (
                          <Sun className="w-3.5 h-3.5" />
                        ) : (
                          <Moon className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleResetAll}
                        aria-label="Reset skeletal view"
                        className={`flex-1 px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1 ${
                          isDarkStage
                            ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        Reset
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* BONE-ONLY 3D SKELETAL, FRACTURE & IMPLANT VIEWPORT */}
              <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
                <SurgicalDissectionViewer
                  pack={loadedPack}
                  nvOverlay={null}
                  angleDeg={angleDeg}
                  visibleTissues={BONES_ONLY_TISSUES}
                  peeledIds={manualPeelStack}
                  ghostedIds={[]}
                  retracted={[]}
                  vesselRetractions={[]}
                  highlightedIds={[]}
                  dangerNeurovascularIds={[]}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  isolatedId={isolatedId}
                  biomechanicsFocusMode={false}
                  approachActive={false}
                  approachStageIndex={0}
                  incisionSpec={null}
                  activeFracture={activeFracture}
                  reductionProgress={reductionProgress}
                  fragmentOverrides={fragmentOverrides}
                  selectedFragmentId={selectedFragmentId}
                  showFractureLines={showFractureLines}
                  compareGhost={compareGhost}
                  tintFragments={tintFragments}
                  ghostSoftTissueForFracture={false}
                  placedImplants={effectivePlacedImplants}
                  selectedImplantId={
                    isAnkleImNailingActive ? 'im-studio-tibial-nail' : selectedImplantId
                  }
                  selectedHoleId={!isAnkleImNailingActive ? selectedHoleId : null}
                  implantGizmoMode={
                    !isAnkleImNailingActive && selectedImplantId ? implantGizmoMode : 'off'
                  }
                  activeHoleInstrument={!isAnkleImNailingActive ? activeHoleInstrument : null}
                  imNailingOverlay={imNailingOverlay}
                  translucentCanalBone={
                    translucentBone || (isAnkleImNailingActive && imSession.translucentCanalBone)
                  }
                  activeInstruments={!isAnkleImNailingActive ? activeInstruments : []}
                  showTrajectoryRays={showTrajectoryRays}
                  fluoroscopyMode={fluoroscopyMode}
                  safetySummary={safetySummary}
                  displayMode={displayMode}
                  stageTheme={stageTheme}
                  cursorMode={cursorMode}
                  clipping={clipping}
                  cameraRequest={cameraRequest}
                  customOverlayUrl={customOverlayUrl}
                  onSelectStructure={setSelectedId}
                  onSelectFragment={(fragId) => {
                    setSelectedFragmentId(fragId);
                    if (fragId) {
                      setRightOpen(true);
                      setRightWorkbenchTab('fractures');
                    }
                  }}
                  onSelectImplant={(instId) => {
                    setSelectedImplantId(instId);
                    if (instId) {
                      setRightOpen(true);
                      setRightWorkbenchTab('implants');
                    }
                  }}
                  onTransformImplantDelta={handleTransformImplantDelta}
                  onHoverStructure={setHoveredId}
                  onPeelStructure={handlePeelBone}
                  onDoubleClickStructure={handleDoubleClickBone}
                  onTrackedAnchorChange={setTrackedAnchor}
                  onOverlayError={setLoadError}
                  canvasRef={canvasRef}
                />

                {/* C-Arm Fluoroscopy HUD */}
                {fluoroscopyMode && (
                  <div
                    data-testid="carm-fluoroscopy-hud"
                    className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="bg-slate-950/90 border border-slate-700 rounded px-2 py-1 text-[11px] font-mono tabular-nums text-slate-200 leading-tight">
                        <div className="font-semibold text-sky-400">X-RAY</div>
                        <div className="text-[10px] text-slate-400 uppercase">
                          {activeCameraPreset ?? 'AP'} · 62 kVp · 1.8 mAs
                        </div>
                      </div>
                      <div className="bg-slate-950/90 border border-slate-700 rounded px-2 py-1 text-[10px] font-mono tabular-nums text-slate-300 uppercase truncate max-w-[165px] sm:max-w-none">
                        R · {activeRegion.shortName}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step-wise implant fixation: previous / next step */}
                {(() => {
                  const stageImplant =
                    placedImplants.find((i) => i.instanceId === selectedImplantId) ??
                    placedImplants[0];
                  const stageDef = stageImplant
                    ? getImplantDefinitionById(stageImplant.definitionId)
                    : null;
                  if (!stageImplant || !stageDef) return null;
                  const plan = getFixationWorkflowForImplant(stageDef);
                  const lastIdx = plan.steps.length - 1;
                  const idx = Math.max(0, Math.min(lastIdx, workflowStepIndex ?? lastIdx));
                  const step = plan.steps[idx];
                  return (
                    <div
                      data-testid="stage-step-nav"
                      className="absolute left-3 bottom-16 z-20 flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white/95 shadow-md px-1.5 py-1 max-w-[70%]"
                    >
                      <button
                        type="button"
                        data-testid="stage-prev-step-btn"
                        aria-label="Previous step"
                        disabled={idx <= 0}
                        onClick={() => handleSelectWorkflowStep(stageImplant.instanceId, idx - 1)}
                        className="w-8 h-8 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center text-slate-800"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className="min-w-0 px-1 text-[11px] leading-tight">
                        <div className="font-mono tabular-nums text-sky-700 font-semibold">
                          Step {idx + 1}/{plan.steps.length}
                        </div>
                        <div className="truncate text-slate-800 font-medium">{step.shortTitle}</div>
                      </div>
                      <button
                        type="button"
                        data-testid="stage-next-step-btn"
                        aria-label="Next step"
                        disabled={idx >= lastIdx}
                        onClick={() => handleSelectWorkflowStep(stageImplant.instanceId, idx + 1)}
                        className="w-8 h-8 rounded-md border border-sky-600 bg-sky-600 hover:bg-sky-700 disabled:opacity-35 flex items-center justify-center text-white"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })()}

                {/* Reopen Right Workbench Button */}
                {!rightOpen && (
                  <button
                    type="button"
                    onClick={() => setRightOpen(true)}
                    className="absolute top-3 right-3 z-20 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 shadow-sm text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-1"
                  >
                    {rightWorkbenchTab === 'implants' ? 'Implants & OR' : 'Fractures'}
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Floating Bone Callout */}
                {floatingLabelLayout && trackedBone && (
                  <>
                    <svg
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    >
                      <line
                        x1={floatingLabelLayout.anchorX}
                        y1={floatingLabelLayout.anchorY}
                        x2={floatingLabelLayout.connectX}
                        y2={floatingLabelLayout.connectY}
                        stroke={isDarkStage ? '#64748b' : '#94a3b8'}
                        strokeWidth="1.25"
                        strokeDasharray={selectedId ? undefined : '3 3'}
                      />
                      <circle
                        cx={floatingLabelLayout.anchorX}
                        cy={floatingLabelLayout.anchorY}
                        r="3.25"
                        fill={isDarkStage ? '#94a3b8' : '#64748b'}
                        stroke={isDarkStage ? '#0f172a' : '#ffffff'}
                        strokeWidth="1.25"
                      />
                    </svg>

                    <div
                      data-testid="floating-part-label"
                      style={{
                        left: `${floatingLabelLayout.left}px`,
                        top: `${floatingLabelLayout.top}px`,
                        width: `${floatingLabelLayout.cardW}px`,
                      }}
                      className={`absolute z-20 rounded-md border shadow-sm px-2.5 py-2 text-xs space-y-1.5 ${
                        selectedId ? 'pointer-events-auto' : 'pointer-events-none'
                      } ${
                        isDarkStage
                          ? 'bg-slate-900/95 border-slate-700 text-slate-200'
                          : 'bg-white border-slate-300 text-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold leading-snug">{trackedBone.id}</span>
                        {selectedId && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(null);
                              setIsolatedId(null);
                            }}
                            aria-label="Close label"
                            className={`p-0.5 rounded shrink-0 ${
                              isDarkStage
                                ? 'text-slate-500 hover:text-slate-200 hover:bg-slate-800'
                                : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {selectedId && (
                        <div
                          className={`flex items-center gap-1.5 pt-1 border-t ${
                            isDarkStage ? 'border-slate-800' : 'border-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handlePeelBone(selectedId)}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                              isDarkStage
                                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700'
                                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            Hide
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setIsolatedId((prev) => (prev === selectedId ? null : selectedId))
                            }
                            className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                              isDarkStage
                                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700'
                                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {isolatedId === selectedId ? 'Show All' : 'Isolate'}
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Collapsible Bottom 7-Step Surgical Procedure Dock */}
                {activeProcedure && (
                  <ProcedureStepDock
                    procedure={activeProcedure}
                    stepIndex={procedureStepIndex}
                    isPlaying={procedurePlaying}
                    fluoroscopyMode={fluoroscopyMode}
                    onSelectStep={handleSelectProcedureStep}
                    onTogglePlay={() => setProcedurePlaying((p) => !p)}
                    onReplayStep={handleReplayProcedureStep}
                    onExit={handleExitProcedure}
                  />
                )}

                {/* Loading Indicator */}
                {loadingPack && !loadError && (
                  <div
                    data-testid="pack-loading-indicator"
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 shadow-lg text-xs flex items-center gap-2"
                  >
                    <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                    Loading 3D skeletal model ({activePackKey})...
                  </div>
                )}

                {loadError && (
                  <div className="absolute top-3 left-3 z-20 px-3 py-2 rounded-md bg-red-950 border border-red-700 text-xs text-red-100 flex items-center gap-2 max-w-md">
                    <span>{loadError}</span>
                    <button
                      type="button"
                      onClick={() => setLoadError(null)}
                      aria-label="Dismiss error"
                      className="text-red-300 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* BOTTOM SKELETAL STUDIO BAR (Bones-Only Indicator + Restore + Quick Search) */}
            <div
              role="region"
              aria-label="Skeletal controls and search"
              data-testid="skeletal-studio-bar"
              className={`relative shrink-0 border-t px-2.5 sm:px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                isDarkStage
                  ? 'bg-slate-950 border-slate-800 text-slate-200'
                  : 'bg-white border-slate-200 text-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 text-[11px]">
                <span className="flex items-center gap-1.5 font-medium truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-sm border bg-[#e5ddd0] border-slate-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Skeletal System Only · {boneStructures.length} Bones
                  </span>
                </span>
                {manualPeelStack.length > 0 && (
                  <div className="flex items-center gap-2 pl-2 border-l border-slate-700/60 shrink-0">
                    <button
                      type="button"
                      onClick={() => setManualPeelStack((prev) => prev.slice(0, -1))}
                      className={`text-xs font-medium hover:underline flex items-center gap-1 ${
                        isDarkStage ? 'text-sky-400' : 'text-sky-700'
                      }`}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      Undo
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualPeelStack([])}
                      className={`text-xs font-medium ${
                        isDarkStage
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Restore ({manualPeelStack.length})
                    </button>
                  </div>
                )}

                {/* Subtle Expandable Performance & Memory Status Pill */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    data-testid="perf-status-pill"
                    aria-expanded={perfPopoverOpen}
                    onClick={() => setPerfPopoverOpen((v) => !v)}
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono tabular-nums flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isDarkStage
                        ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <Activity className="w-3 h-3 text-sky-500 shrink-0" />
                    <span>{perfMetrics.interactiveFps ?? 60} FPS</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {perfMetrics.lastPackLoadMs !== null
                        ? `${Math.round(perfMetrics.lastPackLoadMs)} ms`
                        : 'Ready'}
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="hidden sm:inline">{perfMetrics.cachedPacksCount}/6 packs</span>
                  </button>

                  {perfPopoverOpen && (
                    <div
                      data-testid="perf-status-popover"
                      className="absolute bottom-full left-0 mb-2 w-72 rounded-md border border-slate-200 bg-white text-slate-800 shadow-lg p-3 space-y-2 z-30 text-[11px]"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span className="font-semibold text-slate-900">
                          Asset &amp; Runtime Performance
                        </span>
                        <button
                          type="button"
                          onClick={() => setPerfPopoverOpen(false)}
                          aria-label="Close performance metrics"
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[10px]">
                        <div className="px-2 py-1 rounded bg-slate-50 border border-slate-200">
                          <div className="font-sans text-slate-500">Initial Launch</div>
                          <div className="font-semibold text-slate-900">
                            {perfMetrics.initialLaunchMs !== null
                              ? `${perfMetrics.initialLaunchMs} ms`
                              : '—'}
                          </div>
                        </div>
                        <div className="px-2 py-1 rounded bg-slate-50 border border-slate-200">
                          <div className="font-sans text-slate-500">Selected Bone Pack</div>
                          <div className="font-semibold text-slate-900">
                            {perfMetrics.lastPackLoadMs !== null
                              ? `${perfMetrics.lastPackLoadMs.toFixed(0)} ms${perfMetrics.lastPackCacheHit ? ' (LRU)' : ''}`
                              : '—'}
                          </div>
                        </div>
                        <div className="px-2 py-1 rounded bg-slate-50 border border-slate-200">
                          <div className="font-sans text-slate-500">Fracture Split</div>
                          <div className="font-semibold text-slate-900">
                            {perfMetrics.lastFractureLoadMs !== null
                              ? `${perfMetrics.lastFractureLoadMs.toFixed(1)} ms`
                              : 'Intact'}
                          </div>
                        </div>
                        <div className="px-2 py-1 rounded bg-slate-50 border border-slate-200">
                          <div className="font-sans text-slate-500">Interactive Rate</div>
                          <div className="font-semibold text-slate-900">
                            {perfMetrics.interactiveFps ?? 60} FPS
                          </div>
                        </div>
                        <div className="px-2 py-1 rounded bg-slate-50 border border-slate-200">
                          <div className="font-sans text-slate-500">JS Heap / Peak</div>
                          <div className="font-semibold text-slate-900">
                            {perfMetrics.jsHeapUsedMb !== null
                              ? `${perfMetrics.jsHeapUsedMb} / ${perfMetrics.peakHeapMb ?? perfMetrics.jsHeapUsedMb} MB`
                              : 'N/A'}
                          </div>
                        </div>
                        <div className="px-2 py-1 rounded bg-slate-50 border border-slate-200">
                          <div className="font-sans text-slate-500">GPU Geo / Mat</div>
                          <div className="font-semibold text-slate-900">
                            {perfMetrics.activeGeometries} / {perfMetrics.activeMaterials}
                          </div>
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-500 border-t border-slate-100 pt-1.5 space-y-0.5">
                        <div>{ASSET_DECODER_CAPABILITIES.nativeBinary}</div>
                        <div>
                          GLB Codecs: {ASSET_DECODER_CAPABILITIES.glbCodecs.join(' · ')}
                        </div>
                      </div>

                      {perfMetrics.switchHistory.length > 0 && (
                        <div className="border-t border-slate-100 pt-1.5 space-y-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Module Switch Stability ({perfMetrics.moduleSwitchCount})
                          </div>
                          <div className="space-y-0.5 max-h-20 overflow-y-auto font-mono tabular-nums text-[10px] text-slate-600">
                            {perfMetrics.switchHistory.slice(0, 5).map((sw, idx) => (
                              <div key={idx} className="flex items-center justify-between">
                                <span>{sw.packKey}</span>
                                <span>
                                  {sw.loadMs.toFixed(0)} ms{sw.cacheHit ? ' · cache' : ''}
                                  {sw.heapMb !== null ? ` · ${sw.heapMb} MB` : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Search (Fractures & Bones Only) */}
              <div data-testid="studio-bottom-search" className="relative w-full sm:w-60 shrink-0">
                <label htmlFor="studio-search-input" className="sr-only">
                  Search fractures or bones
                </label>
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="studio-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find fracture, AO code, bone..."
                  className={`w-full pl-8 pr-7 py-1 text-xs rounded-md border focus:outline-none focus:border-sky-500 ${
                    isDarkStage
                      ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className={`absolute right-2 top-1/2 -translate-y-1/2 ${
                      isDarkStage
                        ? 'text-slate-400 hover:text-slate-100'
                        : 'text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {searchQuery.trim().length >= 2 && (
                <div
                  data-testid="studio-search-results"
                  className="absolute bottom-full left-3 xl:left-auto xl:right-3 mb-1.5 w-80 max-w-[calc(100%-1.5rem)] max-h-72 overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 z-30"
                >
                  {fractureSearchResults.length === 0 && boneSearchResults.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      No matching fractures or bones.
                    </p>
                  ) : (
                    <>
                      {fractureSearchResults.map((fx) => (
                        <button
                          key={fx.id}
                          type="button"
                          onClick={() => {
                            handleSelectFracture(fx.id);
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-amber-50 transition-colors"
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {fx.name}
                          </div>
                          <div className="text-[11px] text-amber-800 truncate">
                            3D Fracture · {fx.aoCode} · {fx.classification}
                          </div>
                        </button>
                      ))}
                      {boneSearchResults.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setManualPeelStack((prev) => prev.filter((x) => x !== b.id));
                            setSelectedId(b.id);
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-sky-50 transition-colors"
                        >
                          <div className="text-xs font-medium text-slate-900 truncate">{b.id}</div>
                          <div className="text-[11px] text-sky-700">3D Skeletal Bone</div>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT PANEL: FRACTURES & REDUCTION | IMPLANTS & OR FIXATION */}
        {rightOpen && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize fracture workbench panel"
              onPointerDown={(e) => startPanelResize('right', e)}
              onDoubleClick={() => {
                setRightPanelWidth(352);
                try {
                  localStorage.setItem('orthoatlas-studio-right-width', '352');
                } catch {
                  // Ignore storage errors
                }
              }}
              className={`hidden lg:flex w-1.5 shrink-0 cursor-col-resize select-none items-center justify-center transition-colors group ${
                resizingPanel === 'right'
                  ? 'bg-sky-600'
                  : 'bg-slate-200/80 hover:bg-sky-500'
              }`}
            >
              <span
                className={`w-0.5 h-8 rounded-full transition-colors ${
                  resizingPanel === 'right'
                    ? 'bg-white'
                    : 'bg-slate-400/70 group-hover:bg-white'
                }`}
              />
            </div>

            <aside
              data-testid="studio-right-panel"
              className={`${
                mobilePane === 'workbench' ? 'flex' : 'hidden'
              } lg:flex w-full lg:w-[var(--right-panel-w,352px)] shrink-0 bg-white border-t lg:border-t-0 flex-col min-h-0 lg:h-full overflow-hidden`}
            >
              <div className="px-4 py-2.5 border-b border-slate-200 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-slate-900 truncate">
                      {activePackKey === 'body' ? 'Full Human Skeleton' : activeRegion.name}
                    </h2>
                    <p className="text-xs text-slate-500 truncate">
                      {activePackKey === 'body'
                        ? 'Select a region to load fractures & implants'
                        : '3D Fractures, Reduction & Implant Fixation'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRightOpen(false)}
                    aria-label="Collapse right workbench panel"
                    className="hidden lg:inline-flex p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Clean 2-Tab Segmented Switcher (Desktop lg+) */}
                <div
                  role="tablist"
                  aria-label="Fracture studio workbench mode"
                  className="hidden lg:grid grid-cols-2 rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px]"
                >
                  <button
                    type="button"
                    role="tab"
                    data-testid="tab-fracture-lab"
                    aria-selected={rightWorkbenchTab === 'fractures'}
                    onClick={() => setRightWorkbenchTab('fractures')}
                    className={`px-2 py-1 rounded font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                      rightWorkbenchTab === 'fractures'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Zap className="w-3 h-3 text-amber-600 shrink-0" aria-hidden="true" />
                    <span>Fractures</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-testid="tab-implants-or"
                    aria-selected={rightWorkbenchTab === 'implants'}
                    onClick={() => setRightWorkbenchTab('implants')}
                    className={`px-2 py-1 rounded font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                      rightWorkbenchTab === 'implants'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Wrench className="w-3 h-3 text-sky-700 shrink-0" aria-hidden="true" />
                    <span>Implants &amp; OR</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {rightWorkbenchTab === 'implants' ? (
                  <div className="space-y-4">
                    {activeRegionId === 'ankle' && activePackKey === 'ankle' && (
                      <div
                        role="tablist"
                        aria-label="Fixation modality"
                        className="grid grid-cols-2 rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px]"
                      >
                        <button
                          type="button"
                          role="tab"
                          data-testid="fixation-mode-plate"
                          aria-selected={fixationMode === 'plate'}
                          onClick={() => handleSelectFixationMode('plate')}
                          className={`px-2 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                            fixationMode === 'plate'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Plate Fixation
                        </button>
                        <button
                          type="button"
                          role="tab"
                          data-testid="fixation-mode-im-nail"
                          aria-selected={fixationMode === 'im_nail'}
                          onClick={() => handleSelectFixationMode('im_nail')}
                          className={`px-2 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                            fixationMode === 'im_nail'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          IM Nailing
                        </button>
                      </div>
                    )}

                    {isAnkleImNailingActive ? (
                      <ImNailingStudioPanel
                        session={imSession}
                        metrics={tibialCanalMetrics}
                        entryEval={imEntryEval}
                        reamingEval={imReamingEval}
                        seatingTelemetry={imSeatingTelemetry}
                        safetySummary={safetySummary}
                        activeFractureName={activeFracture?.shortName ?? null}
                        reductionProgress={reductionProgress}
                        reductionLocked={reductionLocked}
                        showTrajectoryRays={showTrajectoryRays}
                        fluoroscopyMode={fluoroscopyMode}
                        activeCameraPreset={activeCameraPreset}
                        animatingKind={imAnimatingKind}
                        savedCases={savedImCases}
                        onSelectStage={handleSelectImStage}
                        onUpdateSession={(updater) => setImSession(updater)}
                        onToggleBoltEnabled={handleToggleImBolt}
                        onChangeBoltLength={handleChangeImBoltLength}
                        onChangeBoltAngle={handleChangeImBoltAngle}
                        onRunAnimation={handleRunImAnimation}
                        onToggleTrajectoryRays={() => setShowTrajectoryRays((v) => !v)}
                        onToggleFluoroscopy={() => setFluoroscopyMode((v) => !v)}
                        onSelectCameraPreset={handleSelectImCameraPreset}
                        onResetSession={() => {
                          setImAnimatingKind(null);
                          setImSession(createDefaultImNailingSession());
                          setFluoroscopyMode(false);
                        }}
                        onSaveCase={handleSaveImCase}
                        onLoadCase={handleLoadImCase}
                        onDeleteCase={handleDeleteImCase}
                      />
                    ) : (
                      <ImplantWorkbenchPanel
                        activeRegionId={activeRegionId}
                        activePackKey={activePackKey}
                        activeFractureId={activeFractureId}
                        activeProcedure={activeProcedure}
                        procedureStepIndex={procedureStepIndex}
                        placedImplants={placedImplants}
                        selectedImplantId={selectedImplantId}
                        selectedHoleId={selectedHoleId}
                        implantGizmoMode={implantGizmoMode}
                        translucentBone={translucentBone}
                        showFractureLines={showFractureLines}
                        workflowStepIndex={workflowStepIndex}
                        showTrajectoryRays={showTrajectoryRays}
                        fluoroscopyMode={fluoroscopyMode}
                        activeCameraPreset={activeCameraPreset}
                        safetySummary={safetySummary}
                        savedConstructs={savedConstructs}
                        reductionLocked={reductionLocked}
                        activeHoleInstrument={activeHoleInstrument}
                        holeToolRunning={holeToolRunning}
                        measuredHoleDepth={measuredHoleDepth}
                        onStartProcedure={handleStartProcedure}
                        onExitProcedure={handleExitProcedure}
                        onAddImplant={handleAddImplant}
                        onRemoveImplant={handleRemoveImplant}
                        onSelectImplant={(instId) => {
                          setSelectedImplantId(instId);
                          const inst = placedImplants.find((i) => i.instanceId === instId);
                          const def = inst ? getImplantDefinitionById(inst.definitionId) : null;
                          if (def) {
                            setWorkflowStepIndex(getFixationWorkflowForImplant(def).steps.length - 1);
                          }
                          setActiveHoleInstrument(null);
                          setHoleToolRunning(false);
                        }}
                        onToggleImplantVisible={handleToggleImplantVisible}
                        onChangeVariant={handleChangeImplantVariant}
                        onChangeFinish={handleChangeImplantFinish}
                        onChangeAnatomicalSide={handleChangeAnatomicalSide}
                        onChangeImplantGizmoMode={setImplantGizmoMode}
                        onToggleTranslucentBone={() => setTranslucentBone((v) => !v)}
                        onToggleFractureLines={() => setShowFractureLines((v) => !v)}
                        onSelectWorkflowStep={handleSelectWorkflowStep}
                        onApplyLandmarkPreset={handleApplyLandmarkPreset}
                        onSnapImplantToBone={handleSnapImplantToBone}
                        onChangeImplantDelta={handleChangeImplantDelta}
                        onSelectHole={(instId, holeId) => {
                          setSelectedImplantId(instId);
                          setSelectedHoleId(holeId);
                          setActiveHoleInstrument(null);
                          setHoleToolRunning(false);
                        }}
                        onToggleScrewEnabled={handleToggleScrewEnabled}
                        onChangeScrewKind={handleChangeScrewKind}
                        onChangeScrewLength={handleChangeScrewLength}
                        onChangeScrewAngle={handleChangeScrewAngle}
                        onSelectHoleTool={handleSelectHoleTool}
                        onChangeHoleToolProgress={handleChangeHoleToolProgress}
                        onRunHoleToolAnimation={handleRunHoleToolAnimation}
                        onToggleTrajectoryRays={() => setShowTrajectoryRays((v) => !v)}
                        onToggleFluoroscopy={() => setFluoroscopyMode((v) => !v)}
                        onSelectCameraPreset={handleSelectProcedureCamera}
                        onSaveConstruct={handleSaveImplantConstruct}
                        onLoadConstruct={handleLoadImplantConstruct}
                        onDeleteConstruct={handleDeleteImplantConstruct}
                        onClearAllImplants={handleClearAllImplants}
                        onImportCustomGlb={() => setDesktopModalOpen(true)}
                        customGlbName={customOverlayName}
                      />
                    )}
                  </div>
                ) : (
                  <FractureWorkbenchPanel
                    regionName={activeRegion.name}
                    regionFractures={regionFractures}
                    activeFracture={activeFracture}
                    reductionProgress={reductionProgress}
                    fragmentOverrides={fragmentOverrides}
                    selectedFragmentId={selectedFragmentId}
                    showFractureLines={showFractureLines}
                    compareGhost={compareGhost}
                    tintFragments={tintFragments}
                    ghostSoftTissue={false}
                    hideSoftTissueToggle
                    activeViewKey={activeViewKey}
                    reductionLocked={reductionLocked}
                    activeDemoId={activeDemoId}
                    demoPlaying={demoPlaying}
                    demoProgress={demoProgress}
                    demoPhaseLabel={demoPhaseLabel}
                    demoPhaseDetail={demoPhaseDetail}
                    savedCases={savedFractureCases}
                    onSelectFracture={handleSelectFracture}
                    onClearFracture={handleClearFracture}
                    onChangeReduction={handleChangeReduction}
                    onToggleReductionLock={handleToggleReductionLock}
                    onStartReductionDemo={handleStartReductionDemo}
                    onJumpReductionDemoPhase={handleJumpReductionDemoPhase}
                    onToggleDemoPlay={handleToggleDemoPlay}
                    onStopReductionDemo={handleStopReductionDemo}
                    onSelectFragment={setSelectedFragmentId}
                    onChangeFragmentOverride={handleChangeFragmentOverride}
                    onResetFragment={handleResetFragment}
                    onResetAllOverrides={handleResetAllFragmentOverrides}
                    onToggleFractureLines={() => setShowFractureLines((v) => !v)}
                    onToggleCompareGhost={() => setCompareGhost((v) => !v)}
                    onToggleTintFragments={() => setTintFragments((v) => !v)}
                    onToggleGhostSoftTissue={() => {}}
                    onSelectRadiographicView={handleSelectRadiographicView}
                    onSaveCase={handleSaveFractureCase}
                    onLoadCase={handleLoadFractureCase}
                    onDeleteCase={handleDeleteFractureCase}
                    onMountImplant={handleAddImplant}
                  />
                )}
              </div>

              <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[10px] text-slate-500">
                <span>Skeletal System · Z-Anatomy (CC BY-SA 4.0)</span>
                <button
                  type="button"
                  onClick={() => setDesktopModalOpen(true)}
                  className="text-sky-700 font-medium hover:underline"
                >
                  Local Packs
                </button>
              </div>
            </aside>
          </>
        )}
      </div>

      {/* Local Desktop Packs & Custom Implant GLB Modal */}
      <DesktopPacksModal
        open={desktopModalOpen}
        onClose={() => setDesktopModalOpen(false)}
        desktopFolderPath={desktopFolderPath}
        localFolderCount={localFolderFiles?.size ?? 0}
        customOverlayName={customOverlayName}
        onSelectDesktopFolder={handleSelectDesktopFolder}
        onMountBrowserFolder={handleMountBrowserFolder}
        onClearLocalFolder={() => {
          clearBodyBookPackCache();
          setLocalFolderFiles(null);
        }}
        onUploadCustomGlb={handleUploadCustomGlb}
        onClearCustomGlb={() => {
          if (customOverlayUrl) URL.revokeObjectURL(customOverlayUrl);
          setCustomOverlayUrl(null);
          setCustomOverlayName(null);
        }}
      />
    </main>
  );
}
