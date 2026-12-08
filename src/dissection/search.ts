import { DISSECTION_REGION_ORDER, DISSECTION_REGIONS } from './anatomyData';
import type { DissectionRegionId, DissectionSearchResult } from './types';

/**
 * Pure cross-region search across all 6 Orthopaedic Dissection Lab categories:
 * Regional structures, Bone landmarks, Soft tissue (O/I/A/I), Surgical approaches,
 * Biomechanics, and Clinical correlations.
 */
export function searchDissectionAtlas(
  query: string,
  limit = 18
): DissectionSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: DissectionSearchResult[] = [];

  for (const regionId of DISSECTION_REGION_ORDER) {
    const region = DISSECTION_REGIONS[regionId];

    // 1. Surgical approaches (highest priority for ortho dissection queries like Henry, Hardinge, Kocher)
    for (const app of region.approaches) {
      const hay = `${app.name} ${app.corridor} ${app.internervousPlane} ${app.indications} ${app.atRiskStructures.join(' ')}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `app-${app.id}`,
          regionId,
          regionName: region.shortName,
          category: 'approaches',
          title: app.name,
          subtitle: app.corridor,
          approachId: app.id,
          structureId: app.highlightStructureIds[0],
        });
      }
    }

    // 2. Bone landmarks
    for (const lm of region.boneLandmarks) {
      const hay = `${lm.name} ${lm.bone} ${lm.surface} ${lm.attachments} ${lm.clinicalNote}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `lm-${lm.id}`,
          regionId,
          regionName: region.shortName,
          category: 'bone',
          title: lm.name,
          subtitle: `${lm.bone} · ${lm.surface}`,
          structureId: lm.structureId,
        });
      }
    }

    // 3. Soft tissue (muscles & ligaments)
    for (const st of region.softTissues) {
      const hay = `${st.name} ${st.kind} ${st.origin} ${st.insertion} ${st.action} ${st.innervation} ${st.functionNote}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `st-${st.id}`,
          regionId,
          regionName: region.shortName,
          category: 'soft-tissue',
          title: st.name,
          subtitle: `${st.kind} · ${st.innervation}`,
          structureId: st.structureId,
        });
      }
    }

    // 4. Clinical correlations
    for (const cl of region.clinicalCorrelations) {
      const hay = `${cl.title} ${cl.kind} ${cl.mechanism} ${cl.presentation}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `cl-${cl.id}`,
          regionId,
          regionName: region.shortName,
          category: 'clinical',
          title: cl.title,
          subtitle: cl.kind,
          structureId: cl.structureId,
        });
      }
    }

    // 5. Regional 3D structures
    for (const s of region.structures) {
      const hay = `${s.name} ${s.subtitle} ${s.summary} ${region.name}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `struct-${s.id}`,
          regionId,
          regionName: region.shortName,
          category: 'regional',
          title: s.name,
          subtitle: s.subtitle,
          structureId: s.id,
        });
      }
    }
  }

  return results.slice(0, limit);
}

/**
 * Computes deterministic exploded-dissection displacement vector for a 3D part
 * given its base position, explode direction, and 0..100 slider value.
 */
export function computeExplodedPosition(
  base: [number, number, number],
  explodeDir: [number, number, number],
  explodePercent: number,
  maxDistance = 0.85
): [number, number, number] {
  const t = Math.max(0, Math.min(100, explodePercent)) / 100;
  const dist = t * maxDistance;
  return [
    base[0] + explodeDir[0] * dist,
    base[1] + explodeDir[1] * dist,
    base[2] + explodeDir[2] * dist,
  ];
}

/**
 * Clamps joint articulation slider value to the region's physiological ROM bounds
 * and converts to radians.
 */
export function computeArticulationRadians(
  regionId: DissectionRegionId,
  degrees: number
): number {
  const bio = DISSECTION_REGIONS[regionId].biomechanics;
  const clamped = Math.max(bio.minDeg, Math.min(bio.maxDeg, degrees));
  return (clamped * Math.PI) / 180;
}
