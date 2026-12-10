import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { createExpert, fetchUsers, type ExpertAccount } from '../../api/admin.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { isApiError, type FieldErrors } from '../../api/client.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { ErrorSummary, type ErrorSummaryItem } from '../../components/ErrorSummary.tsx';
import { FormActions, FormPage, FormSection } from '../../components/panel/FormPage.tsx';
import { useUnsavedChangesGuard } from '../../components/panel/useUnsavedChangesGuard.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { TextField } from '../../components/TextField.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import styles from './AdminPage.module.css';
import { expertPath } from './format.ts';

const t = tr.admin.expertForm;
const e = t.errors;

// KAPSAM § 6 limits; the server checks them again
const schema = z.object({
  title: z.string().trim().max(30, e.titleTooLong),
  firstName: z.string().trim().min(1, e.firstNameRequired).max(50, e.firstNameTooLong),
  lastName: z.string().trim().min(1, e.lastNameRequired).max(50, e.lastNameTooLong),
  email: z.string().trim().min(1, e.emailRequired).max(254, e.emailTooLong).pipe(z.email(e.emailInvalid)),
});

type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;

const fieldOrder = ['title', 'firstName', 'lastName', 'email'] as const;
type FieldName = (typeof fieldOrder)[number];
const labels: Record<FieldName, string> = {
  title: t.fields.title,
  firstName: t.fields.firstName,
  lastName: t.fields.lastName,
  email: t.fields.email,
};

function serverFieldMessage(field: string, reason: FieldErrors[string]): string | null {
  switch (field) {
    case 'title':
      return e.titleTooLong;
    case 'firstName':
      return reason === 'too_big' ? e.firstNameTooLong : e.firstNameRequired;
    case 'lastName':
      return reason === 'too_big' ? e.lastNameTooLong : e.lastNameRequired;
    case 'email':
      return reason === 'required' ? e.emailRequired : reason === 'too_big' ? e.emailTooLong : e.emailInvalid;
    default:
      return null;
  }
}

// What the detail page needs from the form: the account was made but the temporary password email did not go out
export interface ExpertCreatedState {
  emailNotSent?: boolean;
}

// AD-3a "Yeni uzman hesabı" (ekranlar.md § 36.1). K-24: the temporary password goes out by email; the role is set by
// the server, never sent.
export function ExpertFormPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [focusKey, setFocusKey] = useState(0);
  // Connection or server error: shown in place of the summary, what was typed stays
  const [formError, setFormError] = useState<unknown>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);

  const form = useForm<Values, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', firstName: '', lastName: '', email: '' },
    shouldFocusError: false,
  });
  const { control, handleSubmit, setError, setFocus, formState } = form;
  const { dialog, markSaved } = useUnsavedChangesGuard(formState.isDirty);

  useEffect(() => {
    if (formError) formErrorRef.current?.focus();
  }, [formError]);

  const mutation = useMutation({ mutationFn: createExpert, gcTime: 0 });
  // The button stays pending while the account is looked up after ERR_EMAIL_NOT_SENT
  const [lookingUp, setLookingUp] = useState(false);

  function open(account: ExpertAccount | { id: number }, state?: ExpertCreatedState) {
    markSaved();
    void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    void navigate(expertPath(account.id), { state });
  }

  // ERR_EMAIL_NOT_SENT answers only a code: the account exists, so its id is looked up by its email (the list
  // search matches names and emails) and the detail page opens (ekranlar.md § 36.1, İP-34b brief)
  async function openAfterEmailFailure(email: string) {
    try {
      const list = await fetchUsers({
        q: email,
        role: 'expert',
        account: 'all',
        sort: 'createdAt',
        order: 'desc',
        page: 1,
        pageSize: 1,
      });
      const found = list.items.find((item) => item.email.toLowerCase() === email.toLowerCase());
      if (found) {
        open(found, { emailNotSent: true });
        return;
      }
    } catch {
      // The account exists either way: fall through to the list
    }
    // DECISION: the new account could not be found by its email — chose the list (where it shows as "İlk giriş
    // bekleniyor") over staying on the form because the account exists and a second submit would only fail
    markSaved();
    void navigate(paths.panel.users);
  }

  async function onValid(values: Output) {
    setFormError(null);
    try {
      const account = await mutation.mutateAsync({
        title: values.title,
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
      });
      toast(t.created);
      open(account);
    } catch (error) {
      if (isApiError(error)) {
        if (error.code === 'ERR_EMAIL_NOT_SENT') {
          setLookingUp(true);
          await openAfterEmailFailure(values.email);
          return;
        }
        if (error.code === 'ERR_EMAIL_EXISTS') {
          setError('email', { message: e.emailExists });
          setFocusKey((key) => key + 1);
          return;
        }
        if (error.code === 'ERR_INVALID_INPUT') {
          let placed = 0;
          for (const [field, reason] of Object.entries(error.fields)) {
            const message = serverFieldMessage(field, reason);
            if (message !== null && (fieldOrder as readonly string[]).includes(field)) {
              setError(field as FieldName, { message });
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
  }

  const summaryItems: ErrorSummaryItem[] = fieldOrder
    .filter((name) => formState.errors[name])
    .map((name) => ({ name, label: labels[name], focus: () => setFocus(name) }));

  const formErrorMessage = formError ? messageForError(formError) : null;

  return (
    <FormPage>
      <PageHeader title={t.title} back={{ label: t.back, href: paths.panel.users }} />
      <Alert tone="info" title={t.info.title}>
        {t.info.text}
      </Alert>
      <form
        noValidate
        aria-label={t.title}
        onSubmit={(event) => {
          void handleSubmit(onValid, () => {
            setFormError(null);
            setFocusKey((key) => key + 1);
          })(event);
        }}
      >
        <div className={styles.formStack}>
          {formErrorMessage ? (
            <Alert tone="danger" icon={iconForError(formError)} title={formErrorMessage.title} announce focusRef={formErrorRef}>
              {formErrorMessage.text}
            </Alert>
          ) : (
            <ErrorSummary items={summaryItems} focusKey={focusKey} />
          )}
          <FormSection title={t.section}>
            <Controller
              control={control}
              name="title"
              render={({ field, fieldState }) => (
                <TextField
                  label={t.fields.title}
                  optional
                  description={t.fields.titleHelp}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="firstName"
              render={({ field, fieldState }) => (
                <TextField
                  label={t.fields.firstName}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  autoComplete="off"
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="lastName"
              render={({ field, fieldState }) => (
                <TextField
                  label={t.fields.lastName}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  autoComplete="off"
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="email"
              render={({ field, fieldState }) => (
                <TextField
                  label={t.fields.email}
                  type="email"
                  description={t.fields.emailHelp}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  autoComplete="off"
                  error={fieldState.error?.message}
                />
              )}
            />
          </FormSection>
          <FormActions>
            <ButtonLink href={paths.panel.users} variant="text">
              {t.cancel}
            </ButtonLink>
            <Button type="submit" isPending={mutation.isPending || lookingUp} pendingText={t.submitting}>
              {t.submit}
            </Button>
          </FormActions>
        </div>
      </form>
      {dialog}
    </FormPage>
  );
}
