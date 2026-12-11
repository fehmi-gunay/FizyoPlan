import type { ActivityLevel, PainRegion } from '../src/domain/clinical/index.js';

// Fixed, anonymised trial profiles for the AI model trial (İP-27). Invented values only: no real person.
// Chronic conditions use keys of the seeded draft list (`npm run db:seed-content`).

export interface TrialProfile {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  painRegions: PainRegion[];
  chronicConditions: string[];
}

export const TRIAL_PROFILES: TrialProfile[] = [
  { name: 'p01', age: 22, heightCm: 178, weightKg: 70, activityLevel: 'high', painRegions: ['knee'], chronicConditions: [] },
  { name: 'p02', age: 28, heightCm: 165, weightKg: 58, activityLevel: 'medium', painRegions: ['neck'], chronicConditions: [] },
  { name: 'p03', age: 34, heightCm: 182, weightKg: 92, activityLevel: 'low', painRegions: ['lower_back'], chronicConditions: [] },
  { name: 'p04', age: 41, heightCm: 170, weightKg: 76, activityLevel: 'low', painRegions: ['lower_back', 'neck'], chronicConditions: [] },
  { name: 'p05', age: 45, heightCm: 160, weightKg: 68, activityLevel: 'medium', painRegions: ['shoulder'], chronicConditions: [] },
  { name: 'p06', age: 52, heightCm: 175, weightKg: 88, activityLevel: 'low', painRegions: ['knee', 'lower_back'], chronicConditions: ['lumbar_disc_herniation'] },
  { name: 'p07', age: 58, heightCm: 158, weightKg: 64, activityLevel: 'low', painRegions: ['neck', 'shoulder'], chronicConditions: ['cervical_disc_herniation'] },
  { name: 'p08', age: 63, heightCm: 168, weightKg: 72, activityLevel: 'medium', painRegions: ['knee'], chronicConditions: ['osteoporosis'] },
  { name: 'p09', age: 30, heightCm: 172, weightKg: 80, activityLevel: 'high', painRegions: ['shoulder'], chronicConditions: [] },
  { name: 'p10', age: 37, heightCm: 163, weightKg: 95, activityLevel: 'low', painRegions: ['lower_back', 'knee'], chronicConditions: [] },
  { name: 'p11', age: 49, heightCm: 180, weightKg: 85, activityLevel: 'medium', painRegions: ['lower_back'], chronicConditions: ['lumbar_disc_herniation'] },
  { name: 'p12', age: 55, heightCm: 166, weightKg: 70, activityLevel: 'low', painRegions: ['shoulder', 'neck', 'lower_back'], chronicConditions: ['rheumatoid_arthritis'] },
  { name: 'p13', age: 26, heightCm: 185, weightKg: 78, activityLevel: 'high', painRegions: ['knee', 'shoulder'], chronicConditions: [] },
  { name: 'p14', age: 67, heightCm: 162, weightKg: 66, activityLevel: 'low', painRegions: ['lower_back'], chronicConditions: ['osteoporosis', 'rheumatoid_arthritis'] },
  { name: 'p15', age: 39, heightCm: 174, weightKg: 82, activityLevel: 'medium', painRegions: ['neck'], chronicConditions: ['cervical_disc_herniation'] },
  { name: 'p16', age: 43, heightCm: 169, weightKg: 100, activityLevel: 'low', painRegions: ['knee', 'lower_back'], chronicConditions: [] },
  { name: 'p17', age: 31, heightCm: 157, weightKg: 52, activityLevel: 'medium', painRegions: ['shoulder', 'neck'], chronicConditions: [] },
  { name: 'p18', age: 60, heightCm: 177, weightKg: 90, activityLevel: 'medium', painRegions: ['lower_back', 'knee', 'shoulder', 'neck'], chronicConditions: [] },
  { name: 'p19', age: 24, heightCm: 168, weightKg: 61, activityLevel: 'high', painRegions: ['lower_back'], chronicConditions: [] },
  { name: 'p20', age: 70, heightCm: 164, weightKg: 69, activityLevel: 'low', painRegions: ['knee'], chronicConditions: ['osteoporosis'] },
];
