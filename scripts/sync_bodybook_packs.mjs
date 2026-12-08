#!/usr/bin/env node
/**
 * Syncs official snorelion/BodyBook10-data regional packs (Z-Anatomy CC BY-SA 4.0)
 * into public/bodybook10/ for local desktop or offline web usage.
 *
 * Usage:
 *   npm run sync:packs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO_URL = 'https://github.com/snorelion/BodyBook10-data.git';
const TARGET_DIR = path.resolve(process.cwd(), 'public/bodybook10');
const TMP_DIR = path.join(os.tmpdir(), `bodybook10-sync-${Date.now()}`);

console.log(`[OrthoAtlas] Cloning ${REPO_URL} (shallow)...`);
execFileSync('git', ['clone', '--depth', '1', REPO_URL, TMP_DIR], { stdio: 'inherit' });

fs.mkdirSync(path.join(TARGET_DIR, 'packs'), { recursive: true });

for (const file of fs.readdirSync(path.join(TMP_DIR, 'packs'))) {
  if (file === 'body.bin') {
    const buf = fs.readFileSync(path.join(TMP_DIR, 'packs', file));
    const mid = Math.ceil(buf.length / 2);
    fs.writeFileSync(path.join(TARGET_DIR, 'packs', 'body.part0.bin'), buf.subarray(0, mid));
    fs.writeFileSync(path.join(TARGET_DIR, 'packs', 'body.part1.bin'), buf.subarray(mid));
  } else if (file.endsWith('.json') || file.endsWith('.bin')) {
    fs.copyFileSync(
      path.join(TMP_DIR, 'packs', file),
      path.join(TARGET_DIR, 'packs', file),
    );
  }
}

for (const doc of ['LICENSE', 'README.md']) {
  const src = path.join(TMP_DIR, doc);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(TARGET_DIR, doc));
  }
}

fs.rmSync(TMP_DIR, { recursive: true, force: true });
console.log(`[OrthoAtlas] Synced BodyBook10 regional packs into ${TARGET_DIR}`);
