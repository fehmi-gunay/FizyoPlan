import type { ChangeRow } from '../../components/ChangeList.tsx';
import type { Rule } from '../../api/panel-rules.ts';
import { tr } from '../../strings/tr.ts';
import { appliesToValue, limitText } from './ruleText.ts';

const f = tr.panelRules.detail.fields;

interface Field {
  id: string;
  name: string;
  from: string;
  to: string;
}

function fieldsOf(rule: Rule): Field[] {
  const fields: Field[] = [
    { id: 'description', name: f.description, from: rule.inForce.description, to: rule.description },
  ];
  if (rule.type === 'threshold') {
    const old = rule.inForce.values;
    fields.push(
      {
        id: 'pain',
        name: f.painThreshold,
        from: String(old.painThreshold),
        to: String(rule.values.painThreshold),
      },
      {
        id: 'difficulty',
        name: f.difficultyThreshold,
        from: String(old.difficultyThreshold),
        to: String(rule.values.difficultyThreshold),
      },
    );
  } else if (rule.type === 'intensity_limit') {
    const old = rule.inForce.values;
    const seconds = tr.panelRules.detail.seconds;
    fields.push(
      {
        id: 'condition',
        name: f.condition,
        from: tr.panelRules.detail.conditionValue(tr.panelRules.appliesToKinds[old.appliesTo.kind], appliesToValue(old.appliesTo)),
        to: tr.panelRules.detail.conditionValue(
          tr.panelRules.appliesToKinds[rule.values.appliesTo.kind],
          appliesToValue(rule.values.appliesTo),
        ),
      },
      { id: 'sets', name: f.maxSets, from: limitText(old.limits.maxSets), to: limitText(rule.values.limits.maxSets) },
      { id: 'reps', name: f.maxReps, from: limitText(old.limits.maxReps), to: limitText(rule.values.limits.maxReps) },
      {
        id: 'duration',
        name: f.maxDuration,
        from: old.limits.maxDurationSeconds === null ? limitText(null) : seconds(old.limits.maxDurationSeconds),
        to:
          rule.values.limits.maxDurationSeconds === null
            ? limitText(null)
            : seconds(rule.values.limits.maxDurationSeconds),
      },
    );
  }
  // A red flag has no value that can change (its symptom is fixed, docs/api/panel-rules.md): only the description
  return fields;
}

// The "Onay bekleyen değişiklik" rows: what this version changes against the version in force (ekranlar.md § 23.1).
// `sameOthers` tells that some values did not change ("Diğer değerler aynı.").
export function pendingChanges(rule: Rule): { rows: ChangeRow[]; sameOthers: boolean } {
  const fields = fieldsOf(rule);
  const changed = fields.filter((field) => field.from !== field.to);
  return {
    rows: changed.map((field) => ({ id: field.id, name: field.name, from: field.from, to: field.to })),
    sameOthers: changed.length > 0 && changed.length < fields.length,
  };
}
