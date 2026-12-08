import type { DissectionRegionId } from '../dissection/types';
import { OPERATIVE_TEXTBOOK_HIP_KNEE } from './operativeTextbookHipKnee';
import { OPERATIVE_TEXTBOOK_ANKLE_FOOT_SPINE } from './operativeTextbookAnkleFootSpine';
import { OPERATIVE_TEXTBOOK_UPPER } from './operativeTextbookUpper';
import { SURGICAL_APPROACH_PLANS } from './surgicalApproaches';
import type {
  ApproachOperativeReference,
  SurgicalProcedureProtocol,
} from './types';

export const OPERATIVE_TEXTBOOK_BY_APPROACH: Record<
  string,
  ApproachOperativeReference
> = {
  ...OPERATIVE_TEXTBOOK_HIP_KNEE,
  ...OPERATIVE_TEXTBOOK_ANKLE_FOOT_SPINE,
  ...OPERATIVE_TEXTBOOK_UPPER,
};

export function getOperativeReference(
  approachId: string | null | undefined,
): ApproachOperativeReference | null {
  if (!approachId) return null;
  return OPERATIVE_TEXTBOOK_BY_APPROACH[approachId] ?? null;
}

export interface OperativeCatalogHit {
  id: string;
  kind: 'approach' | 'procedure';
  approachId: string;
  procedureId?: string;
  regionId: DissectionRegionId;
  title: string;
  subtitle: string;
}

export function getAllOperativeProcedures(): {
  approachId: string;
  approachName: string;
  regionId: DissectionRegionId;
  procedure: SurgicalProcedureProtocol;
}[] {
  const out: {
    approachId: string;
    approachName: string;
    regionId: DissectionRegionId;
    procedure: SurgicalProcedureProtocol;
  }[] = [];
  for (const plan of SURGICAL_APPROACH_PLANS) {
    const ref = OPERATIVE_TEXTBOOK_BY_APPROACH[plan.approachId];
    if (!ref) continue;
    for (const procedure of ref.procedures) {
      out.push({
        approachId: plan.approachId,
        approachName: plan.name,
        regionId: plan.regionId,
        procedure,
      });
    }
  }
  return out;
}

export function searchOperativeCatalog(
  query: string,
  limit = 8,
): OperativeCatalogHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: { score: number; hit: OperativeCatalogHit }[] = [];

  for (const plan of SURGICAL_APPROACH_PLANS) {
    const ref = OPERATIVE_TEXTBOOK_BY_APPROACH[plan.approachId];

    // Score Approach match
    const approachHaystack = [
      plan.name,
      plan.internervousPlane,
      plan.corridorSummary,
      ...(ref?.indications ?? []),
    ]
      .join(' ')
      .toLowerCase();

    let appScore = 0;
    const nameLower = plan.name.toLowerCase();
    if (nameLower.includes(q)) appScore += 12;
    for (const t of tokens) {
      if (nameLower.includes(t)) appScore += 5;
      else if (approachHaystack.includes(t)) appScore += 2;
    }

    if (appScore > 0) {
      scored.push({
        score: appScore,
        hit: {
          id: `app-${plan.approachId}`,
          kind: 'approach',
          approachId: plan.approachId,
          regionId: plan.regionId,
          title: plan.name,
          subtitle: `Approach · ${plan.internervousPlane}`,
        },
      });
    }

    // Score Procedure & Implant matches
    if (ref) {
      for (const proc of ref.procedures) {
        const procTitleLower = proc.title.toLowerCase();
        const procHaystack = [
          proc.title,
          proc.category,
          proc.classificationTarget,
          ...proc.implantInventory,
          ...proc.implantPlacementSteps.map((s) => `${s.phase} ${s.action}`),
          ...proc.radiographicTargets.map((r) => `${r.metric} ${r.target}`),
        ]
          .join(' ')
          .toLowerCase();

        let procScore = 0;
        if (procTitleLower.includes(q)) procScore += 14;
        for (const t of tokens) {
          if (procTitleLower.includes(t)) procScore += 6;
          else if (procHaystack.includes(t)) procScore += 2;
        }

        if (procScore > 0) {
          scored.push({
            score: procScore,
            hit: {
              id: `proc-${proc.procedureId}`,
              kind: 'procedure',
              approachId: plan.approachId,
              procedureId: proc.procedureId,
              regionId: plan.regionId,
              title: proc.title,
              subtitle: `${proc.category} · ${plan.name}`,
            },
          });
        }
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.hit);
}
