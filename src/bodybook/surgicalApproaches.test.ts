import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SURGICAL_APPROACH_PLANS } from './surgicalApproaches';
import { getNeurovascularForPack } from './neurovascularAtlas';
import { OPERATIVE_TEXTBOOK_BY_APPROACH, searchOperativeCatalog } from './operativeTextbook';
import type { BodyBookPackJson } from './types';

const PACKS_DIR = path.resolve(process.cwd(), 'public/bodybook10/packs');

function loadPackMeta(packKey: string): BodyBookPackJson {
  const filePath = path.join(PACKS_DIR, `${packKey}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as BodyBookPackJson;
}

test('all surgical approaches reference exact real BodyBook10 structure IDs', () => {
  const metaCache = new Map<string, Set<string>>();
  const missing: string[] = [];

  for (const plan of SURGICAL_APPROACH_PLANS) {
    let idSet = metaCache.get(plan.packKey);
    if (!idSet) {
      const meta = loadPackMeta(plan.packKey);
      idSet = new Set(meta.structures.map((s) => s.id));
      metaCache.set(plan.packKey, idSet);
    }

    for (const stage of plan.stages) {
      const refs = [
        ...stage.peeledIds,
        ...stage.ghostedIds,
        ...stage.highlightIds,
        ...stage.retracted.map((r) => r.id),
      ];
      for (const refId of refs) {
        if (!idSet.has(refId)) {
          missing.push(`${plan.approachId} (stage ${stage.stageNumber}, pack=${plan.packKey}): "${refId}"`);
        }
      }
    }
  }

  assert.deepEqual(missing, [], `Unmatched BodyBook10 structure IDs:\n${missing.join('\n')}`);
});

test('all surgical approach danger zones reference valid NeurovascularAtlas pathways', () => {
  const missingNv: string[] = [];

  for (const plan of SURGICAL_APPROACH_PLANS) {
    const nvSet = new Set(getNeurovascularForPack(plan.packKey).map((n) => n.id));
    for (const stage of plan.stages) {
      for (const nvId of stage.dangerNeurovascularIds) {
        if (!nvSet.has(nvId)) {
          missingNv.push(`${plan.approachId} (stage ${stage.stageNumber}, pack=${plan.packKey}): "${nvId}"`);
        }
      }
    }
  }

  assert.deepEqual(missingNv, [], `Unmatched neurovascular danger IDs:\n${missingNv.join('\n')}`);
});

test('all 45 surgical approaches have complete operative textbook & implant placement protocols', () => {
  assert.ok(
    SURGICAL_APPROACH_PLANS.length >= 45,
    `Expected >= 45 surgical approaches, found ${SURGICAL_APPROACH_PLANS.length}`,
  );

  const missingRefs: string[] = [];
  const incompleteProcs: string[] = [];

  for (const plan of SURGICAL_APPROACH_PLANS) {
    const ref = OPERATIVE_TEXTBOOK_BY_APPROACH[plan.approachId];
    if (!ref) {
      missingRefs.push(plan.approachId);
      continue;
    }
    if (ref.indications.length === 0 || ref.dangersAndSafeZones.length === 0 || ref.procedures.length === 0) {
      incompleteProcs.push(`${plan.approachId}: missing indications/dangers/procedures`);
    }
    for (const proc of ref.procedures) {
      if (proc.implantPlacementSteps.length < 4 || proc.implantInventory.length === 0 || proc.radiographicTargets.length === 0) {
        incompleteProcs.push(`${plan.approachId} -> ${proc.procedureId}: incomplete steps/inventory/targets`);
      }
    }
  }

  assert.deepEqual(missingRefs, [], `Approaches missing operative textbook chapter:\n${missingRefs.join('\n')}`);
  assert.deepEqual(incompleteProcs, [], `Incomplete operative procedures:\n${incompleteProcs.join('\n')}`);

  // Verify operative catalog search finds approaches, procedures, and implants
  assert.ok(searchOperativeCatalog('PHILOS').length > 0, 'Expected PHILOS procedure hit');
  assert.ok(searchOperativeCatalog('ACDF').length > 0, 'Expected ACDF procedure hit');
  assert.ok(searchOperativeCatalog('Sinus Tarsi').length > 0, 'Expected Sinus Tarsi hit');
  assert.ok(searchOperativeCatalog('Swashbuckler').length > 0, 'Expected Swashbuckler hit');
});
