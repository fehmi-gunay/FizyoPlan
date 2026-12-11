import type { Exercise, ClinicalRule } from '../domain/clinical/index.js';
import type { ClinicalListItemRow, ClinicalRuleRow, ExerciseVersionRow } from './rows.js';

// Maps database rows to the clinical core types (src/domain/clinical/types.ts). The domain folder imports nothing;
// the mapping lives here.

/** The clinical `Exercise` of one version row. `id` is the stable exercise id, not the version row id (K-16). */
export function toClinicalExercise(row: ExerciseVersionRow): Exercise {
  return {
    id: row.exerciseId,
    version: row.version,
    measure: row.measure,
    approved: row.approved,
    region: row.region,
    contraindications: row.contraindications,
    setsMin: row.setsMin,
    setsMax: row.setsMax,
    repsMin: row.repsMin,
    repsMax: row.repsMax,
    durationMin: row.durationMin,
    durationMax: row.durationMax,
  };
}

export function toClinicalRule(row: ClinicalRuleRow): ClinicalRule {
  return { id: row.id, type: row.type, version: row.version, condition: row.condition, constraint: row.constraint };
}

/** One item of a specialist list as the survey options show it. `status` draft = "uzman onayı bekliyor" (K-18). */
export interface ListEntry {
  key: string;
  label: string;
  status: 'draft' | 'approved';
}

export function toListEntry(row: ClinicalListItemRow): ListEntry {
  return { key: row.itemKey, label: row.label, status: row.status };
}
