import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useLocation } from 'react-router';
import { fetchMe, signIn } from '../../api/auth.ts';
import { isApiError } from '../../api/client.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { Alert, type AlertTone } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import type { IconName } from '../../components/Icon.tsx';
import { PasswordField } from '../../components/PasswordField.tsx';
import { TextField } from '../../components/TextField.tsx';
import { TextLink } from '../../components/TextLink.tsx';
import { paths } from '../../routes.ts';
import { readSignInState } from '../../session/destination.ts';
import { startSession } from '../../session/sessionCache.ts';
import { useSession } from '../../session/useSession.ts';
import { tr } from '../../strings/tr.ts';
import {
  signInFieldMessage,
  signInOrder,
  signInSchema,
  type SignInOutput,
  type SignInValues,
} from './authSchemas.ts';
import styles from './AuthPage.module.css';

const t = tr.auth.signIn;

interface Notice {
  tone: AlertTone;
  icon: IconName;
  title: string;
  text: string;
}

// The answer of a sign-in request → the alert of ekranlar.md § 3.1 (a wrong email or password never says which)
function noticeFor(error: unknown): Notice {
  if (isApiError(error)) {
    if (error.code === 'ERR_INVALID_CREDENTIALS') return { tone: 'danger', icon: 'error', ...t.alerts.invalidCredentials };
    if (error.code === 'ERR_RATE_LIMITED') return { tone: 'warning', icon: 'warning', ...t.alerts.rateLimited };
    if (error.code === 'ERR_ACCOUNT_DEACTIVATED') return { tone: 'warning', icon: 'person_off', ...t.alerts.deactivated };
  }
  // Connection or server error: the GE-1b / GE-1c box
  return { tone: 'danger', icon: iconForError(error), ...messageForError(error) };
}

// AU-2 "Giriş yap" (ekranlar.md § 3). A signed-in user never sees this page: the guest guard moves them on.
export function SignInPage() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const titleId = useId();
  // AU-2d: the router state says the session ran out; the email is prefilled and the focus goes to the password
  const expired = readSignInState(location.state).expired === true;
  const endedEmail = useSession().data?.endedEmail ?? '';
  const rememberedEmail = expired ? endedEmail : '';

  const [notice, setNotice] = useState<Notice | null>(null);
  const [alertKey, setAlertKey] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  const alertRef = useRef<HTMLDivElement>(null);

  const form = useForm<SignInValues, unknown, SignInOutput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: rememberedEmail, password: '' },
    shouldFocusError: false,
  });
  const { control, handleSubmit, setError, setFocus, formState } = form;
  const errors = formState.errors;

  useEffect(() => {
    if (expired) setFocus(rememberedEmail ? 'password' : 'email');
  }, [expired, rememberedEmail, setFocus]);

  useEffect(() => {
    if (alertKey > 0) alertRef.current?.focus();
  }, [alertKey]);

  // gcTime 0: the typed secret does not stay in the mutation cache
  const mutation = useMutation({ mutationFn: signIn, gcTime: 0 });

  async function onValid(values: SignInOutput) {
    setNotice(null);
    try {
      const user = await mutation.mutateAsync(values);
      // The guest guard sends the user to the remembered page or their home (ekranlar.md § 3.1)
      // K-24: an expert or admin may still hold a temporary password; the session answer says so, so ask it before
      // any panel page renders (İP-34b)
      let sessionUser = user;
      if (user.role !== 'user') {
        try {
          sessionUser = (await fetchMe()) ?? user;
        } catch {
          // The sign-in worked; a failed re-read falls back to the sign-in answer (the first API call says the rest)
        }
      }
      startSession(queryClient, sessionUser);
    } catch (error) {
      if (isApiError(error) && error.code === 'ERR_INVALID_INPUT') {
        let placed = 0;
        for (const [field, reason] of Object.entries(error.fields)) {
          const message = signInFieldMessage(field, reason);
          if (message !== null && (signInOrder as readonly string[]).includes(field)) {
            setError(field as (typeof signInOrder)[number], { message });
            placed += 1;
          }
        }
        if (placed > 0) {
          setFocusKey((key) => key + 1);
          return;
        }
      }
      setNotice(noticeFor(error));
      setAlertKey((key) => key + 1);
    }
  }

  const summaryItems: ErrorSummaryItem[] = signInOrder
    .filter((name) => errors[name])
    .map((name) => ({
      name,
      label: tr.auth.fields[name],
      focus: () => setFocus(name),
    }));

  // A submit's own answer replaces the "Oturum doldu" notice
  const shown: Notice | null = notice ?? (expired ? { tone: 'info', icon: 'info', ...t.alerts.expired } : null);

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

          {shown ? (
            <Alert
              tone={shown.tone}
              icon={shown.icon}
              title={shown.title}
              // role="alert" only for what appears after the page opened, not for the notice present on load
              announce={notice !== null}
              focusRef={alertRef}
            >
              {shown.text}
            </Alert>
          ) : null}
          <ErrorSummary items={summaryItems} focusKey={focusKey} />

          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <TextField
                label={tr.auth.fields.email}
                name={field.name}
                type="email"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                autoComplete="email"
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                label={tr.auth.fields.password}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                autoComplete="current-password"
                error={fieldState.error?.message}
              />
            )}
          />
          <div>
            {/* AU-3 (İP-31/33b) has no route yet: the link goes to its future address and shows GE-2 until then */}
            <TextLink href={paths.resetRequest}>{t.forgotPassword}</TextLink>
          </div>

          <Button type="submit" fullWidth isPending={mutation.isPending} pendingText={t.submitting}>
            {t.submit}
          </Button>
          <p className={styles.footer}>
            {t.noAccount}
            <TextLink href={paths.signUp}>{t.signUpLink}</TextLink>
          </p>
        </form>
      </Card>
    </div>
  );
}
