import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Focus,
  HardDrive,
  Layers,
  Loader2,
  Moon,
  PenTool,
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
  IM_NAILING_STAGES,
  ORTHOPAEDIC_FRACTURE_CATALOG,
  REDUCTION_MANEUVER_PRESETS,
  REGION_TO_BODYBOOK_PACK,
  SurgicalDissectionViewer,
  analyzeTibialCanalGeometry,
  applyPolyaxialOffsets,
  blenderToThreePoint,
  buildImNailingImplantInstance,
  buildImplantsForProcedureStep,
  buildNeurovascularSpatialIndex,
  clearBodyBookPackCache,
  createDefaultImNailingSession,
  createPlacedImplantInstance,
  deleteFractureCase,
  deleteImNailingCase,
  deleteImplantConstruct,
  evaluateConstructSafety,
  evaluateEntryPointAccuracy,
  evaluateReamingClearance,
  evaluateReductionManeuverAtTime,
  extractBoneGeometryData,
  getAllFragmentsForFracture,
  getApproachIncisionSpec,
  getFractureById,
  getFracturesForRegion,
  getImplantDefinitionById,
  getNeurovascularForPack,
  getProcedureById,
  getStructureStretchAtAngle,
  getSurgicalPlanById,
  getSurgicalPlansForRegion,
  groupMusclesByFunction,
  loadBodyBookPack,
  loadSavedFractureCases,
  loadSavedImNailingCases,
  loadSavedImplantConstructs,
  loadZAnatomyNeurovascularOverlay,
  lookupMuscleAnatomy,
  lookupNvClinicalNote,
  matchDangerIdsToOverlayIds,
  measureHoleDepthMm,
  saveFractureCase,
  saveImNailingCase,
  saveImplantConstruct,
  searchOperativeCatalog,
  solveImplantPlacement,
  transitionImNailingStage,
} from '../bodybook';
import type {
  ActiveHoleInstrumentState,
  BodyBookPackKey,
  BodyBookStructureJson,
  BoneGeometryData,
  CameraRequest,
  ClippingPlanesState,
  ConstructSafetySummary,
  DissectionCursorMode,
  DissectionDisplayMode,
  DissectionStageTheme,
  FragmentTransformDelta,
  HoleInstrumentTool,
  ImNailingSessionState,
  ImNailingStageId,
  ImplantFinish,
  ImplantTransformDelta,
  LoadedBodyBookPack,
  LoadedZAnatomyNvOverlay,
  NeurovascularPathway,
  OrthopaedicFracturePattern,
  PlacedImplantInstance,
  ProcedureCameraPreset,
  RadiographicViewKey,
  ReductionManeuverId,
  SavedFractureCase,
  SavedImNailingCase,
  SavedImplantConstruct,
  ScrewKind,
  SurgicalApproachPlan,
  SurgicalInstrumentId,
  SurgicalProcedureDefinition,
  TissueFilterKey,
  TrackedPartAnchor,
  ZAnatomyNvStructureJson,
} from '../bodybook';
import { DesktopPacksModal } from './DesktopPacksModal';
import { FractureWorkbenchPanel } from './FractureWorkbenchPanel';
import { ImNailingStudioPanel } from './ImNailingStudioPanel';
import { ImplantWorkbenchPanel } from './ImplantWorkbenchPanel';
import { OperativeTextbookSection } from './OperativeTextbookSection';
import { ProcedureStepDock } from './ProcedureStepDock';

interface DissectionLabViewProps {
  initialRegionId?: DissectionRegionId;
  initialApproachId?: string | null;
  initialStageIndex?: number;
  navigationSeq?: number;
  onOpenOperativeBook?: (regionId: DissectionRegionId, approachId: string | null) => void;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

const DEFAULT_CLIPPING: ClippingPlanesState = {
  axial: { enabled: false, position: 0, invert: false },
  coronal: { enabled: false, position: 0, invert: false },
  sagittal: { enabled: false, position: 0, invert: false },
};

const DEFAULT_TISSUES: Record<TissueFilterKey, boolean> = {
  bone: true,
  joint: true,
  muscle: true,
  nerve: true,
  vessel: true,
};

const TISSUE_META: {
  key: TissueFilterKey;
  label: string;
  shortLabel: string;
  swatchClass: string;
}[] = [
  { key: 'bone', label: 'Bones & Cartilage', shortLabel: 'Bones', swatchClass: 'bg-[#e5ddd0] border-slate-400' },
  { key: 'joint', label: 'Ligaments & Capsules', shortLabel: 'Ligaments', swatchClass: 'bg-[#d8ccb2] border-amber-700/40' },
  { key: 'muscle', label: 'Muscles & Tendons', shortLabel: 'Muscles', swatchClass: 'bg-[#a84343] border-red-900/40' },
  { key: 'nerve', label: 'Peripheral Nerves', shortLabel: 'Nerves', swatchClass: 'bg-yellow-400 border-yellow-600' },
  { key: 'vessel', label: 'Arteries & Veins', shortLabel: 'Vessels', swatchClass: 'bg-red-500 border-red-700' },
];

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
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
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
  const position: [number, number, number] = [
    targetThree[0] + (rawDir[0] / len) * dist,
    targetThree[1] + (rawDir[1] / len) * dist,
    targetThree[2] + (rawDir[2] / len) * dist,
  ];
  return { position, target: targetThree };
}

function computeProcedureCamera(
  pack: LoadedBodyBookPack,
  preset: ProcedureCameraPreset,
  implants: readonly PlacedImplantInstance[],
): { position: [number, number, number]; target: [number, number, number] } {
  const tibia = pack.meta.structures.find((s) => s.id === 'Tibia');
  const hasImNail = implants.some((i) => i.visible && i.definitionId === 'imp-tib-im-nail');
  const hasLateralOnly =
    !implants.some((i) => i.visible && i.definitionId === 'imp-dt-am-lcp') &&
    implants.some(
      (i) =>
        i.visible &&
        (i.definitionId === 'imp-dt-al-lcp' || i.definitionId === 'imp-df-lat-lcp'),
    );

  let targetThree: [number, number, number];
  if (tibia) {
    const [posOff, posBytes] = tibia.positions;
    const pos = new Float32Array(pack.bin, posOff, posBytes / 4);
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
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
    const heightRatio = hasImNail ? 0.44 : 0.17;
    const bx = tibia.center[0] + (minX + maxX) * 0.5;
    const by = tibia.center[1] + (minY + maxY) * 0.5;
    const bz = tibia.center[2] + minZ + (maxZ - minZ) * heightRatio;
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
      // 15 deg internal rotation of ankle (camera shifted 15 deg laterally toward fibula)
      dir = [-0.26, 0.04, 0.96];
      break;
    case 'lateral':
      dir = [-1.0, 0.04, 0.06];
      break;
    case 'oblique':
    default:
      dir = hasLateralOnly ? [-0.64, 0.14, 0.76] : [0.58, 0.14, 0.8];
      break;
  }

  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const dist = hasImNail ? 0.62 : 0.41;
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
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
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

export function DissectionLabView({
  initialRegionId = 'hip',
  initialApproachId = 'hp-app-hardinge',
  initialStageIndex = 0,
  navigationSeq = 0,
  canvasRef,
}: DissectionLabViewProps) {
  // Region & BodyBook10 Pack State
  const [activeRegionId, setActiveRegionId] = useState<DissectionRegionId>(initialRegionId);
  const [activePackKey, setActivePackKey] = useState<BodyBookPackKey>(
    REGION_TO_BODYBOOK_PACK[initialRegionId].defaultPackKey,
  );
  const [loadedPack, setLoadedPack] = useState<LoadedBodyBookPack | null>(null);
  const [loadedNvOverlay, setLoadedNvOverlay] = useState<LoadedZAnatomyNvOverlay | null>(null);
  const [loadingPack, setLoadingPack] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Local Desktop / Browser Folder / Custom Z-Anatomy GLB Overlay State
  const [desktopModalOpen, setDesktopModalOpen] = useState<boolean>(false);
  const [desktopFolderPath, setDesktopFolderPath] = useState<string | null>(null);
  const [localFolderFiles, setLocalFolderFiles] = useState<Map<string, File> | null>(null);
  const [customOverlayUrl, setCustomOverlayUrl] = useState<string | null>(null);
  const [customOverlayName, setCustomOverlayName] = useState<string | null>(null);

  // Active Surgical Approach + Embedded Operative Book Procedure State
  const [activeApproachId, setActiveApproachId] = useState<string | null>(initialApproachId);
  const [stageIndex, setStageIndex] = useState<number>(initialStageIndex);
  const [showIncisionLine, setShowIncisionLine] = useState<boolean>(true);
  const [selectedProcedureId, setSelectedProcedureId] = useState<string | null>(null);
  const [operativeQuery, setOperativeQuery] = useState<string>('');

  // Interactive 3D Dissection, Kinematics & Floating Label Anchor State
  const [angleDeg, setAngleDeg] = useState<number>(0);
  const [visibleTissues, setVisibleTissues] =
    useState<Record<TissueFilterKey, boolean>>(DEFAULT_TISSUES);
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

  // Interactive 3D Orthopaedic Fracture Engine State (Phase 3)
  const [activeFractureId, setActiveFractureId] = useState<string | null>(null);
  const [reductionProgress, setReductionProgress] = useState<number>(0);
  const [fragmentOverrides, setFragmentOverrides] = useState<
    Record<string, Partial<FragmentTransformDelta>>
  >({});
  const [selectedFragmentId, setSelectedFragmentId] = useState<string | null>(null);
  const [showFractureLines, setShowFractureLines] = useState<boolean>(true);
  const [compareGhost, setCompareGhost] = useState<boolean>(false);
  const [tintFragments, setTintFragments] = useState<boolean>(true);
  const [ghostSoftTissueForFracture, setGhostSoftTissueForFracture] = useState<boolean>(true);
  const [activeViewKey, setActiveViewKey] = useState<RadiographicViewKey | null>(null);
  const [rightWorkbenchTab, setRightWorkbenchTab] = useState<
    'biomechanics' | 'fractures' | 'implants'
  >('biomechanics');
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

  // Modular Implant Engine, C-Arm Fluoroscopy, Per-Hole Instruments & Dedicated IM Nailing State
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
  const [activeCameraPreset, setActiveCameraPreset] = useState<ProcedureCameraPreset | null>(null);
  const [savedConstructs, setSavedConstructs] = useState<SavedImplantConstruct[]>(() =>
    loadSavedImplantConstructs(),
  );

  // Panels, Adjustable Widths & Filters
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [leftPanelWidth, setLeftPanelWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('orthoatlas-left-panel-width'));
      return Number.isFinite(saved) && saved >= 180 && saved <= 440 ? saved : 268;
    } catch {
      return 268;
    }
  });
  const [rightPanelWidth, setRightPanelWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('orthoatlas-right-panel-width'));
      return Number.isFinite(saved) && saved >= 200 && saved <= 520 ? saved : 344;
    } catch {
      return 344;
    }
  });
  const [resizingPanel, setResizingPanel] = useState<'left' | 'right' | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [structuresCollapsed, setStructuresCollapsed] = useState<boolean>(false);
  const [collapsedMuscleGroups, setCollapsedMuscleGroups] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [structureFilter, setStructureFilter] = useState<string>('');

  // Sync resizable CSS custom properties on the 3D workspace container (no inline JSX styles)
  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;
    el.style.setProperty('--left-panel-w', `${leftPanelWidth}px`);
    el.style.setProperty('--right-panel-w', `${rightPanelWidth}px`);
  }, [leftPanelWidth, rightPanelWidth]);

  // Reset muscle group collapse state when switching packs
  useEffect(() => {
    setCollapsedMuscleGroups({});
  }, [activePackKey]);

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
            localStorage.setItem('orthoatlas-left-panel-width', String(next));
          } catch {
            // Ignore storage errors
          }
        } else {
          const next = Math.max(200, Math.min(520, Math.round(startW - dx)));
          setRightPanelWidth(next);
          try {
            localStorage.setItem('orthoatlas-right-panel-width', String(next));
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

  // Sync external navigation (e.g. "Open in 3D Dissection" from Operative Book page)
  useEffect(() => {
    if (navigationSeq === 0) return;
    const targetPlan = initialApproachId ? getSurgicalPlanById(initialApproachId) : null;
    if (targetPlan) {
      setActiveRegionId(targetPlan.regionId);
      setActivePackKey(targetPlan.packKey);
      setActiveApproachId(targetPlan.approachId);
      setStageIndex(Math.min(initialStageIndex, targetPlan.stages.length - 1));
    } else {
      setActiveRegionId(initialRegionId);
      setActivePackKey(REGION_TO_BODYBOOK_PACK[initialRegionId].defaultPackKey);
      setActiveApproachId(null);
      setStageIndex(0);
    }
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setVisibleTissues(DEFAULT_TISSUES);
  }, [navigationSeq, initialRegionId, initialApproachId, initialStageIndex]);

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

  // Load active BodyBook10 regional pack whenever packKey or local mount changes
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

        const plan = getSurgicalPlanById(activeApproachId);
        const stage =
          plan && plan.packKey === pack.packKey
            ? plan.stages[Math.min(stageIndex, plan.stages.length - 1)]
            : null;

        if (stage?.recommendedAngleDeg !== undefined) {
          setAngleDeg(stage.recommendedAngleDeg);
        } else {
          const [minA, maxA] = pack.meta.range;
          setAngleDeg(0 >= minA && 0 <= maxA ? 0 : minA);
        }

        if (pack.packKey === 'body') {
          setCameraRequest({
            position: [0, 0.92, 3.15],
            target: [0, 0.87, 0],
            key: Date.now(),
          });
        } else if (stage?.cameraOffset) {
          const cam = computePackDefaultCamera(
            pack,
            stage.cameraOffset.offset,
            stage.cameraOffset.targetOffset,
          );
          setCameraRequest({ ...cam, key: Date.now() });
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
          err instanceof Error ? err.message : 'Failed to load BodyBook10 anatomy pack.',
        );
      });

    return () => {
      cancelled = true;
    };
    // Intentionally triggered on packKey or local mount changes; stage changes have their own effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePackKey, localFolderFiles, desktopFolderPath]);

  // Load authentic Z-Anatomy neurovascular overlay (CardioVascular + NervousSystem) for active pack
  useEffect(() => {
    let cancelled = false;
    loadZAnatomyNeurovascularOverlay(activePackKey)
      .then((overlay) => {
        if (!cancelled) setLoadedNvOverlay(overlay);
      })
      .catch(() => {
        if (!cancelled) setLoadedNvOverlay(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activePackKey]);

  const activeRegion = DISSECTION_REGIONS[activeRegionId];
  const regionMapping = REGION_TO_BODYBOOK_PACK[activeRegionId];
  const regionPlans = useMemo(
    () => getSurgicalPlansForRegion(activeRegionId),
    [activeRegionId],
  );
  const activePlan: SurgicalApproachPlan | null = useMemo(
    () => getSurgicalPlanById(activeApproachId),
    [activeApproachId],
  );
  const activeStage = useMemo(() => {
    if (!activePlan) return null;
    if (loadedPack && activePlan.packKey !== loadedPack.packKey) return null;
    return activePlan.stages[Math.min(stageIndex, activePlan.stages.length - 1)] ?? null;
  }, [activePlan, stageIndex, loadedPack]);

  const activeIncisionSpec = useMemo(
    () => (activePlan ? getApproachIncisionSpec(activePlan) : null),
    [activePlan],
  );

  // Region & Active 3D Orthopaedic Fracture Pattern
  const regionFractures = useMemo(
    () => getFracturesForRegion(activeRegionId),
    [activeRegionId],
  );
  const activeFracture: OrthopaedicFracturePattern | null = useMemo(
    () => getFractureById(activeFractureId),
    [activeFractureId],
  );

  // Frame camera accurately onto the fracture site whenever fracture or matching pack loads
  useEffect(() => {
    if (activeProcedureId) return;
    if (!loadedPack || !activeFracture) return;
    if (loadedPack.packKey !== activeFracture.packKey) return;
    const view: RadiographicViewKey = activeViewKey ?? 'oblique';
    const cam = computeFractureCamera(loadedPack, activeFracture, view);
    setCameraRequest({ ...cam, key: Date.now() });
    // Only auto-reframe when fracture or loaded pack changes (explicit view clicks set camera directly)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFracture, loadedPack, activeProcedureId]);

  // Apply stage angle & operative camera whenever user steps between surgical stages
  useEffect(() => {
    if (activeProcedureId) return;
    if (!loadedPack || !activeStage) return;
    if (activeStage.recommendedAngleDeg !== undefined) {
      setAngleDeg(activeStage.recommendedAngleDeg);
    }
    if (activeStage.cameraOffset) {
      const cam = computePackDefaultCamera(
        loadedPack,
        activeStage.cameraOffset.offset,
        activeStage.cameraOffset.targetOffset,
      );
      setCameraRequest({ ...cam, key: Date.now() });
    }
  }, [activeStage, loadedPack, activeProcedureId]);

  const packNeurovascular = useMemo(
    () => (loadedPack ? getNeurovascularForPack(loadedPack.packKey) : []),
    [loadedPack],
  );

  const neurovascularById = useMemo(() => {
    const m = new Map<string, NeurovascularPathway>();
    for (const nv of packNeurovascular) m.set(nv.id, nv);
    return m;
  }, [packNeurovascular]);

  const nvOverlayStructures = useMemo(
    () => loadedNvOverlay?.meta.structures ?? [],
    [loadedNvOverlay],
  );

  const nvOverlayById = useMemo(() => {
    const m = new Map<string, ZAnatomyNvStructureJson>();
    for (const s of nvOverlayStructures) m.set(s.id, s);
    return m;
  }, [nvOverlayStructures]);

  const structuresById = useMemo(() => {
    const m = new Map<string, BodyBookStructureJson>();
    if (loadedPack) {
      for (const s of loadedPack.meta.structures) m.set(s.id, s);
    }
    return m;
  }, [loadedPack]);

  // Active Phase 5/6 Surgical Procedure Definition & Current Step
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

  // Lazy bone geometry & neurovascular spatial index for real-time screw safety audit
  const boneGeometryMap = useMemo(() => {
    const map = new Map<string, BoneGeometryData>();
    if (!loadedPack || loadedPack.packKey !== 'ankle') return map;
    for (const id of ['Tibia', 'Fibula', 'Talus']) {
      const struct = loadedPack.meta.structures.find((s) => s.id === id);
      if (struct) {
        map.set(id, extractBoneGeometryData(loadedPack.bin, struct));
      }
    }
    return map;
  }, [loadedPack]);

  const nvSpatialSamples = useMemo(
    () => buildNeurovascularSpatialIndex(loadedNvOverlay),
    [loadedNvOverlay],
  );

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

  const imStudioNailInstance = useMemo(
    () => buildImNailingImplantInstance(imSession),
    [imSession],
  );

  const effectivePlacedImplants = useMemo<readonly PlacedImplantInstance[]>(() => {
    if (fixationMode === 'im_nail') {
      return imStudioNailInstance ? [imStudioNailInstance] : [];
    }
    return placedImplants;
  }, [fixationMode, imStudioNailInstance, placedImplants]);

  const safetySummary: ConstructSafetySummary | null = useMemo(() => {
    if (!loadedPack || loadedPack.packKey !== 'ankle' || effectivePlacedImplants.length === 0) {
      return null;
    }
    if (boneGeometryMap.size === 0) return null;
    return evaluateConstructSafety({
      implants: effectivePlacedImplants,
      bonesById: boneGeometryMap,
      jointBone: boneGeometryMap.get('Talus') ?? null,
      nvSamples: nvSpatialSamples,
    });
  }, [loadedPack, effectivePlacedImplants, boneGeometryMap, nvSpatialSamples]);

  // Real Z-Anatomy far-cortex Depth Gauge measurement for the currently selected plate hole
  const measuredHoleDepth = useMemo(() => {
    if (fixationMode !== 'plate' || !selectedImplantId || !selectedHoleId) return null;
    const inst = placedImplants.find((i) => i.instanceId === selectedImplantId);
    if (!inst) return null;
    const def = getImplantDefinitionById(inst.definitionId);
    if (!def) return null;
    const bone = boneGeometryMap.get(def.targetBoneId);
    if (!bone) return null;
    const placement = solveImplantPlacement(bone, inst, def);
    const hole = placement.holes.find((h) => h.holeId === selectedHoleId);
    const screw = inst.screws.find((s) => s.holeId === selectedHoleId);
    if (!hole || !screw) return null;
    const dir = applyPolyaxialOffsets(
      hole.direction,
      hole.tangent,
      hole.binormal,
      screw.pitchDeg,
      screw.yawDeg,
    );
    return measureHoleDepthMm(bone, hole.origin, dir);
  }, [fixationMode, selectedImplantId, selectedHoleId, placedImplants, boneGeometryMap]);

  const imNailingOverlay = useMemo(() => {
    if (fixationMode !== 'im_nail' || !tibialCanalMetrics || !imEntryEval) return null;
    return {
      session: imSession,
      metrics: tibialCanalMetrics,
      entryEval: imEntryEval,
    };
  }, [fixationMode, imSession, tibialCanalMetrics, imEntryEval]);

  // Reframe C-Arm / Procedure camera when ankle pack finishes loading during a procedure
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

  // Smooth staged Reduction Demonstration playback (lightweight 40ms interval, non-destructive)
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

  // Smooth Per-Hole Instrument stroke playback (Drill Sleeve, Power Drill, Depth Gauge, Screwdriver)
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
  }, [holeToolRunning, activeHoleInstrument?.tool, activeHoleInstrument?.instanceId, activeHoleInstrument?.holeId]);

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

  // Combined peeled IDs = active surgical stage peeled + manual click-to-peel stack
  const effectivePeeledIds = useMemo(() => {
    const set = new Set<string>(manualPeelStack);
    if (activeStage) {
      for (const id of activeStage.peeledIds) set.add(id);
    }
    return Array.from(set);
  }, [manualPeelStack, activeStage]);

  const effectiveGhostedIds = activeStage ? activeStage.ghostedIds : [];
  const effectiveRetracted = activeStage ? activeStage.retracted : [];
  const effectiveHighlightedIds = activeStage ? activeStage.highlightIds : [];
  const effectiveDangerNvIds = useMemo(() => {
    const set = new Set<string>(activeStage ? activeStage.dangerNeurovascularIds : []);
    if (activeProcedureStep && loadedNvOverlay) {
      for (const risk of activeProcedureStep.structuresAtRisk) {
        const key = risk.toLowerCase();
        for (const nvStruct of loadedNvOverlay.meta.structures) {
          const sName = (nvStruct.name || nvStruct.id).toLowerCase();
          if (sName.includes(key) || key.includes(sName.replace(/\s*\([^)]+\)\s*$/, ''))) {
            set.add(nvStruct.id);
          }
        }
      }
    }
    return Array.from(set);
  }, [activeStage, activeProcedureStep, loadedNvOverlay]);

  const matchedDangerOverlayIds = useMemo(
    () => matchDangerIdsToOverlayIds(effectiveDangerNvIds, nvOverlayStructures),
    [effectiveDangerNvIds, nvOverlayStructures],
  );

  const activeDangerPathways = useMemo(() => {
    return effectiveDangerNvIds
      .map((id) => neurovascularById.get(id))
      .filter((x): x is NeurovascularPathway => Boolean(x));
  }, [effectiveDangerNvIds, neurovascularById]);

  // Active tracked structure (selected takes precedence over hover for the floating 3D label)
  const trackedId = selectedId ?? hoveredId;
  const trackedStructure = trackedId ? structuresById.get(trackedId) ?? null : null;
  const trackedNvMesh = trackedId ? nvOverlayById.get(trackedId) ?? null : null;
  const trackedNvClinical = useMemo(() => {
    if (!trackedNvMesh || !loadedPack) return null;
    return lookupNvClinicalNote(loadedPack.packKey, trackedNvMesh);
  }, [trackedNvMesh, loadedPack]);
  const trackedMuscleInfo = useMemo(() => {
    if (!trackedStructure || trackedStructure.group !== 'muscle') return null;
    return lookupMuscleAnatomy(trackedStructure.id);
  }, [trackedStructure]);

  const selectedStructure = selectedId ? structuresById.get(selectedId) ?? null : null;
  const selectedNvMesh = selectedId ? nvOverlayById.get(selectedId) ?? null : null;
  const selectedMuscleInfo = useMemo(() => {
    if (!selectedStructure || selectedStructure.group !== 'muscle') return null;
    return lookupMuscleAnatomy(selectedStructure.id);
  }, [selectedStructure]);

  const hasKinematics = Boolean(loadedPack && loadedPack.meta.angles.length > 1);
  const angleRange = loadedPack?.meta.range ?? [0, 0];

  // Live OpenSim muscle stretch readout for Biomechanics tab (all muscles with stretch data)
  const liveMuscleStretches = useMemo(() => {
    if (!loadedPack || loadedPack.meta.angles.length <= 1) return [];
    const items: { id: string; ratio: number }[] = [];
    for (const s of loadedPack.meta.structures) {
      if (s.group !== 'muscle' || !s.stretch || s.stretch.length === 0) continue;
      const ratio = getStructureStretchAtAngle(s, loadedPack.meta.angles, angleDeg);
      if (ratio !== null) {
        items.push({ id: s.id, ratio });
      }
    }
    return items;
  }, [loadedPack, angleDeg]);

  // Fallback muscle list when a pack has no OpenSim stretch arrays (e.g., Full Body)
  const packMusclesFallback = useMemo(() => {
    if (!loadedPack || liveMuscleStretches.length > 0) return [];
    const seen = new Set<string>();
    const list: { id: string; ratio: number | null }[] = [];
    for (const s of loadedPack.meta.structures) {
      if (s.group !== 'muscle' || seen.has(s.id)) continue;
      seen.add(s.id);
      list.push({ id: s.id, ratio: null });
    }
    return list;
  }, [loadedPack, liveMuscleStretches.length]);

  const biomechanicsMuscleRows =
    liveMuscleStretches.length > 0 ? liveMuscleStretches : packMusclesFallback;

  const groupedBiomechanicsMuscles = useMemo(
    () => groupMusclesByFunction(biomechanicsMuscleRows, loadedPack?.packKey),
    [biomechanicsMuscleRows, loadedPack?.packKey],
  );

  // Handlers
  const handleSelectRegion = (regionId: DissectionRegionId) => {
    setActiveRegionId(regionId);
    const mapping = REGION_TO_BODYBOOK_PACK[regionId];
    setActivePackKey(mapping.defaultPackKey);
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setClipping(DEFAULT_CLIPPING);
    setActiveApproachId(null);
    setStageIndex(0);
    setSelectedProcedureId(null);
    setActiveFractureId(null);
    setSelectedFragmentId(null);
    setFragmentOverrides({});
    setCompareGhost(false);
    setActiveViewKey(null);
    if (regionId !== 'ankle') {
      setActiveProcedureId(null);
      setProcedurePlaying(false);
      setPlacedImplants([]);
      setSelectedImplantId(null);
      setSelectedHoleId(null);
      setFluoroscopyMode(false);
      setActiveCameraPreset(null);
    }
  };

  const handleSelectFullBody = () => {
    setActivePackKey('body');
    setActiveApproachId(null);
    setStageIndex(0);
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
    setVisibleTissues((prev) => ({ ...prev, bone: true }));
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
      ghostSoftTissue: ghostSoftTissueForFracture,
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
    setGhostSoftTissueForFracture(saved.ghostSoftTissue);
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

  // Phase 4–6: Surgical Procedure & Modular Implant Engine Handlers
  const applyProcedureStepState = useCallback(
    (proc: SurgicalProcedureDefinition, idx: number, packForCam: LoadedBodyBookPack | null) => {
      const clamped = Math.max(0, Math.min(proc.steps.length - 1, idx));
      const step = proc.steps[clamped];
      if (!step) return;

      setProcedureStepIndex(clamped);
      setStageIndex(step.approachStageIndex);
      setShowIncisionLine(step.showIncision);
      setGhostSoftTissueForFracture(step.ghostSoftTissue);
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
      setActiveApproachId(proc.approachId);
      setSelectedId(null);
      setIsolatedId(null);
      setManualPeelStack([]);
      setVisibleTissues(DEFAULT_TISSUES);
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
      if (loadedPack && loadedPack.packKey === 'ankle') {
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
      setVisibleTissues((prev) => ({ ...prev, bone: true }));
      setGhostSoftTissueForFracture(true);
      const created = createPlacedImplantInstance(definitionId);
      if (!created) return;
      setPlacedImplants((prev) => [...prev, created]);
      setSelectedImplantId(created.instanceId);
      setSelectedHoleId(null);
      setRightOpen(true);
      setRightWorkbenchTab('implants');
    },
    [activeRegionId, activePackKey],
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
    setGhostSoftTissueForFracture(true);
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
        setVisibleTissues((prev) => ({ ...prev, bone: true }));
        setGhostSoftTissueForFracture(true);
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

  const handleSelectApproach = (approachId: string, startStage = 0) => {
    const plan = getSurgicalPlanById(approachId);
    if (!plan) return;
    setActiveRegionId(plan.regionId);
    if (activePackKey !== plan.packKey) {
      setActivePackKey(plan.packKey);
    }
    setActiveApproachId(plan.approachId);
    setStageIndex(startStage);
    setSelectedProcedureId(null);
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setVisibleTissues(DEFAULT_TISSUES);

    if (loadedPack && loadedPack.packKey === plan.packKey) {
      const stage = plan.stages[startStage];
      if (stage?.recommendedAngleDeg !== undefined) {
        setAngleDeg(stage.recommendedAngleDeg);
      }
      if (stage?.cameraOffset) {
        const cam = computePackDefaultCamera(
          loadedPack,
          stage.cameraOffset.offset,
          stage.cameraOffset.targetOffset,
        );
        setCameraRequest({ ...cam, key: Date.now() });
      }
    }
  };

  const handleSelectStage = (nextIndex: number) => {
    setStageIndex(nextIndex);
    setSelectedId(null);
    setIsolatedId(null);
  };

  const handleExitApproach = () => {
    setActiveApproachId(null);
    setStageIndex(0);
    setSelectedId(null);
    setIsolatedId(null);
    if (loadedPack) {
      const cam = computePackDefaultCamera(loadedPack, regionMapping.defaultCameraOffset);
      setCameraRequest({ ...cam, key: Date.now() });
    }
  };

  const handlePeelStructure = useCallback((id: string) => {
    setManualPeelStack((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setSelectedId((prev) => (prev === id ? null : prev));
    setIsolatedId((prev) => (prev === id ? null : prev));
  }, []);

  const handleDoubleClickStructure = useCallback((id: string) => {
    setManualPeelStack((prev) => prev.filter((x) => x !== id));
    setSelectedId(id);
    setIsolatedId((prev) => (prev === id ? null : id));
  }, []);

  // Single-click in Biomechanics: immediately highlight in 3D (auto-unpeel, auto-show muscle layer)
  const handleBiomechanicsSelectMuscle = (muscleId: string) => {
    setVisibleTissues((prev) => (prev.muscle ? prev : { ...prev, muscle: true }));
    setManualPeelStack((prev) => prev.filter((x) => x !== muscleId));
    if (isolatedId && isolatedId !== muscleId) {
      setIsolatedId(null);
    }
    setSelectedId(muscleId);
  };

  // Double-click in Biomechanics: immediately isolate (or restore all if already isolated)
  const handleBiomechanicsIsolateMuscle = (muscleId: string) => {
    setVisibleTissues((prev) => (prev.muscle ? prev : { ...prev, muscle: true }));
    setManualPeelStack((prev) => prev.filter((x) => x !== muscleId));
    setSelectedId(muscleId);
    setIsolatedId((prev) => (prev === muscleId ? null : muscleId));
  };

  const handleUndoPeel = () => {
    setManualPeelStack((prev) => prev.slice(0, -1));
  };

  const handleRestoreAllPeels = () => {
    setManualPeelStack([]);
  };

  const handleToggleTissue = (key: TissueFilterKey) => {
    setVisibleTissues((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const scrollTo3DWorkspace = useCallback(() => {
    document
      .getElementById('dissection-3d-workspace')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleResetAll = () => {
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
    setDisplayMode('normal');
    setCursorMode('inspect');
    setVisibleTissues(DEFAULT_TISSUES);
    setClipping(DEFAULT_CLIPPING);
    setSlicePopoverOpen(false);
    setFragmentOverrides({});
    setReductionProgress(0);
    if (activeFracture && loadedPack && loadedPack.packKey === activeFracture.packKey) {
      const cam = computeFractureCamera(loadedPack, activeFracture, activeViewKey ?? 'oblique');
      setCameraRequest({ ...cam, key: Date.now() });
    } else if (activePlan) {
      setStageIndex(0);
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

  const embeddedOperativeHits = useMemo(
    () => (operativeQuery.trim().length >= 2 ? searchOperativeCatalog(operativeQuery, 8) : []),
    [operativeQuery],
  );

  // Bottom bar quick search (loaded 3D musculoskeletal + Z-Anatomy neurovascular + surgical approaches)
  const meshSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: { id: string; label: string; category: string; tissueKey: TissueFilterKey }[] = [];
    if (loadedPack) {
      for (const s of loadedPack.meta.structures) {
        if (s.id.toLowerCase().includes(q)) {
          results.push({ id: s.id, label: s.id, category: s.group, tissueKey: s.group });
          if (results.length >= 5) break;
        }
      }
    }
    for (const nv of nvOverlayStructures) {
      if (nv.name.toLowerCase().includes(q) || nv.kind.toLowerCase().includes(q)) {
        results.push({
          id: nv.id,
          label: nv.name,
          category: nv.kind,
          tissueKey: nv.kind === 'nerve' ? 'nerve' : 'vessel',
        });
        if (results.length >= 9) break;
      }
    }
    return results;
  }, [searchQuery, loadedPack, nvOverlayStructures]);

  const operativeSearchResults = useMemo(
    () => (searchQuery.trim().length >= 2 ? searchOperativeCatalog(searchQuery, 5) : []),
    [searchQuery],
  );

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

  const filteredLoadedStructures = useMemo(() => {
    if (!loadedPack) return [];
    const q = structureFilter.trim().toLowerCase();
    const list = q
      ? loadedPack.meta.structures.filter(
          (s) => s.id.toLowerCase().includes(q) || s.group.toLowerCase().includes(q),
        )
      : loadedPack.meta.structures;
    return list.slice(0, 90);
  }, [loadedPack, structureFilter]);

  const filteredNvOverlayStructures = useMemo(() => {
    const q = structureFilter.trim().toLowerCase();
    const list = q
      ? nvOverlayStructures.filter(
          (s) => s.name.toLowerCase().includes(q) || s.kind.toLowerCase().includes(q),
        )
      : [...nvOverlayStructures].sort((a, b) => {
          const aDanger = matchedDangerOverlayIds.has(a.id) ? 0 : 1;
          const bDanger = matchedDangerOverlayIds.has(b.id) ? 0 : 1;
          return aDanger - bDanger;
        });
    return list.slice(0, q ? 40 : 28);
  }, [nvOverlayStructures, structureFilter, matchedDangerOverlayIds]);

  // Unified right-side floating box: keeps structure name + concise O/I (or NV note) in the SAME box
  const floatingLabelLayout = useMemo(() => {
    if (!trackedAnchor || !trackedAnchor.visible || (!trackedStructure && !trackedNvMesh)) {
      return null;
    }
    const { x, y, viewportWidth, viewportHeight } = trackedAnchor;
    const hasDetails = Boolean(trackedMuscleInfo || trackedNvClinical);
    const cardW = hasDetails ? 256 : 216;
    const cardH = hasDetails ? (selectedId ? 132 : 102) : selectedId ? 66 : 36;
    const margin = 12;
    const bottomReserve = activeDangerPathways.length > 0 ? 74 : 16;

    // Always place strictly on the right side of the 3D model
    const rightMin = Math.max(x + 40, Math.round(viewportWidth * 0.56));
    const left = Math.max(margin, Math.min(viewportWidth - cardW - margin, rightMin));

    const maxTop = Math.max(margin, viewportHeight - cardH - bottomReserve);
    const top = Math.max(margin, Math.min(maxTop, Math.round(y - cardH * 0.45)));

    const connectX = left;
    const connectY = Math.max(top + 16, Math.min(top + cardH - 16, y));

    return { left, top, cardW, connectX, connectY, anchorX: x, anchorY: y };
  }, [
    trackedAnchor,
    trackedStructure,
    trackedNvMesh,
    trackedMuscleInfo,
    trackedNvClinical,
    activeDangerPathways.length,
    selectedId,
  ]);

  const hasActiveClipping =
    clipping.axial.enabled || clipping.coronal.enabled || clipping.sagittal.enabled;
  const isDarkStage = stageTheme === 'theatre';

  return (
    <main className="flex-1 flex flex-col bg-slate-50">
      {/* TOP FULL-VIEWPORT BAND: 3D DISSECTION WORKSTATION */}
      <div
        ref={workspaceRef}
        id="dissection-3d-workspace"
        className={`w-full shrink-0 flex flex-col lg:flex-row lg:h-[calc(100vh-3.5rem)] lg:max-h-[calc(100vh-3.5rem)] lg:overflow-hidden bg-slate-100 ${
          resizingPanel ? 'select-none cursor-col-resize' : ''
        }`}
      >
        {/* PRIMARY WORKSPACE: Left Regions/Approaches/Structures + Vertical Tools Rail + Unobstructed 3D Stage */}
        <div className="shrink-0 lg:shrink lg:flex-1 min-w-0 min-h-0 flex flex-col sm:flex-row sm:h-[calc(100vh-3.5rem)] lg:h-full sm:overflow-hidden">
        {/* Compact Region Strip for narrow mobile screens (<640px) */}
        <div className="sm:hidden shrink-0 bg-white border-b border-slate-200 px-2.5 py-1.5 flex items-center gap-1.5 overflow-x-auto">
          {DISSECTION_REGION_ORDER.map((rid) => {
            const r = DISSECTION_REGIONS[rid];
            const active = rid === activeRegionId && activePackKey !== 'body';
            return (
              <button
                key={rid}
                type="button"
                onClick={() => handleSelectRegion(rid)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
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
            className={`px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${
              activePackKey === 'body'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            Full Body
          </button>
        </div>

        {/* LEFT SIDEBAR: Single Clean Source for Regions, Approaches & 3D Structures */}
        {leftOpen && (
          <>
          <aside
            data-testid="left-dissection-sidebar"
            className="order-2 sm:order-1 w-full sm:w-[var(--left-panel-w,268px)] shrink-0 bg-white border-t sm:border-t-0 flex flex-col min-h-0 sm:h-full overflow-hidden"
          >
            <div className="px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-sm font-semibold text-slate-900 truncate">
                  3D Dissection
                </h1>
                <p className="text-[11px] text-slate-500 truncate">
                  {loadedPack
                    ? `${loadedPack.meta.structures.length} Z-Anatomy meshes · ${loadedPack.packKey}`
                    : 'Loading BodyBook10 pack...'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeftOpen(false)}
                aria-label="Collapse atlas sidebar"
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {/* Regions (Full Body + 9 Regional Focus Packs) */}
              <section data-testid="region-selection-section" className="p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Regions (10)
                  </h2>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    data-testid="region-full-body-btn"
                    onClick={handleSelectFullBody}
                    className={`col-span-3 px-2.5 py-1.5 text-xs font-medium rounded-md border text-center transition-colors flex items-center justify-between ${
                      activePackKey === 'body'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>Full Body (3D)</span>
                    <span
                      className={`text-[10px] font-mono ${
                        activePackKey === 'body' ? 'text-sky-100' : 'text-slate-500'
                      }`}
                    >
                      622 meshes
                    </span>
                  </button>
                  {DISSECTION_REGION_ORDER.map((rid) => {
                    const r = DISSECTION_REGIONS[rid];
                    const active = rid === activeRegionId && activePackKey !== 'body';
                    return (
                      <button
                        key={rid}
                        type="button"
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

                {/* Alternate Motion Pack Switcher */}
                {regionMapping.alternatePacks &&
                  regionMapping.alternatePacks.length > 0 &&
                  activePackKey !== 'body' && (
                    <div className="pt-1 flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActivePackKey(regionMapping.defaultPackKey);
                          setManualPeelStack([]);
                        }}
                        className={`px-2 py-1 rounded text-[11px] border font-medium ${
                          activePackKey === regionMapping.defaultPackKey
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {regionMapping.motionLabel.split('/')[0].trim()}
                      </button>
                      {regionMapping.alternatePacks.map((alt) => (
                        <button
                          key={alt.key}
                          type="button"
                          onClick={() => {
                            setActivePackKey(alt.key);
                            setActiveApproachId(null);
                            setManualPeelStack([]);
                          }}
                          className={`px-2 py-1 rounded text-[11px] border font-medium ${
                            activePackKey === alt.key
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {alt.label}
                        </button>
                      ))}
                    </div>
                  )}
              </section>

              {/* All-Region 3D Orthopaedic Fractures Section */}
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
                    <div className="space-y-1 max-h-52 overflow-y-auto pr-0.5">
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

              {/* Surgical Approaches & Detailed Dissection Steps (Left Sidebar) */}
              <section data-testid="sidebar-approaches-section" className="p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                    Approaches ({regionPlans.length})
                  </h2>
                  {activePlan && (
                    <button
                      type="button"
                      onClick={handleExitApproach}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-900 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {regionPlans.map((plan) => {
                    const selected = activeApproachId === plan.approachId;
                    return (
                      <button
                        key={plan.approachId}
                        type="button"
                        onClick={() => handleSelectApproach(plan.approachId, 0)}
                        aria-pressed={selected}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md border transition-colors ${
                          selected
                            ? 'bg-sky-50 border-sky-600 text-slate-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold truncate">{plan.name}</span>
                          <span className="text-[10px] font-mono text-slate-500 shrink-0">
                            {plan.stages.length}L
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {plan.internervousPlane}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Detailed Active Approach Steps Directly on Left Side */}
                {activePlan && activeStage && (
                  <div
                    data-testid="sidebar-approach-steps"
                    className="pt-2.5 border-t border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-800">
                        Step {activeStage.stageNumber} / {activePlan.stages.length}
                      </span>
                      <div className="flex items-center gap-1">
                        {activePlan.stages.map((st, idx) => (
                          <button
                            key={st.stageNumber}
                            type="button"
                            onClick={() => handleSelectStage(idx)}
                            aria-label={`Step ${st.stageNumber}: ${st.title}`}
                            className={`w-5 h-5 rounded text-[10px] font-mono font-semibold tabular-nums transition-colors ${
                              idx === stageIndex
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {st.stageNumber}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-md border border-slate-200 bg-slate-50 space-y-2 text-[11px]">
                      <div className="font-semibold text-slate-900 leading-snug">
                        {activeStage.title}
                      </div>
                      <div className="text-sky-800 font-medium leading-snug">
                        {activeStage.operativeAction}
                      </div>
                      <p className="text-slate-700 leading-relaxed">{activeStage.surgeonNote}</p>

                      {/* Color-Coded Step Tissue Planes & Incision Marking Reference */}
                      <div
                        data-testid="step-tissue-planes"
                        className="pt-1.5 border-t border-slate-200 space-y-1.5"
                      >
                        {activeIncisionSpec && (
                          <div className="flex items-start gap-1.5 leading-snug">
                            <span
                              className="w-2.5 h-0.5 mt-1.5 rounded-full bg-fuchsia-500 shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-fuchsia-900">Incision: </span>
                              <span className="text-slate-700">{activeIncisionSpec.markingLabel}</span>
                            </div>
                          </div>
                        )}

                        {activeStage.highlightIds.length > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-800">
                              <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
                              Step Plane / Exposed ({activeStage.highlightIds.length})
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {activeStage.highlightIds.map((id) => (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => handleBiomechanicsSelectMuscle(id)}
                                  className={`px-1.5 py-0.5 rounded border text-[10px] leading-tight transition-colors ${
                                    selectedId === id
                                      ? 'bg-teal-600 border-teal-700 text-white font-semibold'
                                      : 'bg-cyan-50 border-cyan-200 text-cyan-950 hover:bg-cyan-100'
                                  }`}
                                >
                                  {id}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {activeStage.retracted.length > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-orange-800">
                              <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                              Retracted Interval ({activeStage.retracted.length})
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {activeStage.retracted.map((r) => (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => handleBiomechanicsSelectMuscle(r.id)}
                                  className={`px-1.5 py-0.5 rounded border text-[10px] leading-tight transition-colors ${
                                    selectedId === r.id
                                      ? 'bg-teal-600 border-teal-700 text-white font-semibold'
                                      : 'bg-orange-50 border-orange-200 text-orange-950 hover:bg-orange-100'
                                  }`}
                                >
                                  {r.id}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {activeStage.ghostedIds.length > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                              Split Window ({activeStage.ghostedIds.length})
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {activeStage.ghostedIds.map((id) => (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => handleBiomechanicsSelectMuscle(id)}
                                  className={`px-1.5 py-0.5 rounded border text-[10px] leading-tight transition-colors ${
                                    selectedId === id
                                      ? 'bg-teal-600 border-teal-700 text-white font-semibold'
                                      : 'bg-amber-50 border-amber-200 text-amber-950 hover:bg-amber-100'
                                  }`}
                                >
                                  {id}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {activeStage.peeledIds.length > 0 && (
                          <div className="text-slate-600 leading-snug text-[10px]">
                            <span className="font-semibold text-slate-700">
                              Cleared ({activeStage.peeledIds.length}):{' '}
                            </span>
                            {activeStage.peeledIds.slice(0, 4).join(', ')}
                            {activeStage.peeledIds.length > 4
                              ? ` +${activeStage.peeledIds.length - 4}`
                              : ''}
                          </div>
                        )}
                      </div>

                      {activeDangerPathways.length > 0 && (
                        <div className="pt-1.5 border-t border-slate-200 text-amber-900 leading-snug">
                          <span className="font-semibold">At Risk: </span>
                          {activeDangerPathways
                            .map((nv) => `${nv.name} (${nv.clearanceNote})`)
                            .join('; ')}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200">
                        <button
                          type="button"
                          disabled={stageIndex <= 0}
                          onClick={() => handleSelectStage(Math.max(0, stageIndex - 1))}
                          className="flex-1 px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-100 disabled:opacity-40"
                        >
                          Prev Step
                        </button>
                        <button
                          type="button"
                          disabled={stageIndex >= activePlan.stages.length - 1}
                          onClick={() =>
                            handleSelectStage(
                              Math.min(activePlan.stages.length - 1, stageIndex + 1),
                            )
                          }
                          className="flex-1 px-2 py-1 rounded bg-sky-600 text-white font-medium hover:bg-sky-700 disabled:opacity-40"
                        >
                          Next Step
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Minimizable BodyBook10 Structures & Neurovascular Tree */}
              <section data-testid="structures-panel" className="p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <button
                    type="button"
                    data-testid="toggle-structures-btn"
                    onClick={() => setStructuresCollapsed((c) => !c)}
                    aria-expanded={!structuresCollapsed}
                    className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 min-w-0"
                  >
                    {structuresCollapsed ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">
                      Structures (
                      {(loadedPack?.meta.structures.length ?? 0) + nvOverlayStructures.length})
                    </span>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setStructuresCollapsed((c) => !c)}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-900"
                    >
                      {structuresCollapsed ? 'Expand' : 'Minimize'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDesktopModalOpen(true)}
                      className="text-[11px] font-medium text-sky-700 hover:underline flex items-center gap-1"
                    >
                      <HardDrive className="w-3 h-3" />
                      Packs
                    </button>
                  </div>
                </div>

                {!structuresCollapsed && (
                  <>
                    <input
                      type="text"
                      value={structureFilter}
                      onChange={(e) => setStructureFilter(e.target.value)}
                      placeholder="Filter bones, muscles, nerves, vessels..."
                      className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                    />

                    {filteredNvOverlayStructures.length > 0 && (
                      <div className="space-y-0.5 pb-1.5 border-b border-slate-100 max-h-36 overflow-y-auto pr-0.5">
                        <div className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Z-Anatomy Nerves &amp; Vessels ({nvOverlayStructures.length})
                        </div>
                        {filteredNvOverlayStructures.map((nv) => {
                          const isDanger = matchedDangerOverlayIds.has(nv.id);
                          const isSel = selectedId === nv.id;
                          const isPeeled = effectivePeeledIds.includes(nv.id);
                          return (
                            <div
                              key={nv.id}
                              className={`flex items-center justify-between gap-1 px-2 py-1 rounded text-xs ${
                                isSel
                                  ? 'bg-amber-100 text-amber-950 font-medium'
                                  : isDanger
                                    ? 'bg-amber-50 text-amber-900 font-medium'
                                    : 'hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setVisibleTissues((prev) => ({
                                    ...prev,
                                    [nv.kind === 'nerve' ? 'nerve' : 'vessel']: true,
                                  }));
                                  if (manualPeelStack.includes(nv.id)) {
                                    setManualPeelStack((prev) => prev.filter((x) => x !== nv.id));
                                  }
                                  setSelectedId(nv.id);
                                }}
                                onDoubleClick={() => handleDoubleClickStructure(nv.id)}
                                className={`flex-1 flex items-center gap-1.5 min-w-0 text-left ${
                                  isPeeled ? 'line-through text-slate-400' : ''
                                }`}
                                title={`${nv.name} (Double-click to isolate)`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    nv.kind === 'nerve'
                                      ? 'bg-yellow-500'
                                      : nv.kind === 'artery'
                                        ? 'bg-red-600'
                                        : 'bg-blue-600'
                                  }`}
                                />
                                <span className="truncate">{nv.name}</span>
                              </button>
                              {isDanger && (
                                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (manualPeelStack.includes(nv.id)) {
                                    setManualPeelStack((prev) => prev.filter((x) => x !== nv.id));
                                  } else {
                                    handlePeelStructure(nv.id);
                                  }
                                }}
                                aria-label={isPeeled ? `Restore ${nv.name}` : `Hide ${nv.name}`}
                                className="p-0.5 text-slate-400 hover:text-slate-900 shrink-0"
                              >
                                {isPeeled ? (
                                  <EyeOff className="w-3 h-3" />
                                ) : (
                                  <Eye className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-0.5 max-h-56 overflow-y-auto pr-0.5">
                      {filteredLoadedStructures.map((s, idx) => {
                        const isSel = selectedId === s.id;
                        const isPeeled = effectivePeeledIds.includes(s.id);
                        const stretch =
                          hasKinematics && loadedPack
                            ? getStructureStretchAtAngle(s, loadedPack.meta.angles, angleDeg)
                            : null;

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
                                if (manualPeelStack.includes(s.id)) {
                                  setManualPeelStack((prev) => prev.filter((x) => x !== s.id));
                                }
                                setSelectedId(s.id);
                              }}
                              onDoubleClick={() => handleDoubleClickStructure(s.id)}
                              className={`flex-1 text-left truncate ${
                                isPeeled ? 'line-through text-slate-400' : ''
                              }`}
                              title={`${s.id} (Double-click to isolate)`}
                            >
                              {s.id}
                            </button>
                            {stretch !== null && Math.abs(stretch - 1) > 0.01 && (
                              <span
                                className={`text-[10px] font-mono tabular-nums shrink-0 ${
                                  stretch > 1.02 ? 'text-amber-700' : 'text-sky-700'
                                }`}
                              >
                                {stretch.toFixed(2)}×
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (manualPeelStack.includes(s.id)) {
                                  setManualPeelStack((prev) => prev.filter((x) => x !== s.id));
                                } else {
                                  handlePeelStructure(s.id);
                                }
                              }}
                              aria-label={isPeeled ? `Restore ${s.id}` : `Peel ${s.id}`}
                              className="p-0.5 text-slate-400 hover:text-slate-900 shrink-0"
                            >
                              {isPeeled ? (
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
            data-testid="left-panel-resizer"
            title="Drag to resize left panel · Double-click to reset"
            onPointerDown={(e) => startPanelResize('left', e)}
            onDoubleClick={() => {
              setLeftPanelWidth(268);
              try {
                localStorage.setItem('orthoatlas-left-panel-width', '268');
              } catch {
                // Ignore storage errors
              }
            }}
            className={`order-2 sm:order-1 hidden sm:flex w-1.5 shrink-0 cursor-col-resize select-none items-center justify-center transition-colors group ${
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

        {/* CENTER: VERTICAL TOOLS RAIL + UNOBSTRUCTED 3D STAGE + TISSUE LAYERS & SEARCH BAR */}
        <section className="order-1 sm:order-2 w-full shrink-0 sm:shrink sm:flex-1 min-w-0 h-[calc(100vh-6.25rem)] min-h-[540px] sm:h-full sm:min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* VERTICAL DISSECTION CONTROLS RAIL */}
            <div
              role="toolbar"
              aria-label="Dissection controls"
              aria-orientation="vertical"
              data-testid="dissection-controls-rail"
              className={`shrink-0 border-r flex flex-col min-h-0 ${
                dockCollapsed ? 'w-10' : 'w-[134px]'
              } ${
                isDarkStage
                  ? 'bg-slate-950 border-slate-800 text-slate-100'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              {dockCollapsed ? (
                <div className="flex flex-col items-center py-2.5 gap-2">
                  {!leftOpen && (
                    <button
                      type="button"
                      onClick={() => setLeftOpen(true)}
                      aria-label="Open atlas sidebar"
                      title="Open atlas sidebar"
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
                    aria-label="Expand dissection controls"
                    title="Expand dissection controls"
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
                      aria-label="Hide dissection controls"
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
                        aria-label="Open atlas sidebar"
                        className={`w-full px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-center gap-1 ${
                          isDarkStage
                            ? 'bg-slate-900 border-slate-700 text-slate-100 hover:bg-slate-800'
                            : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                        Atlas
                      </button>
                    </div>
                  )}

                  <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3 text-xs">
                    {/* Active Approach Layer Stepper */}
                    {activePlan && activeStage && (
                      <div
                        className={`pb-2.5 border-b space-y-1.5 ${
                          isDarkStage ? 'border-slate-800' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider ${
                              isDarkStage ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            Layer {activeStage.stageNumber}/{activePlan.stages.length}
                          </span>
                          <button
                            type="button"
                            onClick={handleExitApproach}
                            className={`text-[10px] hover:underline ${
                              isDarkStage
                                ? 'text-slate-400 hover:text-slate-200'
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            Exit
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {activePlan.stages.map((st, idx) => (
                            <button
                              key={st.stageNumber}
                              type="button"
                              onClick={() => handleSelectStage(idx)}
                              aria-label={`Stage ${st.stageNumber}: ${st.title}`}
                              className={`w-6 h-6 rounded text-[11px] font-mono font-semibold tabular-nums transition-colors ${
                                idx === stageIndex
                                  ? 'bg-sky-600 text-white'
                                  : isDarkStage
                                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {st.stageNumber}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            disabled={stageIndex <= 0}
                            onClick={() => handleSelectStage(Math.max(0, stageIndex - 1))}
                            className={`px-1.5 py-1 rounded border text-[11px] font-medium disabled:opacity-35 ${
                              isDarkStage
                                ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            Prev
                          </button>
                          <button
                            type="button"
                            disabled={stageIndex >= activePlan.stages.length - 1}
                            onClick={() =>
                              handleSelectStage(
                                Math.min(activePlan.stages.length - 1, stageIndex + 1),
                              )
                            }
                            className="px-1.5 py-1 rounded bg-sky-600 text-white text-[11px] font-medium disabled:opacity-35 hover:bg-sky-700"
                          >
                            Next
                          </button>
                        </div>

                        {/* Toggle 3D Surgical Skin-Marking Incision Line */}
                        <button
                          type="button"
                          data-testid="toggle-incision-btn"
                          aria-pressed={showIncisionLine}
                          onClick={() => setShowIncisionLine((v) => !v)}
                          className={`w-full px-2 py-1 rounded border text-[11px] font-medium flex items-center justify-between gap-1 transition-colors ${
                            showIncisionLine
                              ? isDarkStage
                                ? 'bg-fuchsia-950/80 border-fuchsia-500/70 text-fuchsia-200'
                                : 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-900'
                              : isDarkStage
                                ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            <PenTool className="w-3 h-3 shrink-0" />
                            Incision
                          </span>
                          <span className="text-[10px] font-mono">
                            {showIncisionLine ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Active Fracture Radiographic Views in Tools Rail */}
                    {activeFracture && (
                      <div
                        className={`pb-2.5 border-b space-y-1.5 ${
                          isDarkStage ? 'border-slate-800' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 ${
                              isDarkStage ? 'text-amber-400' : 'text-amber-700'
                            }`}
                          >
                            <Camera className="w-3 h-3" />
                            X-Ray
                          </span>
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
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(['ap', 'lateral', 'oblique'] as RadiographicViewKey[]).map((vk) => (
                            <button
                              key={vk}
                              type="button"
                              onClick={() => handleSelectRadiographicView(vk)}
                              className={`px-1 py-1 rounded border text-[10px] font-medium transition-colors ${
                                activeViewKey === vk
                                  ? 'bg-amber-600 text-white border-amber-600'
                                  : isDarkStage
                                    ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {vk === 'ap' ? 'AP' : vk === 'lateral' ? 'Lat' : 'Obl'}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setCompareGhost((v) => !v)}
                          aria-pressed={compareGhost}
                          className={`w-full px-2 py-1 rounded border text-[10px] font-medium flex items-center justify-between ${
                            compareGhost
                              ? 'bg-sky-600 border-sky-500 text-white'
                              : isDarkStage
                                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>Ghost</span>
                          <span className="font-mono">{compareGhost ? 'ON' : 'OFF'}</span>
                        </button>
                      </div>
                    )}

                    {/* Live OpenSim Joint ROM Slider */}
                    {hasKinematics && (
                      <div
                        className={`pb-2.5 border-b space-y-1.5 ${
                          isDarkStage ? 'border-slate-800' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <label
                            htmlFor="opensim-angle-slider"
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
                          id="opensim-angle-slider"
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
                        className={`grid grid-cols-2 rounded-md border overflow-hidden ${
                          isDarkStage ? 'border-slate-700' : 'border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setCursorMode('inspect')}
                          className={`px-1.5 py-1.5 text-[11px] font-medium text-center ${
                            cursorMode === 'inspect'
                              ? 'bg-sky-600 text-white'
                              : isDarkStage
                                ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                : 'bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => setCursorMode('peel')}
                          className={`px-1.5 py-1.5 text-[11px] font-medium flex items-center justify-center gap-1 ${
                            cursorMode === 'peel'
                              ? 'bg-amber-600 text-white'
                              : isDarkStage
                                ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                : 'bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Scissors className="w-3 h-3 shrink-0" />
                          Peel
                        </button>
                      </div>
                    </div>

                    {/* Display Mode */}
                    <div className="space-y-1">
                      <span
                        className={`block text-[10px] font-semibold uppercase tracking-wider ${
                          isDarkStage ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        View
                      </span>
                      <div
                        className={`flex flex-col rounded-md border overflow-hidden divide-y ${
                          isDarkStage
                            ? 'border-slate-700 divide-slate-800'
                            : 'border-slate-200 divide-slate-200'
                        }`}
                      >
                        {(['normal', 'xray', 'ghost'] as DissectionDisplayMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setDisplayMode(mode)}
                            className={`px-2 py-1.5 text-[11px] font-medium capitalize text-left ${
                              displayMode === mode
                                ? 'bg-sky-600 text-white'
                                : isDarkStage
                                  ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                  : 'bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {mode === 'xray' ? 'X-Ray' : mode}
                          </button>
                        ))}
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
                                        [axis]: { ...prev[axis], position: Number(e.target.value) },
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
                      title={isDarkStage ? 'Switch to clinical daylight' : 'Switch to theatre dark'}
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
                      aria-label="Reset dissection view"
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

            {/* UNOBSTRUCTED 3D VIEWPORT WITH DYNAMICALLY TRACKED FLOATING PART CALLOUT */}
            <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
              <SurgicalDissectionViewer
                pack={loadedPack}
                nvOverlay={loadedNvOverlay}
                angleDeg={angleDeg}
                visibleTissues={visibleTissues}
                peeledIds={effectivePeeledIds}
                ghostedIds={effectiveGhostedIds}
                retracted={effectiveRetracted}
                highlightedIds={effectiveHighlightedIds}
                dangerNeurovascularIds={effectiveDangerNvIds}
                selectedId={selectedId}
                hoveredId={hoveredId}
                isolatedId={isolatedId}
                biomechanicsFocusMode
                approachActive={Boolean(activePlan && activeStage)}
                approachStageIndex={stageIndex}
                incisionSpec={showIncisionLine && activeStage ? activeIncisionSpec : null}
                activeFracture={activeFracture}
                reductionProgress={reductionProgress}
                fragmentOverrides={fragmentOverrides}
                selectedFragmentId={selectedFragmentId}
                showFractureLines={showFractureLines}
                compareGhost={compareGhost}
                tintFragments={tintFragments}
                ghostSoftTissueForFracture={ghostSoftTissueForFracture}
                placedImplants={effectivePlacedImplants}
                selectedImplantId={fixationMode === 'im_nail' ? 'im-studio-tibial-nail' : selectedImplantId}
                selectedHoleId={fixationMode === 'plate' ? selectedHoleId : null}
                activeHoleInstrument={fixationMode === 'plate' ? activeHoleInstrument : null}
                imNailingOverlay={imNailingOverlay}
                translucentCanalBone={fixationMode === 'im_nail' && imSession.translucentCanalBone}
                activeInstruments={fixationMode === 'plate' ? activeInstruments : []}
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
                onHoverStructure={setHoveredId}
                onPeelStructure={handlePeelStructure}
                onDoubleClickStructure={handleDoubleClickStructure}
                onTrackedAnchorChange={setTrackedAnchor}
                onOverlayError={setLoadError}
                canvasRef={canvasRef}
              />

              {/* Subtle C-Arm Radiograph Framing Overlay (pure SVG/CSS, zero backdrop-blur) */}
              {fluoroscopyMode && (
                <div
                  data-testid="carm-fluoroscopy-hud"
                  className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="bg-slate-950/90 border border-slate-700 rounded px-2 py-1 text-[11px] font-mono tabular-nums text-slate-200 leading-tight">
                      <div className="font-semibold text-sky-400">C-ARM FLUORO</div>
                      <div className="text-[10px] text-slate-400 uppercase">
                        {activeCameraPreset ?? 'AP'} · 62 kVp · 1.8 mAs
                      </div>
                    </div>
                    <div className="bg-slate-950/90 border border-slate-700 rounded px-2 py-1 text-[10px] font-mono tabular-nums text-slate-300">
                      R · DISTAL TIBIA
                    </div>
                  </div>
                </div>
              )}

              {/* Reopen Right Workbench Button (Only when Right Panel Collapsed) */}
              {!rightOpen && (
                <button
                  type="button"
                  onClick={() => setRightOpen(true)}
                  className="absolute top-3 right-3 z-20 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 shadow-sm text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-1"
                >
                  {rightWorkbenchTab === 'fractures'
                    ? 'Fracture Lab'
                    : rightWorkbenchTab === 'implants'
                      ? 'Implants & OR'
                      : 'Biomechanics'}
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}

              {/* UNIFIED RIGHT-SIDE FLOATING CALLOUT (Label + Concise O/I in the SAME Muted Box) */}
              {floatingLabelLayout && (trackedStructure || trackedNvMesh) && (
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
                      <span className="font-semibold leading-snug">
                        {trackedNvMesh ? trackedNvMesh.name : trackedStructure?.id}
                      </span>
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

                    {trackedMuscleInfo && (
                      <div
                        data-testid="label-oi-section"
                        className={`pt-1.5 border-t text-[11px] space-y-0.5 leading-snug ${
                          isDarkStage
                            ? 'border-slate-800 text-slate-300'
                            : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        <div>
                          <span
                            className={`font-semibold mr-1 ${
                              isDarkStage ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            O:
                          </span>
                          <span>{trackedMuscleInfo.shortOrigin}</span>
                        </div>
                        <div>
                          <span
                            className={`font-semibold mr-1 ${
                              isDarkStage ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            I:
                          </span>
                          <span>{trackedMuscleInfo.shortInsertion}</span>
                        </div>
                      </div>
                    )}

                    {trackedNvMesh && trackedNvClinical && (
                      <div
                        className={`pt-1.5 border-t text-[11px] leading-snug ${
                          isDarkStage
                            ? 'border-slate-800 text-slate-300'
                            : 'border-slate-200 text-slate-700'
                        }`}
                      >
                        {trackedNvClinical.clearanceNote}
                      </div>
                    )}

                    {selectedId && (
                      <div
                        className={`flex items-center gap-1.5 pt-1 border-t ${
                          isDarkStage ? 'border-slate-800' : 'border-slate-200'
                        }`}
                      >
                        {(selectedStructure || selectedNvMesh) && (
                          <button
                            type="button"
                            onClick={() => handlePeelStructure(selectedId)}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                              isDarkStage
                                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700'
                                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {selectedNvMesh ? 'Hide' : 'Peel'}
                          </button>
                        )}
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

              {/* Collapsible Bottom 7-Step Surgical Procedure Dock (Phase 5 & 6) */}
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

              {/* Subtle Bottom-Right Active Approach Danger Zone Badge (hidden when ProcedureStepDock is active) */}
              {activeDangerPathways.length > 0 && !activeProcedure && (
                <div className="absolute bottom-3 right-3 z-10 flex flex-col items-end gap-2 max-w-[288px]">
                  <div
                    data-testid="danger-zone-badge"
                    className={`w-full px-2.5 py-1.5 rounded-md border shadow-sm text-[11px] flex items-start gap-2 ${
                      isDarkStage
                        ? 'border-slate-700 bg-slate-900/95 text-slate-300'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <AlertTriangle
                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                        isDarkStage ? 'text-amber-400/80' : 'text-amber-600'
                      }`}
                    />
                    <div className="min-w-0 leading-snug">
                      <span className="font-semibold mr-1">
                        At Risk · {activeDangerPathways[0].name}:
                      </span>
                      <span>{activeDangerPathways[0].clearanceNote}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Loading Indicator */}
              {loadingPack && !loadError && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 shadow-lg text-xs flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                  Loading BodyBook10 Z-Anatomy pack ({activePackKey})...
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

          {/* TISSUE LAYERS & SEARCH BAR (Directly Below 3D Model) */}
          <div
            role="region"
            aria-label="Tissue layers and search"
            data-testid="tissue-layers-bar"
            className={`relative shrink-0 border-t px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
              isDarkStage
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span
                className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 mr-0.5 shrink-0 ${
                  isDarkStage ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Layers
              </span>
              {TISSUE_META.map((t) => {
                const on = visibleTissues[t.key];
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => handleToggleTissue(t.key)}
                    aria-pressed={on}
                    title={t.label}
                    aria-label={`${t.label} (${on ? 'visible' : 'hidden'})`}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] transition-colors shrink-0 ${
                      on
                        ? isDarkStage
                          ? 'bg-slate-800 border-sky-500/70 text-white font-medium'
                          : 'bg-sky-50 border-sky-300 text-slate-900 font-medium'
                        : isDarkStage
                          ? 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                          : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-sm border shrink-0 ${t.swatchClass} ${
                        on ? '' : 'opacity-40'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="hidden 2xl:inline">{t.label}</span>
                    <span className="2xl:hidden">{t.shortLabel}</span>
                    {on ? (
                      <Eye
                        className={`w-3 h-3 shrink-0 ${
                          isDarkStage ? 'text-sky-400' : 'text-sky-600'
                        }`}
                      />
                    ) : (
                      <EyeOff className="w-3 h-3 shrink-0 opacity-60" />
                    )}
                  </button>
                );
              })}

              {manualPeelStack.length > 0 && (
                <div className="flex items-center gap-2 pl-2 ml-1 border-l border-slate-700/60 shrink-0">
                  <button
                    type="button"
                    onClick={handleUndoPeel}
                    className={`text-xs font-medium hover:underline flex items-center gap-1 ${
                      isDarkStage ? 'text-sky-400' : 'text-sky-700'
                    }`}
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreAllPeels}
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
            </div>

            {/* Compact Search (Muscles, Bones, Approaches) */}
            <div data-testid="bottom-search-box" className="relative w-full sm:w-52 shrink-0">
              <label htmlFor="dissection-search" className="sr-only">
                Search muscles, bones, or surgical approaches
              </label>
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="dissection-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find muscle, bone, approach..."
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
                data-testid="bottom-search-results"
                className="absolute bottom-full left-3 xl:left-auto xl:right-3 mb-1.5 w-80 max-w-[calc(100%-1.5rem)] max-h-72 overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 z-30"
              >
                {meshSearchResults.length === 0 &&
                operativeSearchResults.length === 0 &&
                fractureSearchResults.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500">
                    No matching structures, fractures, or approaches.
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
                    {meshSearchResults.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setManualPeelStack((prev) => prev.filter((x) => x !== s.id));
                          setVisibleTissues((prev) => ({ ...prev, [s.tissueKey]: true }));
                          setSelectedId(s.id);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-sky-50 transition-colors"
                      >
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {s.label}
                        </div>
                        <div className="text-[11px] text-sky-700 capitalize">
                          3D Structure · {s.category}
                        </div>
                      </button>
                    ))}
                    {operativeSearchResults.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        onClick={() => {
                          handleSelectApproach(hit.approachId, 0);
                          if (hit.procedureId) {
                            setSelectedProcedureId(hit.procedureId);
                            setTimeout(() => {
                              document
                                .getElementById('operative-procedures-section')
                                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 80);
                          }
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-sky-50 transition-colors"
                      >
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {hit.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {hit.procedureId ? 'Operative Book · ' : '3D Approach · '}
                          {hit.subtitle}
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* RIGHT PANEL: FOCUSED BIOMECHANICS ONLY (ADJUSTABLE WIDTH) */}
      {rightOpen && (
        <>
        {/* Draggable Width Resize Handle for Right Biomechanics Panel */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize biomechanics panel"
          data-testid="right-panel-resizer"
          title="Drag to resize Biomechanics panel · Double-click to reset"
          onPointerDown={(e) => startPanelResize('right', e)}
          onDoubleClick={() => {
            setRightPanelWidth(344);
            try {
              localStorage.setItem('orthoatlas-right-panel-width', '344');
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
          data-testid="right-inspector-panel"
          className="w-full lg:w-[var(--right-panel-w,344px)] shrink-0 bg-white border-t lg:border-t-0 flex flex-col min-h-0 lg:h-full overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-slate-200 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-900 truncate">
                  {activeRegion.name}
                </h2>
                <p className="text-xs text-slate-500 truncate">{activeRegion.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setRightOpen(false)}
                aria-label="Collapse right workbench panel"
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Clean 3-Tab Segmented Workbench Switcher: Biomechanics | Fractures | Implants & OR */}
            <div
              role="tablist"
              aria-label="Right workbench mode"
              className="grid grid-cols-3 rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px]"
            >
              <button
                type="button"
                role="tab"
                data-testid="tab-biomechanics"
                aria-selected={rightWorkbenchTab === 'biomechanics'}
                onClick={() => setRightWorkbenchTab('biomechanics')}
                className={`px-1.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  rightWorkbenchTab === 'biomechanics'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Biomechanics
              </button>
              <button
                type="button"
                role="tab"
                data-testid="tab-fracture-lab"
                aria-selected={rightWorkbenchTab === 'fractures'}
                onClick={() => setRightWorkbenchTab('fractures')}
                className={`px-1.5 py-1 rounded font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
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
                className={`px-1.5 py-1 rounded font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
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

          {/* Scrollable Workbench Content (Biomechanics | Fractures | Implants & OR) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {rightWorkbenchTab === 'implants' ? (
              <div className="space-y-4">
                {/* Strict Workflow Separation: Plate Fixation vs Dedicated 6-Stage Intramedullary Nailing */}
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

                {fixationMode === 'im_nail' ? (
                  <ImNailingStudioPanel
                    session={imSession}
                    metrics={tibialCanalMetrics}
                    entryEval={imEntryEval}
                    reamingEval={imReamingEval}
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
                    activeProcedure={activeProcedure}
                    procedureStepIndex={procedureStepIndex}
                    placedImplants={placedImplants}
                    selectedImplantId={selectedImplantId}
                    selectedHoleId={selectedHoleId}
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
                      setActiveHoleInstrument(null);
                      setHoleToolRunning(false);
                    }}
                    onToggleImplantVisible={handleToggleImplantVisible}
                    onChangeVariant={handleChangeImplantVariant}
                    onChangeFinish={handleChangeImplantFinish}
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
            ) : rightWorkbenchTab === 'fractures' ? (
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
                ghostSoftTissue={ghostSoftTissueForFracture}
                activeViewKey={activeViewKey}
                reductionLocked={reductionLocked}
                activeDemoId={activeDemoId}
                demoPlaying={demoPlaying}
                demoPhaseLabel={demoPhaseLabel}
                demoPhaseDetail={demoPhaseDetail}
                savedCases={savedFractureCases}
                onSelectFracture={handleSelectFracture}
                onClearFracture={handleClearFracture}
                onChangeReduction={handleChangeReduction}
                onToggleReductionLock={handleToggleReductionLock}
                onStartReductionDemo={handleStartReductionDemo}
                onToggleDemoPlay={handleToggleDemoPlay}
                onStopReductionDemo={handleStopReductionDemo}
                onSelectFragment={setSelectedFragmentId}
                onChangeFragmentOverride={handleChangeFragmentOverride}
                onResetFragment={handleResetFragment}
                onResetAllOverrides={handleResetAllFragmentOverrides}
                onToggleFractureLines={() => setShowFractureLines((v) => !v)}
                onToggleCompareGhost={() => setCompareGhost((v) => !v)}
                onToggleTintFragments={() => setTintFragments((v) => !v)}
                onToggleGhostSoftTissue={() => setGhostSoftTissueForFracture((v) => !v)}
                onSelectRadiographicView={handleSelectRadiographicView}
                onOpenRecommendedApproach={(appId) => {
                  setGhostSoftTissueForFracture(false);
                  handleSelectApproach(appId, 0);
                }}
                onSaveCase={handleSaveFractureCase}
                onLoadCase={handleLoadFractureCase}
                onDeleteCase={handleDeleteFractureCase}
              />
            ) : (
            <>
            {hasKinematics && (
              <div className="p-3 rounded-lg border border-sky-200 bg-sky-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-sky-600" />
                    {regionMapping.motionLabel}
                  </span>
                  <span className="text-xs font-mono font-semibold text-sky-800 tabular-nums">
                    {angleDeg}°
                  </span>
                </div>
                <input
                  type="range"
                  min={angleRange[0]}
                  max={angleRange[1]}
                  step={1}
                  value={angleDeg}
                  onChange={(e) => setAngleDeg(Number(e.target.value))}
                  aria-label="Live OpenSim joint angle"
                  className="w-full accent-sky-600"
                />
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 tabular-nums">
                  <span>{angleRange[0]}°</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAngleDeg(angleRange[0])}
                      className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    >
                      Min
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAngleDeg(
                          0 >= angleRange[0] && 0 <= angleRange[1]
                            ? 0
                            : Math.round((angleRange[0] + angleRange[1]) / 2),
                        )
                      }
                      className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    >
                      Neutral
                    </button>
                    <button
                      type="button"
                      onClick={() => setAngleDeg(angleRange[1])}
                      className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    >
                      Max
                    </button>
                  </div>
                  <span>{angleRange[1]}°</span>
                </div>
              </div>
            )}

            {/* Functional Muscle Groups — Segregated Sequentially in Anatomical Order */}
            {groupedBiomechanicsMuscles.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Muscle Groups ({biomechanicsMuscleRows.length})
                  </h3>
                  {isolatedId && (
                    <button
                      type="button"
                      onClick={() => setIsolatedId(null)}
                      className="text-[11px] font-semibold text-sky-700 hover:underline"
                    >
                      Restore All
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Grouped by function in anatomical order · Click to highlight · Double-click to isolate
                </p>

                <div
                  data-testid="biomechanics-muscle-list"
                  className={`space-y-2 ${
                    activePackKey === 'body' ? 'max-h-[460px] overflow-y-auto pr-0.5' : ''
                  }`}
                >
                  {groupedBiomechanicsMuscles.map((group, groupIdx) => {
                    const defaultCollapsed = activePackKey === 'body' && groupIdx >= 5;
                    const isCollapsed = collapsedMuscleGroups[group.key] ?? defaultCollapsed;
                    return (
                      <div
                        key={group.key}
                        data-testid={`muscle-group-${group.key}`}
                        className="border border-slate-200 rounded-lg overflow-hidden bg-white"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedMuscleGroups((prev) => ({
                              ...prev,
                              [group.key]: !isCollapsed,
                            }))
                          }
                          aria-expanded={!isCollapsed}
                          className="w-full px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100/80 border-b border-slate-200/80 flex items-center justify-between gap-2 text-left transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-slate-800 truncate flex items-center gap-1.5">
                              <span className="truncate">{group.title}</span>
                              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                ({group.items.length})
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {group.subtitle}
                            </div>
                          </div>
                          {isCollapsed ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </button>

                        {!isCollapsed && (
                          <div className="divide-y divide-slate-100">
                            {group.items.map((item) => {
                              const isSel = selectedId === item.id;
                              const isIso = isolatedId === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  data-muscle-id={item.id}
                                  aria-pressed={isSel}
                                  onClick={() => handleBiomechanicsSelectMuscle(item.id)}
                                  onDoubleClick={() => handleBiomechanicsIsolateMuscle(item.id)}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs text-left transition-colors ${
                                    isIso
                                      ? 'bg-sky-600 text-white font-semibold'
                                      : isSel
                                        ? 'bg-sky-50 text-sky-950 font-semibold border-l-2 border-l-sky-600'
                                        : 'bg-white text-slate-800 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="truncate flex items-center gap-1.5 min-w-0">
                                    <span className="truncate">{item.id}</span>
                                    {isIso && (
                                      <span className="text-[9px] uppercase tracking-wider px-1 py-0.5 rounded bg-white/20 text-white shrink-0">
                                        Isolated
                                      </span>
                                    )}
                                  </span>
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
            )}

            {/* Selected Muscle Origin & Insertion Right Inside Biomechanics */}
            {selectedStructure && selectedMuscleInfo && (
              <div
                data-testid="biomechanics-muscle-details"
                className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {selectedStructure.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleBiomechanicsIsolateMuscle(selectedStructure.id)}
                    className="text-[11px] font-semibold text-sky-700 hover:underline shrink-0"
                  >
                    {isolatedId === selectedStructure.id ? 'Show All' : 'Isolate'}
                  </button>
                </div>
                <div className="text-[11px] text-slate-700 leading-snug">
                  <strong className="text-slate-900">O:</strong>{' '}
                  {selectedMuscleInfo.shortOrigin}
                </div>
                <div className="text-[11px] text-slate-700 leading-snug">
                  <strong className="text-slate-900">I:</strong>{' '}
                  {selectedMuscleInfo.shortInsertion}
                </div>
                <div className="text-[11px] text-slate-700 leading-snug">
                  <strong className="text-slate-900">Action:</strong>{' '}
                  {selectedMuscleInfo.action}
                </div>
                <div className="text-[11px] text-slate-600 leading-snug">
                  <strong className="text-slate-800">Innervation:</strong>{' '}
                  {selectedMuscleInfo.innervation}
                </div>
              </div>
            )}

            {/* Joint Axes & Movements */}
            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Joint Axes &amp; ROM
              </h3>
              {activeRegion.biomechanics.movements.map((m) => (
                <div
                  key={m.motion}
                  className="p-2.5 rounded-md border border-slate-200 bg-slate-50 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{m.motion}</span>
                    <span className="font-mono text-[11px] text-sky-700 tabular-nums">
                      {m.rom}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>Plane:</strong> {m.primaryPlane}
                  </div>
                </div>
              ))}
            </div>

            {/* Stability & Load Transfer */}
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Stability &amp; Load Transfer
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed">
                {activeRegion.biomechanics.forcesAndLoad}
              </p>
            </div>
            </>
            )}
          </div>

          {/* Quiet Attribution Footer */}
          <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[10px] text-slate-500">
            <span>BodyBook10 · Z-Anatomy (CC BY-SA 4.0) · OpenSim</span>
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

      {/* BOTTOM BAND ON SAME PAGE: FULL OPERATIVE BOOK (SYNCED WITH 3D DISSECTION ABOVE) */}
      <div
        id="dissection-operative-book"
        data-testid="embedded-operative-book"
        className="w-full bg-slate-50 border-t-2 border-slate-200"
      >
        {/* Region Filter + Procedure/Implant Search Bar */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {DISSECTION_REGION_ORDER.map((rid) => {
                const meta = DISSECTION_REGIONS[rid];
                const active = rid === activeRegionId;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => handleSelectRegion(rid)}
                    className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {meta.shortName}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-80 shrink-0">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={operativeQuery}
                onChange={(e) => setOperativeQuery(e.target.value)}
                placeholder="Search approaches, PHILOS, ACDF, TKA, Stoppa..."
                aria-label="Search surgical approaches, procedures, and implants"
                className="w-full pl-9 pr-8 py-1.5 text-xs rounded-md border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-600"
              />
              {operativeQuery && (
                <button
                  type="button"
                  onClick={() => setOperativeQuery('')}
                  aria-label="Clear operative search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {operativeQuery.trim().length >= 2 && (
                <div className="absolute right-0 top-full mt-1 w-full rounded-md border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 z-30 max-h-72 overflow-y-auto">
                  {embeddedOperativeHits.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      No matching approaches or procedures.
                    </p>
                  ) : (
                    embeddedOperativeHits.map((hit) => (
                      <button
                        key={hit.id}
                        type="button"
                        onClick={() => {
                          handleSelectApproach(hit.approachId, 0);
                          if (hit.procedureId) {
                            setSelectedProcedureId(hit.procedureId);
                            setTimeout(() => {
                              document
                                .getElementById('operative-procedures-section')
                                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 80);
                          }
                          setOperativeQuery('');
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-sky-50 transition-colors"
                      >
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {hit.title}
                        </div>
                        <div className="text-[11px] text-sky-700 truncate">
                          {hit.subtitle}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <OperativeTextbookSection
          activeRegionId={activeRegionId}
          activePlan={activePlan}
          stageIndex={stageIndex}
          selectedProcedureId={selectedProcedureId}
          onSelectApproach={(nextId, startStage = 0) => handleSelectApproach(nextId, startStage)}
          onSelectStageIn3D={(nextStageIdx) => {
            if (activePlan) {
              setStageIndex(nextStageIdx);
            } else if (regionPlans[0]) {
              handleSelectApproach(regionPlans[0].approachId, nextStageIdx);
            }
            scrollTo3DWorkspace();
          }}
          onSelectProcedure={setSelectedProcedureId}
          onScrollTo3D={scrollTo3DWorkspace}
        />
      </div>

      {/* Local Desktop App, BodyBook10 Packs & Blender Export Modal */}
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
