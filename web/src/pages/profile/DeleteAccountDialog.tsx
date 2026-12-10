import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { deleteAccount } from '../../api/profile.ts';
import { isApiError } from '../../api/client.ts';
import { messageForError } from '../../api/errorMessages.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { Dialog } from '../../components/Dialog.tsx';
import { PasswordField } from '../../components/PasswordField.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { accountDeletedState } from '../landing/state.ts';
import styles from './Profile.module.css';

const t = tr.profile.data.dialog;

interface DeleteAccountDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

// ST-3b/c/d: the confirmation window. KAPSAM § 4.7 K-22: the account password is asked, everything is deleted at
// once, the session ends. A wrong password keeps the window open (the 401 here is not "session over").
export function DeleteAccountDialog({ isOpen, onOpenChange }: DeleteAccountDialogProps) {
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const fieldRef = useRef<HTMLInputElement>(null);
  const [focusField, setFocusField] = useState(0);

  // Focus goes back to the field after a wrong or empty answer (ST-3c)
  useEffect(() => {
    if (focusField > 0) fieldRef.current?.focus();
  }, [focusField]);

  const mutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      // LA-1c: the landing page ends the session in the cache when it reads this state. Ending it here would make
      // the route guard redirect to the sign-in page before this navigation is drawn. `replace` drops ST-3 from
      // the history, so the back button does not return to it.
      void navigate(paths.landing, { replace: true, state: accountDeletedState });
    },
    onError: (error) => {
      if (isApiError(error) && error.code === 'ERR_INVALID_CREDENTIALS') {
        setTyped('');
        setFieldError(t.wrong);
        setFocusField((n) => n + 1);
      } else if (isApiError(error) && error.code === 'ERR_INVALID_INPUT') {
        setFieldError(t.emptyField);
        setFocusField((n) => n + 1);
      }
    },
  });

  const close = (open: boolean) => {
    // The window stays while the deletion runs
    if (mutation.isPending) return;
    if (!open) {
      setTyped('');
      setFieldError(undefined);
      mutation.reset();
    }
    onOpenChange(open);
  };

  const submit = () => {
    if (mutation.isPending) return;
    if (typed === '') {
      mutation.reset();
      setFieldError(t.emptyField);
      setFocusField((n) => n + 1);
      return;
    }
    setFieldError(undefined);
    mutation.mutate(typed);
  };

  const failure = mutation.error;
  const rateLimited = isApiError(failure) && failure.code === 'ERR_RATE_LIMITED';
  // Field errors (wrong or empty value) are shown at the field, never as a box
  const fieldFailure = isApiError(failure) && (failure.code === 'ERR_INVALID_CREDENTIALS' || failure.code === 'ERR_INVALID_INPUT');
  const otherFailure = mutation.isError && !rateLimited && !fieldFailure ? messageForError(failure) : null;

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={close}
      title={t.title}
      actions={
        <>
          <Button variant="outline" onPress={() => close(false)} isDisabled={mutation.isPending} autoFocus>
            {t.cancel}
          </Button>
          <Button variant="danger" icon="delete" onPress={submit} isPending={mutation.isPending} pendingText={t.deleting}>
            {t.confirm}
          </Button>
        </>
      }
    >
      <form
        className={styles.dialogStack}
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          submit();
        }}
      >
        <p>{t.text}</p>
        <PasswordField
          label={t.field}
          description={t.help}
          value={typed}
          onChange={(value) => {
            // The field error stays while the user types; the next submit clears it
            setTyped(value);
          }}
          error={fieldError}
          inputRef={fieldRef}
          autoComplete="current-password"
        />
        {rateLimited ? (
          <Alert tone="warning" title={messageForError(failure).title} announce>
            {messageForError(failure).text}
          </Alert>
        ) : null}
        {otherFailure ? (
          <Alert tone="danger" title={otherFailure.title} announce>
            {otherFailure.text}
          </Alert>
        ) : null}
      </form>
    </Dialog>
  );
}
