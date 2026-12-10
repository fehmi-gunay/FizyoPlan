import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '../../api/client.ts';
import { profileQueryKeys, saveName, type Profile } from '../../api/profile.ts';
import { messageForError } from '../../api/errorMessages.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button } from '../../components/Button.tsx';
import { TextField } from '../../components/TextField.tsx';
import { toast } from '../../components/toastQueue.ts';
import { sessionQueryKey, type Session } from '../../session/session.ts';
import { tr } from '../../strings/tr.ts';
import styles from './Profile.module.css';

const t = tr.profile.nameForm;
const MAX = 50;

type Field = 'firstName' | 'lastName';
type FieldMessages = Partial<Record<Field, string>>;

function check(first: string, last: string): FieldMessages {
  const errors: FieldMessages = {};
  if (first.trim() === '') errors.firstName = t.firstNameRequired;
  else if (first.trim().length > MAX) errors.firstName = t.firstNameTooLong;
  if (last.trim() === '') errors.lastName = t.lastNameRequired;
  else if (last.trim().length > MAX) errors.lastName = t.lastNameTooLong;
  return errors;
}

// The server's field reasons (400 ERR_INVALID_INPUT) in the same texts
function fromServer(fields: Record<string, string>): FieldMessages {
  const errors: FieldMessages = {};
  if (fields.firstName) errors.firstName = fields.firstName === 'too_big' ? t.firstNameTooLong : t.firstNameRequired;
  if (fields.lastName) errors.lastName = fields.lastName === 'too_big' ? t.lastNameTooLong : t.lastNameRequired;
  return errors;
}

interface NameEditorProps {
  firstName: string;
  lastName: string;
  // Called after the form closes (saved or cancelled): the page returns focus to "Düzenle"
  onClose: () => void;
}

// ST-1b / ST-1c: the "Ad soyad" row turns into two fields. "Vazgeç" restores the old name without asking.
export function NameEditor({ firstName, lastName, onClose }: NameEditorProps) {
  const client = useQueryClient();
  const [first, setFirst] = useState(firstName);
  const [last, setLast] = useState(lastName);
  const [errors, setErrors] = useState<FieldMessages>({});
  const firstRef = useRef<HTMLInputElement>(null);
  const lastRef = useRef<HTMLInputElement>(null);

  const focusFirstError = (found: FieldMessages) => {
    // Focus waits one frame: the invalid state is drawn first
    requestAnimationFrame(() => (found.firstName ? firstRef : lastRef).current?.focus());
  };

  const mutation = useMutation({
    mutationFn: saveName,
    onSuccess: (user) => {
      // The profile circle's initials change at once: the session user carries the name
      const session = client.getQueryData<Session>(sessionQueryKey);
      if (session?.user) {
        client.setQueryData<Session>(sessionQueryKey, { ...session, user: { ...session.user, ...user } });
      }
      client.setQueryData<Profile>(profileQueryKeys.profile, (old) => (old ? { ...old, user: { ...old.user, ...user } } : old));
      void client.invalidateQueries({ queryKey: profileQueryKeys.data });
      toast(t.saved);
      onClose();
    },
    onError: (error) => {
      if (isApiError(error) && error.status === 400 && error.code === 'ERR_INVALID_INPUT') {
        const found = fromServer(error.fields);
        if (Object.keys(found).length > 0) {
          setErrors(found);
          focusFirstError(found);
        }
      }
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const found = check(first, last);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstError(found);
      return;
    }
    mutation.mutate({ firstName: first.trim(), lastName: last.trim() });
  };

  // A failure that is not a field message (connection, server) stays visible in the form
  const generalError = mutation.isError && Object.keys(errors).length === 0 ? messageForError(mutation.error) : null;

  return (
    <form aria-label={tr.profile.personal.editLabel} className={styles.nameForm} onSubmit={onSubmit} noValidate>
      <TextField
        label={t.firstName}
        value={first}
        onChange={setFirst}
        error={errors.firstName}
        inputRef={firstRef}
        autoComplete="given-name"
        autoFocus
      />
      <TextField
        label={t.lastName}
        value={last}
        onChange={setLast}
        error={errors.lastName}
        inputRef={lastRef}
        autoComplete="family-name"
      />
      {generalError ? (
        <Alert tone="danger" title={generalError.title} announce>
          {generalError.text}
        </Alert>
      ) : null}
      <div className={styles.formActions}>
        <Button variant="text" onPress={onClose} isDisabled={mutation.isPending}>
          {t.cancel}
        </Button>
        <Button type="submit" isPending={mutation.isPending} pendingText={t.saving}>
          {t.save}
        </Button>
      </div>
    </form>
  );
}
