import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useNavigate, useParams } from "react-router";
import { isApiError } from "../../api/client.ts";
import { iconForError, messageForError } from "../../api/errorMessages.ts";
import {
  APPLIES_TO_KINDS,
  RULE_ACTIVITY_LEVELS,
  RULE_REGIONS,
  createRule,
  fetchRule,
  fetchRuleList,
  ruleQueryKeys,
  saveRule,
  UNFILTERED_RULES,
  type AppliesToKind,
  type ListOption,
  type Rule,
} from "../../api/panel-rules.ts";
import { Alert } from "../../components/Alert.tsx";
import { BackLink } from "../../components/BackLink.tsx";
import { Button } from "../../components/Button.tsx";
import { ErrorState } from "../../components/ErrorState.tsx";
import {
  ErrorSummary,
  type ErrorSummaryItem,
} from "../../components/ErrorSummary.tsx";
import { PageHeader } from "../../components/PageHeader.tsx";
import { Icon } from "../../components/Icon.tsx";
import {
  FormActions,
  FormPage,
  FormSection,
} from "../../components/panel/FormPage.tsx";
import {
  SelectField,
  type SelectOption,
} from "../../components/panel/SelectField.tsx";
import { useUnsavedChangesGuard } from "../../components/panel/useUnsavedChangesGuard.tsx";
import { VersionConflictAlert } from "../../components/panel/VersionConflictAlert.tsx";
import { Loading, Skeleton } from "../../components/Skeleton.tsx";
import { TextField } from "../../components/TextField.tsx";
import { toast } from "../../components/toastQueue.ts";
import { paths } from "../../routes.ts";
import { tr } from "../../strings/tr.ts";
import { DescriptionField } from "./DescriptionField.tsx";
import styles from "./RuleFormPage.module.css";
import { RuleNotFound } from "./RuleNotFound.tsx";
import { RuleTypeCards, type RuleTypeOption } from "./RuleTypeCards.tsx";
import {
  emptyValues,
  FIELD_ORDER,
  fieldOfServerPath,
  ruleFormSchema,
  serverFieldMessage,
  toSaveInput,
  valuesFromRule,
  type RuleFieldName,
  type RuleFormValues,
} from "./ruleFormSchema.ts";
import {
  activityLevelName,
  formatWhenAt,
  isRuleNotFound,
  regionName,
  ruleDetailHref,
  typeName,
  valuesSummary,
} from "./ruleText.ts";

const t = tr.panelRules.form;

interface ConflictInfo {
  version: number;
  savedBy: string;
  savedAt: string;
}

// The box a summary link focuses: the wrapper of each field has this id
function fieldId(name: RuleFieldName): string {
  return `rule-field-${name}`;
}

const KIND_OPTIONS: SelectOption[] = APPLIES_TO_KINDS.map((kind) => ({
  value: kind,
  label: tr.panelRules.appliesToKinds[kind],
}));

function valueOptions(
  kind: "" | AppliesToKind,
  chronicConditions: readonly ListOption[],
): SelectOption[] {
  if (kind === "chronic_condition")
    return chronicConditions.map((item) => ({
      value: item.key,
      label: item.label,
    }));
  if (kind === "region")
    return RULE_REGIONS.map((key) => ({ value: key, label: regionName(key) }));
  if (kind === "activity_level")
    return RULE_ACTIVITY_LEVELS.map((key) => ({
      value: key,
      label: activityLevelName(key),
    }));
  return [];
}

// The cards of a new rule: only an intensity limit can be made (K-18); the other two say why not
const NEW_RULE_OPTIONS: readonly RuleTypeOption[] = [
  {
    value: "red_flag",
    title: t.type.options.red_flag.title,
    text: t.type.options.red_flag.text,
    disabledReason: t.type.disabledReasons.red_flag,
  },
  {
    value: "threshold",
    title: t.type.options.threshold.title,
    text: t.type.options.threshold.text,
    disabledReason: t.type.disabledReasons.threshold,
  },
  {
    value: "intensity_limit",
    title: t.type.options.intensity_limit.title,
    text: t.type.options.intensity_limit.text,
  },
];

interface RuleFormProps {
  // Absent = a new rule (XP-6b); present = editing that rule's newest version (XP-6a)
  rule?: Rule;
  chronicConditions: readonly ListOption[];
}

function RuleForm({ rule: loadedRule, chronicConditions }: RuleFormProps) {
  // The version the form was opened on is the base version of the save (K-16): later refetches never move it
  const [rule] = useState(loadedRule);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = rule === undefined;
  const [initial] = useState<RuleFormValues>(() =>
    rule ? valuesFromRule(rule) : emptyValues,
  );
  const [focusKey, setFocusKey] = useState(0);
  const [conflict, setConflict] = useState<ConflictInfo | null>(null);
  const [saveError, setSaveError] = useState<unknown>(null);
  const saveErrorRef = useRef<HTMLDivElement>(null);

  const form = useForm<RuleFormValues>({
    resolver: zodResolver(ruleFormSchema),
    defaultValues: initial,
    // The error summary takes focus, not the first field (tasarim-dili.md § 7.8)
    shouldFocusError: false,
  });
  const { control, handleSubmit, setError, trigger, setValue, formState } =
    form;
  const { errors, isDirty } = formState;
  const { dialog, markSaved } = useUnsavedChangesGuard(isDirty);

  const type = useWatch({ control, name: "type" });
  const appliesKind = useWatch({ control, name: "appliesKind" });
  const description = useWatch({ control, name: "description" });

  const mutation = useMutation({
    mutationFn: ({
      values,
      baseVersion,
    }: {
      values: RuleFormValues;
      baseVersion: number;
    }) => {
      const input = toSaveInput(
        values,
        rule?.type === "red_flag" ? rule.values.symptom.key : null,
      );
      if (!rule) {
        if (input.type !== "intensity_limit")
          throw new Error("Only an intensity limit can be created");
        return createRule(input);
      }
      return saveRule(rule.ruleKey, input, baseVersion);
    },
  });

  useEffect(() => {
    if (saveError) saveErrorRef.current?.focus();
  }, [saveError]);

  // A field that shows an error is checked again as it changes, so the error goes when it is fixed (§ 7.8)
  function changed<T>(name: RuleFieldName, onChange: (value: T) => void) {
    return (value: T) => {
      onChange(value);
      if (errors[name]) void trigger(name);
    };
  }

  function showServerFields(error: unknown): boolean {
    if (!isApiError(error) || error.code !== "ERR_INVALID_INPUT") return false;
    let placed = false;
    for (const [path, reason] of Object.entries(error.fields)) {
      const field = fieldOfServerPath(path);
      if (field === null) continue;
      setError(field, { message: serverFieldMessage(field, reason) });
      placed = true;
    }
    if (placed) setFocusKey((key) => key + 1);
    return placed;
  }

  async function submit(values: RuleFormValues) {
    setSaveError(null);
    try {
      const saved = await mutation.mutateAsync({
        values,
        baseVersion: conflict?.version ?? rule?.version ?? 1,
      });
      queryClient.setQueryData(ruleQueryKeys.detail(saved.ruleKey), saved);
      void queryClient.invalidateQueries({ queryKey: ["panel-rules", "list"] });
      void queryClient.invalidateQueries({
        queryKey: ruleQueryKeys.rule(saved.ruleKey),
        refetchType: "none",
      });
      toast(isNew ? t.created : t.saved);
      markSaved();
      void navigate(ruleDetailHref(saved.ruleKey));
    } catch (error) {
      if (isApiError(error) && error.code === "ERR_VERSION_CONFLICT" && rule) {
        // K-16: who saved which version comes from the answer's `conflict`; only an answer without it falls back
        // to reading the newest version
        if (error.conflict) {
          setConflict({
            version: error.conflict.currentVersion,
            savedBy: error.conflict.savedBy?.displayName ?? t.conflict.someone,
            savedAt: error.conflict.savedAt,
          });
          return;
        }
        try {
          const newest = await fetchRule(rule.ruleKey);
          setConflict({
            version: newest.version,
            savedBy: newest.savedBy.displayName,
            savedAt: newest.savedAt,
          });
        } catch (reloadError) {
          setSaveError(reloadError);
        }
        return;
      }
      if (!showServerFields(error)) setSaveError(error);
    }
  }

  function onSubmit() {
    void handleSubmit(submit, () => {
      setSaveError(null);
      setFocusKey((key) => key + 1);
    })();
  }

  function focusField(name: RuleFieldName) {
    // "Sınırlar" has no box of its own: the link leads to the first limit box
    const target = name === "limits" ? "maxSets" : name;
    document
      .getElementById(fieldId(target))
      ?.querySelector<HTMLElement>("input:not([disabled]), textarea, button")
      ?.focus();
  }

  // One link per problem; the two halves of "Koşul" are one link
  const summaryItems: ErrorSummaryItem[] = [];
  const labelOf: Record<RuleFieldName, string> = {
    type: t.summaryLabels.type,
    description: t.summaryLabels.description,
    painThreshold: t.summaryLabels.painThreshold,
    difficultyThreshold: t.summaryLabels.difficultyThreshold,
    appliesKind: t.summaryLabels.appliesTo,
    appliesKey: t.summaryLabels.appliesTo,
    limits: t.summaryLabels.limits,
    maxSets: t.maxSets,
    maxReps: t.maxReps,
    maxDuration: t.maxDuration,
  };
  for (const name of FIELD_ORDER) {
    if (!errors[name]) continue;
    if (name === "appliesKey" && errors.appliesKind) continue;
    summaryItems.push({
      name,
      label: labelOf[name],
      focus: () => focusField(name),
    });
  }

  const saveMessage = saveError ? messageForError(saveError) : null;
  const rulesKnown = type !== "";
  const nextVersion = (conflict?.version ?? rule?.version ?? 0) + 1;

  function renderStatus() {
    if (conflict && rule) {
      return (
        <VersionConflictAlert
          title={t.conflict.title}
          href={ruleDetailHref(rule.ruleKey, conflict.version)}
          linkText={t.conflict.openVersion(conflict.version)}
        >
          {t.conflict.text(
            conflict.savedBy,
            formatWhenAt(conflict.savedAt),
            conflict.version,
            nextVersion,
          )}
        </VersionConflictAlert>
      );
    }
    if (rule) {
      const s = t.statusBoxes.edit;
      const inForce = rule.inForce;
      return (
        <Alert tone="warning" icon="info" title={s.title(rule.version + 1)}>
          {inForce.isDraft
            ? s.draftText
            : s.approvedText(
                inForce.version,
                valuesSummary({ ...rule, values: inForce.values } as Rule),
              )}
        </Alert>
      );
    }
    return (
      <Alert tone="info" title={t.statusBoxes.create.title}>
        {t.statusBoxes.create.text}
      </Alert>
    );
  }

  const appliesError =
    errors.appliesKind?.message ?? errors.appliesKey?.message;
  const valueLabel =
    appliesKind === "" ? "" : tr.panelRules.appliesToValueLabels[appliesKind];

  return (
    <FormPage>
      <PageHeader
        back={
          rule
            ? { label: rule.description, href: ruleDetailHref(rule.ruleKey) }
            : { label: t.newBack, href: paths.panel.clinicalRules }
        }
        title={rule ? t.editTitle : t.newTitle}
        description={
          rule
            ? tr.panelRules.detail.versionLine(
                typeName(rule.type),
                rule.version,
              )
            : undefined
        }
      />

      {saveMessage ? (
        <Alert
          tone="danger"
          icon={iconForError(saveError)}
          title={saveMessage.title}
          announce
          focusRef={saveErrorRef}
        >
          {saveMessage.text}
        </Alert>
      ) : (
        <>
          {renderStatus()}
          <ErrorSummary items={summaryItems} focusKey={focusKey} />
        </>
      )}

      <form
        noValidate
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <FormSection title={t.sections.rule}>
          {isNew ? (
            <>
              <div id={fieldId("type")}>
                <Controller
                  control={control}
                  name="type"
                  render={({ field, fieldState }) => (
                    <RuleTypeCards
                      label={t.type.label}
                      options={NEW_RULE_OPTIONS}
                      value={field.value}
                      onChange={changed("type", field.onChange)}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </div>
              {!rulesKnown ? (
                <p className={styles.hint}>{t.type.pickToOpen}</p>
              ) : null}
            </>
          ) : rule ? (
            <TextField
              label={t.type.readOnlyLabel}
              value={typeName(rule.type)}
              isReadOnly
              description={t.type.readOnlyHelp}
            />
          ) : null}
          {rulesKnown ? (
            <div id={fieldId("description")}>
              <Controller
                control={control}
                name="description"
                render={({ field, fieldState }) => (
                  <DescriptionField
                    label={t.description.label}
                    help={t.description.help}
                    counter={t.description.counter(description.length)}
                    value={field.value}
                    onChange={changed("description", field.onChange)}
                    onBlur={field.onBlur}
                    inputRef={field.ref}
                    error={fieldState.error?.message}
                  />
                )}
              />
            </div>
          ) : null}
        </FormSection>

        {type === "threshold" ? (
          <FormSection
            title={t.sections.threshold}
            description={t.thresholdHelp}
          >
            <fieldset className={styles.fieldset}>
              <legend className="visually-hidden">
                {t.sections.threshold}
              </legend>
              <div className={styles.shortFields}>
                {(["painThreshold", "difficultyThreshold"] as const).map(
                  (name) => (
                    <div key={name} id={fieldId(name)}>
                      <Controller
                        control={control}
                        name={name}
                        render={({ field, fieldState }) => (
                          <TextField
                            label={
                              name === "painThreshold"
                                ? t.painThreshold
                                : t.difficultyThreshold
                            }
                            name={field.name}
                            value={field.value}
                            onChange={changed(name, field.onChange)}
                            onBlur={field.onBlur}
                            inputRef={field.ref}
                            inputMode="numeric"
                            autoComplete="off"
                            error={fieldState.error?.message}
                          />
                        )}
                      />
                    </div>
                  ),
                )}
              </div>
            </fieldset>
          </FormSection>
        ) : null}

        {type === "red_flag" && rule && rule.type === "red_flag" ? (
          <FormSection title={t.sections.symptom}>
            <TextField
              label={t.symptom}
              value={rule.values.symptom.label}
              isReadOnly
              description={t.symptomHelp}
            />
          </FormSection>
        ) : null}

        {type === "intensity_limit" ? (
          <>
            <FormSection title={t.sections.condition}>
              <div id={fieldId("appliesKind")}>
                <Controller
                  control={control}
                  name="appliesKind"
                  render={({ field }) => (
                    <SelectField
                      label={t.appliesTo}
                      options={KIND_OPTIONS}
                      value={field.value}
                      placeholder={t.choose}
                      error={appliesKind === "" ? appliesError : undefined}
                      onChange={(value) => {
                        field.onChange(value);
                        // The second list has other options: the old choice is dropped (ekranlar.md § 24.1)
                        setValue("appliesKey", "", { shouldDirty: true });
                        if (errors.appliesKind || errors.appliesKey)
                          void trigger(["appliesKind", "appliesKey"]);
                      }}
                    />
                  )}
                />
              </div>
              {appliesKind !== "" ? (
                <div id={fieldId("appliesKey")}>
                  <Controller
                    control={control}
                    name="appliesKey"
                    render={({ field }) => (
                      <SelectField
                        label={valueLabel}
                        options={valueOptions(appliesKind, chronicConditions)}
                        value={field.value}
                        placeholder={t.choose}
                        error={appliesError}
                        onChange={changed("appliesKey", field.onChange)}
                      />
                    )}
                  />
                </div>
              ) : null}
            </FormSection>

            <FormSection title={t.sections.limits} description={t.limitsHelp}>
              <fieldset
                className={styles.fieldset}
                aria-describedby={errors.limits ? "limits-error" : undefined}
              >
                <legend className="visually-hidden">{t.sections.limits}</legend>
                <div className={styles.shortFields}>
                  {(
                    [
                      ["maxSets", t.maxSets],
                      ["maxReps", t.maxReps],
                      ["maxDuration", t.maxDuration],
                    ] as const
                  ).map(([name, label]) => (
                    <div key={name} id={fieldId(name)}>
                      <Controller
                        control={control}
                        name={name}
                        render={({ field, fieldState }) => (
                          <TextField
                            label={label}
                            name={field.name}
                            value={field.value}
                            onChange={(value) => {
                              field.onChange(value);
                              if (errors[name] || errors.limits)
                                void trigger([
                                  "maxSets",
                                  "maxReps",
                                  "maxDuration",
                                  "limits",
                                ]);
                            }}
                            onBlur={field.onBlur}
                            inputRef={field.ref}
                            inputMode="numeric"
                            autoComplete="off"
                            unit={
                              name === "maxDuration" ? t.secondsUnit : undefined
                            }
                            error={fieldState.error?.message}
                          />
                        )}
                      />
                    </div>
                  ))}
                </div>
                {errors.limits ? (
                  <p id="limits-error" className={styles.groupError}>
                    <Icon name="error" size={1.25} />
                    <span>{errors.limits.message}</span>
                  </p>
                ) : null}
              </fieldset>
            </FormSection>
          </>
        ) : null}

        <FormActions>
          <Button
            type="submit"
            isPending={mutation.isPending}
            pendingText={t.saving}
          >
            {conflict ? t.saveAnyway : t.save}
          </Button>
          <Button
            variant="text"
            isDisabled={mutation.isPending}
            onPress={() =>
              void navigate(
                rule ? ruleDetailHref(rule.ruleKey) : paths.panel.clinicalRules,
              )
            }
          >
            {t.cancel}
          </Button>
        </FormActions>
      </form>
      {dialog}
    </FormPage>
  );
}

function FormSkeleton() {
  return (
    <Loading>
      <div className={styles.skeleton}>
        <Skeleton width="40%" height="2.25rem" />
        <Skeleton height="4rem" card />
        <Skeleton height="8rem" card />
        <Skeleton height="6rem" card />
      </div>
    </Loading>
  );
}

// XP-6 "Klinik kural formu" (ekranlar.md § 24): edit a rule's newest version or add an intensity limit (K-18)
export function RuleFormPage({ mode }: { mode: "new" | "edit" }) {
  const { ruleId = "" } = useParams();
  const isEdit = mode === "edit";
  const rule = useQuery({
    queryKey: ruleQueryKeys.form(ruleId),
    queryFn: ({ signal }) => fetchRule(ruleId, undefined, signal),
    enabled: isEdit,
    // Always the newest version when the form opens; no copy is kept after it closes
    staleTime: Infinity,
    gcTime: 0,
    refetchOnReconnect: false,
  });
  // The chronic-condition list of the specialist (read-only list of XP-5) feeds the "Rahatsızlık" choices
  const lists = useQuery({
    queryKey: ruleQueryKeys.list(UNFILTERED_RULES),
    queryFn: ({ signal }) => fetchRuleList(UNFILTERED_RULES, signal),
    staleTime: Infinity,
    refetchOnReconnect: false,
  });

  if (isEdit && rule.isError && isRuleNotFound(rule.error))
    return <RuleNotFound />;

  const failed =
    isEdit && !rule.data && rule.isError
      ? rule
      : !lists.data && lists.isError
        ? lists
        : null;
  if (failed) {
    return (
      <FormPage>
        <BackLink href={paths.panel.clinicalRules}>
          {tr.panelRules.detail.back}
        </BackLink>
        <ErrorState
          error={failed.error}
          onRetry={() => {
            if (isEdit && !rule.data) void rule.refetch();
            if (!lists.data) void lists.refetch();
          }}
        />
      </FormPage>
    );
  }
  if ((isEdit && !rule.data) || !lists.data) {
    return (
      <FormPage>
        <BackLink href={paths.panel.clinicalRules}>
          {tr.panelRules.detail.back}
        </BackLink>
        <FormSkeleton />
      </FormPage>
    );
  }

  // `key` restarts the form when another rule is opened
  return (
    <RuleForm
      key={isEdit ? ruleId : "new"}
      rule={isEdit ? rule.data : undefined}
      chronicConditions={lists.data.lists.chronicConditions.items}
    />
  );
}
