import { useMutation, useQueryClient } from '@tanstack/react-query';
import { signOut } from '../api/auth.ts';
import { messageForError } from '../api/errorMessages.ts';
import { toast } from '../components/toastQueue.ts';
import { tr } from '../strings/tr.ts';
import { sessionQueryKey, type Session } from './session.ts';

// "Çıkış yap": ends the session on the server, then the cache says nobody is signed in and the route guards send
// the user to /giris (ekranlar.md § 13). The other cached data is dropped on the sign-in page.
export function useSignOut() {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      client.setQueryData<Session>(sessionQueryKey, { user: null, endedBy: 'signout' });
      toast(tr.auth.signedOut);
    },
    // DECISION: sign-out failed (no connection) — chose staying signed in and a short toast over pretending the
    // session ended, because the cookie is still valid on the server; KAPSAM silent
    onError: (error) => toast(messageForError(error).title),
  });
  return { signOut: () => mutation.mutate(), isPending: mutation.isPending };
}
