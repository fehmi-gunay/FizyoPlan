import { iconForError, messageForError } from '../api/errorMessages.ts';
import { tr } from '../strings/tr.ts';
import { Alert } from './Alert.tsx';
import { Button } from './Button.tsx';

interface ErrorStateProps {
  error: unknown;
  // "Tekrar dene": usually the query's refetch
  onRetry?: () => void;
}

// Connection or server error in place of the content; the shell stays (tasarim-dili.md § 7.21, ekranlar.md § 12.1)
export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const message = messageForError(error);
  return (
    <Alert
      tone="danger"
      icon={iconForError(error)}
      title={message.title}
      action={
        onRetry ? (
          <Button variant="outline" icon="refresh" onPress={onRetry}>
            {tr.common.retry}
          </Button>
        ) : undefined
      }
    >
      {message.text}
    </Alert>
  );
}
