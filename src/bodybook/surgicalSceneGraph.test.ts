import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  SURGICAL_SCENE_LAYERS,
  SurgicalSceneGraphManager,
} from './surgicalSceneGraph';

test('SurgicalSceneGraphManager initializes all 8 modular layers with proper coordinate space', () => {
  const scene = new THREE.Scene();
  const mgr = new SurgicalSceneGraphManager(scene);

  assert.equal(SURGICAL_SCENE_LAYERS.length, 8);
  assert.ok(Math.abs(mgr.anatomySpaceRoot.rotation.x + Math.PI / 2) < 1e-6);

  // Anatomical & surgical layers 1-7 live under anatomySpaceRoot; labels (8) lives in Y-up sceneRoot
  for (const layer of SURGICAL_SCENE_LAYERS) {
    const group = mgr.layers[layer];
    assert.ok(group instanceof THREE.Group);
    if (layer === 'labels') {
      assert.equal(group.parent, mgr.sceneRoot);
    } else {
      assert.equal(group.parent, mgr.anatomySpaceRoot);
    }
  }
});

test('SurgicalSceneGraphManager registers nodes, respects parent-child hierarchy, visibility, and raycast priority', () => {
  const mgr = new SurgicalSceneGraphManager();

  const boneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
  const fragGroup = new THREE.Group();
  const fragMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05));
  const plateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.01));

  mgr.registerNode({ id: 'bone:Tibia', layer: 'skeletal', object: boneMesh, pickable: true });
  mgr.registerNode({ id: 'frag-root', layer: 'fractureFragments', object: fragGroup, pickable: false });
  mgr.registerNode({
    id: 'frag:pil-medial',
    layer: 'fractureFragments',
    parentId: 'frag-root',
    object: fragMesh,
    pickable: true,
  });
  mgr.registerNode({ id: 'implant:distal-tibia-plate', layer: 'implants', object: plateMesh, pickable: true });

  assert.equal(fragMesh.parent, fragGroup);
  assert.equal(mgr.getLayerCounts().skeletal, 1);
  assert.equal(mgr.getLayerCounts().fractureFragments, 2);
  assert.equal(mgr.getLayerCounts().implants, 1);

  // Priority order returns fractureFragments before skeletal
  const ordered = mgr.getPickableObjects(['fractureFragments', 'skeletal', 'implants']);
  assert.deepEqual(ordered, [fragMesh, boneMesh, plateMesh]);

  // Hiding a layer removes its objects from pickable results
  mgr.setLayerVisible('fractureFragments', false);
  const afterHide = mgr.getPickableObjects(['fractureFragments', 'skeletal']);
  assert.deepEqual(afterHide, [boneMesh]);

  // Clearing a layer removes its nodes cleanly
  mgr.clearLayer('fractureFragments', true);
  assert.equal(mgr.getLayerCounts().fractureFragments, 0);
  assert.equal(mgr.getNode('frag:pil-medial'), undefined);

  mgr.disposeAll();
  assert.equal(mgr.getLayerCounts().skeletal, 0);
});
