import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';
import {
  completeExercise,
  NOTE_MAX_LENGTH,
  type CompleteResponse,
  type PlanExerciseDetail,
} from '../../api/exercise-day.ts';
import { isApiError } from '../../api/client.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Dialog } from '../../components/Dialog.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import { RatingScale } from '../../components/RatingScale.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { NoteField } from './NoteField.tsx';
import styles from './HowWasItDialog.module.css';

const t = tr.exerciseDay.rate;

interface HowWasItDialogProps {
  exercise: PlanExerciseDetail;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSaved: (result: CompleteResponse) => void;
}

type FieldName = 'pain' | 'difficulty' | 'note';

function ThresholdWarning({ value }: { value: number }) {
  return (
    <Alert tone="warning" title={t.thresholdTitle(value)}>
      {t.thresholdText}
    </Alert>
  );
}

// EX-2 "Nasıldı?" (ekranlar.md § 11, tasarim-dili.md § 7.23): pain and difficulty are required (K-12), the note is
// optional (at most 500). A threshold warning shows before the save (K-13); the numbers come from the API.
export function HowWasItDialog({ exercise, isOpen, onOpenChange, onSaved }: HowWasItDialogProps) {
  const [pain, setPain] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [note, setNote] = useState('');
  // Field errors of the last failed press ("Kaydet" with a missing choice, or a field error from the server)
  const [serverFields, setServerFields] = useState<Partial<Record<FieldName, string>>>({});
  const [clientMissing, setClientMissing] = useState<{ pain: boolean; difficulty: boolean }>({
    pain: false,
    difficulty: false,
  });
  const [focusKey, setFocusKey] = useState(0);
  const painId = useId();
  const difficultyId = useId();

  const mutation = useMutation({
    mutationFn: () =>
      completeExercise(exercise.id, {
        pain: pain ?? 0,
        difficulty: difficulty ?? 0,
        ...(note.trim() === '' ? {} : { note }),
      }),
    onSuccess: (result) => {
      onSaved(result);
    },
    onError: (error) => {
      if (!isApiError(error) || error.code !== 'ERR_INVALID_INPUT') return;
      const next: Partial<Record<FieldName, string>> = {};
      if (error.fields.pain) next.pain = t.pain.error;
      if (error.fields.difficulty) next.difficulty = t.difficulty.error;
      if (error.fields.note) next.note = t.noteTooLong;
      setServerFields(next);
      setFocusKey((key) => key + 1);
    },
  });

  const pending = mutation.isPending;
  const error = mutation.error;
  const planSuspended = isApiError(error) && error.code === 'ERR_INVALID_STATE';
  // A field error from the server is shown as the summary, like the client one; any other failure is the box
  const hasServerFieldError = isApiError(error) && error.code === 'ERR_INVALID_INPUT' && Object.keys(serverFields).length > 0;
  const saveFailed = error !== null && !planSuspended && !hasServerFieldError;

  const painError = clientMissing.pain && pain === null ? t.pain.error : serverFields.pain;
  const difficultyError = clientMissing.difficulty && difficulty === null ? t.difficulty.error : serverFields.difficulty;
  const noteError = serverFields.note;

  // Moves focus to the first button of a scale (looked up when pressed, not while drawing)
  const focusScale = (containerId: string) => () => {
    document.getElementById(containerId)?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
  };

  const summaryItems: ErrorSummaryItem[] = [];
  if (painError) summaryItems.push({ name: painId, label: t.pain.label, focus: focusScale(painId) });
  if (difficultyError) {
    summaryItems.push({ name: difficultyId, label: t.difficulty.label, focus: focusScale(difficultyId) });
  }

  const reset = () => {
    setPain(null);
    setDifficulty(null);
    setNote('');
    setServerFields({});
    setClientMissing({ pain: false, difficulty: false });
    mutation.reset();
  };

  const changeOpen = (open: boolean) => {
    // Nothing closes the window while the save runs: the answer decides what comes next
    if (!open && pending) return;
    if (!open) reset();
    onOpenChange(open);
  };

  const save = () => {
    const missing = { pain: pain === null, difficulty: difficulty === null };
    mutation.reset();
    setClientMissing(missing);
    setServerFields({});
    if (missing.pain || missing.difficulty) {
      setFocusKey((key) => key + 1);
      return;
    }
    mutation.mutate();
  };

  const thresholds = exercise.thresholds;
  const painOver = thresholds !== null && pain !== null && pain >= thresholds.pain;
  const difficultyOver = thresholds !== null && difficulty !== null && difficulty >= thresholds.difficulty;

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={changeOpen}
      title={t.title(exercise.exercise.name)}
      wide
      actions={
        <>
          <Button variant="text" isDisabled={pending} onPress={() => changeOpen(false)}>
            {t.cancel}
          </Button>
          <Button isPending={pending} isDisabled={planSuspended} pendingText={t.saving} onPress={save}>
            {t.save}
          </Button>
        </>
      }
    >
      <div className={styles.form}>
        <p className={styles.description}>{t.description}</p>
        <ErrorSummary items={summaryItems} focusKey={focusKey} />
        {saveFailed ? (
          <Alert tone="danger" title={t.failed.title} announce>
            {t.failed.text}
          </Alert>
        ) : null}
        {planSuspended ? (
          <Alert
            tone="danger"
            icon="pause_circle"
            title={t.suspended.title}
            announce
            action={
              <ButtonLink href={paths.today} variant="outline">
                {t.suspended.action}
              </ButtonLink>
            }
          />
        ) : null}
        <div id={painId}>
          <RatingScale
            label={t.pain.label}
            min={0}
            max={10}
            value={pain}
            onChange={setPain}
            minText={t.pain.min}
            maxText={t.pain.max}
            error={painError}
          >
            {painOver && thresholds ? <ThresholdWarning value={thresholds.pain} /> : null}
          </RatingScale>
        </div>
        <div id={difficultyId}>
          <RatingScale
            label={t.difficulty.label}
            min={0}
            max={10}
            value={difficulty}
            onChange={setDifficulty}
            minText={t.difficulty.min}
            maxText={t.difficulty.max}
            error={difficultyError}
          >
            {difficultyOver && thresholds ? <ThresholdWarning value={thresholds.difficulty} /> : null}
          </RatingScale>
        </div>
        <NoteField value={note} onChange={setNote} max={NOTE_MAX_LENGTH} error={noteError} />
      </div>
    </Dialog>
  );
}
