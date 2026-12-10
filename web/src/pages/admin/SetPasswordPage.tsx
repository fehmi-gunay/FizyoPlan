import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate } from 'react-router';
import { z } from 'zod';
import { setFirstPassword } from '../../api/admin.ts';
import type { SessionUser } from '../../api/auth.ts';
import { isApiError } from '../../api/client.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import { PasswordField } from '../../components/PasswordField.tsx';
import { PageSkeleton } from '../../components/Skeleton.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { homeFor } from '../../session/destination.ts';
import { startSession } from '../../session/sessionCache.ts';
import { useSession } from '../../session/useSession.ts';
import { useSignOut } from '../../session/useSignOut.ts';
import { tr } from '../../strings/tr.ts';
import styles from './AdminPage.module.css';
import { displayName } from './format.ts';

const t = tr.admin.firstSignIn;

// K-1: at least 8 characters with a letter and a digit; at most 72 bytes (bcrypt ignores the rest)
const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, t.errors.rule)
      .regex(/\p{L}/u, t.errors.rule)
      .regex(/\d/, t.errors.rule)
      .refine((value) => new TextEncoder().encode(value).length <= 72, t.errors.tooLong),
    repeat: z.string().min(1, t.errors.repeatRequired),
  })
  .refine((values) => values.repeat === '' || values.newPassword === values.repeat, {
    path: ['repeat'],
    message: t.errors.mismatch,
  });

type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;
const order = ['newPassword', 'repeat'] as const;
const labels = { newPassword: t.newPassword, repeat: t.repeat } as const;

function FirstSignInForm({ user }: { user: SessionUser }) {
  const queryClient = useQueryClient();
  const { signOut, isPending: signingOut } = useSignOut();
  const [focusKey, setFocusKey] = useState(0);
  const [formError, setFormError] = useState<unknown>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);

  const form = useForm<Values, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', repeat: '' },
    shouldFocusError: false,
  });
  const { control, handleSubmit, setError, setFocus, formState } = form;

  useEffect(() => {
    if (formError) formErrorRef.current?.focus();
  }, [formError]);

  // gcTime 0: the typed password does not stay in the mutation cache
  const mutation = useMutation({ mutationFn: setFirstPassword, gcTime: 0 });

  function finish() {
    // The session answer now says the password is set: the guards open the user's own start page
    startSession(queryClient, { ...user, mustChangePassword: false });
  }

  async function onValid(values: Output) {
    setFormError(null);
    try {
      await mutation.mutateAsync(values.newPassword);
      toast(t.saved);
      finish();
    } catch (error) {
      if (isApiError(error)) {
        if (error.code === 'ERR_PASSWORD_SAME_AS_TEMPORARY') {
          setError('newPassword', { message: t.errors.sameAsTemporary });
          setFocusKey((key) => key + 1);
          return;
        }
        // The password was already set (another tab): nothing left to do here
        if (error.code === 'ERR_INVALID_STATE') {
          finish();
          return;
        }
        if (error.code === 'ERR_INVALID_INPUT' && error.fields.newPassword) {
          setError('newPassword', { message: error.fields.newPassword === 'too_big' ? t.errors.tooLong : t.errors.rule });
          setFocusKey((key) => key + 1);
          return;
        }
      }
      setFormError(error);
    }
  }

  const summaryItems: ErrorSummaryItem[] = order
    .filter((name) => formState.errors[name])
    .map((name) => ({ name, label: labels[name], focus: () => setFocus(name) }));
  const formErrorMessage = formError ? messageForError(formError) : null;

  const fullName = displayName({ title: user.title ?? null, firstName: user.firstName, lastName: user.lastName });

  return (
    <>
      {/* The logo is not a link: no other page may be opened before the password is set (ekranlar.md § 27.1) */}
      <header className={styles.firstBar}>
        <span className={styles.firstLogo}>{tr.appName}</span>
        <Button variant="outline" icon="logout" isPending={signingOut} onPress={signOut}>
          {t.signOut}
        </Button>
      </header>
      <main id="main-content" tabIndex={-1} className={styles.firstMain}>
        <div className={styles.firstCard}>
          <Card>
            <form
              noValidate
              aria-label={t.title}
              className={styles.firstForm}
              onSubmit={(event) => {
                void handleSubmit(onValid, () => {
                  setFormError(null);
                  setFocusKey((key) => key + 1);
                })(event);
              }}
            >
              <h1 className={styles.firstTitle}>{t.title}</h1>
              <Alert tone="info" title={fullName.trim() === '' ? t.welcomePlain : t.welcome(fullName)}>
                {t.welcomeText}
              </Alert>
              {formErrorMessage ? (
                <Alert tone="danger" icon={iconForError(formError)} title={formErrorMessage.title} announce focusRef={formErrorRef}>
                  {formErrorMessage.text}
                </Alert>
              ) : (
                <ErrorSummary items={summaryItems} focusKey={focusKey} />
              )}
              <Controller
                control={control}
                name="newPassword"
                render={({ field, fieldState }) => (
                  <PasswordField
                    label={t.newPassword}
                    description={t.newPasswordHelp}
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
                name="repeat"
                render={({ field, fieldState }) => (
                  <PasswordField
                    label={t.repeat}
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
              <Button type="submit" fullWidth isPending={mutation.isPending} pendingText={t.submitting}>
                {t.submit}
              </Button>
            </form>
          </Card>
        </div>
      </main>
    </>
  );
}

// AU-5 "Yeni şifre (uzmanın ilk girişi)" (ekranlar.md § 27): an expert (or the seeded admin) who signed in with a
// temporary password sets their own before any panel page opens (K-24). The route guards send every address here
// while the session says `mustChangePassword`.
export function SetPasswordPage() {
  const session = useSession();
  if (session.isPending) {
    return (
      <main id="main-content" tabIndex={-1} className={styles.firstMain}>
        <PageSkeleton />
      </main>
    );
  }
  if (session.isError) {
    return (
      <main id="main-content" tabIndex={-1} className={styles.firstMain}>
        <ErrorState error={session.error} onRetry={() => void session.refetch()} />
      </main>
    );
  }
  const user = session.data.user;
  if (!user) return <Navigate to={paths.signIn} replace state={{}} />;
  if (!user.mustChangePassword) return <Navigate to={homeFor(user)} replace />;
  return <FirstSignInForm user={user} />;
}
