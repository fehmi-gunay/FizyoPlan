import type { clinicalListItem } from '../db/schema/clinical-list-item.js';
import type { clinicalRule } from '../db/schema/clinical-rule.js';
import type { exerciseVersion } from '../db/schema/exercise.js';

export type ExerciseVersionRow = typeof exerciseVersion.$inferSelect;
export type ClinicalRuleRow = typeof clinicalRule.$inferSelect;
export type ClinicalListItemRow = typeof clinicalListItem.$inferSelect;
