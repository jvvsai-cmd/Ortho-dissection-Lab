import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lookupMuscleAnatomy } from './muscleAnatomyLookup';

describe('BodyBook10 Muscle Origin & Insertion Atlas', () => {
  it('resolves non-empty origin and insertion for 100% of muscles across all regional BodyBook10 packs', () => {
    const packsDir = path.resolve(process.cwd(), 'public/bodybook10/packs');
    const packFiles = fs
      .readdirSync(packsDir)
      .filter((f) => f.endsWith('.json') && f !== 'body.json');

    assert.ok(packFiles.length >= 9, `Expected >= 9 regional packs, found ${packFiles.length}`);

    const missing: string[] = [];
    const checked = new Set<string>();

    for (const file of packFiles) {
      const json = JSON.parse(fs.readFileSync(path.join(packsDir, file), 'utf8'));
      const structures = (json.structures ?? []) as { id: string; group: string }[];
      for (const s of structures) {
        if (s.group !== 'muscle' || checked.has(s.id)) continue;
        checked.add(s.id);
        const info = lookupMuscleAnatomy(s.id);
        if (!info || !info.origin.trim() || !info.insertion.trim()) {
          missing.push(`${s.id} (${file})`);
        }
      }
    }

    assert.ok(checked.size >= 150, `Expected >= 150 unique regional muscles, checked ${checked.size}`);
    assert.deepEqual(missing, [], `Missing muscle origin/insertion entries: ${missing.join(', ')}`);
  });

  it('returns accurate clinical attachments and concise shorthand (GT, LT, ASIS, PSIS)', () => {
    const glutMed = lookupMuscleAnatomy('Gluteus medius muscle');
    assert.ok(glutMed);
    assert.match(glutMed.origin, /ilium/i);
    assert.match(glutMed.shortInsertion, /\bGT\b/);

    const sartorius = lookupMuscleAnatomy('Sartorius muscle');
    assert.ok(sartorius);
    assert.equal(sartorius.shortOrigin, 'ASIS');

    const iliacus = lookupMuscleAnatomy('Iliacus muscle');
    assert.ok(iliacus);
    assert.match(iliacus.shortInsertion, /\bLT\b/);

    const multifidus = lookupMuscleAnatomy('Multifidus lumborum muscle');
    assert.ok(multifidus);
    assert.match(multifidus.shortOrigin, /\bPSIS\b/);
  });
});
