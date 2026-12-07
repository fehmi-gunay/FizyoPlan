import { useMutation, useQueryClient } from '@tanstack/react-query';
import { signOut } from '../api/auth.ts';
import { isApiError } from '../api/client.ts';
import { messageForError } from '../api/errorMessages.ts';
import { SIGN_OUT_KEY } from '../api/queryClient.ts';
import { toast } from '../components/toastQueue.ts';
import { tr } from '../strings/tr.ts';
import { endSession } from './sessionCache.ts';

// "Çıkış yap": ends the session on the server, then the cache says nobody is signed in and the route guards send
// the user to /giris (ekranlar.md § 13). The server ends the sessions on every device (K-2).
export function useSignOut() {
  const client = useQueryClient();
  const finish = () => {
    endSession(client, 'signout');
    toast(tr.auth.signedOut);
  };
  const mutation = useMutation({
    mutationKey: [SIGN_OUT_KEY],
    mutationFn: signOut,
    onSuccess: finish,
    onError: (error) => {
      // 401: the session was already over, which is what the user wanted
      if (isApiError(error) && error.status === 401 && error.code === 'ERR_UNAUTHENTICATED') {
        finish();
        return;
      }
      // DECISION: sign-out failed (no connection) — chose staying signed in and a short toast over pretending the
      // session ended, because the cookie is still valid on the server; KAPSAM silent
      toast(messageForError(error).title);
    },
  });
  return { signOut: () => mutation.mutate(), isPending: mutation.isPending };
}
