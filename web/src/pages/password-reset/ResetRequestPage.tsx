import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { isApiError } from '../../api/client.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { requestReset } from '../../api/password-reset.ts';
import { Alert, type AlertTone } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import type { IconName } from '../../components/Icon.tsx';
import { TextField } from '../../components/TextField.tsx';
import { TextLink } from '../../components/TextLink.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { requestFieldMessage, requestSchema, type RequestOutput, type RequestValues } from './resetSchemas.ts';
import { readResetState } from './resetState.ts';
import styles from './ResetPage.module.css';

const t = tr.reset.request;

interface Notice {
  tone: AlertTone;
  icon: IconName;
  title: string;
  text: string;
}

function noticeFor(error: unknown): Notice {
  if (isApiError(error) && error.code === 'ERR_RATE_LIMITED') {
    return { tone: 'warning', icon: 'warning', ...t.rateLimited };
  }
  // Connection or server error: the GE-1b / GE-1c box
  return { tone: 'danger', icon: iconForError(error), ...messageForError(error) };
}

// AU-3 "Şifremi unuttum" (ekranlar.md § 25). The same page follows for a known and an unknown email (K-23).
export function ResetRequestPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const titleId = useId();
  // Filled when the user comes back from AU-4 ("E-postayı değiştir")
  const given = readResetState(location.state)?.email ?? '';
  const [notice, setNotice] = useState<Notice | null>(null);
  const [alertKey, setAlertKey] = useState(0);
  const alertRef = useRef<HTMLDivElement>(null);

  const { control, handleSubmit, setError, setFocus } = useForm<RequestValues, unknown, RequestOutput>({
    resolver: zodResolver(requestSchema),
    defaultValues: { email: given },
    shouldFocusError: true,
  });

  useEffect(() => {
    if (alertKey > 0) alertRef.current?.focus();
  }, [alertKey]);

  const mutation = useMutation({ mutationFn: requestReset, gcTime: 0 });

  async function onValid(values: RequestOutput) {
    setNotice(null);
    try {
      const answer = await mutation.mutateAsync(values.email);
      void navigate(paths.resetCode, {
        state: { email: values.email, resendAvailableAt: Date.now() + answer.resendAfterSeconds * 1000 },
      });
    } catch (error) {
      if (isApiError(error) && error.code === 'ERR_INVALID_INPUT') {
        const message = requestFieldMessage('email', error.fields.email);
        if (message !== null) {
          setError('email', { message });
          setFocus('email');
          return;
        }
      }
      setNotice(noticeFor(error));
      setAlertKey((key) => key + 1);
    }
  }

  return (
    <div className={styles.page}>
      <Card>
        <form
          aria-labelledby={titleId}
          noValidate
          className={styles.form}
          onSubmit={(event) => {
            void handleSubmit(onValid, () => setNotice(null))(event);
          }}
        >
          <h1 id={titleId} className={styles.title}>
            {t.title}
          </h1>
          <p className={styles.intro}>{t.intro}</p>

          {notice ? (
            <Alert tone={notice.tone} icon={notice.icon} title={notice.title} announce focusRef={alertRef}>
              {notice.text}
            </Alert>
          ) : null}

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

          <Button type="submit" fullWidth isPending={mutation.isPending} pendingText={t.submitting}>
            {t.submit}
          </Button>
          <p className={styles.footer}>
            <TextLink href={paths.signIn}>{t.backToSignIn}</TextLink>
          </p>
        </form>
      </Card>
    </div>
  );
}
