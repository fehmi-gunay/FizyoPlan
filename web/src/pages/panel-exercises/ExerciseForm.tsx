import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch, type FieldErrors, type FieldPath, type Resolver } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { isApiError } from '../../api/client.ts';
import {
  createExercise,
  DESCRIPTION_MAX,
  EXERCISE_DIFFICULTIES,
  EXERCISE_MEASURES,
  EXERCISE_REGIONS,
  exerciseQueryKeys,
  fetchVersionConflict,
  isVersionConflict,
  updateExercise,
  type Exercise,
  type ListOption,
  type VersionConflict,
} from '../../api/panel-exercises.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { CheckboxList } from '../../components/CheckboxList.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { FormActions, FormPage, FormSection } from '../../components/panel/FormPage.tsx';
import { SelectField } from '../../components/panel/SelectField.tsx';
import { useUnsavedChangesGuard } from '../../components/panel/useUnsavedChangesGuard.tsx';
import { VersionConflictAlert } from '../../components/panel/VersionConflictAlert.tsx';
import { Segmented } from '../../components/Segmented.tsx';
import { TextField } from '../../components/TextField.tsx';
import { toast } from '../../components/toastQueue.ts';
import { tr } from '../../strings/tr.ts';
import { detailAddress } from './addresses.ts';
import {
  draftFromExercise,
  emptyDraft,
  exerciseSchema,
  fieldOfServerPath,
  formPathOfServerPath,
  FIELD_NAMES,
  isVideoPath,
  serverFieldMessage,
  toExerciseInput,
  type ExerciseDraft,
  type FieldName,
  type RangeName,
} from './exerciseSchema.ts';
import { EmptyVideoFrame, ExerciseVideo } from './ExerciseVideo.tsx';
import { RangeField, TextAreaField } from './FormFields.tsx';
import { formatWhen, totalActivePlans } from './format.ts';
import { listHref } from './listMemory.ts';
import styles from './ExerciseForm.module.css';

const t = tr.panelExercises;
const f = t.form;

const regionOptions = EXERCISE_REGIONS.map((value) => ({ value, label: t.regions[value] }));
const difficultyOptions = EXERCISE_DIFFICULTIES.map((value) => ({ value, label: t.difficulties[value] }));
const measureOptions = EXERCISE_MEASURES.map((value) => ({ value, label: t.measures[value] }));

const PREVIEW_DELAY_MS = 600;

function fieldMessage(errors: FieldErrors<ExerciseDraft>, name: FieldName): string | undefined {
  if (name === 'sets' || name === 'reps' || name === 'duration') {
    const range = errors[name];
    // A server error on the whole range (`sets`, no sub-path) sits on the range itself
    return range?.min?.message ?? range?.max?.message ?? range?.message;
  }
  return (errors[name] as { message?: string } | undefined)?.message;
}

// The address typed so far, once it has stayed the same for a moment and is a usable /videolar/ path
function usePreviewUrl(text: string): string {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return isVideoPath(settled) ? settled.trim() : '';
}

interface ExerciseFormProps {
  // The exercise being edited (its current version), or null for a new one
  exercise: Exercise | null;
  contraindicationOptions: ListOption[];
}

// XP-4 form body (ekranlar.md § 16): K-16 every save is the next version and awaits approval; a save over a newer
// version somebody else made is refused until "Yine de kaydet".
export function ExerciseForm({ exercise, contraindicationOptions }: ExerciseFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const root = useRef<HTMLFormElement>(null);
  const [initial] = useState(() => (exercise ? draftFromExercise(exercise) : emptyDraft()));
  const [focusKey, setFocusKey] = useState(0);
  const [conflict, setConflict] = useState<VersionConflict | null>(null);
  const [saveError, setSaveError] = useState<unknown>(null);
  const saveErrorRef = useRef<HTMLDivElement>(null);

  const form = useForm<ExerciseDraft, unknown, ExerciseDraft>({
    resolver: zodResolver(exerciseSchema) as unknown as Resolver<ExerciseDraft, unknown, ExerciseDraft>,
    defaultValues: initial,
    // The error summary takes focus, not the first field (tasarim-dili.md § 7.8)
    shouldFocusError: false,
  });
  const { control, handleSubmit, setError, clearErrors, formState } = form;
  const measure = useWatch({ control, name: 'measure' });
  const { dialog, markSaved } = useUnsavedChangesGuard(formState.isDirty);
  const previewUrl = usePreviewUrl(useWatch({ control, name: 'videoUrl' }));

  const mutation = useMutation({
    mutationFn: (variables: { draft: ExerciseDraft; baseVersion: number }) => {
      const input = toExerciseInput(variables.draft);
      return exercise ? updateExercise(exercise.id, input, variables.baseVersion) : createExercise(input);
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(exerciseQueryKeys.detail(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: exerciseQueryKeys.details(saved.id), refetchType: 'none' });
      void queryClient.invalidateQueries({ queryKey: exerciseQueryKeys.lists });
      // Let the way out through without the "Değişiklikler kaydedilmedi" window, then go to XP-7
      markSaved();
      toast(exercise ? f.toastSavedEdit : f.toastSavedNew);
      void navigate(detailAddress(saved.id));
    },
    onError: (error) => void handleSaveError(error),
  });

  useEffect(() => {
    if (saveError) saveErrorRef.current?.focus();
  }, [saveError]);

  async function handleSaveError(error: unknown) {
    if (isVersionConflict(error) && exercise) {
      // K-16: nothing was saved; the typed values stay. Who saved which version comes from the answer's `conflict`;
      // only an answer without it falls back to reading the current version.
      setSaveError(null);
      if (isApiError(error) && error.conflict) {
        setConflict(error.conflict);
        return;
      }
      try {
        setConflict(await fetchVersionConflict(exercise.id));
      } catch (reading) {
        setSaveError(reading);
      }
      return;
    }
    if (isApiError(error) && Object.keys(error.fields).length > 0) {
      let shown = false;
      for (const [path, reason] of Object.entries(error.fields)) {
        if (fieldOfServerPath(path) === null) continue;
        setError(formPathOfServerPath(path) as FieldPath<ExerciseDraft>, { type: 'server', message: serverFieldMessage(path, reason) });
        shown = true;
      }
      if (shown) {
        setSaveError(null);
        setFocusKey((key) => key + 1);
        return;
      }
    }
    setSaveError(error);
  }

  function save(draft: ExerciseDraft) {
    setSaveError(null);
    // "Yine de kaydet": the other person's version is the base, so this save becomes the next one (K-16)
    const baseVersion = conflict?.currentVersion ?? exercise?.version ?? 0;
    mutation.mutate({ draft, baseVersion });
  }

  const submit = handleSubmit(save, () => setFocusKey((key) => key + 1));

  function focusField(name: FieldName) {
    root.current
      ?.querySelector<HTMLElement>(
        `[data-field="${name}"] input:not([disabled]), [data-field="${name}"] textarea, [data-field="${name}"] button`,
      )
      ?.focus();
  }

  const errors = formState.errors;
  const summaryItems: ErrorSummaryItem[] = FIELD_NAMES.filter((name) => fieldMessage(errors, name)).map((name) => ({
    name,
    label: f.summaryLabels[name],
    focus: () => focusField(name),
  }));

  const range = (name: RangeName, legend: string, unit?: string) => (
    <div data-field={name}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <RangeField
            legend={legend}
            minValue={field.value.min}
            maxValue={field.value.max}
            onMinChange={(min) => field.onChange({ ...field.value, min })}
            onMaxChange={(max) => field.onChange({ ...field.value, max })}
            error={fieldMessage(errors, name)}
            minInvalid={Boolean(errors[name]?.min ?? errors[name]?.message)}
            maxInvalid={Boolean(errors[name]?.max ?? errors[name]?.message)}
            unit={unit}
          />
        )}
      />
    </div>
  );

  const back = exercise
    ? { label: exercise.name, href: detailAddress(exercise.id) }
    : { label: f.backNew, href: listHref() };

  let statusBox;
  if (conflict) {
    statusBox = (
      <VersionConflictAlert
        title={f.conflict.title}
        href={detailAddress(exercise?.id ?? 0, conflict.currentVersion)}
        linkText={f.conflict.link(conflict.currentVersion)}
      >
        {f.conflict.text(
          conflict.savedBy?.displayName ?? f.conflict.someone,
          formatWhen(conflict.savedAt),
          conflict.currentVersion,
        )}
      </VersionConflictAlert>
    );
  } else if (!exercise) {
    statusBox = (
      <Alert tone="info" title={f.statusNew.title}>
        {f.statusNew.text}
      </Alert>
    );
  } else if (exercise.approval.approved) {
    statusBox = (
      <Alert tone="warning" icon="info" title={f.statusEditApproved.title(exercise.version + 1)}>
        {f.statusEditApproved.text(totalActivePlans(exercise), exercise.version)}
      </Alert>
    );
  } else {
    statusBox = (
      <Alert tone="warning" icon="info" title={f.statusEditPending.title(exercise.version + 1)}>
        {f.statusEditPending.text}
      </Alert>
    );
  }

  return (
    <FormPage>
      <PageHeader
        title={exercise ? f.titleEdit : f.titleNew}
        description={exercise ? f.descriptionEdit(exercise.name, exercise.version) : undefined}
        back={back}
      />
      {statusBox}
      {saveError ? (
        // GE-1b / GE-1c in the place of the error summary; what was typed stays
        <div ref={saveErrorRef} tabIndex={-1} className={styles.saveError}>
          <ErrorState error={saveError} />
        </div>
      ) : (
        <ErrorSummary items={summaryItems} focusKey={focusKey} />
      )}
      <form ref={root} onSubmit={(event) => void submit(event)} noValidate className={styles.form}>
        <FormSection title={f.sections.basic}>
          <div data-field="name">
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <TextField
                  label={f.fields.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.name?.message}
                  autoComplete="off"
                />
              )}
            />
          </div>
          <div data-field="region">
            <Controller
              control={control}
              name="region"
              render={({ field }) => (
                <SelectField
                  label={f.fields.region}
                  options={regionOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={f.fields.regionPlaceholder}
                  error={errors.region?.message}
                />
              )}
            />
          </div>
          <div data-field="difficulty">
            <Controller
              control={control}
              name="difficulty"
              render={({ field }) => (
                <div className={styles.segments}>
                  <Segmented
                    label={f.fields.difficulty}
                    options={difficultyOptions}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.difficulty?.message}
                  />
                </div>
              )}
            />
          </div>
          <div data-field="description">
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <TextAreaField
                  label={f.fields.description}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.description?.message}
                  countMax={DESCRIPTION_MAX}
                />
              )}
            />
          </div>
        </FormSection>

        <FormSection title={f.sections.howTo}>
          <div data-field="steps">
            <Controller
              control={control}
              name="steps"
              render={({ field }) => (
                <TextAreaField
                  label={f.fields.steps}
                  value={field.value}
                  onChange={field.onChange}
                  description={f.fields.stepsHelp}
                  error={errors.steps?.message}
                  rows={6}
                />
              )}
            />
          </div>
        </FormSection>

        <FormSection title={f.sections.video}>
          <div data-field="videoUrl">
            <Controller
              control={control}
              name="videoUrl"
              render={({ field }) => (
                <TextField
                  label={f.fields.videoUrl}
                  type="text"
                  autoComplete="off"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  description={f.fields.videoHelp}
                  error={errors.videoUrl?.message}
                />
              )}
            />
          </div>
          <div className={styles.preview}>
            <p className={styles.previewLabel}>{t.video.preview}</p>
            {previewUrl ? <ExerciseVideo src={previewUrl} name={exercise?.name ?? f.titleNew} /> : <EmptyVideoFrame />}
          </div>
        </FormSection>

        <FormSection title={f.sections.dose} description={f.fields.doseHelp}>
          <Controller
            control={control}
            name="measure"
            render={({ field }) => (
              <div className={styles.segments}>
                <Segmented
                  label={f.fields.measure}
                  options={measureOptions}
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    // The range of the measure left behind is not checked or sent; its old message goes away
                    clearErrors(['reps', 'duration']);
                  }}
                />
              </div>
            )}
          />
          {/* KAPSAM § 6: sets and the chosen measure's range only; the other range keeps what was typed but is not sent */}
          {range('sets', f.fields.sets)}
          {measure === 'reps' ? range('reps', f.fields.reps) : range('duration', f.fields.duration, t.seconds)}
        </FormSection>

        <FormSection title={f.sections.contraindications} description={f.fields.contraindicationsHelp}>
          <div data-field="contraindications">
            <Controller
              control={control}
              name="contraindications"
              render={({ field }) => (
                <CheckboxList
                  label={f.sections.contraindications}
                  options={contraindicationOptions}
                  noneLabel={f.fields.none}
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldMessage(errors, 'contraindications')}
                />
              )}
            />
          </div>
        </FormSection>

        <FormActions>
          <Button variant="text" isDisabled={mutation.isPending} onPress={() => void navigate(back.href)}>
            {f.cancel}
          </Button>
          <Button type="submit" isPending={mutation.isPending} pendingText={f.saving}>
            {conflict ? f.saveAnyway : f.save}
          </Button>
        </FormActions>
      </form>
      {dialog}
    </FormPage>
  );
}
