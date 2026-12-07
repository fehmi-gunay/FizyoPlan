import { ButtonLink } from '../components/Button.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { panelHome, paths } from '../routes.ts';
import { placeholderSession } from '../session/placeholderSession.ts';
import { tr } from '../strings/tr.ts';

// Which shell the page is shown in decides the button (ekranlar.md § 12.1)
export type GeShell = 'user' | 'panel';

function backAction(shell: GeShell): { label: string; to: string } {
  if (shell === 'panel') return { label: tr.ge2.backToPanel, to: panelHome(placeholderSession.panelRole) };
  if (placeholderSession.signedIn) return { label: tr.ge2.backToToday, to: paths.today };
  return { label: tr.ge2.backToSignIn, to: paths.signIn };
}

// GE-2 "Bu sayfayı bulamadık." (404)
export function NotFoundPage({ shell = 'user' }: { shell?: GeShell }) {
  const action = backAction(shell);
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
  const action = backAction(shell);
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
