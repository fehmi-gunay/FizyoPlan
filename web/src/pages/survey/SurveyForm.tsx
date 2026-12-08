import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Controller, useForm, useWatch, type FieldErrors, type Resolver } from 'react-hook-form';
import { useNavigate } from 'react-router';
import type { z } from 'zod';
import { isApiError } from '../../api/client.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import {
  PAIN_REGIONS,
  saveSurvey,
  surveyQueryKeys,
  type CurrentSurvey,
  type SurveyOptions,
} from '../../api/survey.ts';
import { Alert } from '../../components/Alert.tsx';
import { AnswerSummary, type AnswerRow } from '../../components/AnswerSummary.tsx';
import { BodyRegionPicker } from '../../components/BodyRegionPicker.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { CheckboxList, type CheckboxListValue } from '../../components/CheckboxList.tsx';
import { ChoiceCards } from '../../components/ChoiceCards.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import { Segmented } from '../../components/Segmented.tsx';
import { Stepper } from '../../components/Stepper.tsx';
import { TextField } from '../../components/TextField.tsx';
import { toast } from '../../components/toastQueue.ts';
import type { GroupHandle } from '../../components/useGroupFocus.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import {
  draftFromCurrent,
  fieldOfServerPath,
  serverFieldMessage,
  STEP_FIELDS,
  stepOfField,
  SUMMARY_STEP,
  surveySchema,
  toSurveyInput,
  type SurveyDraft,
  type SurveyFieldName,
} from './surveySchema.ts';
import styles from './SurveyPage.module.css';

const t = tr.survey;
const TOTAL = t.stepNames.length;

type SurveyOutput = z.output<typeof surveySchema>;

// Short field names for the error summary links (ekranlar.md § 5.2 SV-1b: "Boy", "Kilo")
const fieldLabels: Record<SurveyFieldName, string> = {
  heightCm: t.steps.body.height,
  weightKg: t.steps.body.weight,
  activityLevel: t.steps.activity.label,
  painRegions: t.steps.region.label,
  chronicConditions: t.steps.chronic.label,
  redFlags: t.steps.symptoms.label,
  recentSurgery: t.steps.symptoms.surgeryShort,
  traumaHistory: t.steps.symptoms.traumaShort,
};

// An answer that is missing (update mode: an expert-list item was removed) says so instead of an empty cell
// (Fehmi 2026-12-07): a blank answer would read as "none"
const NOT_ANSWERED = t.notAnswered;

// "72.5" / "72,5" → "72,5"; "0170" → "170"; text that is not a number → null
function numberText(text: string | undefined): string | null {
  const trimmed = (text ?? '').trim();
  if (trimmed === '') return null;
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) ? String(value).replace('.', ',') : null;
}

function listAnswer(value: CheckboxListValue, options: SurveyOptions['chronicConditions']): string {
  if (value.none) return t.none;
  const labels = options.filter((option) => value.items.includes(option.key)).map((option) => option.label);
  return labels.length > 0 ? labels.join(', ') : NOT_ANSWERED;
}

function yesNoAnswer(value: SurveyDraft['recentSurgery']): string {
  if (value === 'yes') return t.yes;
  if (value === 'no') return t.no;
  return NOT_ANSWERED;
}

// "Bel, boyun": regions in the order of the API contract, the first capitalised
function regionsAnswer(regions: readonly string[]): string {
  const names = PAIN_REGIONS.filter((region) => regions.includes(region)).map((region) => t.steps.region.names[region]);
  if (names.length === 0) return NOT_ANSWERED;
  return names.map((name, index) => (index === 0 ? name : name.toLocaleLowerCase('tr'))).join(', ');
}

interface SurveyFormProps {
  options: SurveyOptions;
  current: CurrentSurvey;
}

// The six steps of SV-1 (ekranlar.md § 5.1). Answers stay in this component until "Kaydet".
export function SurveyForm({ options, current }: SurveyFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const saveErrorRef = useRef<HTMLDivElement>(null);
  const groups = useRef<Partial<Record<SurveyFieldName, GroupHandle | null>>>({});

  // Update mode: a current survey fills every field and opens the summary (ekranlar.md § 5.1)
  const [initial] = useState(() =>
    draftFromCurrent(
      current,
      options.chronicConditions.map((item) => item.key),
      options.redFlags.map((item) => item.key),
    ),
  );
  const [step, setStep] = useState(current.survey ? SUMMARY_STEP : 1);
  // A step opened with "Düzenle": its main button is "Özete dön"
  const [returnToSummary, setReturnToSummary] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [announcement, setAnnouncement] = useState('');
  // A step change caused by errors leaves focus to the error summary
  const keepFocusOnSummary = useRef(false);
  const previousStep = useRef(step);

  const form = useForm<SurveyDraft, unknown, SurveyOutput>({
    resolver: zodResolver(surveySchema) as unknown as Resolver<SurveyDraft, unknown, SurveyOutput>,
    defaultValues: initial,
    // The error summary takes focus, not the first field (tasarim-dili.md § 7.8)
    shouldFocusError: false,
  });
  const { control, trigger, setError, setFocus, handleSubmit, formState } = form;
  const errors = formState.errors;
  const values = useWatch({ control }) as SurveyDraft;

  const mutation = useMutation({ mutationFn: saveSurvey });

  useEffect(() => {
    // Only a real step change moves focus (not the first render, not StrictMode's second run)
    if (previousStep.current === step) return;
    previousStep.current = step;
    setAnnouncement(t.stepAnnounce(step, TOTAL));
    if (keepFocusOnSummary.current) {
      keepFocusOnSummary.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (saveError) saveErrorRef.current?.focus();
  }, [saveError]);

  function goTo(next: number, opts?: { forErrors?: boolean }) {
    keepFocusOnSummary.current = Boolean(opts?.forErrors);
    setSaveError(null);
    setStep(next);
  }

  async function onNext() {
    const valid = await trigger([...STEP_FIELDS[step - 1]!]);
    if (!valid) {
      setFocusKey((key) => key + 1);
      return;
    }
    if (returnToSummary) {
      setReturnToSummary(false);
      goTo(SUMMARY_STEP);
    } else {
      goTo(step + 1);
    }
  }

  // Client check failed on the last step: open the first step that has an error
  // A field that shows an error is checked again as soon as it changes, so the error goes when it is fixed
  // (tasarim-dili.md § 7.8). The steps are checked with trigger(), so react-hook-form does not do it itself.
  function changed<T>(name: SurveyFieldName, onChange: (value: T) => void) {
    return (value: T) => {
      onChange(value);
      if (errors[name]) void trigger(name);
    };
  }

  function onInvalid(failed: FieldErrors<SurveyDraft>) {
    const steps = (Object.keys(failed) as SurveyFieldName[]).map(stepOfField).filter((value) => value > 0);
    if (steps.length === 0) return;
    // The user comes from the summary: the step's main button says "Özete dön"
    setReturnToSummary(true);
    goTo(Math.min(...steps), { forErrors: true });
    setFocusKey((key) => key + 1);
  }

  async function onValid(parsed: SurveyOutput) {
    setSaveError(null);
    try {
      const survey = await mutation.mutateAsync(toSurveyInput(parsed));
      queryClient.setQueryData<CurrentSurvey>(surveyQueryKeys.current, { age: current.age, survey });
      toast(t.saved);
      void navigate(paths.today);
    } catch (error) {
      showServerError(error);
    }
  }

  function showServerError(error: unknown) {
    if (isApiError(error) && error.code === 'ERR_INVALID_INPUT') {
      const placed: SurveyFieldName[] = [];
      for (const [path, reason] of Object.entries(error.fields)) {
        const field = fieldOfServerPath(path);
        if (field === null) continue;
        setError(field, { message: serverFieldMessage(field, reason) });
        placed.push(field);
      }
      if (placed.length > 0) {
        setReturnToSummary(true);
        goTo(Math.min(...placed.map(stepOfField)), { forErrors: true });
        setFocusKey((key) => key + 1);
        return;
      }
    }
    setSaveError(error);
  }

  const lastStep = step === SUMMARY_STEP;
  function onPrimary() {
    if (lastStep) {
      void handleSubmit(onValid, onInvalid)();
    } else {
      void onNext();
    }
  }

  function focusField(field: SurveyFieldName) {
    if (field === 'heightCm' || field === 'weightKg') {
      setFocus(field);
    } else {
      groups.current[field]?.focus();
    }
  }

  const summaryItems: ErrorSummaryItem[] = STEP_FIELDS[step - 1]!
    .filter((field) => errors[field])
    .map((field) => ({ name: field, label: fieldLabels[field], focus: () => focusField(field) }));

  function groupRef(field: SurveyFieldName) {
    return (handle: GroupHandle | null) => {
      groups.current[field] = handle;
    };
  }

  function edit(target: number) {
    setReturnToSummary(true);
    goTo(target);
  }

  const summaryRows: AnswerRow[] = [
    {
      id: 'body',
      question: t.steps.summary.bodyQuestion,
      answer:
        numberText(values.heightCm) !== null && numberText(values.weightKg) !== null
          ? t.steps.summary.heightWeight(numberText(values.heightCm) ?? '', numberText(values.weightKg) ?? '')
          : NOT_ANSWERED,
      editLabel: t.steps.summary.editBody,
      onEdit: () => edit(1),
    },
    {
      id: 'activity',
      question: t.steps.summary.activityQuestion,
      answer: values.activityLevel ? t.steps.activity.options[values.activityLevel].title : NOT_ANSWERED,
      editLabel: t.steps.summary.editActivity,
      onEdit: () => edit(2),
    },
    {
      id: 'region',
      question: t.steps.summary.regionQuestion,
      answer: regionsAnswer(values.painRegions ?? []),
      editLabel: t.steps.summary.editRegion,
      onEdit: () => edit(3),
    },
    {
      id: 'chronic',
      question: t.steps.summary.chronicQuestion,
      answer: listAnswer(values.chronicConditions ?? { items: [], none: false }, options.chronicConditions),
      editLabel: t.steps.summary.editChronic,
      onEdit: () => edit(4),
    },
    {
      id: 'symptoms',
      question: t.steps.summary.symptomsQuestion,
      answer: listAnswer(values.redFlags ?? { items: [], none: false }, options.redFlags),
      editLabel: t.steps.summary.editSymptoms,
      onEdit: () => edit(5),
    },
    {
      id: 'surgery',
      question: t.steps.summary.surgeryQuestion,
      answer: yesNoAnswer(values.recentSurgery ?? ''),
      editLabel: t.steps.summary.editSurgery,
      onEdit: () => edit(5),
    },
    {
      id: 'trauma',
      question: t.steps.summary.traumaQuestion,
      answer: yesNoAnswer(values.traumaHistory ?? ''),
      editLabel: t.steps.summary.editTrauma,
      onEdit: () => edit(5),
    },
  ];

  const stepTitles = [
    t.steps.body.title,
    t.steps.activity.title,
    t.steps.region.title,
    t.steps.chronic.title,
    t.steps.symptoms.title,
    t.steps.summary.title,
  ];

  const saveErrorMessage = saveError ? messageForError(saveError) : null;
  const primaryText = lastStep ? t.actions.save : returnToSummary ? t.actions.backToSummary : t.actions.next;

  const yesNoOptions = [
    { value: 'yes', label: t.yes },
    { value: 'no', label: t.no },
  ];

  return (
    <form
      noValidate
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        onPrimary();
      }}
    >
      <Stepper current={step} names={t.stepNames} label={t.stepLabel(step, TOTAL, t.stepNames[step - 1] ?? '')} />
      <div className="visually-hidden" role="status">
        {announcement}
      </div>

      {saveErrorMessage ? (
        <Alert
          tone="danger"
          icon={iconForError(saveError)}
          title={saveErrorMessage.title}
          announce
          focusRef={saveErrorRef}
        >
          {saveErrorMessage.text}
        </Alert>
      ) : (
        <ErrorSummary items={summaryItems} focusKey={focusKey} />
      )}

      <fieldset className={styles.fieldset} aria-labelledby={headingId}>
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.stepTitle}>
          {stepTitles[step - 1]}
        </h2>

        {step === 1 ? (
          <>
            <TextField
              label={t.steps.body.age}
              value={String(current.age)}
              isDisabled
              description={t.steps.body.ageHelp}
            />
            <Controller
              control={control}
              name="heightCm"
              render={({ field, fieldState }) => (
                <TextField
                  label={t.steps.body.height}
                  name={field.name}
                  value={field.value}
                  onChange={changed(field.name, field.onChange)}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  inputMode="numeric"
                  autoComplete="off"
                  unit={t.steps.body.cm}
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="weightKg"
              render={({ field, fieldState }) => (
                <TextField
                  label={t.steps.body.weight}
                  name={field.name}
                  value={field.value}
                  onChange={changed(field.name, field.onChange)}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  inputMode="decimal"
                  autoComplete="off"
                  unit={t.steps.body.kg}
                  error={fieldState.error?.message}
                />
              )}
            />
          </>
        ) : null}

        {step === 2 ? (
          <Controller
            control={control}
            name="activityLevel"
            render={({ field, fieldState }) => (
              <ChoiceCards
                ref={groupRef('activityLevel')}
                label={t.steps.activity.label}
                options={(['low', 'medium', 'high'] as const).map((level) => ({
                  value: level,
                  title: t.steps.activity.options[level].title,
                  text: t.steps.activity.options[level].text,
                }))}
                value={field.value}
                onChange={changed(field.name, field.onChange)}
                error={fieldState.error?.message}
              />
            )}
          />
        ) : null}

        {step === 3 ? (
          <Controller
            control={control}
            name="painRegions"
            render={({ field, fieldState }) => (
              <BodyRegionPicker
                ref={groupRef('painRegions')}
                legend={t.steps.region.title}
                description={t.steps.region.help}
                // List order of the design: Boyun, Omuz, Bel, Diz
                options={(['neck', 'shoulder', 'lower_back', 'knee'] as const).map((region) => ({
                  key: region,
                  label: t.steps.region.names[region],
                }))}
                value={field.value}
                onChange={changed(field.name, field.onChange)}
                error={fieldState.error?.message}
              />
            )}
          />
        ) : null}

        {step === 4 ? (
          <Controller
            control={control}
            name="chronicConditions"
            render={({ field, fieldState }) => (
              <CheckboxList
                ref={groupRef('chronicConditions')}
                label={t.steps.chronic.label}
                description={t.steps.chronic.help}
                options={options.chronicConditions}
                noneLabel={t.none}
                value={field.value}
                onChange={changed(field.name, field.onChange)}
                error={fieldState.error?.message}
              />
            )}
          />
        ) : null}

        {step === 5 ? (
          <>
            <Controller
              control={control}
              name="redFlags"
              render={({ field, fieldState }) => (
                <CheckboxList
                  ref={groupRef('redFlags')}
                  label={t.steps.symptoms.label}
                  options={options.redFlags}
                  noneLabel={t.none}
                  value={field.value}
                  onChange={changed(field.name, field.onChange)}
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="recentSurgery"
              render={({ field, fieldState }) => (
                <Segmented
                  ref={groupRef('recentSurgery')}
                  label={t.steps.symptoms.surgery}
                  options={yesNoOptions}
                  value={field.value}
                  onChange={changed(field.name, field.onChange)}
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="traumaHistory"
              render={({ field, fieldState }) => (
                <Segmented
                  ref={groupRef('traumaHistory')}
                  label={t.steps.symptoms.trauma}
                  options={yesNoOptions}
                  value={field.value}
                  onChange={changed(field.name, field.onChange)}
                  error={fieldState.error?.message}
                />
              )}
            />
          </>
        ) : null}

        {lastStep ? (
          <>
            <AnswerSummary rows={summaryRows} editText={t.actions.edit} isDisabled={mutation.isPending} />
            <p className={styles.note}>{t.steps.summary.note}</p>
          </>
        ) : null}
      </fieldset>

      <div className={styles.actions}>
        {step === 1 ? (
          <ButtonLink variant="text" href={paths.today}>
            {t.actions.cancel}
          </ButtonLink>
        ) : (
          <Button variant="outline" onPress={() => goTo(step - 1)} isDisabled={mutation.isPending}>
            {t.actions.back}
          </Button>
        )}
        <Button type="submit" isPending={mutation.isPending} pendingText={t.actions.saving}>
          {primaryText}
        </Button>
      </div>
    </form>
  );
}
