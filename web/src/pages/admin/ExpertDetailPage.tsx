import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useParams } from 'react-router';
import {
  adminQueryKeys,
  deactivateExpert,
  fetchExpert,
  reactivateExpert,
  resendExpertPassword,
  type ExpertAccount,
} from '../../api/admin.ts';
import { isApiError } from '../../api/client.ts';
import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { Alert } from '../../components/Alert.tsx';
import { BackLink } from '../../components/BackLink.tsx';
import { Badge } from '../../components/Badge.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Dialog } from '../../components/Dialog.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Icon } from '../../components/Icon.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { InfoCard, type InfoItem } from '../../components/panel/DetailLayout.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { TextLink } from '../../components/TextLink.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { dateLocative, genitive } from '../../strings/admin.ts';
import { tr } from '../../strings/tr.ts';
import styles from './AdminPage.module.css';
import type { ExpertCreatedState } from './ExpertFormPage.tsx';
import { displayName, formatDate, formatDateTime } from './format.ts';

const t = tr.admin.expertDetail;

const RESEND_BUTTON_ID = 'resend-password-button';

// Focus goes to the h1: the button that was pressed disappears when the account changes (ekranlar.md § 36.2)
function focusHeading() {
  requestAnimationFrame(() => {
    const heading = document.querySelector('main h1');
    if (heading instanceof HTMLElement) {
      heading.tabIndex = -1;
      heading.focus();
    }
  });
}

function logsLink(email: string): string {
  const params = new URLSearchParams({ q: email, tarih: '1yil' });
  return `${paths.panel.loginLogs}?${params.toString()}`;
}

function accountItems(account: ExpertAccount): InfoItem[] {
  const items: InfoItem[] = [
    { label: t.rows.title, value: account.title && account.title !== '' ? account.title : tr.admin.none },
    { label: t.rows.name, value: `${account.firstName} ${account.lastName}` },
    { label: t.rows.email, value: account.email },
    { label: t.rows.role, value: tr.admin.roles.expert },
    {
      label: t.rows.createdBy,
      value: account.createdBy
        ? `${account.createdBy.displayName} · ${formatDateTime(account.createdAt)}`
        : formatDateTime(account.createdAt),
    },
  ];
  if (!account.active) {
    items.push({
      label: t.rows.deactivatedBy,
      value: account.deactivatedBy
        ? `${account.deactivatedBy.displayName}${account.deactivatedAt ? ` · ${formatDateTime(account.deactivatedAt)}` : ''}`
        : account.deactivatedAt
          ? formatDateTime(account.deactivatedAt)
          : tr.admin.none,
    });
  }
  items.push(
    { label: t.rows.lastSignIn, value: account.lastSignInAt ? formatDateTime(account.lastSignInAt) : tr.admin.neverSigned },
    { label: t.rows.password, value: account.firstSignInPending ? t.passwordPending : t.passwordOwn },
  );
  return items;
}

function DetailSkeleton() {
  return (
    <>
      <BackLink href={paths.panel.users}>{t.back}</BackLink>
      <Loading>
        <div className={styles.stack}>
          <Skeleton width="40%" height="2.25rem" />
          <Skeleton width="30%" height="1.25rem" />
          <Skeleton height="16rem" card />
        </div>
      </Loading>
    </>
  );
}

// AD-3 "Uzman hesabı" detail (ekranlar.md § 36.2): read only; the name and the email cannot be edited (K-24)
export function ExpertDetailPage() {
  const { expertId } = useParams();
  const id = Number(expertId);
  const validId = Number.isInteger(id) && id > 0;
  const location = useLocation();
  const queryClient = useQueryClient();
  const [closing, setClosing] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [resendMailFailed, setResendMailFailed] = useState(false);
  const [resendStale, setResendStale] = useState(false);
  const [mailWarningDone, setMailWarningDone] = useState(false);
  const createdWithoutMail = (location.state as ExpertCreatedState | null)?.emailNotSent === true && !mailWarningDone;

  const query = useQuery({
    queryKey: adminQueryKeys.expert(id),
    queryFn: ({ signal }) => fetchExpert(id, signal),
    enabled: validId,
    staleTime: 0,
  });

  function applyAccount(account: ExpertAccount) {
    queryClient.setQueryData(adminQueryKeys.expert(id), account);
    void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
  }

  const deactivate = useMutation({
    mutationFn: () => deactivateExpert(id),
    onSuccess: (account) => {
      applyAccount(account);
      setClosing(false);
      setActionError(null);
      toast(t.closedToast);
      focusHeading();
    },
    onError: (error) => {
      setClosing(false);
      setActionError(error);
      // The account changed somewhere else: show how it stands now
      if (isApiError(error) && error.code === 'ERR_INVALID_STATE') void query.refetch();
    },
  });
  const resend = useMutation({
    mutationFn: () => resendExpertPassword(id),
    onSuccess: (account) => {
      applyAccount(account);
      setMailWarningDone(true);
      toast(t.resend.toast(account.email));
      // The yellow box (if it was the one pressed) turns into the info box: its new button takes the focus
      if (createdWithoutMail) {
        requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(RESEND_BUTTON_ID)?.focus()));
      }
    },
    onError: (error) => {
      if (isApiError(error) && error.code === 'ERR_EMAIL_NOT_SENT') {
        setResendMailFailed(true);
      } else if (isApiError(error) && error.code === 'ERR_INVALID_STATE') {
        // The expert set their own password or the account was closed meanwhile: read it again, focus to the h1
        setResendStale(true);
        void queryClient
          .invalidateQueries({ queryKey: adminQueryKeys.expert(id) })
          .then(() => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }))
          .then(focusHeading);
      } else {
        setActionError(error);
      }
    },
  });
  function pressResend() {
    setResendMailFailed(false);
    setResendStale(false);
    setActionError(null);
    resend.mutate();
  }
  const reactivate = useMutation({
    mutationFn: () => reactivateExpert(id),
    onSuccess: (account) => {
      applyAccount(account);
      setActionError(null);
      setResendStale(false);
      toast(t.reopenedToast);
      focusHeading();
    },
    onError: (error) => {
      setActionError(error);
      if (isApiError(error) && error.code === 'ERR_INVALID_STATE') void query.refetch();
    },
  });

  const notFound = !validId || (query.isError && isApiError(query.error) && query.error.code === 'ERR_NOT_FOUND');
  if (notFound) {
    // GE-2a in the panel shell, the button says where it goes (ekranlar.md § 36.2)
    return (
      <EmptyState
        headingLevel={1}
        icon="search_off"
        title={t.notFound.title}
        text={t.notFound.text}
        action={<ButtonLink href={paths.panel.users}>{tr.admin.backToUsers}</ButtonLink>}
      />
    );
  }
  if (query.isPending) return <DetailSkeleton />;
  if (query.isError) {
    return (
      <div className={styles.stack}>
        <BackLink href={paths.panel.users}>{t.back}</BackLink>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const account = query.data;
  const name = displayName(account);
  const plainName = `${account.firstName} ${account.lastName}`;
  // The yellow box lives only while the account still waits for its first sign-in (a 409 or a closed account ends it)
  const emailNotSent = createdWithoutMail && account.active && account.firstSignInPending;
  const actionMessage = actionError ? messageForError(actionError) : null;
  const resendButton = (
    <Button id={RESEND_BUTTON_ID} variant="outline" isPending={resend.isPending} pendingText={t.resend.sending} onPress={pressResend}>
      {t.resend.button}
    </Button>
  );

  return (
    <div className={`${styles.page} ${styles.narrow}`}>
      <PageHeader
        title={name}
        back={{ label: t.back, href: paths.panel.users }}
        badge={
          !account.active ? (
            <Badge variant="inactive" />
          ) : account.firstSignInPending ? (
            <Badge variant="firstLoginPending" />
          ) : undefined
        }
        description={t.description(account.email)}
        action={
          account.active ? (
            <Button variant="outline" onPress={() => setClosing(true)}>
              {t.close}
            </Button>
          ) : (
            <Button isPending={reactivate.isPending} pendingText={t.reopen} onPress={() => reactivate.mutate()}>
              {t.reopen}
            </Button>
          )
        }
      />
      <div className={styles.stack}>
        {actionMessage ? (
          <Alert tone="danger" icon={iconForError(actionError)} title={actionMessage.title} announce>
            {actionMessage.text}
          </Alert>
        ) : null}
        {resendMailFailed && account.active && account.firstSignInPending ? (
          <Alert tone="danger" title={t.resend.emailNotSent.title} announce>
            {t.resend.emailNotSent.text}
          </Alert>
        ) : null}
        {emailNotSent ? (
          <Alert tone="warning" title={tr.admin.expertForm.emailNotSent.title} action={resendButton}>
            {tr.admin.expertForm.emailNotSent.text}
          </Alert>
        ) : null}
        {!account.active ? (
          <Alert tone="info" title={t.closedBox.title}>
            {account.deactivatedAt
              ? account.deactivatedBy
                ? t.closedBox.text(account.deactivatedBy.displayName, dateLocative(formatDate(account.deactivatedAt)))
                : t.closedBox.textNoActor(dateLocative(formatDate(account.deactivatedAt)))
              : null}
          </Alert>
        ) : account.firstSignInPending && !emailNotSent ? (
          <Alert tone="info" title={t.pendingBox.title(account.email)} action={resendButton}>
            {t.pendingBox.text}
          </Alert>
        ) : account.active && resendStale ? (
          <Alert tone="info" title={t.resend.ownPasswordBox} />
        ) : null}
        <InfoCard title={t.card} items={accountItems(account)} />
        <div>
          <TextLink href={logsLink(account.email)}>
            <span className={styles.tileLinkContent}>
              <Icon name="history" size={1.25} />
              {t.viewLogs}
            </span>
          </TextLink>
        </div>
      </div>

      <Dialog
        isOpen={closing}
        onOpenChange={setClosing}
        title={t.dialog.title(genitive(plainName))}
        actions={
          <>
            <Button variant="text" onPress={() => setClosing(false)}>
              {t.dialog.cancel}
            </Button>
            <Button isPending={deactivate.isPending} pendingText={t.dialog.confirm} onPress={() => deactivate.mutate()}>
              {t.dialog.confirm}
            </Button>
          </>
        }
      >
        <p className={styles.paragraph}>{t.dialog.text}</p>
      </Dialog>
    </div>
  );
}
