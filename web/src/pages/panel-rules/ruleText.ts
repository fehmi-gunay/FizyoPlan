import { isApiError } from '../../api/client.ts';
import type { IntensityLimitValues, Rule, RuleType } from '../../api/panel-rules.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';

const t = tr.panelRules;
const TIME_ZONE = 'Europe/Istanbul';

interface DayParts {
  day: number;
  month: number;
  year: number;
}

function dayParts(date: Date): DayParts {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(date);
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { day: pick('day'), month: pick('month'), year: pick('year') };
}

// "6 Nisan 2027" in Istanbul time (K-10: day boundaries use Europe/Istanbul)
export function formatDate(iso: string): string {
  const { day, month, year } = dayParts(new Date(iso));
  return `${day} ${tr.form.months[month - 1]} ${year}`;
}

// "09:41" in Istanbul time
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(
    new Date(iso),
  );
}

// "bugün 09:41" for the current day, otherwise "6 Nisan 2027 09:41"
export function formatWhen(iso: string, now: Date = new Date()): string {
  const a = dayParts(new Date(iso));
  const b = dayParts(now);
  const sameDay = a.day === b.day && a.month === b.month && a.year === b.year;
  return t.dateTime(sameDay ? t.today : formatDate(iso), formatTime(iso));
}

// Turkish third-person suffix of a number in a sentence ("2'si", "4'ü", "10'u"): by the last spoken word of the number
const SUFFIX_BY_ONES: Record<number, string> = { 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' };
const SUFFIX_BY_TENS: Record<number, string> = {
  1: 'u',
  2: 'si',
  3: 'u',
  4: 'ı',
  5: 'si',
  6: 'ı',
  7: 'i',
  8: 'i',
  9: 'ı',
};

export function numberWithSuffix(value: number): string {
  const ones = value % 10;
  const tens = Math.floor(value / 10) % 10;
  let suffix: string;
  if (ones !== 0) suffix = SUFFIX_BY_ONES[ones] ?? 'i';
  else if (tens !== 0) suffix = SUFFIX_BY_TENS[tens] ?? 'i';
  else if (value === 0) suffix = 'ı';
  else suffix = 'ü';
  return `${value}'${suffix}`;
}

export function regionName(key: string): string {
  return (t.regions as Record<string, string>)[key] ?? key;
}

export function activityLevelName(key: string): string {
  return (t.activityLevels as Record<string, string>)[key] ?? key;
}

// The value a person reads for "Koşul": the specialist label of a chronic condition, or the web's own name
export function appliesToValue(appliesTo: IntensityLimitValues['appliesTo']): string {
  if (appliesTo.kind === 'region') return regionName(appliesTo.key);
  if (appliesTo.kind === 'activity_level') return activityLevelName(appliesTo.key);
  return appliesTo.label ?? appliesTo.key;
}

export function limitText(value: number | null, unit?: string): string {
  if (value === null) return t.none;
  return unit ? `${value} ${unit}` : String(value);
}

// Limits that are set, as a sentence part: "set sayısı en çok 2, süre en çok 30 sn"
function limitsSentence(limits: IntensityLimitValues['limits']): string {
  const s = t.detail.summary;
  const parts: string[] = [];
  if (limits.maxSets !== null) parts.push(s.limitSets(limits.maxSets));
  if (limits.maxReps !== null) parts.push(s.limitReps(limits.maxReps));
  if (limits.maxDurationSeconds !== null) parts.push(s.limitDuration(limits.maxDurationSeconds));
  return parts.length > 0 ? parts.join(', ') : s.noLimits;
}

// Short summary of a version's values: "ağrı 7, zorluk 9" (threshold), the symptom, the limits
export function valuesSummary(rule: Rule): string {
  const s = t.detail.summary;
  if (rule.type === 'threshold') return s.threshold(rule.values.painThreshold, rule.values.difficultyThreshold);
  if (rule.type === 'red_flag') return rule.values.symptom.label;
  return `${appliesToValue(rule.values.appliesTo)} · ${limitsSentence(rule.values.limits)}`;
}

// What a draft does to plans right now: the "Bu kural henüz onaylanmadı." sentence part
export function draftEffect(rule: Rule): string {
  const s = t.detail.summary;
  if (rule.type === 'threshold') return s.effectThreshold(rule.values.painThreshold, rule.values.difficultyThreshold);
  if (rule.type === 'red_flag') return s.effectRedFlag(rule.values.symptom.label);
  const { appliesTo, limits } = rule.values;
  const who =
    appliesTo.kind === 'region'
      ? s.whoRegion(regionName(appliesTo.key))
      : appliesTo.kind === 'activity_level'
        ? s.whoActivity(activityLevelName(appliesTo.key))
        : s.whoChronic(appliesTo.label ?? appliesTo.key);
  return s.effectIntensity(who, limitsSentence(limits));
}

export function typeName(type: RuleType): string {
  return t.types[type];
}

export function isRuleNotFound(error: unknown): boolean {
  return isApiError(error) && error.code === 'ERR_NOT_FOUND';
}

// Addresses of one rule's pages (the stable `ruleKey` is the address, docs/api/panel-rules.md)
export function ruleDetailHref(ruleKey: string, version?: number): string {
  const base = paths.panel.clinicalRuleDetail.replace(':ruleId', encodeURIComponent(ruleKey));
  return version === undefined ? base : `${base}?version=${version}`;
}

export function ruleEditHref(ruleKey: string): string {
  return paths.panel.clinicalRuleEdit.replace(':ruleId', encodeURIComponent(ruleKey));
}

// Locative suffix of a clock time by how it is spoken: the last spoken word decides ("09:41" ends in "bir" → de,
// "10:30" in "otuz" → da, "10:15" in "beş" → te); on the hour the hour word decides
const LOCATIVE_ONES = ['da', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'];
const LOCATIVE_TENS: Record<number, string> = { 1: 'da', 2: 'de', 3: 'da', 4: 'ta', 5: 'de' };

function locative(value: number): string {
  if (value === 0) return 'da';
  const ones = value % 10;
  return ones !== 0 ? LOCATIVE_ONES[ones]! : (LOCATIVE_TENS[Math.floor(value / 10)] ?? 'da');
}

// "bugün 09:41'de", "6 Nisan 2027 10:30'da"
export function formatWhenAt(iso: string, now: Date = new Date()): string {
  const [hour = '0', minute = '0'] = formatTime(iso).split(':');
  const spoken = Number(minute) === 0 ? Number(hour) : Number(minute);
  return `${formatWhen(iso, now)}'${locative(spoken)}`;
}
