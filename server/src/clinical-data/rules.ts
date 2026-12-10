import type { ClinicalRuleRow } from './rows.js';

/**
 * The version in force of each rule key (K-18): the newest approved version, else the newest draft. Rows come back in
 * the order of the id of the version in force.
 */
export function pickInForce(rows: readonly ClinicalRuleRow[]): ClinicalRuleRow[] {
  const byKey = new Map<string, { inForce: ClinicalRuleRow }>();
  for (const row of rows) {
    const entry = byKey.get(row.ruleKey);
    if (!entry) {
      byKey.set(row.ruleKey, { inForce: row });
      continue;
    }
    if (outranks(row, entry.inForce)) entry.inForce = row;
  }
  return [...byKey.values()].sort((a, b) => a.inForce.id - b.inForce.id).map((entry) => entry.inForce);
}

function outranks(candidate: ClinicalRuleRow, current: ClinicalRuleRow): boolean {
  const candidateApproved = candidate.status === 'approved';
  const currentApproved = current.status === 'approved';
  if (candidateApproved !== currentApproved) return candidateApproved;
  return candidate.version > current.version;
}
