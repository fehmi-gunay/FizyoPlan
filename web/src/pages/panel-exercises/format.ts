import type { Exercise } from '../../api/panel-exercises.ts';
import { tr } from '../../strings/tr.ts';

const ZONE = 'Europe/Istanbul';

const dateFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONE });
const timeFormat = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: ZONE });
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE });

// Panel date rule (ekranlar.md § 13): the year is written, "26 Şubat 2027"
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

// Locative ending after a spoken number ("09:41'de", "09:40'ta"): the ending follows the last word said
const LOCATIVE: Record<number, string> = {
  0: 'da', 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da',
  10: 'da', 20: 'de', 30: 'da', 40: 'ta', 50: 'de',
};

function locativeAfterNumber(n: number): string {
  return n % 10 === 0 ? (LOCATIVE[n] ?? 'de') : (LOCATIVE[n % 10] ?? 'de');
}

// "bugün 09:41'de" or "7 Nisan 2027 09:41'de" (K-16 conflict text, ekranlar.md XP-4f)
export function formatWhen(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const time = timeFormat.format(date);
  const [hour, minute] = time.split(':').map(Number);
  const spoken = minute === 0 ? hour : minute;
  const day = dayKey.format(date) === dayKey.format(now) ? tr.panelExercises.form.conflict.today : formatDate(iso);
  return `${day} ${time}'${locativeAfterNumber(spoken)}`;
}

export function totalActivePlans(exercise: Pick<Exercise, 'activePlans'>): number {
  return exercise.activePlans.reduce((sum, entry) => sum + entry.count, 0);
}
