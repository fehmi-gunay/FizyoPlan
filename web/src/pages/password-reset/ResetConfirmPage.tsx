import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { isApiError } from '../../api/client.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { confirmReset, requestReset } from '../../api/password-reset.ts';
import { Alert, type AlertTone } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import type { IconName } from '../../components/Icon.tsx';
import { PasswordField } from '../../components/PasswordField.tsx';
import { TextField } from '../../components/TextField.tsx';
import { TextLinkButton } from '../../components/TextLink.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { startSession } from '../../session/sessionCache.ts';
import { tr } from '../../strings/tr.ts';
import {
  confirmFieldMessage,
  confirmOrder,
  confirmSchema,
  type ConfirmOutput,
  type ConfirmValues,
} from './resetSchemas.ts';
import { formatWait, readResetState } from './resetState.ts';
import styles from './ResetPage.module.css';

const t = tr.reset.confirm;

interface Notice {
  tone: AlertTone;
  icon: IconName;
  title: string;
  text: string;
  // AU-4c: "Yeni kod gönder" inside the box
  offerNewCode?: boolean;
}

function noticeFor(error: unknown): Notice {
  if (isApiError(error)) {
    if (error.code === 'ERR_RESET_CODE_INVALID') {
      return { tone: 'warning', icon: 'warning', ...tr.errors.byCode.ERR_RESET_CODE_INVALID, offerNewCode: true };
    }
    if (error.code === 'ERR_RATE_LIMITED') return { tone: 'warning', icon: 'warning', ...tr.reset.request.rateLimited };
  }
  return { tone: 'danger', icon: iconForError(error), ...messageForError(error) };
}

// Seconds left until `deadline` (epoch ms); ticks once a second only while there is a wait
function useSecondsLeft(deadline: number): number {
  const [now, setNow] = useState(() => Date.now());
  const waiting = deadline > now;
  useEffect(() => {
    if (!waiting) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [waiting]);
  return Math.max(0, (deadline - now) / 1000);
}

// AU-4 "Şifre sıfırla" (ekranlar.md § 26): the code from the email and the new password. The email comes from AU-3
// in the router state; without it the page cannot work, so the visitor goes back to AU-3.
export function ResetConfirmPage() {
  const location = useLocation();
  const given = readResetState(location.state);
  if (!given) return <Navigate to={paths.resetRequest} replace />;
  return <ConfirmForm email={given.email} initialDeadline={given.resendAvailableAt ?? 0} />;
}

function ConfirmForm({ email, initialDeadline }: { email: string; initialDeadline: number }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const titleId = useId();
  const [deadline, setDeadline] = useState(initialDeadline);
  const secondsLeft = useSecondsLeft(deadline);
  const waiting = secondsLeft > 0;

  const [notice, setNotice] = useState<Notice | null>(null);
  const [alertKey, setAlertKey] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  const alertRef = useRef<HTMLDivElement>(null);

  const { control, handleSubmit, setError, setFocus, clearErrors, resetField, formState } = useForm<
    ConfirmValues,
    unknown,
    ConfirmOutput
  >({
    resolver: zodResolver(confirmSchema),
    defaultValues: { code: '', password: '', passwordRepeat: '' },
    shouldFocusError: false,
  });
  const errors = formState.errors;

  useEffect(() => {
    if (alertKey > 0) alertRef.current?.focus();
  }, [alertKey]);

  // gcTime 0: the typed secret does not stay in the mutation cache
  const confirmMutation = useMutation({ mutationFn: confirmReset, gcTime: 0 });
  const resendMutation = useMutation({ mutationFn: requestReset, gcTime: 0 });

  async function resend() {
    try {
      const answer = await resendMutation.mutateAsync(email);
      // The older code no longer works: the typed one goes, the passwords stay
      resetField('code', { defaultValue: '' });
      clearErrors();
      setNotice(null);
      setDeadline(Date.now() + answer.resendAfterSeconds * 1000);
      toast(t.resent);
      setFocus('code');
    } catch (error) {
      setNotice(noticeFor(error));
      setAlertKey((key) => key + 1);
    }
  }

  async function onValid(values: ConfirmOutput) {
    setNotice(null);
    try {
      const user = await confirmMutation.mutateAsync({ email, code: values.code, password: values.password });
      // The toast first, then the session: the guest guard moves the user to Bugün / XP-1 / AD-1
      toast(t.changed);
      startSession(queryClient, user);
    } catch (error) {
      if (isApiError(error)) {
        if (error.code === 'ERR_RESET_CODE_WRONG') {
          setError('code', { message: t.errors.codeWrong });
          setFocusKey((key) => key + 1);
          return;
        }
        if (error.code === 'ERR_INVALID_INPUT') {
          let placed = 0;
          for (const [field, reason] of Object.entries(error.fields)) {
            const message = confirmFieldMessage(field, reason);
            if (message !== null && (confirmOrder as readonly string[]).includes(field)) {
              setError(field as (typeof confirmOrder)[number], { message });
              placed += 1;
            }
          }
          if (placed > 0) {
            setFocusKey((key) => key + 1);
            return;
          }
        }
        if (error.code === 'ERR_RESET_CODE_INVALID') {
          // AU-4c: the code field empties, the passwords stay
          resetField('code', { defaultValue: '' });
          clearErrors('code');
        }
      }
      setNotice(noticeFor(error));
      setAlertKey((key) => key + 1);
    }
  }

  const summaryItems: ErrorSummaryItem[] = confirmOrder
    .filter((name) => errors[name])
    .map((name) => ({ name, label: t.fields[name], focus: () => setFocus(name) }));

  return (
    <div className={styles.page}>
      <Card>
        <form
          aria-labelledby={titleId}
          noValidate
          className={styles.form}
          onSubmit={(event) => {
            void handleSubmit(onValid, () => {
              setNotice(null);
              setFocusKey((key) => key + 1);
            })(event);
          }}
        >
          <h1 id={titleId} className={styles.title}>
            {t.title}
          </h1>

          <Alert tone="info" title={t.sentTitle}>
            {t.sentText(email)}
          </Alert>

          {notice ? (
            <Alert
              tone={notice.tone}
              icon={notice.icon}
              title={notice.title}
              announce
              focusRef={alertRef}
              action={
                notice.offerNewCode ? (
                  <Button
                    variant="outline"
                    onPress={() => {
                      void resend();
                    }}
                    isPending={resendMutation.isPending}
                    isDisabled={waiting}
                    pendingText={t.resending}
                  >
                    {t.newCode}
                  </Button>
                ) : undefined
              }
            >
              {notice.text}
            </Alert>
          ) : null}
          <ErrorSummary items={summaryItems} focusKey={focusKey} />

          <div className={styles.code}>
            <Controller
              control={control}
              name="code"
              render={({ field, fieldState }) => (
                <TextField
                  label={t.fields.code}
                  description={t.codeHelp}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  error={fieldState.error?.message}
                />
              )}
            />
          </div>

          <div className={styles.waitRow}>
            {waiting ? (
              <p className={styles.wait}>{t.waitLine(formatWait(secondsLeft))}</p>
            ) : (
              <TextLinkButton
                onPress={() => {
                  void resend();
                }}
                isPending={resendMutation.isPending}
              >
                {resendMutation.isPending ? t.resending : t.resend}
              </TextLinkButton>
            )}
            <span className={styles.hidden} aria-live="polite">
              {!waiting && deadline > 0 ? t.resendReady : ''}
            </span>
          </div>

          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t.fields.password}
                description={t.passwordHelp}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                autoComplete="new-password"
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="passwordRepeat"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t.fields.passwordRepeat}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                autoComplete="new-password"
                error={fieldState.error?.message}
              />
            )}
          />

          <Button type="submit" fullWidth isPending={confirmMutation.isPending} pendingText={t.submitting}>
            {t.submit}
          </Button>
          <p className={styles.footer}>
            {/* DECISION: a button, not a link, because the email must travel back in the router state (react-aria's
                link has no state option here) — chose a button that navigates over a plain link because AU-3a must
                come prefilled (ekranlar.md § 26.1 row 3.9); KAPSAM silent on the element */}
            <TextLinkButton onPress={() => void navigate(paths.resetRequest, { state: { email } })}>
              {t.changeEmail}
            </TextLinkButton>
          </p>
        </form>
      </Card>
    </div>
  );
}
