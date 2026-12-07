import { tr, type Message } from '../strings/tr.ts';
import { isApiError, type FieldReason } from './client.ts';

const byCode: Record<string, Message> = tr.errors.byCode;

// Turns any error into the Turkish message to show. The API sends codes, never text.
export function messageForError(error: unknown): Message {
  if (!isApiError(error)) return tr.errors.unknown;
  if (error.isConnectionError) return tr.ge1.connection;
  return byCode[error.code] ?? tr.errors.unknown;
}

// A field error from the API (`fields`): one of four reasons. A reason outside the contract gets the fallback.
export function messageForFieldReason(reason: FieldReason | string | undefined): string {
  switch (reason) {
    case 'required':
    case 'invalid':
    case 'too_small':
    case 'too_big':
      return tr.fieldErrors[reason];
    default:
      return tr.fieldErrors.unknown;
  }
}

// The icon an error block shows: no connection gets its own icon (ekranlar.md § 12.1)
export function iconForError(error: unknown): 'wifi_off' | 'error' {
  return isApiError(error) && error.isConnectionError ? 'wifi_off' : 'error';
}
