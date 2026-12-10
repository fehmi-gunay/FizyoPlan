import { useId, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { FieldError, Label, Radio, RadioGroup, Text, TextArea, TextField } from 'react-aria-components';
import { isApiError } from '../../api/client.ts';
import { NOTE_MAX, saveDecision, type DecisionEntry, type DecisionValue } from '../../api/panel-review.ts';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Icon } from '../../components/Icon.tsx';
import { toast } from '../../components/toastQueue.ts';
import { commonStrings } from '../../strings/common.ts';
import { panelReviewStrings } from '../../strings/panel-review.ts';
import { formatDateTime } from './format.ts';
import styles from './DecisionCard.module.css';
import { DecisionBadge } from './StatusBadge.tsx';

const t = panelReviewStrings.panelReview.decision;

interface DecisionCardProps {
  planId: number;
  decisions: readonly DecisionEntry[];
  // Only an expert decides (K-19); an admin reads
  canDecide: boolean;
  // Called with the new list of every expert's decision after a save
  onSaved: (decisions: DecisionEntry[]) => void;
}

function DecisionLine({ entry }: { entry: DecisionEntry }) {
  return (
    <div className={styles.line}>
      <DecisionBadge decision={entry.decision} />
      <p className={styles.meta}>
        {entry.expert.displayName} · {formatDateTime(entry.decidedAt)}
      </p>
      {entry.note ? <p className={styles.noteText}>{entry.note}</p> : null}
    </div>
  );
}

// Uzman kararı kartı (tasarim-dili.md § 7.34, ekranlar.md § 21): one decision per expert, changeable (K-19).
export function DecisionCard({ planId, decisions, canDecide, onSaved }: DecisionCardProps) {
  const titleId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const mine = decisions.find((entry) => entry.mine);
  const others = decisions.filter((entry) => !entry.mine);

  const [editing, setEditing] = useState(false);
  const [decision, setDecision] = useState<DecisionValue | ''>('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ decision?: string; note?: string }>({});
  const groupRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const save = useMutation({
    mutationFn: (input: { decision: DecisionValue; note: string }) => saveDecision(planId, input),
    onSuccess: (next) => {
      setEditing(false);
      onSaved(next);
      toast(t.saved);
      // The card's heading takes the focus after a save (§ 7.34)
      requestAnimationFrame(() => {
        const heading = sectionRef.current?.querySelector<HTMLElement>('h2');
        if (!heading) return;
        heading.tabIndex = -1;
        heading.focus();
      });
    },
    onError: (error) => {
      // The server's field errors show under the field (the same texts as the page's own check)
      if (isApiError(error) && error.code === 'ERR_INVALID_INPUT') {
        setErrors({
          decision: error.fields.decision ? t.errors.required : undefined,
          note: error.fields.note ? t.errors.tooLong : undefined,
        });
      }
    },
  });

  const showForm = canDecide && (!mine || editing);

  function startEdit() {
    if (!mine) return;
    setDecision(mine.decision);
    setNote(mine.note ?? '');
    setErrors({});
    save.reset();
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setErrors({});
    save.reset();
  }

  function submit() {
    const next: { decision?: string; note?: string } = {};
    if (decision === '') next.decision = t.errors.required;
    if ([...note].length > NOTE_MAX) next.note = t.errors.tooLong;
    setErrors(next);
    if (next.decision) {
      groupRef.current?.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }
    if (next.note) {
      noteRef.current?.focus();
      return;
    }
    if (decision === '') return;
    save.mutate({ decision, note });
  }

  const serverFailure = save.isError && !(isApiError(save.error) && save.error.code === 'ERR_INVALID_INPUT');

  return (
    <section ref={sectionRef} aria-labelledby={titleId}>
      <Card dense>
      <div className={styles.card}>
        <CardTitle id={titleId}>{canDecide ? t.title : t.titleAdmin}</CardTitle>

        {canDecide ? null : (
          <>
            <p className={styles.secondary}>{t.adminOnlyExpert}</p>
            {decisions.length === 0 ? (
              <p className={styles.secondary}>{t.noDecisions}</p>
            ) : (
              <div className={styles.list}>
                {decisions.map((entry) => (
                  <DecisionLine key={`${entry.expert.displayName}-${entry.decidedAt}`} entry={entry} />
                ))}
              </div>
            )}
          </>
        )}

        {canDecide && mine && !editing ? (
          <>
            <div className={styles.line}>
              <DecisionBadge decision={mine.decision} />
              <p className={styles.meta}>
                {mine.expert.displayName} · {formatDateTime(mine.decidedAt)}
              </p>
            </div>
            <div className={styles.noteBlock}>
              {mine.note ? (
                <>
                  <p className={styles.noteLabel}>{t.noteTitle}</p>
                  <p className={styles.noteText}>{mine.note}</p>
                </>
              ) : (
                <p className={styles.secondary}>{t.noNote}</p>
              )}
            </div>
            <Button variant="outline" icon="edit" fullWidth onPress={startEdit}>
              {t.change}
            </Button>
          </>
        ) : null}

        {showForm ? (
          <form
            className={styles.form}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <div ref={groupRef}>
              <RadioGroup
                aria-label={t.group}
                value={decision === '' ? null : decision}
                onChange={(value) => {
                  setDecision(value as DecisionValue);
                  setErrors((current) => ({ ...current, decision: undefined }));
                }}
                isInvalid={Boolean(errors.decision)}
                validationBehavior="aria"
                orientation="horizontal"
                className={styles.group}
              >
                <Label className={styles.question}>{t.question}</Label>
                <div className={styles.segments}>
                  {(['suitable', 'not_suitable'] as const).map((value) => (
                    <Radio key={value} value={value} className={styles.segment}>
                      {({ isSelected }) => (
                        <>
                          {isSelected ? <Icon name="check" size={1.25} /> : null}
                          {value === 'suitable' ? t.suitable : t.notSuitable}
                        </>
                      )}
                    </Radio>
                  ))}
                </div>
                <FieldError className={styles.error}>
                  <Icon name="error" size={1.25} />
                  <span>{errors.decision}</span>
                </FieldError>
              </RadioGroup>
            </div>

            <TextField
              value={note}
              onChange={(value) => {
                setNote(value);
                setErrors((current) => ({ ...current, note: undefined }));
              }}
              isInvalid={Boolean(errors.note)}
              validationBehavior="aria"
              className={styles.field}
            >
              <Label className={styles.noteFieldLabel}>
                {t.noteLabel}
                <span className={styles.optional}> {commonStrings.form.optional}</span>
              </Label>
              <TextArea ref={noteRef} rows={4} className={styles.textarea} />
              <div className={styles.helpRow}>
                <Text slot="description" className={styles.help}>
                  {t.noteHelp}
                </Text>
                <span className={styles.counter} aria-hidden="true">
                  {t.noteCounter([...note].length)}
                </span>
              </div>
              <FieldError className={styles.error}>
                <Icon name="error" size={1.25} />
                <span>{errors.note}</span>
              </FieldError>
            </TextField>

            <p className={styles.caption}>{t.keepsPlan}</p>

            {serverFailure ? <ErrorState error={save.error} onRetry={submit} /> : null}

            <div className={editing ? styles.actionsEdit : styles.actions}>
              {editing ? (
                <Button variant="text" onPress={cancelEdit} isDisabled={save.isPending}>
                  {t.cancel}
                </Button>
              ) : null}
              <Button type="submit" isPending={save.isPending} pendingText={t.saving} fullWidth={!editing}>
                {editing ? t.saveChange : t.save}
              </Button>
            </div>
          </form>
        ) : null}

        {canDecide && others.length > 0 ? (
          <div className={styles.others}>
            <h3 className={styles.othersTitle}>{t.others}</h3>
            <div className={styles.list}>
              {others.map((entry) => (
                <DecisionLine key={`${entry.expert.displayName}-${entry.decidedAt}`} entry={entry} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
      </Card>
    </section>
  );
}
