import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import {
  Activity,
  AlertTriangle,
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
  Move,
  PenTool,
  RotateCcw,
  Scissors,
  Search,
  Slice,
  SlidersHorizontal,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import {
  DISSECTION_REGIONS,
  DISSECTION_REGION_ORDER,
} from '../dissection/anatomyData';
import type { DissectionRegionId } from '../dissection/types';
import {
  REGION_TO_BODYBOOK_PACK,
  SurgicalDissectionViewer,
  blenderToThreePoint,
  buildPackNvSkinRig,
  clearBodyBookPackCache,
  computeDefaultVesselRetraction,
  evaluateDynamicNvMobilityNote,
  getApproachIncisionSpec,
  getNeurovascularForPack,
  getStructureStretchAtAngle,
  getSurgicalPlanById,
  getSurgicalPlansForRegion,
  groupMusclesByFunction,
  loadBodyBookPack,
  loadZAnatomyNeurovascularOverlay,
  lookupMuscleAnatomy,
  lookupNvClinicalNote,
  matchDangerIdsToOverlayIds,
  searchOperativeCatalog,
} from '../bodybook';
import type {
  BodyBookPackKey,
  BodyBookStructureJson,
  CameraRequest,
  ClippingPlanesState,
  DissectionCursorMode,
  DissectionDisplayMode,
  DissectionStageTheme,
  LoadedBodyBookPack,
  LoadedZAnatomyNvOverlay,
  NeurovascularPathway,
  SurgicalApproachPlan,
  TissueFilterKey,
  TrackedPartAnchor,
  VesselRetractionSpec,
  ZAnatomyNvStructureJson,
} from '../bodybook';
import { DesktopPacksModal } from './DesktopPacksModal';
import { OperativeTextbookSection } from './OperativeTextbookSection';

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
  const [vesselRetractions, setVesselRetractions] = useState<VesselRetractionSpec[]>([]);
  const [slicePopoverOpen, setSlicePopoverOpen] = useState<boolean>(false);
  const [cameraRequest, setCameraRequest] = useState<CameraRequest | null>(null);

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
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [mobilePane, setMobilePane] = useState<'atlas' | 'workbench'>('workbench');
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

  // Auto-collapse the floating Tools rail on narrow mobile viewports so the 3D specimen gets full width
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        setDockCollapsed(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reset muscle group collapse state & active vessel loops when switching packs
  useEffect(() => {
    setCollapsedMuscleGroups({});
    setVesselRetractions([]);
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

  // Apply stage angle & operative camera whenever user steps between surgical stages
  useEffect(() => {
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
  }, [activeStage, loadedPack]);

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

  const dynamicNvMobilityNote = useMemo(
    () => evaluateDynamicNvMobilityNote(activePackKey, angleDeg),
    [activePackKey, angleDeg],
  );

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
  const effectiveDangerNvIds = useMemo(
    () => (activeStage ? [...activeStage.dangerNeurovascularIds] : []),
    [activeStage],
  );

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
  };

  const handleToggleVesselRetraction = useCallback(
    (nvId: string) => {
      const nvStruct = nvOverlayById.get(nvId);
      if (!nvStruct) return;
      setVesselRetractions((prev) => {
        if (prev.some((v) => v.id === nvId)) {
          return prev.filter((v) => v.id !== nvId);
        }
        const rig =
          loadedPack && loadedNvOverlay
            ? buildPackNvSkinRig(loadedPack, loadedNvOverlay)
            : null;
        const bind = rig?.binds.get(nvId);
        const boneCenter =
          rig && bind
            ? rig.segmentCentroids[bind.primarySegmentIndex] ?? loadedPack?.meta.jointCenter ?? [0, 0, 0]
            : loadedPack?.meta.jointCenter ?? [0, 0, 0];
        const spec = computeDefaultVesselRetraction(nvStruct, bind, boneCenter, 9);
        return [...prev, spec];
      });
    },
    [nvOverlayById, loadedPack, loadedNvOverlay],
  );

  const handleSelectFullBody = () => {
    setActivePackKey('body');
    setActiveApproachId(null);
    setStageIndex(0);
    setManualPeelStack([]);
    setSelectedId(null);
    setIsolatedId(null);
  };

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
    setVesselRetractions([]);
    if (activePlan) {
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
        <div className="shrink-0 lg:shrink lg:flex-1 min-w-0 min-h-0 flex flex-col lg:flex-row lg:h-full lg:overflow-hidden">
        {/* Compact Region Strip for mobile & tablet screens (<1024px) */}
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
            Full Body
          </button>
        </div>

        {/* LEFT SIDEBAR: Single Clean Source for Regions, Approaches & 3D Structures */}
        {leftOpen && (
          <>
          <aside
            data-testid="left-dissection-sidebar"
            className={`${
              mobilePane === 'atlas' ? 'flex' : 'hidden'
            } lg:flex order-3 lg:order-1 w-full lg:w-[var(--left-panel-w,268px)] shrink-0 bg-white border-t lg:border-t-0 flex-col min-h-0 lg:h-full overflow-hidden`}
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
                className="hidden lg:inline-flex p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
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
                                data-testid={`nv-row-loop-${nv.id}`}
                                onClick={() => {
                                  setVisibleTissues((prev) => ({
                                    ...prev,
                                    [nv.kind === 'nerve' ? 'nerve' : 'vessel']: true,
                                  }));
                                  handleToggleVesselRetraction(nv.id);
                                }}
                                aria-label={
                                  vesselRetractions.some((v) => v.id === nv.id)
                                    ? `Release vessel loop on ${nv.name}`
                                    : `Mobilize ${nv.name} with vessel loop`
                                }
                                className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 transition-colors ${
                                  vesselRetractions.some((v) => v.id === nv.id)
                                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                                    : 'text-slate-500 hover:text-amber-800 hover:bg-amber-50'
                                }`}
                              >
                                {vesselRetractions.some((v) => v.id === nv.id) ? 'Looped' : 'Loop'}
                              </button>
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

        {/* MOBILE / TABLET PANEL SWITCHER (<1024px): Switch cleanly between Atlas & Biomechanics */}
        <div
          data-testid="mobile-panel-switcher"
          className="order-2 lg:hidden shrink-0 bg-white border-y border-slate-200 px-2.5 py-2"
        >
          <div
            role="tablist"
            aria-label="Mobile workspace panel switcher"
            className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-xs"
          >
            <button
              type="button"
              role="tab"
              data-testid="mobile-pane-atlas"
              aria-selected={mobilePane === 'atlas'}
              onClick={() => {
                setMobilePane('atlas');
                setLeftOpen(true);
              }}
              className={`py-2 px-2 rounded-md font-medium transition-colors whitespace-nowrap truncate ${
                mobilePane === 'atlas'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Atlas &amp; Approaches
            </button>
            <button
              type="button"
              role="tab"
              data-testid="mobile-pane-biomechanics"
              aria-selected={mobilePane === 'workbench'}
              onClick={() => {
                setMobilePane('workbench');
                setRightOpen(true);
              }}
              className={`py-2 px-2 rounded-md font-medium transition-colors whitespace-nowrap truncate ${
                mobilePane === 'workbench'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Biomechanics
            </button>
          </div>
        </div>

        {/* CENTER: VERTICAL TOOLS RAIL + UNOBSTRUCTED 3D STAGE + TISSUE LAYERS & SEARCH BAR */}
        <section className="order-1 lg:order-2 w-full shrink-0 lg:shrink lg:flex-1 min-w-0 h-[52dvh] min-h-[340px] max-h-[500px] lg:h-full lg:min-h-0 lg:max-h-none flex flex-col overflow-hidden">
          <div className="relative flex-1 min-h-0 flex overflow-hidden">
            {/* VERTICAL DISSECTION CONTROLS RAIL (floating overlay on <640px so 3D canvas stays 100% full-width) */}
            <div
              role="toolbar"
              aria-label="Dissection controls"
              aria-orientation="vertical"
              data-testid="dissection-controls-rail"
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
                          <span>Peel</span>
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
                        {(['normal', 'xray'] as DissectionDisplayMode[]).map((mode) => (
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
                vesselRetractions={vesselRetractions}
                highlightedIds={effectiveHighlightedIds}
                dangerNeurovascularIds={effectiveDangerNvIds}
                selectedId={selectedId}
                hoveredId={hoveredId}
                isolatedId={isolatedId}
                biomechanicsFocusMode
                approachActive={Boolean(activePlan && activeStage)}
                approachStageIndex={stageIndex}
                incisionSpec={showIncisionLine && activeStage ? activeIncisionSpec : null}
                displayMode={displayMode}
                stageTheme={stageTheme}
                cursorMode={cursorMode}
                clipping={clipping}
                cameraRequest={cameraRequest}
                customOverlayUrl={customOverlayUrl}
                onSelectStructure={setSelectedId}
                onHoverStructure={setHoveredId}
                onPeelStructure={handlePeelStructure}
                onDoubleClickStructure={handleDoubleClickStructure}
                onTrackedAnchorChange={setTrackedAnchor}
                onOverlayError={setLoadError}
                canvasRef={canvasRef}
              />

              {/* Reopen Right Biomechanics Button (Only when Right Panel Collapsed) */}
              {!rightOpen && (
                <button
                  type="button"
                  onClick={() => setRightOpen(true)}
                  className="absolute top-3 right-3 z-20 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 shadow-sm text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-1"
                >
                  Biomechanics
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
                        {selectedNvMesh && (
                          <button
                            type="button"
                            data-testid="toggle-vessel-loop-btn"
                            onClick={() => handleToggleVesselRetraction(selectedId)}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                              vesselRetractions.some((v) => v.id === selectedId)
                                ? 'bg-amber-600 border-amber-500 text-white hover:bg-amber-700'
                                : isDarkStage
                                  ? 'bg-slate-800 border-amber-600/60 text-amber-300 hover:bg-amber-950'
                                  : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                            }`}
                          >
                            {vesselRetractions.some((v) => v.id === selectedId)
                              ? 'Release Loop'
                              : 'Vessel Loop'}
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

              {/* Subtle Bottom-Right Active Approach Danger Zone Badge */}
              {activeDangerPathways.length > 0 && (
                <div className="absolute bottom-2 left-2 right-2 sm:left-auto sm:bottom-3 sm:right-3 z-10 flex flex-col items-end gap-2 sm:max-w-[288px]">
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
            className={`relative shrink-0 border-t px-2.5 sm:px-3 py-2 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 ${
              isDarkStage
                ? 'bg-slate-950 border-slate-800 text-slate-200'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 min-w-0 w-full sm:w-auto overflow-x-auto sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                {meshSearchResults.length === 0 && operativeSearchResults.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500">
                    No matching structures or surgical approaches.
                  </p>
                ) : (
                  <>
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
          className={`${
            mobilePane === 'workbench' ? 'flex' : 'hidden'
          } lg:flex w-full lg:w-[var(--right-panel-w,344px)] shrink-0 bg-white border-t lg:border-t-0 flex-col min-h-0 lg:h-full overflow-hidden`}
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
                aria-label="Collapse biomechanics panel"
                className="hidden lg:inline-flex p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Biomechanics Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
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

            {/* Dynamic Neurovascular Mobility Readout & Active Surgical Vessel Loops */}
            {dynamicNvMobilityNote && (visibleTissues.nerve || visibleTissues.vessel) && (
              <div
                data-testid="nv-mobility-telemetry"
                className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-900">
                    {dynamicNvMobilityNote.headline}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-semibold uppercase shrink-0 ${
                      dynamicNvMobilityNote.status === 'tensioned'
                        ? 'text-amber-700'
                        : dynamicNvMobilityNote.status === 'relaxed'
                          ? 'text-emerald-700'
                          : 'text-sky-700'
                    }`}
                  >
                    {dynamicNvMobilityNote.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {dynamicNvMobilityNote.detail}
                </p>
                {vesselRetractions.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-200 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <span>Active Vessel Loops ({vesselRetractions.length})</span>
                      <button
                        type="button"
                        onClick={() => setVesselRetractions([])}
                        className="text-sky-700 hover:underline normal-case font-medium"
                      >
                        Release All
                      </button>
                    </div>
                    {vesselRetractions.map((vr) => (
                      <div
                        key={vr.id}
                        className="flex items-center justify-between gap-2 text-[11px] text-slate-800"
                      >
                        <span className="truncate">
                          {vr.name} ({vr.excursionMm} mm)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleVesselRetraction(vr.id)}
                          className="text-[10px] font-medium text-amber-700 hover:underline shrink-0"
                        >
                          Release
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
