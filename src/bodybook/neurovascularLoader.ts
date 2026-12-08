/**
 * Native Three.js loader & surgical danger-zone matcher for Z-Anatomy
 * neurovascular overlays extracted directly from https://github.com/LluisV/Z-Anatomy
 * (CardioVascular41.fbx + NervousSystem100.fbx, aligned in BodyBook10 Blender Z-up meters).
 */

import * as THREE from 'three';
import { getNeurovascularForPack } from './neurovascularAtlas';
import type {
  BodyBookPackKey,
  LoadedZAnatomyNvOverlay,
  NeurovascularPathway,
  ZAnatomyNvOverlayKey,
  ZAnatomyNvPackJson,
  ZAnatomyNvStructureJson,
} from './types';

export function packKeyToNvOverlayKey(packKey: BodyBookPackKey): ZAnatomyNvOverlayKey {
  switch (packKey) {
    case 'hand':
    case 'hand_wrist':
    case 'hand_thumb':
      return 'hand';
    case 'neck':
    case 'neck_rot':
    case 'neck_bend':
      return 'neck';
    case 'hip':
    case 'shoulder':
    case 'elbow':
    case 'forearm':
    case 'knee':
    case 'ankle':
    case 'spine':
    case 'body':
      return packKey;
  }
}

/**
 * Builds a Three.js BufferGeometry from a Z-Anatomy neurovascular overlay entry.
 */
export function buildZAnatomyNvGeometry(
  bin: ArrayBuffer,
  structure: ZAnatomyNvStructureJson,
): THREE.BufferGeometry {
  const [posOff, posLen] = structure.positions;
  const [idxOff, idxLen] = structure.indices;

  const posCopy = new Float32Array(posLen / 4);
  posCopy.set(new Float32Array(bin, posOff, posLen / 4));

  const idxCopy = new Uint32Array(idxLen / 4);
  idxCopy.set(new Uint32Array(bin, idxOff, idxLen / 4));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(posCopy, 3));
  geometry.setIndex(new THREE.BufferAttribute(idxCopy, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Exact anatomical name matchers linking canonical surgical-approach danger IDs
 * (`nv-*`) to real Z-Anatomy mesh names inside the loaded overlay pack.
 */
const DANGER_ID_MATCHERS: Record<string, RegExp> = {
  'nv-sciatic-nerve': /^sciatic nerve\b/i,
  'nv-superior-gluteal-nerve': /^superior gluteal nerve\b/i,
  'nv-mfca': /^medial circumflex femoral artery\b/i,
  'nv-femoral-bundle': /^femoral (artery|vein|nerve)\b/i,
  'nv-lfcn': /^lateral femoral cutaneous nerve\b/i,
  'nv-radial-artery': /^radial artery\b/i,
  'nv-superficial-radial-nerve': /^superficial branch of radial nerve\b/i,
  'nv-pin': /^(posterior interosseous nerve|deep branch of radial nerve)\b/i,
  'nv-elbow-pin': /^(posterior interosseous nerve|deep branch of radial nerve)\b/i,
  'nv-median-nerve': /^median nerve\b/i,
  'nv-ulnar-nerve': /^ulnar nerve\b/i,
  'nv-brachial-artery': /^brachial artery\b/i,
  'nv-axillary-nerve': /^axillary nerve\b/i,
  'nv-cephalic-vein': /^cephalic vein\b/i,
  'nv-musculocutaneous': /^musculocutaneous nerve\b/i,
  'nv-common-peroneal': /^common fibular nerve\b/i,
  'nv-popliteal-artery': /^(popliteal artery|popliteal vein|tibial nerve)\b/i,
  'nv-infrapatellar-saphenous': /^infrapatellar branch of saphenous nerve\b/i,
  'nv-sural-nerve': /^sural nerve\b/i,
  'nv-superficial-peroneal': /^superficial fibular nerve\b/i,
  'nv-tibial-tarsal': /^(posterior tibial artery|posterior tibial veins?|tibial nerve)\b/i,
  'nv-dorsalis-pedis': /^(dorsalis pedis artery|deep fibular nerve)\b/i,
  'nv-thecal-sac': /^(cauda equina|spinal cord)\b/i,
  'nv-dorsal-rami': /^(posterior root of spinal nerve|anterior root of spinal nerve|cauda equina|spinal cord)\b/i,
  'nv-carpal-median': /^(median nerve|palmar branch of median nerve)\b/i,
  'nv-palmar-arch': /^(superficial palmar arch|deep palmar arch)\b/i,
  'nv-wrist-radial-artery': /^radial artery\b/i,
  'nv-wrist-median': /^median nerve\b/i,
  'nv-carotid-sheath': /^(right common carotid artery|left common carotid artery|internal carotid artery|internal jugular vein)\b/i,
  'nv-vertebral-artery': /^vertebral artery\b/i,
  'nv-rln': /^vagus nerve\b/i,
};

export function matchDangerIdsToOverlayIds(
  dangerIds: readonly string[],
  structures: readonly ZAnatomyNvStructureJson[],
): Set<string> {
  const matched = new Set<string>();
  if (dangerIds.length === 0 || structures.length === 0) return matched;

  for (const did of dangerIds) {
    const rx = DANGER_ID_MATCHERS[did];
    if (!rx) continue;
    for (const s of structures) {
      if (rx.test(s.name)) {
        matched.add(s.id);
      }
    }
  }
  return matched;
}

export function findPrimaryOverlayIdForDangerId(
  dangerId: string,
  structures: readonly ZAnatomyNvStructureJson[],
): string | null {
  const rx = DANGER_ID_MATCHERS[dangerId];
  if (!rx) return null;
  for (const s of structures) {
    if (rx.test(s.name)) return s.id;
  }
  return null;
}

/**
 * Looks up clinical orthopaedic pearl & clearance note for a selected Z-Anatomy nerve/vessel
 * by matching it against the pack's clinical neurovascular reference entries.
 */
export function lookupNvClinicalNote(
  packKey: BodyBookPackKey,
  structure: ZAnatomyNvStructureJson,
): NeurovascularPathway | null {
  const clinicalList = getNeurovascularForPack(packKey);
  for (const nv of clinicalList) {
    const rx = DANGER_ID_MATCHERS[nv.id];
    if (rx && rx.test(structure.name)) {
      return nv;
    }
  }
  return null;
}

const overlayCache = new Map<ZAnatomyNvOverlayKey, LoadedZAnatomyNvOverlay>();

export function clearZAnatomyNvCache(): void {
  overlayCache.clear();
}

export async function loadZAnatomyNeurovascularOverlay(
  packKey: BodyBookPackKey,
): Promise<LoadedZAnatomyNvOverlay> {
  const overlayKey = packKeyToNvOverlayKey(packKey);
  const cached = overlayCache.get(overlayKey);
  if (cached) return cached;

  const [metaRes, binRes] = await Promise.all([
    fetch(`/zanatomy-nv/${overlayKey}.json`),
    fetch(`/zanatomy-nv/${overlayKey}.bin`),
  ]);

  if (!metaRes.ok || !binRes.ok) {
    throw new Error(
      `Failed to load Z-Anatomy neurovascular overlay "${overlayKey}" (json: ${metaRes.status}, bin: ${binRes.status}).`,
    );
  }

  const meta = (await metaRes.json()) as ZAnatomyNvPackJson;
  const bin = await binRes.arrayBuffer();

  const loaded: LoadedZAnatomyNvOverlay = {
    overlayKey,
    sourceLabel: `Z-Anatomy Neurovascular (${overlayKey})`,
    meta,
    bin,
  };
  overlayCache.set(overlayKey, loaded);
  return loaded;
}
