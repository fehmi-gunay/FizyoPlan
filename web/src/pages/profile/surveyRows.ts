import type { InfoRow } from './InfoList.tsx';
import type { ProfileSurvey } from '../../api/profile.ts';
import { formatNumber } from './format.ts';
import { tr } from '../../strings/tr.ts';

const t = tr.profile;
const sep = t.separators;

function joinLabels(items: readonly { label: string }[]): string {
  return items.length === 0 ? t.survey.none : items.map((item) => item.label).join(sep.list);
}

// The ST-1 survey card rows (ekranlar.md § 28.1 row 4). "Hiçbiri" is an empty list and is shown as "Yok" (K-3).
export function profileSurveyRows(survey: ProfileSurvey): InfoRow[] {
  return [
    {
      id: 'body',
      label: t.survey.heightWeight,
      value: `${t.data.surveys.cm(formatNumber(survey.heightCm))}${sep.dot}${t.data.surveys.kg(formatNumber(survey.weightKg))}`,
    },
    { id: 'activity', label: t.survey.activity, value: t.activityLevels[survey.activityLevel] },
    { id: 'regions', label: t.survey.regions, value: survey.painRegions.map((region) => t.painRegions[region]).join(sep.list) },
    { id: 'chronic', label: t.survey.chronic, value: joinLabels(survey.chronicConditions) },
    { id: 'symptoms', label: t.survey.symptoms, value: joinLabels(survey.redFlags) },
    {
      id: 'surgery',
      label: t.survey.surgeryTrauma,
      value: `${survey.recentSurgery ? t.yes : t.no}${sep.slash}${survey.traumaHistory ? t.yes : t.no}`,
    },
  ];
}

// The ST-3 survey rows: every answer, with the age at that time (ekranlar.md § 30.1 row 4)
export function dataSurveyRows(survey: ProfileSurvey): InfoRow[] {
  const s = t.data.surveys;
  return [
    { id: 'age', label: s.age, value: String(survey.age) },
    { id: 'height', label: s.height, value: s.cm(formatNumber(survey.heightCm)) },
    { id: 'weight', label: s.weight, value: s.kg(formatNumber(survey.weightKg)) },
    { id: 'activity', label: t.survey.activity, value: t.activityLevels[survey.activityLevel] },
    { id: 'regions', label: t.survey.regions, value: survey.painRegions.map((region) => t.painRegions[region]).join(sep.list) },
    { id: 'chronic', label: t.survey.chronic, value: joinLabels(survey.chronicConditions) },
    { id: 'symptoms', label: t.survey.symptoms, value: joinLabels(survey.redFlags) },
    { id: 'surgery', label: s.surgery, value: survey.recentSurgery ? t.yes : t.no },
    { id: 'trauma', label: s.trauma, value: survey.traumaHistory ? t.yes : t.no },
  ];
}
