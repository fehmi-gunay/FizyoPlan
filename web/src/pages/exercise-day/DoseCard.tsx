import type { PlanExerciseDetail } from '../../api/exercise-day.ts';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { Icon } from '../../components/Icon.tsx';
import { tr } from '../../strings/tr.ts';
import styles from './DoseCard.module.css';
import { formatClock, useSetTimer } from './useSetTimer.ts';

const t = tr.exerciseDay;

type Dose = Pick<PlanExerciseDetail, 'mode' | 'sets' | 'reps' | 'durationSeconds'>;

function RepsDose({ dose }: { dose: Dose }) {
  return (
    <>
      <span className="visually-hidden">{t.dose.repsSpoken(dose.sets, dose.reps ?? 0)}</span>
      <p className={styles.value} aria-hidden="true">
        {t.dose.repsValue(dose.sets, dose.reps ?? 0)}
      </p>
      <p className={styles.unit} aria-hidden="true">
        {t.dose.repsUnit}
      </p>
    </>
  );
}

// Timer under the dose (ekranlar.md § 10.2): "Set 1 / 2", the clock, "Başlat" / "Duraklat", "Sıfırla"; no sound.
function Timer({ dose }: { dose: Dose }) {
  const timer = useSetTimer(dose.sets, dose.durationSeconds ?? 0);
  const { phase } = timer;
  // Said once when a set ends, never on every second (ekranlar.md § 10.1 accessibility)
  const spoken =
    phase === 'setDone' ? t.timer.setDoneSpoken(timer.set) : phase === 'finished' ? t.timer.finished : '';

  return (
    <div className={styles.timer} role="group" aria-label={t.timer.label}>
      <p className={styles.setLabel}>{t.timer.set(timer.set, dose.sets)}</p>
      <p className={styles.clock}>{formatClock(timer.seconds)}</p>
      {phase === 'setDone' ? <p className={styles.hint}>{t.timer.setDone(timer.set)}</p> : null}
      {phase === 'finished' ? (
        <div className={styles.finished}>
          <p className={styles.finishedTitle}>
            <Icon name="check_circle" />
            <span>{t.timer.finished}</span>
          </p>
          <p className={styles.hint}>{t.timer.finishedHint}</p>
        </div>
      ) : null}
      <div className={styles.buttons}>
        {phase === 'running' ? (
          <Button icon="pause" onPress={timer.pause}>
            {t.timer.pause}
          </Button>
        ) : null}
        {phase === 'idle' ? (
          <Button icon="play_arrow" onPress={timer.start}>
            {t.timer.start}
          </Button>
        ) : null}
        {phase === 'paused' ? (
          <Button icon="play_arrow" onPress={timer.start}>
            {t.timer.resume}
          </Button>
        ) : null}
        {phase === 'setDone' ? (
          <Button icon="play_arrow" onPress={timer.start}>
            {t.timer.startNext(timer.set + 1)}
          </Button>
        ) : null}
        <Button variant="text" onPress={timer.reset}>
          {t.timer.reset}
        </Button>
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {spoken}
      </p>
    </div>
  );
}

// Dose card (tasarim-dili.md § 7.22): sets × reps in `display`, and the timer for a timed exercise.
// `withTimer` is false when the exercise cannot be marked any more (done): the dose stays, the timer goes.
export function DoseCard({ dose, withTimer }: { dose: Dose; withTimer: boolean }) {
  return (
    <Card>
      <div className={styles.dose}>
        {dose.mode === 'reps' ? (
          <RepsDose dose={dose} />
        ) : (
          <>
            <span className="visually-hidden">{t.dose.timedSpoken(dose.sets, dose.durationSeconds ?? 0)}</span>
            <p className={styles.value} aria-hidden="true">
              {t.dose.timedValue(dose.sets, dose.durationSeconds ?? 0)}
            </p>
          </>
        )}
        {dose.mode === 'timed' && withTimer ? <Timer dose={dose} /> : null}
      </div>
    </Card>
  );
}
