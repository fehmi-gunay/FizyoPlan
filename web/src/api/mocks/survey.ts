import type { CurrentSurvey, ListOption, Survey, SurveyInput, SurveyOptions } from '../survey.ts';
import { registerMocks } from './registry.ts';

// The worked example of an area's mocks: the survey contract of `api/survey.ts` (İP-10a).
// Expert-list labels are Turkish content from the database in the real API, so the sample ones live here.
const chronicConditions: ListOption[] = [
  { key: 'diabetes', label: 'Diyabet' },
  { key: 'hypertension', label: 'Yüksek tansiyon' },
  { key: 'osteoporosis', label: 'Osteoporoz' },
];
const redFlags: ListOption[] = [
  { key: 'night_pain', label: 'Geceleri geçmeyen ağrı' },
  { key: 'numbness', label: 'Kol ya da bacakta uyuşma' },
];
const options: SurveyOptions = { chronicConditions, redFlags };

// The last saved survey of this page load (a reload starts over)
let saved: Survey | null = null;

registerMocks([
  { method: 'GET', path: '/survey/options', respond: () => ({ status: 200, body: options }) },
  {
    method: 'GET',
    path: '/surveys/current',
    respond: () => {
      const body: CurrentSurvey = { age: 34, survey: saved };
      return { status: 200, body };
    },
  },
  {
    method: 'POST',
    path: '/surveys',
    respond: ({ body }) => {
      const input = body as SurveyInput;
      saved = { id: (saved?.id ?? 0) + 1, createdAt: new Date().toISOString(), ...input };
      return { status: 201, body: { survey: saved } };
    },
  },
]);
