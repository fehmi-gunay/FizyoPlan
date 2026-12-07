import { ButtonLink } from '../components/Button.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { panelHome, paths } from '../routes.ts';
import { useSession } from '../session/useSession.ts';
import { tr } from '../strings/tr.ts';

// Which shell the page is shown in decides the button (ekranlar.md § 12.1)
export type GeShell = 'user' | 'panel';

function useBackAction(shell: GeShell | undefined): { label: string; to: string } {
  const user = useSession().data?.user;
  // No shell given: the page is drawn in the shell of whoever looks at it
  if (shell === 'panel' || (shell === undefined && user && user.role !== 'user')) {
    return { label: tr.ge2.backToPanel, to: panelHome(user?.role === 'admin' ? 'admin' : 'expert') };
  }
  if (user) return { label: tr.ge2.backToToday, to: paths.today };
  return { label: tr.ge2.backToSignIn, to: paths.signIn };
}

// GE-2 "Bu sayfayı bulamadık." (404)
export function NotFoundPage({ shell }: { shell?: GeShell }) {
  const action = useBackAction(shell);
  return (
    <EmptyState
      headingLevel={1}
      icon="search_off"
      title={tr.ge2.notFound.title}
      text={tr.ge2.notFound.text}
      action={<ButtonLink href={action.to}>{action.label}</ButtonLink>}
    />
  );
}

// GE-2 "Bu sayfayı görme izniniz yok." (403, ERR_FORBIDDEN). Route guards (İP-07b) render it.
export function NoPermissionPage({ shell = 'user' }: { shell?: GeShell }) {
  const action = useBackAction(shell);
  return (
    <EmptyState
      headingLevel={1}
      icon="lock_person"
      title={tr.ge2.forbidden.title}
      text={tr.ge2.forbidden.text}
      action={<ButtonLink href={action.to}>{action.label}</ButtonLink>}
    />
  );
}
