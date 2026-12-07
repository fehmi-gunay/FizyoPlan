import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { signUp } from '../../api/auth.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { isApiError } from '../../api/client.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { Checkbox } from '../../components/Checkbox.tsx';
import { DateField, type DateParts } from '../../components/DateField.tsx';
import { birthYears, EMPTY_DATE_PARTS, toIsoDate } from '../../components/dateParts.ts';
import { Dialog } from '../../components/Dialog.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import { PasswordField } from '../../components/PasswordField.tsx';
import { TextField } from '../../components/TextField.tsx';
import { TextLink, TextLinkButton } from '../../components/TextLink.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { startSession } from '../../session/sessionCache.ts';
import { tr } from '../../strings/tr.ts';
import {
  signUpFieldMessage,
  signUpOrder,
  signUpSchema,
  type SignUpOutput,
  type SignUpValues,
} from './authSchemas.ts';
import styles from './AuthPage.module.css';

const t = tr.auth.signUp;

const defaultValues: SignUpValues = {
  firstName: '',
  lastName: '',
  birthDate: EMPTY_DATE_PARTS,
  email: '',
  password: '',
  kvkkConsent: false, // the consent is explicit: never ticked on its own (ekranlar.md § 2.1)
};

// Which lists of the date field get the red border (ekranlar.md § 2.1): the empty ones; "no such day" marks the day;
// a full date with an error (under 18) marks all three
function invalidPartsOf(parts: DateParts, message: string | undefined): Partial<Record<keyof DateParts, boolean>> | undefined {
  if (!message) return undefined;
  if (message === tr.auth.errors.birthDateNoSuchDay) return { day: true };
  const empty = { day: !parts.day, month: !parts.month, year: !parts.year };
  return empty.day || empty.month || empty.year ? empty : undefined;
}

// AU-1 "Kayıt ol" (ekranlar.md § 2). KAPSAM § 4.3 K-1: the server checks everything again.
export function SignUpPage() {
  const queryClient = useQueryClient();
  const titleId = useId();
  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  // Connection or server error: shown in place of the summary, typed values stay (ekranlar.md § 2.1)
  const [formError, setFormError] = useState<unknown>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);
  const years = birthYears(new Date().getFullYear());

  const form = useForm<SignUpValues, unknown, SignUpOutput>({
    resolver: zodResolver(signUpSchema),
    defaultValues,
    // The error summary takes focus, not the first field (tasarim-dili.md § 7.8)
    shouldFocusError: false,
  });
  const { control, handleSubmit, setError, setFocus, formState } = form;
  const errors = formState.errors;

  useEffect(() => {
    if (formError) formErrorRef.current?.focus();
  }, [formError]);

  // gcTime 0: the typed secret does not stay in the mutation cache
  const mutation = useMutation({ mutationFn: signUp, gcTime: 0 });

  async function onValid(values: SignUpOutput) {
    setFormError(null);
    const birthDate = toIsoDate(values.birthDate);
    if (birthDate === null) return;
    try {
      const user = await mutation.mutateAsync({
        firstName: values.firstName,
        lastName: values.lastName,
        birthDate,
        email: values.email,
        password: values.password,
        kvkkConsent: true,
      });
      // Sign-up signs the user in; the guest guard then opens Today (ekranlar.md § 2.1)
      toast(t.created);
      startSession(queryClient, user);
    } catch (error) {
      showServerError(error);
    }
  }

  function showServerError(error: unknown) {
    if (isApiError(error)) {
      if (error.code === 'ERR_AGE_RESTRICTED') {
        setError('birthDate', { message: tr.errors.byCode.ERR_AGE_RESTRICTED.text });
        setFocusKey((key) => key + 1);
        return;
      }
      if (error.code === 'ERR_EMAIL_EXISTS') {
        setError('email', { message: tr.errors.byCode.ERR_EMAIL_EXISTS.text });
        setFocusKey((key) => key + 1);
        return;
      }
      if (error.code === 'ERR_INVALID_INPUT') {
        let placed = 0;
        for (const [field, reason] of Object.entries(error.fields)) {
          const message = signUpFieldMessage(field, reason);
          if (message !== null && (signUpOrder as readonly string[]).includes(field)) {
            setError(field as (typeof signUpOrder)[number], { message });
            placed += 1;
          }
        }
        if (placed > 0) {
          setFocusKey((key) => key + 1);
          return;
        }
      }
    }
    setFormError(error);
  }

  const labels: Record<(typeof signUpOrder)[number], string> = {
    firstName: tr.auth.fields.firstName,
    lastName: tr.auth.fields.lastName,
    birthDate: tr.auth.fields.birthDate,
    email: tr.auth.fields.email,
    password: tr.auth.fields.password,
    kvkkConsent: tr.auth.fields.consent,
  };
  const summaryItems: ErrorSummaryItem[] = signUpOrder
    .filter((name) => errors[name])
    .map((name) => ({
      name,
      label: labels[name],
      focus: () => setFocus(name),
    }));

  // K-27: sign-up is limited like sign-in; the same warning as AU-2c (ekranlar.md § 3.1)
  const rateLimited = isApiError(formError) && formError.code === 'ERR_RATE_LIMITED';
  const formErrorMessage = rateLimited
    ? tr.auth.signIn.alerts.rateLimited
    : formError
      ? messageForError(formError)
      : null;

  return (
    <div className={styles.page}>
      <Card>
        <form
          aria-labelledby={titleId}
          noValidate
          className={styles.form}
          onSubmit={(event) => {
            void handleSubmit(onValid, () => {
              setFormError(null);
              setFocusKey((key) => key + 1);
            })(event);
          }}
        >
          <h1 id={titleId} className={styles.title}>
            {t.title}
          </h1>
          <p className={styles.intro}>{t.intro}</p>

          {formErrorMessage ? (
            <Alert
              tone={rateLimited ? 'warning' : 'danger'}
              icon={rateLimited ? 'warning' : iconForError(formError)}
              title={formErrorMessage.title}
              announce
              focusRef={formErrorRef}
            >
              {formErrorMessage.text}
            </Alert>
          ) : (
            <ErrorSummary items={summaryItems} focusKey={focusKey} />
          )}

          <Controller
            control={control}
            name="firstName"
            render={({ field, fieldState }) => (
              <TextField
                label={tr.auth.fields.firstName}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                autoComplete="given-name"
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="lastName"
            render={({ field, fieldState }) => (
              <TextField
                label={tr.auth.fields.lastName}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                autoComplete="family-name"
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="birthDate"
            render={({ field, fieldState }) => (
              <DateField
                ref={field.ref}
                legend={tr.auth.fields.birthDate}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                years={years}
                error={fieldState.error?.message}
                invalidParts={invalidPartsOf(field.value, fieldState.error?.message)}
              />
            )}
          />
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
                autoComplete="new-password"
                description={t.passwordHelp}
                error={fieldState.error?.message}
              />
            )}
          />
          <div className={styles.consentRow}>
            <Controller
              control={control}
              name="kvkkConsent"
              render={({ field, fieldState }) => (
                <Checkbox
                  name={field.name}
                  isSelected={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  error={fieldState.error?.message}
                >
                  {t.consent}
                </Checkbox>
              )}
            />
            <div>
              <TextLinkButton aria-haspopup="dialog" onPress={() => setDisclosureOpen(true)}>
                {t.readDisclosure}
              </TextLinkButton>
            </div>
          </div>

          <Button type="submit" fullWidth isPending={mutation.isPending} pendingText={t.submitting}>
            {t.submit}
          </Button>
          <p className={styles.footer}>
            {t.hasAccount}
            <TextLink href={paths.signIn}>{t.signInLink}</TextLink>
          </p>
        </form>
      </Card>

      <Dialog
        isOpen={disclosureOpen}
        onOpenChange={setDisclosureOpen}
        title={tr.auth.disclosure.title}
        scrollable
        actions={
          <Button variant="outline" onPress={() => setDisclosureOpen(false)}>
            {tr.auth.disclosure.close}
          </Button>
        }
      >
        <div className={styles.disclosure}>
          {tr.auth.disclosure.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
