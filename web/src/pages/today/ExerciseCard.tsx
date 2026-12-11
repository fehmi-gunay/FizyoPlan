import { useId } from 'react';
import { Badge } from '../../components/Badge.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { Icon } from '../../components/Icon.tsx';
import type { TodayExercise } from '../../api/today.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { dayMonthWeekday } from './dates.ts';
import styles from './ExerciseCard.module.css';

export type ExerciseCardKind = 'next' | 'pending' | 'done' | 'missed' | 'locked';

const t = tr.today.card;

// Where "Başla" and "Şimdi işaretle" go: EX-1 of this exercise on its day (İP-23b builds the page)
function exerciseHref(exercise: TodayExercise): string {
  return `${paths.exercise}/${exercise.id}`;
}

// Exercise card (tasarim-dili.md § 7.13): icon box, name, "Bel · Kolay", dose, and a bottom row by state.
export function ExerciseCard({ exercise, kind }: { exercise: TodayExercise; kind: ExerciseCardKind }) {
  const titleId = useId();
  const meta: string[] = [t.regions[exercise.region], t.difficulties[exercise.difficulty]];
  if (kind === 'missed') meta.push(dayMonthWeekday(exercise.date));
  const dose = t.dose(exercise.mode, exercise.sets, exercise.reps ?? 0, exercise.durationSeconds ?? 0);

  return (
    <article className={styles.card} aria-labelledby={titleId} data-kind={kind}>
      <div className={styles.top}>
        <span className={styles.iconBox}>
          <Icon name={kind === 'locked' ? 'lock' : 'directions_run'} />
        </span>
        <div className={styles.text}>
          <h3 id={titleId} className={styles.name}>
            {exercise.name}
          </h3>
          <p className={styles.meta}>{meta.join(' · ')}</p>
          <p className={styles.dose}>{dose}</p>
        </div>
      </div>
      {kind === 'next' || kind === 'pending' ? (
        <div className={styles.bottom}>
          {/* DECISION: "Video 0:45" is left out — the answer has no video length (docs/api/today.md open points); chose
              no text over a made-up length because KAPSAM and the API are silent */}
          <ButtonLink
            href={exerciseHref(exercise)}
            variant={kind === 'next' ? 'primary' : 'outline'}
            aria-label={t.startLabel(exercise.name)}
          >
            {t.start}
          </ButtonLink>
        </div>
      ) : null}
      {kind === 'done' ? (
        <div className={styles.bottom}>
          <Badge variant="done" />
          {exercise.feedback ? (
            <span className={styles.feedback}>{t.feedback(exercise.feedback.pain, exercise.feedback.difficulty)}</span>
          ) : null}
        </div>
      ) : null}
      {kind === 'missed' ? (
        <div className={styles.bottom}>
          <Badge variant="notDone" />
          <ButtonLink href={exerciseHref(exercise)} variant="text" aria-label={t.markNowLabel(exercise.name)}>
            {t.markNow}
          </ButtonLink>
        </div>
      ) : null}
      {kind === 'locked' ? (
        <p className={styles.lockedStrip}>
          <Icon name="lock" size={1.25} />
          <span>{t.locked}</span>
        </p>
      ) : null}
    </article>
  );
}
