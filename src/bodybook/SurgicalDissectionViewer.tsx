import { useEffect, useRef } from 'react';
import { computeCalcaneusLandmarks } from './anatomicalLandmarks';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { performanceTelemetry } from './assetManifest';
import {
  blenderToThreePoint,
  buildStructureGeometry,
  computeRigidSegmentTransform,
  createSurgicalMaterial,
  decodeCrossStructureFrame,
  findAngleBracket,
} from './packLoader';
import {
  buildZAnatomyNvGeometry,
  matchDangerIdsToOverlayIds,
} from './neurovascularLoader';
import {
  buildPackNvSkinRig,
  buildVesselLoopGroup,
  computeSegmentPoseTransforms,
  deformNvMeshVertices,
} from './neurovascularKinematics';
import type {
  PackNvSkinRig,
  VesselRetractionSpec,
} from './neurovascularKinematics';
import { sampleIncisionCurve } from './surgicalIncisions';
import type { ApproachIncisionSpec } from './surgicalIncisions';
import {
  SurgicalSceneGraphManager,
  disposeObjectTree,
} from './surgicalSceneGraph';
import type { SurgicalSceneLayerId } from './surgicalSceneGraph';
import {
  buildFragmentThreeGeometry,
  computeEffectiveFragmentDelta,
  splitBoneMeshForFracture,
} from './fractureMeshSplitter';
import type {
  FragmentTransformDelta,
  SplitFragmentMeshData,
} from './fractureMeshSplitter';
import type { OrthopaedicFracturePattern } from './fractureCatalog';
import { getImplantDefinitionById } from './implantCatalog';
import type { ImplantTransformDelta, PlacedImplantInstance } from './implantCatalog';
import {
  applyPolyaxialOffsets,
  buildActiveHoleInstrumentGroup,
  buildExternalFixatorGroup,
  buildImNailingStageInstrumentsGroup,
  buildIntramedullaryNailGroup,
  buildLockingPlateGroup,
  buildProstheticSpacerGroup,
  buildScrewOrWireGroup,
  buildSurgicalInstrumentGroup,
  extractBoneGeometryData,
  raycastBoneTriangles,
  solveImplantPlacement,
} from './implantGeometry';
import type {
  ActiveHoleInstrumentState,
  BoneGeometryData,
  SurgicalInstrumentId,
} from './implantGeometry';
import type { ConstructSafetySummary, ScrewSafetyStatus } from './implantSafetyEngine';
import type {
  EntryPointEvaluation,
  ImNailingSessionState,
  TibialCanalAnatomyMetrics,
} from './imNailingEngine';
import type {
  BodyBookStructureJson,
  ClippingPlanesState,
  LoadedBodyBookPack,
  LoadedZAnatomyNvOverlay,
  MuscleRetractionSpec,
  TissueFilterKey,
  ZAnatomyNvStructureJson,
} from './types';

export type DissectionDisplayMode = 'normal' | 'xray' | 'ghost';
export type DissectionStageTheme = 'theatre' | 'clinical';
export type DissectionCursorMode = 'inspect' | 'pan' | 'peel';

export interface CameraRequest {
  position: [number, number, number];
  target: [number, number, number];
  key: number;
}

export interface TrackedPartAnchor {
  id: string;
  x: number;
  y: number;
  viewportWidth: number;
  viewportHeight: number;
  visible: boolean;
}

export interface SurgicalDissectionViewerProps {
  pack: LoadedBodyBookPack | null;
  nvOverlay: LoadedZAnatomyNvOverlay | null;
  angleDeg: number;
  visibleTissues: Record<TissueFilterKey, boolean>;
  peeledIds: readonly string[];
  ghostedIds: readonly string[];
  retracted: readonly MuscleRetractionSpec[];
  vesselRetractions?: readonly VesselRetractionSpec[];
  highlightedIds: readonly string[];
  dangerNeurovascularIds: readonly string[];
  selectedId: string | null;
  hoveredId: string | null;
  isolatedId: string | null;
  biomechanicsFocusMode?: boolean;
  approachActive?: boolean;
  approachStageIndex?: number;
  incisionSpec?: ApproachIncisionSpec | null;
  activeFracture?: OrthopaedicFracturePattern | null;
  reductionProgress?: number;
  fragmentOverrides?: Readonly<Record<string, Partial<FragmentTransformDelta>>>;
  selectedFragmentId?: string | null;
  showFractureLines?: boolean;
  compareGhost?: boolean;
  tintFragments?: boolean;
  ghostSoftTissueForFracture?: boolean;
  placedImplants?: readonly PlacedImplantInstance[];
  selectedImplantId?: string | null;
  selectedHoleId?: string | null;
  implantGizmoMode?: 'off' | 'translate' | 'rotate';
  activeHoleInstrument?: ActiveHoleInstrumentState | null;
  imNailingOverlay?: {
    session: ImNailingSessionState;
    metrics: TibialCanalAnatomyMetrics;
    entryEval: EntryPointEvaluation;
  } | null;
  translucentCanalBone?: boolean;
  activeInstruments?: readonly SurgicalInstrumentId[];
  showTrajectoryRays?: boolean;
  fluoroscopyMode?: boolean;
  safetySummary?: ConstructSafetySummary | null;
  displayMode: DissectionDisplayMode;
  stageTheme: DissectionStageTheme;
  cursorMode: DissectionCursorMode;
  clipping: ClippingPlanesState;
  cameraRequest: CameraRequest | null;
  customOverlayUrl: string | null;
  onSelectStructure: (id: string | null) => void;
  onSelectFragment?: (fragmentId: string | null) => void;
  onSelectImplant?: (instanceId: string | null) => void;
  onTransformImplantDelta?: (
    instanceId: string,
    nextDelta: ImplantTransformDelta,
    commit: boolean,
  ) => void;
  onHoverStructure: (id: string | null) => void;
  onPeelStructure: (id: string) => void;
  onDoubleClickStructure?: (id: string) => void;
  onTrackedAnchorChange?: (anchor: TrackedPartAnchor | null) => void;
  onOverlayError?: (message: string) => void;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
}

interface StructureMeshRecord {
  structure: BodyBookStructureJson;
  layer: SurgicalSceneLayerId;
  mesh: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
  materialKinds: string[];
  baseColors: THREE.Color[];
  baseRoughness: number[];
  positionArray: Float32Array;
}

interface NeurovascularMeshRecord {
  structure: ZAnatomyNvStructureJson;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  localPositionArray: Float32Array;
  posedCentroid: [number, number, number];
}

interface FractureFragmentRecord {
  data: SplitFragmentMeshData;
  pivotGroup: THREE.Group;
  mesh: THREE.Mesh;
  corticalMat: THREE.MeshStandardMaterial;
  cartilageMat: THREE.MeshStandardMaterial;
  cancellousMat: THREE.MeshStandardMaterial;
  rimGroup: THREE.Group;
  tintColor: THREE.Color;
}

interface FracturedBoneRecord {
  boneId: string;
  structure: BodyBookStructureJson;
  anchorGroup: THREE.Group;
  ghostMesh: THREE.Mesh;
  fragments: FractureFragmentRecord[];
}

function createSubtleFloorGrid(isDark: boolean): THREE.GridHelper {
  const grid = new THREE.GridHelper(
    2.4,
    24,
    isDark ? 0x1e293b : 0x94a3b8,
    isDark ? 0x111c2e : 0xcbd5e1,
  );
  const mats = Array.isArray(grid.material) ? grid.material : [grid.material];
  mats.forEach((m) => {
    m.transparent = true;
    m.opacity = isDark ? 0.45 : 0.4;
  });
  return grid;
}

function subsampleLoopPoints(
  loop: readonly [number, number, number][],
  maxPoints: number,
): THREE.Vector3[] {
  if (loop.length <= maxPoints) {
    return loop.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  }
  const step = (loop.length - 1) / (maxPoints - 1);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.min(loop.length - 1, Math.round(i * step));
    const p = loop[idx];
    pts.push(new THREE.Vector3(p[0], p[1], p[2]));
  }
  return pts;
}

function buildRimLoopGroup(
  rimLoops: readonly [number, number, number][][],
  tubeRadius: number,
  mat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'fragment-cortical-rim';

  for (const loop of rimLoops) {
    if (loop.length < 3) continue;
    const pts = subsampleLoopPoints(loop, 44);
    if (pts.length < 2) continue;
    // Detect closed loop if start and end points meet within 4mm
    const isClosed =
      pts.length >= 4 && pts[0].distanceTo(pts[pts.length - 1]) < 0.004;
    const curvePts = isClosed ? pts.slice(0, -1) : pts;
    if (curvePts.length < 2) continue;

    try {
      const curve = new THREE.CatmullRomCurve3(curvePts, isClosed, 'centripetal', 0.25);
      const tubularSegments = Math.max(8, Math.min(48, curvePts.length * 2));
      const geo = new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, 6, isClosed);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 8;
      group.add(mesh);
    } catch {
      // Skip degenerate single-point loops gracefully
    }
  }

  return group;
}

export function SurgicalDissectionViewer({
  pack,
  nvOverlay,
  angleDeg,
  visibleTissues,
  peeledIds,
  ghostedIds,
  retracted,
  vesselRetractions,
  highlightedIds,
  dangerNeurovascularIds,
  selectedId,
  hoveredId,
  isolatedId,
  biomechanicsFocusMode = false,
  approachActive = false,
  approachStageIndex = 0,
  incisionSpec = null,
  activeFracture = null,
  reductionProgress = 0,
  fragmentOverrides,
  selectedFragmentId = null,
  showFractureLines = true,
  compareGhost = false,
  tintFragments = true,
  ghostSoftTissueForFracture = true,
  placedImplants,
  selectedImplantId = null,
  selectedHoleId = null,
  implantGizmoMode = 'off',
  activeHoleInstrument = null,
  imNailingOverlay = null,
  translucentCanalBone = false,
  activeInstruments,
  showTrajectoryRays = false,
  fluoroscopyMode = false,
  safetySummary = null,
  displayMode,
  stageTheme,
  cursorMode,
  clipping,
  cameraRequest,
  customOverlayUrl,
  onSelectStructure,
  onSelectFragment,
  onSelectImplant,
  onTransformImplantDelta,
  onHoverStructure,
  onPeelStructure,
  onDoubleClickStructure,
  onTrackedAnchorChange,
  onOverlayError,
  canvasRef,
}: SurgicalDissectionViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onSelectStructure,
    onSelectFragment,
    onSelectImplant,
    onTransformImplantDelta,
    onHoverStructure,
    onPeelStructure,
    onDoubleClickStructure,
    onTrackedAnchorChange,
    onOverlayError,
  });
  callbacksRef.current = {
    onSelectStructure,
    onSelectFragment,
    onSelectImplant,
    onTransformImplantDelta,
    onHoverStructure,
    onPeelStructure,
    onDoubleClickStructure,
    onTrackedAnchorChange,
    onOverlayError,
  };

  const cursorModeRef = useRef<DissectionCursorMode>(cursorMode);
  cursorModeRef.current = cursorMode;

  const angleDegRef = useRef<number>(angleDeg);
  angleDegRef.current = angleDeg;

  const trackedIdRef = useRef<string | null>(selectedId ?? hoveredId);
  trackedIdRef.current = selectedId ?? hoveredId;

  const placedImplantsRef = useRef<readonly PlacedImplantInstance[] | undefined>(placedImplants);
  placedImplantsRef.current = placedImplants;
  const selectedImplantIdRef = useRef<string | null>(selectedImplantId);
  selectedImplantIdRef.current = selectedImplantId;

  const sceneStateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    transformControls: TransformControls;
    gizmoProxy: THREE.Object3D;
    gizmoDragging: boolean;
    gizmoStartDelta: ImplantTransformDelta | null;
    gizmoStartPos: THREE.Vector3;
    gizmoStartEuler: THREE.Euler;
    keyLight: THREE.DirectionalLight;
    sceneGraph: SurgicalSceneGraphManager;
    floorGrid: THREE.GridHelper | null;
    clipPlanes: [THREE.Plane, THREE.Plane, THREE.Plane];
    structures: Map<string, StructureMeshRecord>;
    neurovascular: Map<string, NeurovascularMeshRecord>;
    nvSkinRig: PackNvSkinRig | null;
    vesselLoopsGroup: THREE.Group;
    fractureBones: Map<string, FracturedBoneRecord>;
    fractureFragments: Map<string, FractureFragmentRecord>;
    packBounds: THREE.Box3;
    isSoftwareGl: boolean;
    applyCameraFraming: (shiftRatio: number) => void;
    requestRender: () => void;
    flyToCamera: (pos: [number, number, number], target: [number, number, number]) => void;
    lastAngleApplied: number | null;
    lastPackKey: string | null;
  } | null>(null);

  // 1) Mount WebGL2 renderer, modular 8-layer surgical scene graph, lighting, RoomEnvironment, OrbitControls & raycasting ONCE
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // Probe software WebGL (SwiftShader / llvmpipe) to preserve fast software rendering on lower-end machines
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    let isSoftwareGl = false;
    if (probeGl) {
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg
        ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : '';
      isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;

    // Adaptive GPU soft shadows (disabled automatically on software WebGL for smooth responsiveness)
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    if (canvasRef) {
      canvasRef.current = renderer.domElement;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1220');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.005, 40);
    let currentShiftRatio = 0;
    const applyCameraFraming = (w: number, h: number, shiftRatio = currentShiftRatio) => {
      currentShiftRatio = shiftRatio;
      camera.aspect = w / h;
      if (w >= 420 && shiftRatio > 0.001) {
        const shiftX = Math.round(w * shiftRatio);
        camera.setViewOffset(w, h, shiftX, 0, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
    };
    applyCameraFraming(width, height, 0);
    camera.position.set(-0.62, 0.96, 0.56);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.panSpeed = 1.35;
    controls.rotateSpeed = 0.92;
    controls.zoomSpeed = 1.15;
    controls.minDistance = 0.03;
    controls.maxDistance = 14.0;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.target.set(-0.08, 0.88, 0);

    // Surgical theatre 3-point lighting with warm/cool temperature separation
    const hemiLight = new THREE.HemisphereLight('#f8fafc', '#263449', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff8ee', 1.48);
    keyLight.position.set(1.6, 2.8, 2.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.012;
      keyLight.shadow.camera.near = 0.2;
      keyLight.shadow.camera.far = 8.0;
    }
    scene.add(keyLight);
    scene.add(keyLight.target);

    const fillLight = new THREE.DirectionalLight('#93c5fd', 0.72);
    fillLight.position.set(-2.2, 1.4, -1.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#e2e8f0', 0.52);
    rimLight.position.set(0.2, -1.5, -1.8);
    scene.add(rimLight);

    // Modular 8-Layer Surgical Scene Graph (Phase 2 Architecture)
    const sceneGraph = new SurgicalSceneGraphManager();
    scene.add(sceneGraph.sceneRoot);

    const vesselLoopsGroup = new THREE.Group();
    vesselLoopsGroup.name = 'surgical-vessel-loops-root';
    sceneGraph.anatomySpaceRoot.add(vesselLoopsGroup);

    const floorGrid = createSubtleFloorGrid(true);
    floorGrid.position.y = 0;
    scene.add(floorGrid);

    const clipPlanes: [THREE.Plane, THREE.Plane, THREE.Plane] = [
      new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6), // Axial (Y)
      new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6), // Coronal (Z)
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e6), // Sagittal (X)
    ];

    let rafId: number | null = null;
    let isDisposed = false;
    let isInternalControlUpdate = false;
    let camAnim: {
      startTime: number;
      durationMs: number;
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
    } | null = null;

    let lastWidth = width;
    let lastHeight = height;
    const anchorWorldVec = new THREE.Vector3();
    let lastAnchorKey = '';

    const emitTrackedAnchor = () => {
      const cb = callbacksRef.current.onTrackedAnchorChange;
      if (!cb) return;
      const state = sceneStateRef.current;
      const trackedId = trackedIdRef.current;
      if (!state || !trackedId) {
        if (lastAnchorKey !== 'null') {
          lastAnchorKey = 'null';
          cb(null);
        }
        return;
      }

      let found = false;
      const rec = state.structures.get(trackedId);
      if (rec && rec.mesh.visible) {
        rec.mesh.updateWorldMatrix(true, false);
        if (!rec.mesh.geometry.boundingBox) {
          rec.mesh.geometry.computeBoundingBox();
        }
        if (rec.mesh.geometry.boundingBox && !rec.mesh.geometry.boundingBox.isEmpty()) {
          rec.mesh.geometry.boundingBox.getCenter(anchorWorldVec);
          anchorWorldVec.applyMatrix4(rec.mesh.matrixWorld);
          found = true;
        }
      } else {
        const nvRec = state.neurovascular.get(trackedId);
        if (nvRec && nvRec.mesh.visible) {
          if (nvRec.posedCentroid) {
            anchorWorldVec.set(
              nvRec.posedCentroid[0],
              nvRec.posedCentroid[1],
              nvRec.posedCentroid[2],
            );
            found = true;
          } else {
            nvRec.mesh.updateWorldMatrix(true, false);
            if (!nvRec.mesh.geometry.boundingBox) {
              nvRec.mesh.geometry.computeBoundingBox();
            }
            if (nvRec.mesh.geometry.boundingBox && !nvRec.mesh.geometry.boundingBox.isEmpty()) {
              nvRec.mesh.geometry.boundingBox.getCenter(anchorWorldVec);
              anchorWorldVec.applyMatrix4(nvRec.mesh.matrixWorld);
              found = true;
            }
          }
        }
      }

      if (!found) {
        if (lastAnchorKey !== 'null') {
          lastAnchorKey = 'null';
          cb(null);
        }
        return;
      }

      camera.updateMatrixWorld(true);
      anchorWorldVec.project(camera);
      const px = Math.round((anchorWorldVec.x * 0.5 + 0.5) * lastWidth);
      const py = Math.round((-anchorWorldVec.y * 0.5 + 0.5) * lastHeight);
      const visible =
        anchorWorldVec.z >= -1 &&
        anchorWorldVec.z <= 1 &&
        px >= -60 &&
        px <= lastWidth + 60 &&
        py >= -60 &&
        py <= lastHeight + 60;

      const key = `${trackedId}|${px}|${py}|${lastWidth}|${lastHeight}|${visible ? 1 : 0}`;
      if (key !== lastAnchorKey) {
        lastAnchorKey = key;
        cb({
          id: trackedId,
          x: px,
          y: py,
          viewportWidth: lastWidth,
          viewportHeight: lastHeight,
          visible,
        });
      }
    };

    let lastFrameStamp = 0;
    let smoothedFps: number | null = null;
    let lastTelemetryPush = 0;

    const renderFrame = (now: number) => {
      rafId = null;
      if (isDisposed) return;

      if (lastFrameStamp > 0) {
        const dt = now - lastFrameStamp;
        if (dt > 4 && dt < 250) {
          const instantFps = 1000 / dt;
          smoothedFps = smoothedFps === null ? instantFps : smoothedFps * 0.8 + instantFps * 0.2;
        }
      }
      lastFrameStamp = now;

      let needsMore = false;

      if (camAnim) {
        const t = Math.min(1, (now - camAnim.startTime) / camAnim.durationMs);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
        controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
        if (t >= 1) {
          camAnim = null;
        } else {
          needsMore = true;
        }
      }

      isInternalControlUpdate = true;
      try {
        const dampedChanged = controls.update();
        if (!isSoftwareGl && dampedChanged) {
          needsMore = true;
        }
      } finally {
        isInternalControlUpdate = false;
      }

      renderer.render(scene, camera);
      emitTrackedAnchor();

      if (now - lastTelemetryPush > 450) {
        lastTelemetryPush = now;
        performanceTelemetry.recordRendererStats({
          fps: smoothedFps,
          geometries: renderer.info.memory.geometries,
          materials: renderer.info.memory.textures + (sceneStateRef.current?.structures.size ?? 0),
        });
      }

      if (needsMore && !isDisposed) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const requestRender = () => {
      if (isDisposed || rafId !== null) return;
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const flyToCamera = (
      pos: [number, number, number],
      target: [number, number, number],
    ) => {
      if (isSoftwareGl) {
        camAnim = null;
        camera.position.set(pos[0], pos[1], pos[2]);
        controls.target.set(target[0], target[1], target[2]);
        isInternalControlUpdate = true;
        try {
          controls.update();
        } finally {
          isInternalControlUpdate = false;
        }
        requestRender();
        return;
      }
      camAnim = {
        startTime: performance.now(),
        durationMs: 420,
        fromPos: camera.position.clone(),
        toPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
        fromTarget: controls.target.clone(),
        toTarget: new THREE.Vector3(target[0], target[1], target[2]),
      };
      requestRender();
    };

    controls.addEventListener('change', () => {
      if (!isInternalControlUpdate) {
        requestRender();
      }
    });

    controls.addEventListener('start', () => {
      camAnim = null;
    });

    // Pointer raycasting prioritizing fracture fragments first when present, then bones/NV/soft tissue
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHovered: string | null = null;

    interface PickHit {
      kind: 'implant' | 'fragment' | 'neurovascular' | 'structure';
      id: string;
    }

    const getPickHit = (clientX: number, clientY: number): PickHit | null => {
      const state = sceneStateRef.current;
      if (!state) return null;
      const pickables = state.sceneGraph.getPickableObjects([
        'implants',
        'fractureFragments',
        'skeletal',
        'neurovascular',
        'muscles',
        'ligaments',
      ]);
      if (pickables.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(pickables, true);
      for (const hit of hits) {
        const obj = hit.object;
        if (!obj.visible) continue;
        let clipped = false;
        for (const plane of clipPlanes) {
          if (plane.distanceToPoint(hit.point) < -1e-4) {
            clipped = true;
            break;
          }
        }
        if (clipped) continue;
        const impId = obj.userData.implantInstanceId as string | undefined;
        if (impId) return { kind: 'implant', id: impId };
        const fragId = obj.userData.fragmentId as string | undefined;
        if (fragId) return { kind: 'fragment', id: fragId };
        const nvid = obj.userData.neurovascularId as string | undefined;
        if (nvid) return { kind: 'neurovascular', id: nvid };
        const sid = obj.userData.structureId as string | undefined;
        if (sid) return { kind: 'structure', id: sid };
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (sceneStateRef.current?.gizmoDragging) return;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 5) return;
      const hit = getPickHit(e.clientX, e.clientY);
      if (!hit) {
        callbacksRef.current.onSelectStructure(null);
        return;
      }
      if (hit.kind === 'implant') {
        callbacksRef.current.onSelectImplant?.(hit.id);
        return;
      }
      if (hit.kind === 'fragment') {
        callbacksRef.current.onSelectFragment?.(hit.id);
        return;
      }
      if (cursorModeRef.current === 'peel' && hit.kind === 'structure') {
        callbacksRef.current.onPeelStructure(hit.id);
      } else {
        callbacksRef.current.onSelectStructure(hit.id);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.buttons !== 0 || isSoftwareGl) return;
      if (cursorModeRef.current === 'pan') {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const hit = getPickHit(e.clientX, e.clientY);
      const nextId = hit && hit.kind !== 'fragment' ? hit.id : null;
      if (hit) {
        renderer.domElement.style.cursor =
          hit.kind === 'structure' && cursorModeRef.current === 'peel'
            ? 'crosshair'
            : 'pointer';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
      if (nextId !== lastHovered) {
        lastHovered = nextId;
        callbacksRef.current.onHoverStructure(nextId);
      }
    };

    const handlePointerLeave = () => {
      if (lastHovered !== null) {
        lastHovered = null;
        callbacksRef.current.onHoverStructure(null);
      }
    };

    const handleDoubleClick = (e: MouseEvent) => {
      const hit = getPickHit(e.clientX, e.clientY);
      if (hit && hit.kind !== 'fragment') {
        callbacksRef.current.onDoubleClickStructure?.(hit.id);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };

    // Free-space keyboard camera panning (WASD / Arrow keys) when no form input is focused
    const panRightVec = new THREE.Vector3();
    const panUpVec = new THREE.Vector3();
    const panDeltaVec = new THREE.Vector3();
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      let dx = 0;
      let dy = 0;
      if (key === 'arrowleft' || key === 'a') dx = -1;
      else if (key === 'arrowright' || key === 'd') dx = 1;
      else if (key === 'arrowup' || key === 'w') dy = 1;
      else if (key === 'arrowdown' || key === 's') dy = -1;
      else return;

      e.preventDefault();
      camAnim = null;
      const dist = Math.max(0.06, camera.position.distanceTo(controls.target));
      const step = dist * 0.085;
      panRightVec.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      panUpVec.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      panDeltaVec
        .set(0, 0, 0)
        .addScaledVector(panRightVec, dx * step)
        .addScaledVector(panUpVec, dy * step);
      camera.position.add(panDeltaVec);
      controls.target.add(panDeltaVec);
      controls.update();
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('dblclick', handleDoubleClick);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    window.addEventListener('keydown', handleKeyDown);

    let resizeRafId: number | null = null;
    let pendingWidth = width;
    let pendingHeight = height;

    const applyResize = () => {
      resizeRafId = null;
      if (isDisposed) return;
      if (pendingWidth === lastWidth && pendingHeight === lastHeight) return;
      lastWidth = pendingWidth;
      lastHeight = pendingHeight;
      applyCameraFraming(lastWidth, lastHeight);
      renderer.setSize(lastWidth, lastHeight, false);
      requestRender();
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || isDisposed) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 100);
      const h = Math.max(Math.floor(entry.contentRect.height), 100);
      if (w === lastWidth && h === lastHeight) return;
      pendingWidth = w;
      pendingHeight = h;
      if (resizeRafId === null) {
        resizeRafId = window.requestAnimationFrame(applyResize);
      }
    });
    resizeObserver.observe(container);

    // Interactive 3D TransformControls gizmo anchored in anatomySpaceRoot for direct implant manipulation
    const gizmoProxy = new THREE.Object3D();
    gizmoProxy.name = 'implant-gizmo-proxy';
    sceneGraph.anatomySpaceRoot.add(gizmoProxy);

    const transformControls = new TransformControls(camera, renderer.domElement);
    transformControls.setSpace('local');
    transformControls.setSize(0.68);
    const gizmoHelper = transformControls.getHelper();
    gizmoHelper.visible = false;
    scene.add(gizmoHelper);

    const computeGizmoDelta = (): ImplantTransformDelta | null => {
      const st = sceneStateRef.current;
      if (!st || !st.gizmoStartDelta) return null;
      const dxMm = (gizmoProxy.position.x - st.gizmoStartPos.x) * 1000;
      const dyMm = (gizmoProxy.position.y - st.gizmoStartPos.y) * 1000;
      const dzMm = (gizmoProxy.position.z - st.gizmoStartPos.z) * 1000;
      const drxDeg = ((gizmoProxy.rotation.x - st.gizmoStartEuler.x) * 180) / Math.PI;
      const dryDeg = ((gizmoProxy.rotation.y - st.gizmoStartEuler.y) * 180) / Math.PI;
      const drzDeg = ((gizmoProxy.rotation.z - st.gizmoStartEuler.z) * 180) / Math.PI;
      const clamp = (v: number, mn: number, mx: number) =>
        Math.round(Math.max(mn, Math.min(mx, v)) * 10) / 10;
      return {
        txMm: clamp(st.gizmoStartDelta.txMm + dxMm, -45, 45),
        tyMm: clamp(st.gizmoStartDelta.tyMm + dyMm, -45, 45),
        tzMm: clamp(st.gizmoStartDelta.tzMm + dzMm, -85, 85),
        rxDeg: clamp(st.gizmoStartDelta.rxDeg + drxDeg, -45, 45),
        ryDeg: clamp(st.gizmoStartDelta.ryDeg + dryDeg, -45, 45),
        rzDeg: clamp(st.gizmoStartDelta.rzDeg + drzDeg, -60, 60),
      };
    };

    let lastGizmoEmit = 0;
    transformControls.addEventListener('dragging-changed', (event) => {
      const dragging = Boolean((event as unknown as { value: boolean }).value);
      controls.enabled = !dragging;
      const st = sceneStateRef.current;
      if (!st) return;
      st.gizmoDragging = dragging;
      const activeId = selectedImplantIdRef.current;
      if (dragging && activeId) {
        const inst = placedImplantsRef.current?.find((i) => i.instanceId === activeId);
        st.gizmoStartDelta = inst ? { ...inst.delta } : null;
        st.gizmoStartPos.copy(gizmoProxy.position);
        st.gizmoStartEuler.copy(gizmoProxy.rotation);
      } else if (!dragging && activeId && st.gizmoStartDelta) {
        const finalDelta = computeGizmoDelta();
        if (finalDelta) {
          callbacksRef.current.onTransformImplantDelta?.(activeId, finalDelta, true);
        }
        st.gizmoStartDelta = null;
      }
      requestRender();
    });

    transformControls.addEventListener('objectChange', () => {
      const st = sceneStateRef.current;
      if (!st || !st.gizmoDragging) return;
      const activeId = selectedImplantIdRef.current;
      if (!activeId) return;
      const now = performance.now();
      if (now - lastGizmoEmit < 45) return;
      lastGizmoEmit = now;
      const liveDelta = computeGizmoDelta();
      if (liveDelta) {
        callbacksRef.current.onTransformImplantDelta?.(activeId, liveDelta, false);
      }
      requestRender();
    });

    transformControls.addEventListener('change', () => {
      requestRender();
    });

    sceneStateRef.current = {
      renderer,
      scene,
      camera,
      controls,
      transformControls,
      gizmoProxy,
      gizmoDragging: false,
      gizmoStartDelta: null,
      gizmoStartPos: new THREE.Vector3(),
      gizmoStartEuler: new THREE.Euler(),
      keyLight,
      sceneGraph,
      floorGrid,
      clipPlanes,
      structures: new Map(),
      neurovascular: new Map(),
      nvSkinRig: null,
      vesselLoopsGroup,
      fractureBones: new Map(),
      fractureFragments: new Map(),
      packBounds: new THREE.Box3(
        new THREE.Vector3(-0.3, 0, -0.3),
        new THREE.Vector3(0.3, 1.6, 0.3),
      ),
      isSoftwareGl,
      applyCameraFraming: (shiftRatio: number) => {
        applyCameraFraming(lastWidth, lastHeight, shiftRatio);
        requestRender();
      },
      requestRender,
      flyToCamera,
      lastAngleApplied: null,
      lastPackKey: null,
    };

    requestRender();

    return () => {
      isDisposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (resizeRafId !== null) window.cancelAnimationFrame(resizeRafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('dblclick', handleDoubleClick);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('keydown', handleKeyDown);
      transformControls.detach();
      transformControls.dispose();
      scene.remove(gizmoHelper);
      sceneGraph.anatomySpaceRoot.remove(gizmoProxy);
      disposeObjectTree(vesselLoopsGroup);
      sceneGraph.disposeAll();
      if (floorGrid) disposeObjectTree(floorGrid);
      envTarget.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
      if (canvasRef && canvasRef.current === renderer.domElement) {
        canvasRef.current = null;
      }
      sceneStateRef.current = null;
    };
  }, [canvasRef]);

  // 2) Update Stage Theme (Surgical Theatre Dark vs Clinical Daylight vs C-Arm Fluoroscopy)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;
    if (fluoroscopyMode) {
      state.scene.background = new THREE.Color('#dfe6ee');
      if (state.floorGrid) {
        state.floorGrid.visible = false;
      }
      state.requestRender();
      return;
    }
    const isDark = stageTheme === 'theatre';
    state.scene.background = new THREE.Color(isDark ? '#0b1220' : '#dce5f0');
    if (state.floorGrid) {
      state.scene.remove(state.floorGrid);
      disposeObjectTree(state.floorGrid);
    }
    const nextGrid = createSubtleFloorGrid(isDark);
    const minY = Number.isFinite(state.packBounds.min.y)
      ? Math.max(0, state.packBounds.min.y - 0.03)
      : 0;
    nextGrid.position.y = minY;
    state.scene.add(nextGrid);
    state.floorGrid = nextGrid;
    state.requestRender();
  }, [stageTheme, fluoroscopyMode]);

  // 3) Rebuild BodyBook10 musculoskeletal geometry into modular layers 1 (skeletal), 2 (muscles), 3 (ligaments)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    state.sceneGraph.clearLayer('skeletal', true);
    state.sceneGraph.clearLayer('muscles', true);
    state.sceneGraph.clearLayer('ligaments', true);
    state.structures.clear();
    state.lastAngleApplied = null;

    if (!pack) {
      state.lastPackKey = null;
      state.requestRender();
      return;
    }

    const { meta, bin } = pack;

    for (const s of meta.structures) {
      const { geometry, materialKinds } = buildStructureGeometry(bin, s);
      const materials = materialKinds.map((kind) =>
        createSurgicalMaterial(kind, state.clipPlanes),
      );
      const baseColors = materials.map((m) => m.color.clone());
      const baseRoughness = materials.map((m) => m.roughness);

      const mesh = new THREE.Mesh(
        geometry,
        materials.length === 1 ? materials[0] : materials,
      );
      mesh.name = s.id;
      mesh.position.set(s.center[0], s.center[1], s.center[2]);

      const layer: SurgicalSceneLayerId =
        s.group === 'bone'
          ? 'skeletal'
          : s.group === 'joint'
            ? 'ligaments'
            : 'muscles';

      if (!state.isSoftwareGl && s.group === 'bone') {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }

      mesh.userData = {
        structureId: s.id,
        group: s.group,
        segment: s.segment,
        sceneLayer: layer,
      };

      state.sceneGraph.registerNode({
        id: s.id,
        layer,
        object: mesh,
        parentId: null,
        pickable: true,
      });

      const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
      state.structures.set(s.id, {
        structure: s,
        layer,
        mesh,
        materials,
        materialKinds,
        baseColors,
        baseRoughness,
        positionArray: posAttr.array as Float32Array,
      });
    }

    // Compute world-space Y-up bounding box for clipping planes, floor grid & adaptive shadow frustum
    state.sceneGraph.anatomySpaceRoot.updateMatrixWorld(true);
    const bounds = new THREE.Box3();
    for (const rec of state.structures.values()) {
      bounds.expandByObject(rec.mesh);
    }
    if (!bounds.isEmpty()) {
      state.packBounds.copy(bounds);
      if (state.floorGrid) {
        state.floorGrid.position.y = Math.max(0, bounds.min.y - 0.03);
      }
      if (!state.isSoftwareGl) {
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        bounds.getCenter(center);
        bounds.getSize(size);
        const radius = Math.max(0.28, size.length() * 0.62);
        state.keyLight.target.position.copy(center);
        state.keyLight.position.set(
          center.x + radius * 1.4,
          center.y + radius * 2.1,
          center.z + radius * 1.6,
        );
        const sc = state.keyLight.shadow.camera;
        sc.left = -radius;
        sc.right = radius;
        sc.top = radius;
        sc.bottom = -radius;
        sc.near = 0.08;
        sc.far = radius * 6;
        sc.updateProjectionMatrix();
      }
    }

    state.lastPackKey = pack.packKey;
    state.requestRender();
  }, [pack]);

  // 3b) Rebuild authentic Z-Anatomy neurovascular overlay into Layer 4 (`neurovascular`)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    state.sceneGraph.clearLayer('neurovascular', true);
    state.neurovascular.clear();

    if (nvOverlay) {
      const { meta, bin } = nvOverlay;
      for (const s of meta.structures) {
        const geometry = buildZAnatomyNvGeometry(bin, s);
        const mat = createSurgicalMaterial(s.kind, state.clipPlanes);
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.name = s.id;
        mesh.position.set(s.center[0], s.center[1], s.center[2]);
        mesh.userData = {
          neurovascularId: s.id,
          kind: s.kind,
          sceneLayer: 'neurovascular',
        };
        state.sceneGraph.registerNode({
          id: s.id,
          layer: 'neurovascular',
          object: mesh,
          parentId: null,
          pickable: true,
        });
        const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
        state.neurovascular.set(s.id, {
          structure: s,
          mesh,
          material: mat,
          baseColor: mat.color.clone(),
          baseEmissive: mat.emissive.clone(),
          localPositionArray: posAttr.array as Float32Array,
          posedCentroid: [s.center[0], s.center[1], s.center[2]],
        });
      }
    }

    state.nvSkinRig = pack && nvOverlay ? buildPackNvSkinRig(pack, nvOverlay) : null;
    state.sceneGraph.layers.neurovascular.updateMatrixWorld(true);
    state.requestRender();
  }, [pack, nvOverlay]);

  // 3c) Build True 3D Split Bone Fragments + Cancellous End-Caps + Cortical Fracture Lines into Layer 5 (`fractureFragments`)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    state.sceneGraph.clearLayer('fractureFragments', true);
    state.fractureBones.clear();
    state.fractureFragments.clear();

    if (!pack || !activeFracture || activeFracture.packKey !== pack.packKey) {
      state.requestRender();
      return;
    }

    const fractureSplitStart = performance.now();
    const { meta, bin } = pack;
    const { indexA, indexB, alpha } = findAngleBracket(meta.angles, angleDeg);
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();

    const ghostMaterial = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.32,
      roughness: 0.42,
      metalness: 0.05,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      clippingPlanes: state.clipPlanes,
    });

    const rimLineMaterial = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 0.62,
      roughness: 0.35,
      metalness: 0.05,
      clippingPlanes: state.clipPlanes,
    });

    for (const bonePlan of activeFracture.bonePlans) {
      const structRec = state.structures.get(bonePlan.boneId);
      if (!structRec) continue;
      const s = structRec.structure;

      const splitResult = splitBoneMeshForFracture(bin, s, bonePlan);
      if (splitResult.fragments.length === 0) continue;

      const boneDiag = Math.hypot(
        splitResult.boundsMax[0] - splitResult.boundsMin[0],
        splitResult.boundsMax[1] - splitResult.boundsMin[1],
        splitResult.boundsMax[2] - splitResult.boundsMin[2],
      );
      const tubeRadius = Math.max(0.00045, Math.min(0.00112, boneDiag * 0.0028));

      const anchorGroup = new THREE.Group();
      anchorGroup.name = `fractured-bone-${bonePlan.boneId}`;

      // Match exact live OpenSim kinematic bone transform
      const pieceFrames = meta.pieces[s.segment];
      if (pieceFrames) {
        computeRigidSegmentTransform(
          pieceFrames,
          s.center,
          indexA,
          indexB,
          alpha,
          tmpPos,
          tmpQuat,
        );
        anchorGroup.position.copy(tmpPos);
        anchorGroup.quaternion.copy(tmpQuat);
      } else {
        anchorGroup.position.set(s.center[0], s.center[1], s.center[2]);
      }

      const anchorNodeId = `fx-bone:${bonePlan.boneId}`;
      state.sceneGraph.registerNode({
        id: anchorNodeId,
        layer: 'fractureFragments',
        object: anchorGroup,
        parentId: null,
        pickable: false,
      });

      // Exact Anatomic Reference Ghost cloned from intact Z-Anatomy bone geometry
      const ghostGeo = structRec.mesh.geometry.clone();
      const ghostMesh = new THREE.Mesh(ghostGeo, ghostMaterial.clone());
      ghostMesh.name = `fx-ghost-${bonePlan.boneId}`;
      ghostMesh.visible = compareGhost;
      ghostMesh.renderOrder = 3;
      anchorGroup.add(ghostMesh);

      const fragRecords: FractureFragmentRecord[] = [];

      for (const frag of splitResult.fragments) {
        const fragGeo = buildFragmentThreeGeometry(frag);

        const corticalMat = new THREE.MeshStandardMaterial({
          color: '#ece4d4',
          roughness: 0.56,
          metalness: 0.02,
          clippingPlanes: state.clipPlanes,
        });
        const cartilageMat = new THREE.MeshStandardMaterial({
          color: '#dce8ee',
          roughness: 0.28,
          metalness: 0.02,
          clippingPlanes: state.clipPlanes,
        });
        const cancellousMat = new THREE.MeshStandardMaterial({
          color: '#c77f5e',
          emissive: '#7c2d12',
          emissiveIntensity: 0.14,
          roughness: 0.86,
          metalness: 0.0,
          side: THREE.DoubleSide,
          clippingPlanes: state.clipPlanes,
        });

        const pivotGroup = new THREE.Group();
        pivotGroup.name = `fx-pivot-${frag.id}`;
        pivotGroup.position.set(frag.centroid[0], frag.centroid[1], frag.centroid[2]);

        const fragMesh = new THREE.Mesh(fragGeo, [
          corticalMat,
          cartilageMat,
          cancellousMat,
        ]);
        fragMesh.name = `fx-frag-${frag.id}`;
        fragMesh.userData = {
          fragmentId: frag.id,
          boneId: bonePlan.boneId,
          sceneLayer: 'fractureFragments',
        };
        if (!state.isSoftwareGl) {
          fragMesh.castShadow = true;
          fragMesh.receiveShadow = true;
        }
        pivotGroup.add(fragMesh);

        // Per-fragment cortical fracture rim tube so fracture lines follow each displaced fragment
        const rimGroup = buildRimLoopGroup(
          frag.rimLoops,
          tubeRadius,
          rimLineMaterial.clone(),
        );
        rimGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.renderOrder = 6;
          }
        });
        rimGroup.visible = showFractureLines;
        pivotGroup.add(rimGroup);

        state.sceneGraph.registerNode({
          id: `fx-pivot:${frag.id}`,
          layer: 'fractureFragments',
          object: pivotGroup,
          parentId: anchorNodeId,
          pickable: false,
        });
        state.sceneGraph.registerNode({
          id: `fx-frag:${frag.id}`,
          layer: 'fractureFragments',
          object: fragMesh,
          parentId: `fx-pivot:${frag.id}`,
          pickable: true,
        });

        const rec: FractureFragmentRecord = {
          data: frag,
          pivotGroup,
          mesh: fragMesh,
          corticalMat,
          cartilageMat,
          cancellousMat,
          rimGroup,
          tintColor: new THREE.Color(frag.meta.tintHex),
        };
        fragRecords.push(rec);
        state.fractureFragments.set(frag.id, rec);
      }

      state.fractureBones.set(bonePlan.boneId, {
        boneId: bonePlan.boneId,
        structure: s,
        anchorGroup,
        ghostMesh,
        fragments: fragRecords,
      });
    }

    ghostMaterial.dispose();
    rimLineMaterial.dispose();
    performanceTelemetry.recordFractureModuleLoad(
      activeFracture.id,
      Math.max(0.5, performance.now() - fractureSplitStart),
    );
    state.sceneGraph.layers.fractureFragments.updateMatrixWorld(true);
    state.requestRender();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack, activeFracture]);

  // 3d) Apply 6-DOF Fracture Fragment Transforms, Master Reduction Progress, Selection Highlight, Tint, Lines & Ghost
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state || state.fractureBones.size === 0) return;

    const boneVisible = visibleTissues.bone;
    const baseCortical = new THREE.Color('#ece4d4');
    const selectedAmber = new THREE.Color('#f59e0b');

    for (const boneRec of state.fractureBones.values()) {
      boneRec.anchorGroup.visible = boneVisible;
      boneRec.ghostMesh.visible = boneVisible && compareGhost;

      for (const fragRec of boneRec.fragments) {
        const { data, pivotGroup, corticalMat, cartilageMat, cancellousMat, rimGroup, tintColor } =
          fragRec;
        const delta = computeEffectiveFragmentDelta(
          data.meta.defaultDisplacement,
          reductionProgress,
          fragmentOverrides?.[data.id],
        );

        pivotGroup.position.set(
          data.centroid[0] + delta.txMm / 1000,
          data.centroid[1] + delta.tyMm / 1000,
          data.centroid[2] + delta.tzMm / 1000,
        );
        pivotGroup.rotation.set(
          THREE.MathUtils.degToRad(delta.rxDeg),
          THREE.MathUtils.degToRad(delta.ryDeg),
          THREE.MathUtils.degToRad(delta.rzDeg),
          'XYZ',
        );

        const isSel = selectedFragmentId === data.id;
        if (fluoroscopyMode) {
          corticalMat.color.set('#3e5063');
          corticalMat.emissive.set('#1e293b');
          corticalMat.emissiveIntensity = 0.14;
          corticalMat.roughness = 0.85;
          cartilageMat.color.set('#55687b');
          cancellousMat.color.set('#64748b');
        } else {
          corticalMat.color.copy(baseCortical);
          if (isSel) {
            corticalMat.color.lerp(selectedAmber, 0.44);
            corticalMat.emissive.set('#b45309');
            corticalMat.emissiveIntensity = 0.34;
            corticalMat.roughness = 0.44;
          } else if (tintFragments) {
            corticalMat.color.lerp(tintColor, 0.36);
            corticalMat.emissive.set('#000000');
            corticalMat.emissiveIntensity = 0;
            corticalMat.roughness = 0.56;
          } else {
            corticalMat.emissive.set('#000000');
            corticalMat.emissiveIntensity = 0;
            corticalMat.roughness = 0.56;
          }
          cartilageMat.color.set('#d5e2eb');
          cancellousMat.color.set('#c98b6b');
        }

        const isImplantHostBone =
          Boolean(
            placedImplants?.some(
              (inst) =>
                inst.visible &&
                getImplantDefinitionById(inst.definitionId)?.targetBoneId === boneRec.boneId,
            ),
          ) || boneRec.boneId === 'Tibia';
        const isCanalTranslucent =
          translucentCanalBone && !fluoroscopyMode && isImplantHostBone;
        const isGhostMode = (displayMode === 'ghost' && !isSel) || fluoroscopyMode;
        const opacity = fluoroscopyMode
          ? 0.38
          : isCanalTranslucent
            ? 0.34
            : isGhostMode
              ? 0.34
              : 1.0;
        const transparent = opacity < 0.99;

        for (const m of [corticalMat, cartilageMat, cancellousMat]) {
          m.transparent = transparent;
          m.opacity = opacity;
          m.depthWrite = !transparent;
          m.needsUpdate = true;
        }

        rimGroup.visible = boneVisible && showFractureLines && !fluoroscopyMode;
      }
    }

    state.requestRender();
  }, [
    pack,
    activeFracture,
    reductionProgress,
    fragmentOverrides,
    selectedFragmentId,
    showFractureLines,
    compareGhost,
    tintFragments,
    visibleTissues.bone,
    displayMode,
    fluoroscopyMode,
    translucentCanalBone,
    placedImplants,
  ]);

  // 4) Load optional custom Z-Anatomy / CAD .glb overlay into Layer 6 (`implants`)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    state.sceneGraph.unregisterNode('custom-glb-overlay', true);

    if (!customOverlayUrl) {
      state.requestRender();
      return;
    }

    let cancelled = false;
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);

    loader.load(
      customOverlayUrl,
      (gltf) => {
        draco.dispose();
        if (cancelled) {
          disposeObjectTree(gltf.scene);
          return;
        }
        // Custom GLB exports are Y-up; undo anatomySpaceRoot's -90° X rotation so they align cleanly
        gltf.scene.rotation.x = Math.PI / 2;
        gltf.scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && mesh.material) {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              m.clippingPlanes = state.clipPlanes;
            });
          }
        });
        state.sceneGraph.registerNode({
          id: 'custom-glb-overlay',
          layer: 'implants',
          object: gltf.scene,
          parentId: null,
          pickable: false,
        });
        state.requestRender();
      },
      undefined,
      (err) => {
        draco.dispose();
        if (!cancelled) {
          callbacksRef.current.onOverlayError?.(
            err instanceof Error ? err.message : 'Failed to parse custom .glb overlay.',
          );
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [customOverlayUrl]);

  // 4b) Build Modular CAD Orthopaedic Implants, Screws, Interlocking Bolts & Trajectory Safety Rays into Layer 6 (`implants`)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    // Remove previous procedural implant nodes while preserving any user-loaded custom GLB overlay
    for (const node of state.sceneGraph.getNodesByLayer('implants')) {
      if (node.id !== 'custom-glb-overlay') {
        state.sceneGraph.unregisterNode(node.id, true);
      }
    }

    if (!pack || !placedImplants || placedImplants.length === 0) {
      state.requestRender();
      return;
    }

    const boneCache = new Map<string, BoneGeometryData>();
    const getBoneData = (boneId: string): BoneGeometryData | null => {
      const existing = boneCache.get(boneId);
      if (existing) return existing;
      const struct = pack.meta.structures.find((s) => s.id === boneId);
      if (!struct) return null;
      const data = extractBoneGeometryData(pack.bin, struct);
      boneCache.set(boneId, data);
      return data;
    };

    const reportByKey = new Map(
      (safetySummary?.reports ?? []).map((r) => [`${r.instanceId}:${r.holeId}`, r]),
    );

    const statusRayColor = (status: ScrewSafetyStatus): string => {
      switch (status) {
        case 'joint_breach':
        case 'nv_risk':
          return '#ef4444';
        case 'hardware_collision':
        case 'overpenetrated':
          return '#f97316';
        case 'unicortical':
          return '#eab308';
        default:
          return '#10b981';
      }
    };

    const implantsRoot = new THREE.Group();
    implantsRoot.name = 'modular-implants-construct';

    for (const inst of placedImplants) {
      if (!inst.visible) continue;
      const def = getImplantDefinitionById(inst.definitionId);
      if (!def || def.packKey !== pack.packKey) continue;
      const bone = getBoneData(def.targetBoneId);
      if (!bone) continue;

      const solved = solveImplantPlacement(bone, inst, def, getBoneData);
      const instGroup = new THREE.Group();
      instGroup.name = `implant-instance-${inst.instanceId}`;
      const targetStruct = pack.meta.structures.find((s) => s.id === def.targetBoneId);
      const targetSeg = targetStruct?.segment ?? null;
      instGroup.userData.targetBoneSegment = targetSeg;
      if (targetSeg && pack.meta.pieces[targetSeg]) {
        const [segPose] = computeSegmentPoseTransforms(pack.meta, angleDegRef.current, [targetSeg]);
        if (segPose) {
          instGroup.quaternion.copy(segPose.quat);
          instGroup.position.copy(segPose.trans);
        }
      }

      if (def.family === 'locking_plate') {
        instGroup.add(
          buildLockingPlateGroup(def, solved, inst.finish, state.clipPlanes, fluoroscopyMode),
        );
      } else if (def.family === 'im_nail') {
        instGroup.add(
          buildIntramedullaryNailGroup(def, solved, inst.finish, state.clipPlanes, fluoroscopyMode),
        );
      } else if (def.family === 'external_fixator') {
        instGroup.add(
          buildExternalFixatorGroup(
            def,
            solved,
            inst.finish,
            state.clipPlanes,
            fluoroscopyMode,
            inst.seatingProgress,
            (() => {
              if (def.exFixStyle !== 'delta_ankle') return null;
              const calc = getBoneData('Calcaneus');
              const lm = calc ? computeCalcaneusLandmarks(calc) : null;
              return lm ? { centre: lm.pinCentre, axis: lm.pinAxis, halfWidthM: lm.boneHalfWidthM } : null;
            })(),
          ),
        );
      } else if (def.family === 'prosthesis') {
        const prosGrp = buildProstheticSpacerGroup(
          def,
          solved,
          inst.finish,
          state.clipPlanes,
          fluoroscopyMode,
        );
        instGroup.add(prosGrp);

        // If any prosthetic sub-component articulates on a counter-segment (e.g. TKA femoral runners on femur), pose it immediately
        if (targetSeg && pack.meta.pieces[targetSeg]) {
          const allSegKeys = Object.keys(pack.meta.pieces);
          const curPoses = computeSegmentPoseTransforms(pack.meta, angleDegRef.current, allSegKeys);
          const poseLookup = new Map(curPoses.map((p) => [p.segmentKey, p]));
          const hostPose = poseLookup.get(targetSeg);
          if (hostPose) {
            const invHostQuat = hostPose.quat.clone().invert();
            prosGrp.traverse((obj) => {
              const altSeg = obj.userData?.articulatingSegment as string | undefined;
              if (!altSeg) return;
              const altPose = poseLookup.get(altSeg);
              if (!altPose) return;
              obj.quaternion.copy(invHostQuat).multiply(altPose.quat);
              obj.position.copy(altPose.trans).sub(hostPose.trans).applyQuaternion(invHostQuat);
            });
          }
        }
      }

      const holeMap = new Map(solved.holes.map((h) => [h.holeId, h]));

      for (const sc of inst.screws) {
        const hole = holeMap.get(sc.holeId);
        if (!hole) continue;
        const dir = applyPolyaxialOffsets(hole.direction, sc.pitchDeg, sc.yawDeg);
        const isToolHole =
          activeHoleInstrument &&
          activeHoleInstrument.tool !== 'none' &&
          activeHoleInstrument.instanceId === inst.instanceId &&
          activeHoleInstrument.holeId === sc.holeId;

        if (isToolHole) {
          const toolGrp = buildActiveHoleInstrumentGroup({
            tool: activeHoleInstrument.tool,
            origin: hole.origin,
            direction: dir,
            targetDepthMm: sc.lengthMm,
            progress: activeHoleInstrument.progress,
            clipPlanes: state.clipPlanes,
            fluoroscopyMode,
          });
          if (toolGrp) instGroup.add(toolGrp);
        }

        if (!sc.enabled) continue;
        const effectiveScrew =
          isToolHole && activeHoleInstrument.tool === 'screwdriver'
            ? { ...sc, insertionProgress: Math.max(0.08, activeHoleInstrument.progress) }
            : sc;
        const screwGrp = buildScrewOrWireGroup(
          effectiveScrew,
          hole.origin,
          dir,
          state.clipPlanes,
          fluoroscopyMode,
        );
        instGroup.add(screwGrp);

        // Render Trajectory Ray & Breach/Protrusion Warning Markers when requested or on critical breach
        const report = reportByKey.get(`${inst.instanceId}:${sc.holeId}`);
        const isCritical =
          report &&
          (report.status === 'joint_breach' ||
            report.status === 'nv_risk' ||
            report.status === 'hardware_collision' ||
            report.status === 'overpenetrated');
        const isHoleSelected =
          selectedImplantId === inst.instanceId && selectedHoleId === sc.holeId;

        if (showTrajectoryRays || isCritical || isHoleSelected) {
          const rayColor = report ? statusRayColor(report.status) : '#10b981';
          const rayExtendM = (sc.lengthMm / 1000) + 0.014;
          const p0 = new THREE.Vector3(hole.origin[0], hole.origin[1], hole.origin[2]);
          const p1 = new THREE.Vector3(
            hole.origin[0] + dir[0] * rayExtendM,
            hole.origin[1] + dir[1] * rayExtendM,
            hole.origin[2] + dir[2] * rayExtendM,
          );
          const rayCurve = new THREE.LineCurve3(p0, p1);
          const rayGeo = new THREE.TubeGeometry(
            rayCurve,
            2,
            isHoleSelected ? 0.00095 : isCritical ? 0.00085 : 0.00055,
            6,
            false,
          );
          const rayMat = new THREE.MeshBasicMaterial({
            color: rayColor,
            transparent: true,
            opacity: isHoleSelected || isCritical ? 0.92 : 0.65,
            depthTest: !isCritical,
          });
          const rayMesh = new THREE.Mesh(rayGeo, rayMat);
          rayMesh.renderOrder = 14;
          instGroup.add(rayMesh);

          // Highlight breach / far-cortex protrusion / hardware collision point with crisp 3D marker ring
          if (report && isCritical) {
            const markerPt =
              report.collisionPoint ??
              (report.status === 'joint_breach' ? report.tipPoint : report.farCortexPoint ?? report.tipPoint);
            const markerGeo = new THREE.SphereGeometry(0.0034, 12, 12);
            const markerMat = new THREE.MeshBasicMaterial({
              color: rayColor,
              transparent: true,
              opacity: 0.9,
              depthTest: false,
            });
            const marker = new THREE.Mesh(markerGeo, markerMat);
            marker.position.set(markerPt[0], markerPt[1], markerPt[2]);
            marker.renderOrder = 16;
            instGroup.add(marker);

            // If NV proximity warning, draw thin alert vector from screw to closest point on nerve/artery
            if (report.status === 'nv_risk' && report.nearestNvPoint) {
              const nvCurve = new THREE.LineCurve3(
                new THREE.Vector3(report.tipPoint[0], report.tipPoint[1], report.tipPoint[2]),
                new THREE.Vector3(
                  report.nearestNvPoint[0],
                  report.nearestNvPoint[1],
                  report.nearestNvPoint[2],
                ),
              );
              const nvLink = new THREE.Mesh(
                new THREE.TubeGeometry(nvCurve, 2, 0.0008, 6, false),
                new THREE.MeshBasicMaterial({ color: '#ec4899', depthTest: false }),
              );
              nvLink.renderOrder = 15;
              instGroup.add(nvLink);
            }
          }
        }
      }

      // Tag all hardware meshes so direct 3D click selects this implant immediately
      instGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.userData.implantInstanceId = inst.instanceId;
        }
      });

      // Implant-to-bone contact feedback: if a selected locking plate has elevated lift-off (>2.2 mm),
      // draw crisp amber/crimson standoff indicator ticks from plate undersurface to native cortex
      const fitAudit = safetySummary?.fitAudits?.find((f) => f.instanceId === inst.instanceId);
      if (
        selectedImplantId === inst.instanceId &&
        def.family === 'locking_plate' &&
        def.plateStyle !== 'pedicle_rod' &&
        fitAudit &&
        fitAudit.meanLiftOffMm > 2.2
      ) {
        const gapColor = fitAudit.fitStatus === 'detached' ? '#ef4444' : '#f59e0b';
        const gapMat = new THREE.MeshBasicMaterial({
          color: gapColor,
          transparent: true,
          opacity: 0.9,
          depthTest: false,
        });
        const step = Math.max(1, Math.floor(solved.spinePoints.length / 5));
        for (let si = 0; si < solved.spinePoints.length; si += step) {
          const sp = solved.spinePoints[si];
          const sn = solved.spineNormals[si];
          const nLen = Math.hypot(sn[0], sn[1], sn[2]) || 1;
          const inDir: [number, number, number] = [-sn[0] / nLen, -sn[1] / nLen, -sn[2] / nLen];
          const hits = raycastBoneTriangles(bone, sp, inDir, 0.04);
          if (hits.length > 0 && hits[0].distance > 0.002) {
            const pA = new THREE.Vector3(sp[0], sp[1], sp[2]);
            const pB = new THREE.Vector3(hits[0].point[0], hits[0].point[1], hits[0].point[2]);
            const tickGeo = new THREE.TubeGeometry(new THREE.LineCurve3(pA, pB), 2, 0.00065, 6, false);
            const tickMesh = new THREE.Mesh(tickGeo, gapMat);
            tickMesh.renderOrder = 15;
            instGroup.add(tickMesh);
          }
        }
      }

      // Attach interactive 3D TransformControls gizmo proxy to selected implant pivot
      if (selectedImplantId === inst.instanceId && !state.gizmoDragging) {
        const pivotVec = new THREE.Vector3(solved.pivot[0], solved.pivot[1], solved.pivot[2]);
        if (targetSeg && pack.meta.pieces[targetSeg]) {
          pivotVec.applyQuaternion(instGroup.quaternion).add(instGroup.position);
        }
        state.gizmoProxy.position.copy(pivotVec);
        state.gizmoProxy.rotation.set(0, 0, 0);
      }

      implantsRoot.add(instGroup);
    }

    state.sceneGraph.registerNode({
      id: 'modular-implants-root',
      layer: 'implants',
      object: implantsRoot,
      parentId: null,
      pickable: true,
    });

    // Sync 3D TransformControls gizmo visibility & mode
    const hasActiveGizmoTarget =
      implantGizmoMode !== 'off' &&
      Boolean(selectedImplantId) &&
      placedImplants.some((i) => i.instanceId === selectedImplantId && i.visible);
    if (hasActiveGizmoTarget) {
      state.transformControls.setMode(implantGizmoMode);
      state.transformControls.attach(state.gizmoProxy);
      state.transformControls.getHelper().visible = true;
    } else {
      state.transformControls.detach();
      state.transformControls.getHelper().visible = false;
    }

    state.sceneGraph.layers.implants.updateMatrixWorld(true);
    state.requestRender();
  }, [
    pack,
    placedImplants,
    selectedImplantId,
    selectedHoleId,
    implantGizmoMode,
    activeHoleInstrument,
    showTrajectoryRays,
    fluoroscopyMode,
    safetySummary,
  ]);

  // 4c) Build Active Surgical Instruments & Dedicated IM Nailing Stage Hardware into Layer 7 (`instruments`)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    state.sceneGraph.clearLayer('instruments', true);

    const hasProcedureInstruments = Boolean(activeInstruments && activeInstruments.length > 0);
    const hasImOverlay = Boolean(imNailingOverlay);
    if (!pack || (!hasProcedureInstruments && !hasImOverlay)) {
      state.requestRender();
      return;
    }

    const tibiaStruct = pack.meta.structures.find((s) => s.id === 'Tibia');
    if (!tibiaStruct) {
      state.requestRender();
      return;
    }

    const tibiaData = extractBoneGeometryData(pack.bin, tibiaStruct);
    const instrumentsRoot = new THREE.Group();
    instrumentsRoot.name = 'surgical-instruments-root';

    if (hasProcedureInstruments && !fluoroscopyMode && activeInstruments) {
      for (const instId of activeInstruments) {
        instrumentsRoot.add(buildSurgicalInstrumentGroup(instId, tibiaData, state.clipPlanes));
      }
    }

    if (imNailingOverlay) {
      let proximalBoltTargets: { origin: [number, number, number]; direction: [number, number, number] }[] | undefined;
      if (imNailingOverlay.session.stage === 'locking' && placedImplants && placedImplants.length > 0) {
        const nailInst = placedImplants.find((i) => i.definitionId === 'imp-tib-im-nail');
        const nailDef = nailInst ? getImplantDefinitionById(nailInst.definitionId) : null;
        if (nailInst && nailDef) {
          const solvedNail = solveImplantPlacement(tibiaData, nailInst, nailDef);
          proximalBoltTargets = solvedNail.holes
            .filter((h) => h.holeId.includes('prox'))
            .map((h) => {
              const bolt = nailInst.screws.find((s) => s.holeId === h.holeId);
              const dir = bolt
                ? applyPolyaxialOffsets(h.direction, bolt.pitchDeg, bolt.yawDeg)
                : h.direction;
              return { origin: h.origin, direction: dir };
            });
        }
      }

      const imGrp = buildImNailingStageInstrumentsGroup({
        stage: imNailingOverlay.session.stage,
        idealEntryPoint: imNailingOverlay.metrics.idealEntryPoint,
        actualEntryPoint: imNailingOverlay.entryEval.actualEntryPoint,
        entryGrade: imNailingOverlay.entryEval.grade,
        centerline: imNailingOverlay.metrics.centerline,
        isthmusPoint: imNailingOverlay.metrics.isthmusPoint,
        isthmusRadiusM: imNailingOverlay.metrics.isthmusRadiusM,
        proximalBoltTargets,
        guidewireProgress: imNailingOverlay.session.guidewireProgress,
        reamingEnabled: imNailingOverlay.session.reamingEnabled,
        reamerDiameterMm: imNailingOverlay.session.reamerDiameterMm,
        reamerProgress: imNailingOverlay.session.reamerProgress,
        bone: tibiaData,
        clipPlanes: state.clipPlanes,
        fluoroscopyMode,
      });
      instrumentsRoot.add(imGrp);
    }

    state.sceneGraph.registerNode({
      id: 'surgical-instruments-root',
      layer: 'instruments',
      object: instrumentsRoot,
      parentId: null,
      pickable: false,
    });
    state.sceneGraph.layers.instruments.updateMatrixWorld(true);
    state.requestRender();
  }, [pack, activeInstruments, imNailingOverlay, placedImplants, fluoroscopyMode]);

  // 5) Apply live OpenSim joint kinematics (`angleDeg`) + Surgical Muscle Retraction offsets + Fractured Bone Sync
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state || !pack) return;

    const { meta, bin } = pack;
    const { indexA, indexB, alpha } = findAngleBracket(meta.angles, angleDeg);
    const angleChanged = state.lastAngleApplied !== angleDeg;

    const retractionMap = new Map<string, MuscleRetractionSpec>();
    for (const r of retracted) {
      retractionMap.set(r.id, r);
    }

    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();

    for (const rec of state.structures.values()) {
      const s = rec.structure;
      const retr = retractionMap.get(s.id);

      if (s.segment === 'cross') {
        if (angleChanged && s.frames) {
          const updated = decodeCrossStructureFrame(
            bin,
            s,
            indexA,
            indexB,
            alpha,
            rec.positionArray,
          );
          if (updated) {
            const posAttr = rec.mesh.geometry.getAttribute(
              'position',
            ) as THREE.BufferAttribute;
            posAttr.needsUpdate = true;
            rec.mesh.geometry.computeVertexNormals();
            rec.mesh.geometry.computeBoundingBox();
            rec.mesh.geometry.computeBoundingSphere();
          }
        }
        tmpPos.set(s.center[0], s.center[1], s.center[2]);
        tmpQuat.identity();
      } else {
        const pieceFrames = meta.pieces[s.segment];
        computeRigidSegmentTransform(
          pieceFrames,
          s.center,
          indexA,
          indexB,
          alpha,
          tmpPos,
          tmpQuat,
        );
      }

      if (retr && retr.distanceMeters > 0) {
        const len = Math.hypot(
          retr.direction[0],
          retr.direction[1],
          retr.direction[2],
        );
        const inv = len > 1e-6 ? retr.distanceMeters / len : 0;
        tmpPos.x += retr.direction[0] * inv;
        tmpPos.y += retr.direction[1] * inv;
        tmpPos.z += retr.direction[2] * inv;
      }

      rec.mesh.position.copy(tmpPos);
      rec.mesh.quaternion.copy(tmpQuat);

      // Keep fractured bone anchor synced identically with intact bone kinematics
      const fxBone = state.fractureBones.get(s.id);
      if (fxBone) {
        fxBone.anchorGroup.position.copy(tmpPos);
        fxBone.anchorGroup.quaternion.copy(tmpQuat);
      }
    }

    // 5b) Integrated Z-Anatomy Neurovascular Mobility (Dual-Segment LBS + Surgical Vessel-Loop Retraction)
    const pieceKeys = Object.keys(meta.pieces);
    const allPoses = pieceKeys.length > 0 ? computeSegmentPoseTransforms(meta, angleDeg, pieceKeys) : [];
    const poseBySegment = new Map(allPoses.map((p) => [p.segmentKey, p]));

    // Clear previous 3D surgical silicone vessel loops cleanly
    while (state.vesselLoopsGroup.children.length > 0) {
      const child = state.vesselLoopsGroup.children[0];
      state.vesselLoopsGroup.remove(child);
      disposeObjectTree(child);
    }

    const rig = state.nvSkinRig ?? (nvOverlay ? buildPackNvSkinRig(pack, nvOverlay) : null);
    if (rig && state.neurovascular.size > 0) {
      state.nvSkinRig = rig;
      const rigPoses = rig.segmentKeys.map(
        (k) => poseBySegment.get(k) ?? { segmentKey: k, trans: new THREE.Vector3(), quat: new THREE.Quaternion() },
      );
      const vesselRetrMap = new Map<string, VesselRetractionSpec>();
      if (vesselRetractions) {
        for (const vr of vesselRetractions) {
          vesselRetrMap.set(vr.id, vr);
        }
      }

      for (const nvRec of state.neurovascular.values()) {
        const bind = rig.binds.get(nvRec.structure.id);
        if (!bind) continue;
        const activeRetr = vesselRetrMap.get(nvRec.structure.id) ?? null;
        const res = deformNvMeshVertices(
          bind,
          nvRec.structure.center,
          rigPoses,
          activeRetr,
          nvRec.localPositionArray,
        );
        nvRec.posedCentroid = res.posedCentroid;

        const posAttr = nvRec.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        posAttr.needsUpdate = true;
        nvRec.mesh.geometry.computeBoundingBox();
        nvRec.mesh.geometry.computeBoundingSphere();
        if (!state.isSoftwareGl && (angleChanged || activeRetr !== null)) {
          nvRec.mesh.geometry.computeVertexNormals();
        }

        // Render composite 3D surgical silicone Vessel Loop when actively retracted
        if (activeRetr && !fluoroscopyMode && res.posedCorridorCenter && res.posedPullDirection) {
          const loopGrp = buildVesselLoopGroup(
            activeRetr,
            res.posedCorridorCenter,
            res.posedPullDirection,
            res.posedTangent,
            state.clipPlanes,
          );
          state.vesselLoopsGroup.add(loopGrp);
        }
      }
    }

    // 5c) Keep placed orthopaedic implants rigidly synced with their host bone's OpenSim segment pose during ROM
    //     and articulate counter-segment arthroplasty components (e.g. TKA femoral component on femur)
    const implantsRootNode = state.sceneGraph.layers.implants.getObjectByName('modular-implants-construct');
    if (implantsRootNode) {
      for (const child of implantsRootNode.children) {
        const seg = child.userData?.targetBoneSegment as string | undefined;
        if (!seg) continue;
        const pose = poseBySegment.get(seg);
        if (pose) {
          child.quaternion.copy(pose.quat);
          child.position.copy(pose.trans);
          const invHostQuat = pose.quat.clone().invert();
          child.traverse((obj) => {
            const altSeg = obj.userData?.articulatingSegment as string | undefined;
            if (!altSeg) return;
            const altPose = poseBySegment.get(altSeg);
            if (!altPose) return;
            obj.quaternion.copy(invHostQuat).multiply(altPose.quat);
            obj.position.copy(altPose.trans).sub(pose.trans).applyQuaternion(invHostQuat);
          });
        }
      }
    }

    state.lastAngleApplied = angleDeg;
    state.requestRender();
  }, [pack, nvOverlay, angleDeg, retracted, vesselRetractions, fluoroscopyMode]);

  // 6) Apply Visibility, Tissue Filters, Surgical Peeling, Ghosting, Isolation, Highlighting & Fracture Soft-Tissue Focus
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state || !pack) return;

    const peeledSet = new Set(peeledIds);
    const ghostedSet = new Set(ghostedIds);
    const highlightSet = new Set(highlightedIds);
    const retractedSet = new Set(retracted.map((r) => r.id));
    const dangerSet = new Set(dangerNeurovascularIds);

    const fracturedBoneIds = new Set<string>();
    if (activeFracture && activeFracture.packKey === pack.packKey) {
      for (const bp of activeFracture.bonePlans) {
        if (state.fractureBones.has(bp.boneId)) {
          fracturedBoneIds.add(bp.boneId);
        }
      }
    }

    const selectedStruct = selectedId ? state.structures.get(selectedId) : null;
    const isBiomechMuscleSelected = Boolean(
      biomechanicsFocusMode &&
        !isolatedId &&
        selectedStruct &&
        selectedStruct.structure.group === 'muscle',
    );
    const hasApproachPlaneFocus = Boolean(
      approachActive &&
        !isolatedId &&
        !isBiomechMuscleSelected &&
        (highlightSet.size > 0 || retractedSet.size > 0 || ghostedSet.size > 0),
    );
    const hasFractureFocus = Boolean(
      fracturedBoneIds.size > 0 &&
        ghostSoftTissueForFracture &&
        !isolatedId &&
        !isBiomechMuscleSelected,
    );

    const selectedMuscleTint = new THREE.Color('#14b8a6');
    const selectedTendonTint = new THREE.Color('#5eead4');
    const selectedBoneTint = new THREE.Color('#0ea5e9');
    const planeMuscleTint = new THREE.Color('#0891b2');
    const planeBoneTint = new THREE.Color('#0284c7');
    const retractedTint = new THREE.Color('#f97316');
    const ghostWindowTint = new THREE.Color('#f59e0b');

    for (const rec of state.structures.values()) {
      const id = rec.structure.id;
      const group = rec.structure.group;

      // Replace intact target bone cleanly with its 3D split fracture fragments
      if (fracturedBoneIds.has(id)) {
        rec.mesh.visible = false;
        continue;
      }

      const tissueOn =
        group === 'bone'
          ? visibleTissues.bone
          : group === 'joint'
            ? visibleTissues.joint
            : visibleTissues.muscle;

      const isPeeled = peeledSet.has(id);
      const isSelected = selectedId === id;
      const isIsolatedTarget = isolatedId === id;
      const isHovered = hoveredId === id;
      const isHighlighted = highlightSet.has(id);
      const isGhosted = ghostedSet.has(id);
      const isRetracted = retractedSet.has(id);

      const forceShow = isIsolatedTarget || (isBiomechMuscleSelected && isSelected);
      const visible = forceShow || (tissueOn && !isPeeled);
      rec.mesh.visible = visible;
      if (!visible) continue;

      let opacity = 1.0;
      let renderOrder = 0;

      if (fluoroscopyMode) {
        // C-Arm Fluoroscopy: bones read as translucent cortical radiographs; soft tissues hidden so hardware pops
        if (group !== 'bone') {
          rec.mesh.visible = false;
          continue;
        }
        opacity = 0.36;
        renderOrder = 2;
      } else if (isolatedId) {
        opacity = isIsolatedTarget ? 1.0 : group === 'bone' ? 0.16 : 0.05;
        renderOrder = isIsolatedTarget ? 6 : 1;
      } else if (isBiomechMuscleSelected) {
        if (isSelected) {
          opacity = 1.0;
          renderOrder = 6;
        } else if (group === 'bone') {
          opacity = 0.85;
          renderOrder = 2;
        } else if (group === 'joint') {
          opacity = 0.3;
          renderOrder = 1;
        } else {
          opacity = 0.1;
          renderOrder = 1;
        }
      } else if (
        translucentCanalBone &&
        (id === 'Tibia' ||
          Boolean(
            placedImplants?.some(
              (inst) =>
                inst.visible &&
                getImplantDefinitionById(inst.definitionId)?.targetBoneId === id,
            ),
          ))
      ) {
        // Translucent Host Cortex Window for inspecting IM nails, pedicle screws, bicortical purchase & Hip TAD
        opacity = 0.34;
        renderOrder = 2;
      } else if (hasFractureFocus) {
        // Keep adjacent intact bones crisp while softly ghosting soft tissues so fracture lines & fragments pop
        if (group === 'bone') {
          opacity = 1.0;
          renderOrder = 2;
        } else if (isSelected) {
          opacity = 0.85;
          renderOrder = 5;
        } else if (group === 'joint') {
          opacity = 0.2;
          renderOrder = 1;
        } else {
          opacity = 0.1;
          renderOrder = 1;
        }
      } else if (isGhosted) {
        opacity = 0.34;
        renderOrder = 3;
      } else if (displayMode === 'xray') {
        opacity = group === 'bone' ? 0.92 : isSelected || isHighlighted ? 0.78 : 0.14;
        renderOrder = isSelected || isHighlighted ? 5 : 1;
      } else if (displayMode === 'ghost') {
        opacity = isSelected || isHighlighted ? 1.0 : 0.14;
        renderOrder = isSelected || isHighlighted ? 5 : 1;
      } else if (hasApproachPlaneFocus) {
        if (isSelected || isHighlighted) {
          opacity = 1.0;
          renderOrder = 5;
        } else if (isRetracted) {
          opacity = 1.0;
          renderOrder = 4;
        } else if (group === 'bone') {
          opacity = 0.92;
          renderOrder = 2;
        } else if (group === 'joint') {
          opacity = 0.55;
          renderOrder = 1;
        } else {
          opacity = approachStageIndex === 0 ? 0.46 : 0.28;
          renderOrder = 1;
        }
      }

      rec.mesh.renderOrder = renderOrder;
      const transparent = opacity < 0.99;

      rec.materials.forEach((mat, idx) => {
        const base = rec.baseColors[idx];
        const kind = rec.materialKinds[idx] ?? group;
        mat.color.copy(fluoroscopyMode ? new THREE.Color('#3e5063') : base);
        mat.roughness = fluoroscopyMode ? 0.86 : rec.baseRoughness[idx];
        mat.transparent = transparent;
        mat.opacity = opacity;
        mat.depthWrite = !transparent;

        if (fluoroscopyMode) {
          mat.emissive.set('#1e293b');
          mat.emissiveIntensity = 0.12;
        } else if (isSelected) {
          if (group === 'muscle') {
            const isTendon =
              kind.toLowerCase().includes('tendon') ||
              kind.toLowerCase().includes('fascia');
            mat.color.copy(isTendon ? selectedTendonTint : selectedMuscleTint);
            mat.emissive.set('#0f766e');
            mat.emissiveIntensity = 0.36;
            mat.roughness = 0.42;
          } else {
            mat.color.copy(base).lerp(selectedBoneTint, 0.46);
            mat.emissive.set('#0369a1');
            mat.emissiveIntensity = 0.34;
          }
        } else if (isHovered) {
          mat.color.copy(base).lerp(selectedBoneTint, 0.28);
          mat.emissive.set('#38bdf8');
          mat.emissiveIntensity = 0.28;
        } else if (isHighlighted && approachActive) {
          if (group === 'muscle') {
            mat.color.copy(base).lerp(planeMuscleTint, 0.58);
            mat.emissive.set('#0e7490');
            mat.emissiveIntensity = 0.24;
            mat.roughness = 0.46;
          } else {
            mat.color.copy(base).lerp(planeBoneTint, 0.38);
            mat.emissive.set('#0369a1');
            mat.emissiveIntensity = 0.24;
          }
        } else if (isRetracted && approachActive) {
          mat.color.copy(base).lerp(retractedTint, 0.58);
          mat.emissive.set('#c2410c');
          mat.emissiveIntensity = 0.26;
          mat.roughness = 0.48;
        } else if (isGhosted && approachActive) {
          mat.color.copy(base).lerp(ghostWindowTint, 0.48);
          mat.emissive.set('#b45309');
          mat.emissiveIntensity = 0.24;
        } else if (isHighlighted) {
          mat.color.copy(base).lerp(planeMuscleTint, 0.45);
          mat.emissive.set('#0ea5e9');
          mat.emissiveIntensity = 0.34;
        } else if (isRetracted) {
          mat.emissive.set('#9a3412');
          mat.emissiveIntensity = 0.2;
        } else {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
        }
        mat.needsUpdate = true;
      });
    }

    // Update authentic Z-Anatomy nerves, arteries, and veins (Layer 4)
    const dangerOverlaySet = nvOverlay
      ? matchDangerIdsToOverlayIds(dangerNeurovascularIds, nvOverlay.meta.structures)
      : new Set<string>();
    for (const did of dangerSet) dangerOverlaySet.add(did);

    for (const nvRec of state.neurovascular.values()) {
      const id = nvRec.structure.id;
      const kind = nvRec.structure.kind;
      const tissueOn = kind === 'nerve' ? visibleTissues.nerve : visibleTissues.vessel;
      const isPeeled = peeledSet.has(id);
      const isDanger = dangerOverlaySet.has(id);
      const isSelected = selectedId === id;
      const isHovered = hoveredId === id;

      nvRec.mesh.visible = !fluoroscopyMode && (isolatedId === id || (tissueOn && !isPeeled));
      if (!nvRec.mesh.visible) continue;

      const mat = nvRec.material;
      let opacity = 1.0;
      if (isolatedId && isolatedId !== id) {
        opacity = 0.1;
      } else if (isBiomechMuscleSelected) {
        opacity = 0.18;
      } else if (hasFractureFocus && !isDanger && !isSelected) {
        opacity = 0.5;
      } else if (displayMode === 'ghost' && !isSelected && !isDanger) {
        opacity = 0.18;
      }

      mat.transparent = opacity < 0.99;
      mat.opacity = opacity;
      mat.depthWrite = !mat.transparent;

      if (isSelected) {
        mat.color.set('#38bdf8');
        mat.emissive.set('#0284c7');
        mat.emissiveIntensity = 0.65;
      } else if (isDanger) {
        if (kind === 'nerve') {
          mat.color.set('#facc15');
          mat.emissive.set('#d97706');
          mat.emissiveIntensity = 0.68;
        } else if (kind === 'vein') {
          mat.color.set('#60a5fa');
          mat.emissive.set('#1d4ed8');
          mat.emissiveIntensity = 0.62;
        } else {
          mat.color.set('#f87171');
          mat.emissive.set('#dc2626');
          mat.emissiveIntensity = 0.65;
        }
      } else if (isHovered) {
        mat.color.copy(nvRec.baseColor);
        mat.emissive.set('#f59e0b');
        mat.emissiveIntensity = 0.45;
      } else {
        mat.color.copy(nvRec.baseColor);
        mat.emissive.copy(nvRec.baseEmissive);
        mat.emissiveIntensity = 0.18;
      }
      mat.needsUpdate = true;
    }

    state.requestRender();
  }, [
    pack,
    nvOverlay,
    visibleTissues,
    peeledIds,
    ghostedIds,
    retracted,
    highlightedIds,
    dangerNeurovascularIds,
    selectedId,
    hoveredId,
    isolatedId,
    biomechanicsFocusMode,
    approachActive,
    approachStageIndex,
    activeFracture,
    ghostSoftTissueForFracture,
    displayMode,
    fluoroscopyMode,
    translucentCanalBone,
    placedImplants,
  ]);

  // 6b) Build Surface-Draped 3D Surgical Incision Marking Line into Layer 8 (`labels`)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    state.sceneGraph.clearLayer('labels', true);

    if (!pack || !incisionSpec || state.structures.size === 0) {
      state.requestRender();
      return;
    }

    const jcThree = blenderToThreePoint(pack.meta.jointCenter);
    const samples = sampleIncisionCurve(incisionSpec, jcThree, 29);
    const outwardVec = new THREE.Vector3(
      samples[0].outwardDir[0],
      samples[0].outwardDir[1],
      samples[0].outwardDir[2],
    ).normalize();

    const allMeshes: THREE.Mesh[] = [];
    const savedVis: boolean[] = [];
    state.sceneGraph.anatomySpaceRoot.updateWorldMatrix(true, true);
    for (const rec of state.structures.values()) {
      allMeshes.push(rec.mesh);
      savedVis.push(rec.mesh.visible);
      rec.mesh.visible = true;
    }

    const raycaster = new THREE.Raycaster();
    const rayDir = outwardVec.clone().negate();
    const rayOrigin = new THREE.Vector3();
    const hitDistances: (number | null)[] = [];
    const projected: THREE.Vector3[] = [];
    const probeDist = 0.48;
    const isSmallJoint = incisionSpec.lengthMeters < 0.095;
    const surfaceLift = isSmallJoint ? 0.0048 : 0.008;

    for (const s of samples) {
      const basePt = new THREE.Vector3(s.point[0], s.point[1], s.point[2]);
      rayOrigin.copy(basePt).addScaledVector(outwardVec, probeDist);
      raycaster.set(rayOrigin, rayDir);
      const hits = raycaster.intersectObjects(allMeshes, false);
      if (hits.length > 0) {
        const hitPt = hits[0].point.clone();
        const projDist = hitPt.clone().sub(basePt).dot(outwardVec);
        hitDistances.push(projDist);
        projected.push(hitPt.addScaledVector(outwardVec, surfaceLift));
      } else {
        hitDistances.push(null);
        projected.push(basePt);
      }
    }

    for (let i = 0; i < allMeshes.length; i++) {
      allMeshes[i].visible = savedVis[i];
    }

    const validVals = hitDistances.filter((d): d is number => d !== null);
    const fallbackDepth =
      validVals.length > 0
        ? validVals.reduce((a, b) => a + b, 0) / validVals.length
        : isSmallJoint
          ? 0.035
          : 0.075;

    for (let i = 0; i < projected.length; i++) {
      if (hitDistances[i] !== null) continue;
      let leftVal: number | null = null;
      for (let l = i - 1; l >= 0; l--) {
        if (hitDistances[l] !== null) {
          leftVal = hitDistances[l];
          break;
        }
      }
      let rightVal: number | null = null;
      for (let r = i + 1; r < hitDistances.length; r++) {
        if (hitDistances[r] !== null) {
          rightVal = hitDistances[r];
          break;
        }
      }
      const depth =
        leftVal !== null && rightVal !== null
          ? (leftVal + rightVal) * 0.5
          : (leftVal ?? rightVal ?? fallbackDepth);
      const basePt = new THREE.Vector3(
        samples[i].point[0],
        samples[i].point[1],
        samples[i].point[2],
      );
      projected[i] = basePt.addScaledVector(outwardVec, depth + surfaceLift);
    }

    for (let pass = 0; pass < 2; pass++) {
      const copy = projected.map((p) => p.clone());
      for (let i = 1; i < projected.length - 1; i++) {
        projected[i]
          .copy(copy[i - 1])
          .multiplyScalar(0.22)
          .addScaledVector(copy[i], 0.56)
          .addScaledVector(copy[i + 1], 0.22);
      }
    }

    const incisionGroup = new THREE.Group();
    incisionGroup.name = `incision-${incisionSpec.approachId}`;

    const curve = new THREE.CatmullRomCurve3(projected);
    const isSurfaceStage = approachStageIndex === 0;
    const opacity = isSurfaceStage ? 0.98 : 0.46;
    const dashRadius = isSmallJoint ? 0.0017 : 0.0026;
    const tickRadius = isSmallJoint ? 0.0011 : 0.0016;
    const tickHalfLen = isSmallJoint ? 0.0048 : 0.0075;

    const dashMat = new THREE.MeshStandardMaterial({
      color: '#c026d3',
      emissive: '#a21caf',
      emissiveIntensity: isSurfaceStage ? 0.58 : 0.42,
      roughness: 0.32,
      metalness: 0.04,
      transparent: !isSurfaceStage,
      opacity,
      depthWrite: isSurfaceStage,
      clippingPlanes: state.clipPlanes,
    });

    const tickMat = new THREE.MeshStandardMaterial({
      color: '#fae8ff',
      emissive: '#d946ef',
      emissiveIntensity: isSurfaceStage ? 0.52 : 0.36,
      roughness: 0.35,
      metalness: 0.04,
      transparent: !isSurfaceStage,
      opacity,
      depthWrite: isSurfaceStage,
      clippingPlanes: state.clipPlanes,
    });

    const dashCount = 11;
    for (let d = 0; d < dashCount; d++) {
      const u0 = d / dashCount;
      const u1 = Math.min(1, (d + 0.68) / dashCount);
      const segPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 4; k++) {
        segPts.push(curve.getPoint(u0 + ((u1 - u0) * k) / 4));
      }
      const segCurve = new THREE.CatmullRomCurve3(segPts);
      const geo = new THREE.TubeGeometry(segCurve, 6, dashRadius, 7, false);
      const mesh = new THREE.Mesh(geo, dashMat);
      mesh.renderOrder = 10;
      incisionGroup.add(mesh);
    }

    const tickFractions = [0.2, 0.4, 0.6, 0.8];
    for (const tf of tickFractions) {
      const p = curve.getPoint(tf);
      const tangent = curve.getTangent(tf).normalize();
      const perp = new THREE.Vector3().crossVectors(tangent, outwardVec).normalize();
      if (perp.lengthSq() < 1e-4) continue;
      const tickCurve = new THREE.LineCurve3(
        p.clone().addScaledVector(perp, -tickHalfLen),
        p.clone().addScaledVector(perp, tickHalfLen),
      );
      const geo = new THREE.TubeGeometry(tickCurve, 2, tickRadius, 6, false);
      const mesh = new THREE.Mesh(geo, tickMat);
      mesh.renderOrder = 10;
      incisionGroup.add(mesh);
    }

    const endGeo = new THREE.SphereGeometry(dashRadius * 1.75, 10, 10);
    for (const endPt of [projected[0], projected[projected.length - 1]]) {
      const pin = new THREE.Mesh(endGeo, tickMat);
      pin.position.copy(endPt);
      pin.renderOrder = 11;
      incisionGroup.add(pin);
    }

    state.sceneGraph.registerNode({
      id: `incision:${incisionSpec.approachId}`,
      layer: 'labels',
      object: incisionGroup,
      parentId: null,
      pickable: false,
    });

    state.requestRender();
  }, [pack, incisionSpec, approachStageIndex]);

  // 7) Update 3D Anatomical Cross-Section Clipping Planes (Axial / Coronal / Sagittal)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;

    const bounds = state.packBounds;
    const [axialPlane, coronalPlane, sagittalPlane] = state.clipPlanes;

    const applyAxis = (
      plane: THREE.Plane,
      axis: 'x' | 'y' | 'z',
      cfg: { enabled: boolean; position: number; invert: boolean },
    ) => {
      if (!cfg.enabled) {
        plane.normal.set(axis === 'x' ? -1 : 0, axis === 'y' ? -1 : 0, axis === 'z' ? -1 : 0);
        plane.constant = 1e6;
        return;
      }
      const minV = bounds.min[axis];
      const maxV = bounds.max[axis];
      const t = (cfg.position + 1) * 0.5;
      const worldCoord = minV + (maxV - minV) * t;
      const sign = cfg.invert ? 1 : -1;
      plane.normal.set(
        axis === 'x' ? sign : 0,
        axis === 'y' ? sign : 0,
        axis === 'z' ? sign : 0,
      );
      plane.constant = -sign * worldCoord;
    };

    applyAxis(axialPlane, 'y', clipping.axial);
    applyAxis(coronalPlane, 'z', clipping.coronal);
    applyAxis(sagittalPlane, 'x', clipping.sagittal);
    state.requestRender();
  }, [clipping, pack]);

  // 8) Execute Camera Framing Requests (Regional Focus, Operative Approach, or Clinical Radiographic AP/Lat/Obl)
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state || !cameraRequest) return;
    state.flyToCamera(cameraRequest.position, cameraRequest.target);
  }, [cameraRequest]);

  // 8b) Keep the 3D specimen freely centered in the viewport without locking it to one side
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;
    state.applyCameraFraming(0);
  }, [activeFracture, selectedId]);

  // 8c) Switch primary mouse/touch drag between Free Orbit and Free Move/Pan in 3D space
  useEffect(() => {
    const state = sceneStateRef.current;
    if (!state) return;
    const isPan = cursorMode === 'pan';
    state.controls.mouseButtons = {
      LEFT: isPan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    state.controls.touches = {
      ONE: isPan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    state.renderer.domElement.style.cursor = isPan ? 'grab' : '';
  }, [cursorMode]);

  const packCenterSummary = pack
    ? blenderToThreePoint(pack.meta.jointCenter)
        .map((n) => n.toFixed(2))
        .join(',')
    : '';

  const totalFragmentCount = activeFracture
    ? activeFracture.bonePlans.reduce((sum, bp) => sum + bp.fragments.length, 0)
    : 0;

  return (
    <div
      ref={containerRef}
      data-testid="dissection-canvas"
      data-pack={pack?.packKey ?? 'loading'}
      data-angle={angleDeg}
      data-structures={pack?.meta.structures.length ?? 0}
      data-nv-meshes={nvOverlay?.meta.structures.length ?? 0}
      data-nv-synced={pack && nvOverlay ? 'true' : 'false'}
      data-vessel-loops={vesselRetractions?.length ?? 0}
      data-incision={incisionSpec ? incisionSpec.approachId : 'none'}
      data-fracture={activeFracture ? activeFracture.id : 'none'}
      data-fragments={totalFragmentCount}
      data-implants={placedImplants?.length ?? 0}
      data-gizmo-mode={implantGizmoMode}
      data-fit-status={safetySummary?.biomechanics.stabilityGrade ?? 'none'}
      data-instruments={activeInstruments?.length ?? 0}
      data-hole-tool={activeHoleInstrument?.tool ?? 'none'}
      data-im-stage={imNailingOverlay?.session.stage ?? 'none'}
      data-fluoroscopy={fluoroscopyMode ? 'on' : 'off'}
      data-layers="8"
      data-center={packCenterSummary}
      className="w-full h-full relative select-none overflow-hidden"
    />
  );
}
