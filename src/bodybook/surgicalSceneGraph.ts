/**
 * Modular 8-Layer Surgical Scene Graph Architecture (Phase 2).
 *
 * Separates anatomical and surgical objects into explicit, independently controlled layers:
 *   1. skeletal          — Intact Z-Anatomy bones & articular cartilage
 *   2. muscles           — Deformable OpenSim muscles & tendons
 *   3. ligaments         — Joint capsules, menisci, labra & ligaments
 *   4. neurovascular     — Authentic Z-Anatomy nerves, arteries & veins
 *   5. fractureFragments — Split 3D bone fragments, cancellous caps, fracture lines & reduced ghost
 *   6. implants          — Reserved Phase 4: CAD locking plates, IM nails, screws, K-wires, prostheses
 *   7. instruments       — Reserved Phase 5: retractors, drill guides, reduction clamps
 *   8. labels            — Surface-draped surgical incisions & 3D annotation anchors
 */

import * as THREE from 'three';

export type SurgicalSceneLayerId =
  | 'skeletal'
  | 'muscles'
  | 'ligaments'
  | 'neurovascular'
  | 'fractureFragments'
  | 'implants'
  | 'instruments'
  | 'labels';

export const SURGICAL_SCENE_LAYERS: readonly SurgicalSceneLayerId[] = [
  'skeletal',
  'muscles',
  'ligaments',
  'neurovascular',
  'fractureFragments',
  'implants',
  'instruments',
  'labels',
];

export interface SurgicalSceneNode {
  readonly id: string;
  readonly layer: SurgicalSceneLayerId;
  readonly parentId: string | null;
  readonly object: THREE.Object3D;
  visible: boolean;
  pickable: boolean;
  readonly metadata: Record<string, unknown>;
}

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

/**
 * Strongly typed manager for the 8-layer Surgical Scene Graph.
 * Anatomical layers (1–7) live under `anatomySpaceRoot` (Blender Z-up rotated `-PI/2` into Three.js Y-up),
 * while `labels` (layer 8) lives directly in Three.js Y-up world space.
 */
export class SurgicalSceneGraphManager {
  readonly sceneRoot: THREE.Group;
  readonly anatomySpaceRoot: THREE.Group;
  readonly layers: Record<SurgicalSceneLayerId, THREE.Group>;
  private readonly nodes = new Map<string, SurgicalSceneNode>();

  constructor(scene?: THREE.Scene) {
    this.sceneRoot = new THREE.Group();
    this.sceneRoot.name = 'ortho-surgical-scene-root';

    this.anatomySpaceRoot = new THREE.Group();
    this.anatomySpaceRoot.name = 'anatomy-blender-zup-root';
    this.anatomySpaceRoot.rotation.x = -Math.PI / 2;
    this.sceneRoot.add(this.anatomySpaceRoot);

    const makeLayer = (name: SurgicalSceneLayerId, inAnatomySpace: boolean): THREE.Group => {
      const group = new THREE.Group();
      group.name = `layer-${name}`;
      if (inAnatomySpace) {
        this.anatomySpaceRoot.add(group);
      } else {
        this.sceneRoot.add(group);
      }
      return group;
    };

    this.layers = {
      skeletal: makeLayer('skeletal', true),
      muscles: makeLayer('muscles', true),
      ligaments: makeLayer('ligaments', true),
      neurovascular: makeLayer('neurovascular', true),
      fractureFragments: makeLayer('fractureFragments', true),
      implants: makeLayer('implants', true),
      instruments: makeLayer('instruments', true),
      labels: makeLayer('labels', false),
    };

    if (scene) {
      scene.add(this.sceneRoot);
    }
  }

  registerNode(params: {
    id: string;
    layer: SurgicalSceneLayerId;
    object: THREE.Object3D;
    parentId?: string | null;
    pickable?: boolean;
    visible?: boolean;
    metadata?: Record<string, unknown>;
    attachToParent?: boolean;
  }): SurgicalSceneNode {
    const {
      id,
      layer,
      object,
      parentId = null,
      pickable = true,
      visible = true,
      metadata = {},
      attachToParent = true,
    } = params;

    if (this.nodes.has(id)) {
      this.unregisterNode(id, false);
    }

    object.userData = {
      ...object.userData,
      sceneNodeId: id,
      sceneLayer: layer,
    };
    object.visible = visible;

    if (attachToParent) {
      const parentObj = parentId ? this.nodes.get(parentId)?.object : undefined;
      if (parentObj) {
        parentObj.add(object);
      } else {
        this.layers[layer].add(object);
      }
    }

    const node: SurgicalSceneNode = {
      id,
      layer,
      parentId,
      object,
      visible,
      pickable,
      metadata,
    };
    this.nodes.set(id, node);
    return node;
  }

  unregisterNode(id: string, dispose = false): void {
    const node = this.nodes.get(id);
    if (!node) return;
    if (node.object.parent) {
      node.object.parent.remove(node.object);
    }
    if (dispose) {
      disposeObjectTree(node.object);
    }
    this.nodes.delete(id);
  }

  getNode(id: string): SurgicalSceneNode | undefined {
    return this.nodes.get(id);
  }

  getNodesByLayer(layer: SurgicalSceneLayerId): SurgicalSceneNode[] {
    const list: SurgicalSceneNode[] = [];
    for (const node of this.nodes.values()) {
      if (node.layer === layer) list.push(node);
    }
    return list;
  }

  setLayerVisible(layer: SurgicalSceneLayerId, visible: boolean): void {
    this.layers[layer].visible = visible;
  }

  setNodeVisible(id: string, visible: boolean): void {
    const node = this.nodes.get(id);
    if (!node) return;
    node.visible = visible;
    node.object.visible = visible;
  }

  /**
   * Returns all currently visible, pickable Object3D roots ordered by the supplied layer priority
   * so raycasting stays fast and respects surgical focus (e.g., fragments first in Fracture Lab).
   */
  getPickableObjects(priorityLayers?: readonly SurgicalSceneLayerId[]): THREE.Object3D[] {
    const order = priorityLayers ?? SURGICAL_SCENE_LAYERS;
    const result: THREE.Object3D[] = [];
    for (const layer of order) {
      if (!this.layers[layer].visible) continue;
      for (const node of this.nodes.values()) {
        if (node.layer === layer && node.pickable && node.object.visible) {
          result.push(node.object);
        }
      }
    }
    return result;
  }

  clearLayer(layer: SurgicalSceneLayerId, dispose = true): void {
    for (const [id, node] of Array.from(this.nodes.entries())) {
      if (node.layer === layer) {
        this.nodes.delete(id);
      }
    }
    if (dispose) {
      disposeObjectTree(this.layers[layer]);
    }
    this.layers[layer].clear();
  }

  getLayerCounts(): Record<SurgicalSceneLayerId, number> {
    const counts: Record<SurgicalSceneLayerId, number> = {
      skeletal: 0,
      muscles: 0,
      ligaments: 0,
      neurovascular: 0,
      fractureFragments: 0,
      implants: 0,
      instruments: 0,
      labels: 0,
    };
    for (const node of this.nodes.values()) {
      counts[node.layer] += 1;
    }
    return counts;
  }

  disposeAll(): void {
    for (const layer of SURGICAL_SCENE_LAYERS) {
      this.clearLayer(layer, true);
    }
    this.nodes.clear();
  }
}
