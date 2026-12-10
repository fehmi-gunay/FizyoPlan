import { useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-aria-components';
import { fetchProfile, profileQueryKeys, type Profile } from '../../api/profile.ts';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Icon, type IconName } from '../../components/Icon.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { useSignOut } from '../../session/useSignOut.ts';
import { tr } from '../../strings/tr.ts';
import { formatDate, formatInstantDate, formatInstantDateAt } from './format.ts';
import { InfoList, type InfoRow } from './InfoList.tsx';
import { NameEditor } from './NameEditor.tsx';
import { profileSurveyRows } from './surveyRows.ts';
import styles from './Profile.module.css';

const t = tr.profile;

function LinkRow({ href, icon, title, hint }: { href: string; icon: IconName; title: string; hint: string }): ReactNode {
  return (
    <li>
      <Link href={href} className={styles.linkRow}>
        <Icon name={icon} />
        <span className={styles.linkText}>
          <span className={styles.linkTitle}>{title}</span>
          <span className={styles.linkHint}>{hint}</span>
        </span>
        <Icon name="chevron_right" />
      </Link>
    </li>
  );
}

function SurveyCard({ survey }: { survey: Profile['survey'] }) {
  if (!survey) {
    return (
      <Card as="section">
        <CardTitle>{t.survey.title}</CardTitle>
        <p className={styles.muted}>{t.survey.empty}</p>
        <div className={styles.cardAction}>
          <ButtonLink href={paths.survey}>{t.survey.fill}</ButtonLink>
        </div>
      </Card>
    );
  }
  return (
    <Card as="section">
      <div className={styles.cardHead}>
        <CardTitle>{t.survey.title}</CardTitle>
        <p className={styles.muted}>{t.survey.lastUpdate(formatInstantDate(survey.createdAt))}</p>
      </div>
      <InfoList rows={profileSurveyRows(survey)} />
      <div className={styles.cardAction}>
        <ButtonLink variant="outline" href={paths.survey}>
          {t.survey.update}
        </ButtonLink>
      </div>
    </Card>
  );
}

// K-21: the card shows only when the usability survey was offered (not `not_offered`)
function SusCard({ sus }: { sus: Profile['sus'] }) {
  if (sus.status === 'not_offered') return null;
  return (
    <Card as="section">
      <CardTitle>{t.sus.title}</CardTitle>
      {sus.status === 'answered' && sus.answeredAt ? (
        <p className={styles.successLine}>
          <Icon name="check_circle" />
          <span>{t.sus.answered(formatInstantDateAt(sus.answeredAt))}</span>
        </p>
      ) : (
        <>
          <p className={styles.muted}>{t.sus.offer}</p>
          <div className={styles.cardAction}>
            <ButtonLink variant="outline" icon="rate_review" href={paths.sus}>
              {t.sus.start}
            </ButtonLink>
          </div>
        </>
      )}
    </Card>
  );
}

function ProfileContent({ profile }: { profile: Profile }) {
  const { signOut, isPending } = useSignOut();
  const [editing, setEditing] = useState(false);
  // The shared Button takes no ref: the wrapper finds the button
  const editRef = useRef<HTMLSpanElement>(null);
  const user = profile.user;

  const closeEditor = () => {
    setEditing(false);
    // Focus returns to "Düzenle" once it is drawn again
    requestAnimationFrame(() => editRef.current?.querySelector('button')?.focus());
  };

  const rows: InfoRow[] = [
    ...(editing
      ? []
      : [
          {
            id: 'name',
            label: t.personal.name,
            value: `${user.firstName} ${user.lastName}`,
            action: (
              <span ref={editRef}>
                <Button variant="text" icon="edit" aria-label={t.personal.editLabel} onPress={() => setEditing(true)}>
                  {t.personal.edit}
                </Button>
              </span>
            ),
          },
        ]),
    { id: 'email', label: t.personal.email, value: user.email },
    { id: 'birth', label: t.personal.birthDate, value: t.personal.birthDateWithAge(formatDate(user.birthDate), user.age) },
    { id: 'member', label: t.personal.member, value: formatInstantDate(user.createdAt) },
  ];

  return (
    <>
      <Card as="section">
        <CardTitle>{t.personal.title}</CardTitle>
        <div className={styles.cardAction}>
          {editing ? <NameEditor firstName={user.firstName} lastName={user.lastName} onClose={closeEditor} /> : null}
          <InfoList rows={rows} />
        </div>
        <p className={styles.caption}>{t.personal.fixedNote}</p>
      </Card>
      <SurveyCard survey={profile.survey} />
      <SusCard sus={profile.sus} />
      <Card as="section">
        <CardTitle>{t.account.title}</CardTitle>
        <ul className={styles.linkList}>
          <LinkRow href={paths.settings} icon="settings" title={t.account.settings} hint={t.account.settingsText} />
          <LinkRow href={paths.myData} icon="delete" title={t.account.myData} hint={t.account.myDataText} />
        </ul>
      </Card>
      <div className={styles.stack}>
        <div>
          <Button variant="outline" icon="logout" onPress={signOut} isDisabled={isPending}>
            {t.signOut.button}
          </Button>
        </div>
        <p className={styles.muted}>{t.signOut.note}</p>
      </div>
    </>
  );
}

// ST-1 "Profil" (ekranlar.md § 28). K-2 own data; K-21 the usability survey card; sign-out is here (all devices).
export function ProfilePage() {
  const query = useQuery({
    queryKey: profileQueryKeys.profile,
    queryFn: ({ signal }) => fetchProfile(signal),
  });

  return (
    <div className={styles.page}>
      <PageHeader title={t.title} />
      {query.data ? (
        <ProfileContent profile={query.data} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <Loading>
          <div className={styles.skeleton}>
            <Skeleton height="10rem" card />
            <Skeleton height="14rem" card />
            <Skeleton height="6rem" card />
          </div>
        </Loading>
      )}
    </div>
  );
}
