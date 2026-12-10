import { ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';

const t = tr.panelRules.detail.notFound;

// A rule that does not exist (ERR_NOT_FOUND): GE-2a in the panel shell, the button goes to XP-5 (ekranlar.md § 23.1)
export function RuleNotFound() {
  return (
    <EmptyState
      headingLevel={1}
      icon="search_off"
      title={t.title}
      text={t.text}
      action={<ButtonLink href={paths.panel.clinicalRules}>{t.action}</ButtonLink>}
    />
  );
}
