import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchMyData,
  profileQueryKeys,
  type DataMarkDay,
  type DataPlan,
  type DataPlanStatus,
  type MyData,
} from '../../api/profile.ts';
import { Badge, type BadgeVariant } from '../../components/Badge.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Icon } from '../../components/Icon.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { TextLink } from '../../components/TextLink.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { DeleteAccountDialog } from './DeleteAccountDialog.tsx';
import { formatDate, formatDateRange, formatDayTitle, formatInstant, formatInstantDate, formatInstantDateAt } from './format.ts';
import { InfoList } from './InfoList.tsx';
import { dataSurveyRows } from './surveyRows.ts';
import styles from './Profile.module.css';

const t = tr.profile.data;

// Days open at first, and the step of "Daha eski günleri göster" (ekranlar.md § 30.1 row 6)
const OPEN_DAYS = 3;
const MORE_DAYS = 10;

const badgeByStatus: Record<DataPlanStatus, BadgeVariant> = {
  pending_approval: 'pendingApproval',
  active: 'active',
  suspended: 'suspended',
  under_review: 'underReview',
  completed: 'completed',
  terminated: 'terminated',
};

// An open plan is PL-5a; a finished one PL-5f (docs/api/profile.md `plans.viewable`)
function planHref(plan: DataPlan): string {
  const finished = plan.status === 'completed' || plan.status === 'terminated';
  return finished ? paths.planHistoryDetail.replace(':planId', String(plan.id)) : paths.plan;
}

function Section({ id, title, count, children }: { id: string; title: string; count?: number; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={styles.section}>
      <h2 id={id} className={styles.sectionTitle}>
        {count === undefined ? title : `${title} (${count})`}
      </h2>
      {children}
    </section>
  );
}

function PlanRow({ plan }: { plan: DataPlan }) {
  const range = plan.startDate && plan.endDate ? formatDateRange(plan.startDate, plan.endDate) : t.plans.noDates;
  return (
    <li className={styles.planRow}>
      <span className={styles.planName}>{range}</span>
      <Badge variant={badgeByStatus[plan.status]} />
      {/* A plan that was never approved has no exercises to count */}
      {plan.startDate ? (
        <span className={styles.planCount}>{t.plans.progress(plan.doneCount, plan.totalCount, plan.percent)}</span>
      ) : null}
      {plan.viewable ? (
        <TextLink href={planHref(plan)} aria-label={t.plans.viewLabel(range)}>
          {t.plans.view}
        </TextLink>
      ) : null}
    </li>
  );
}

function MarkDay({ day, setRef }: { day: DataMarkDay; setRef: (node: HTMLLIElement | null) => void }) {
  return (
    <li ref={setRef} tabIndex={-1} className={styles.dayItem}>
      <Card dense>
        <div className={styles.dayHead}>
          <h3 className={styles.dayTitle}>{formatDayTitle(day.date)}</h3>
          <span className={styles.muted}>{t.marks.mark(day.items.length)}</span>
        </div>
        <ul className={styles.rowList}>
          {day.items.map((item) => (
            <li key={item.planExerciseId} className={styles.markRow}>
              <span className={styles.markName}>{item.exerciseName}</span>
              <span>
                {t.marks.done}
                {tr.profile.separators.dot}
                {t.marks.detail(item.pain, item.difficulty, tr.profile.separators.list)}
              </span>
              {item.note ? (
                <span className={styles.markNote}>
                  {t.marks.note} {item.note}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>
    </li>
  );
}

function MarksList({ days }: { days: DataMarkDay[] }) {
  const [shown, setShown] = useState(OPEN_DAYS);
  // Index of the first day opened by the last press: it gets the focus
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const nodes = useRef(new Map<number, HTMLLIElement>());

  useEffect(() => {
    if (focusIndex !== null) nodes.current.get(focusIndex)?.focus();
  }, [focusIndex]);

  const hidden = days.length - shown;
  return (
    <>
      <ol className={styles.dayList} aria-label={t.marks.listLabel}>
        {days.slice(0, shown).map((day, index) => (
          <MarkDay
            key={day.date}
            day={day}
            setRef={(node) => {
              if (node) nodes.current.set(index, node);
              else nodes.current.delete(index);
            }}
          />
        ))}
      </ol>
      {hidden > 0 ? (
        <div className={styles.olderButton}>
          <Button
            variant="text"
            onPress={() => {
              setFocusIndex(shown);
              setShown(shown + MORE_DAYS);
            }}
          >
            {t.marks.showOlder(Math.min(MORE_DAYS, hidden))}
          </Button>
        </div>
      ) : null}
    </>
  );
}

function SusSection({ data }: { data: MyData }) {
  if (!data.susAnswers || !data.susAnsweredAt) {
    return (
      <Card>
        <p>{t.sus.none}</p>
      </Card>
    );
  }
  return (
    <Card>
      <p className={styles.successLine}>
        <Icon name="check_circle" />
        <span>{t.sus.answeredAt(formatInstantDateAt(data.susAnsweredAt))}</span>
      </p>
      <div className={styles.cardAction}>
        {/* K-21: the ten answers only, never a score */}
        <InfoList rows={data.susAnswers.map((answer, index) => ({ id: String(index), label: t.sus.question(index + 1), value: String(answer) }))} />
      </div>
    </Card>
  );
}

function MyDataContent({ data }: { data: MyData }) {
  const [deleting, setDeleting] = useState(false);
  const account = data.account;
  const markCount = data.marks.reduce((sum, day) => sum + day.items.length, 0);

  return (
    <div className={styles.sections}>
      <Section id="data-account" title={t.account.title}>
        <Card>
          <InfoList
            rows={[
              { id: 'name', label: tr.profile.personal.name, value: `${account.firstName} ${account.lastName}` },
              { id: 'email', label: tr.profile.personal.email, value: account.email },
              { id: 'birth', label: tr.profile.personal.birthDate, value: formatDate(account.birthDate) },
              { id: 'member', label: tr.profile.personal.member, value: formatInstantDate(account.createdAt) },
              { id: 'consent', label: t.account.consent, value: t.account.consentGiven(formatInstant(account.kvkkConsentAt), tr.profile.separators.dot) },
              {
                id: 'signin',
                label: t.account.lastSignIn,
                value: account.lastSignInAt ? formatInstant(account.lastSignInAt) : t.account.noSignIn,
              },
            ]}
          />
        </Card>
      </Section>

      <Section id="data-surveys" title={t.surveys.title} count={data.surveys.length}>
        {data.surveys.length === 0 ? (
          <Card>
            <p>{t.surveys.empty}</p>
          </Card>
        ) : (
          data.surveys.map((survey) => (
            <Card key={survey.id}>
              <div className={styles.cardHead}>
                <CardTitle as="h3">{formatInstantDate(survey.createdAt)}</CardTitle>
              </div>
              <InfoList rows={dataSurveyRows(survey)} />
            </Card>
          ))
        )}
      </Section>

      <Section id="data-plans" title={t.plans.title} count={data.plans.length}>
        <Card>
          {data.plans.length === 0 ? (
            <p>{t.plans.empty}</p>
          ) : (
            <ul className={styles.rowList}>
              {data.plans.map((plan) => (
                <PlanRow key={plan.id} plan={plan} />
              ))}
            </ul>
          )}
        </Card>
      </Section>

      <Section id="data-marks" title={t.marks.title} count={markCount}>
        {data.marks.length === 0 ? (
          <Card>
            <p>{t.marks.empty}</p>
          </Card>
        ) : (
          <MarksList days={data.marks} />
        )}
      </Section>

      <Section id="data-sus" title={t.sus.title}>
        <SusSection data={data} />
      </Section>

      <Section id="data-delete" title={t.remove.title}>
        <Card>
          <div className={styles.dangerCard}>
            <p>{t.remove.text}</p>
            <Button variant="danger" icon="delete" onPress={() => setDeleting(true)}>
              {t.remove.button}
            </Button>
          </div>
        </Card>
      </Section>
      <DeleteAccountDialog isOpen={deleting} onOpenChange={setDeleting} />
    </div>
  );
}

// ST-3 "Verilerim ve hesap silme" (ekranlar.md § 30). İG-09: everything stored about the user, in sections, no file;
// K-22: deletion with the password in a window. A user's own data only (K-2).
export function MyDataPage() {
  const query = useQuery({
    queryKey: profileQueryKeys.data,
    queryFn: ({ signal }) => fetchMyData(signal),
  });

  return (
    <div className={styles.page}>
      <PageHeader title={t.title} description={t.intro} back={{ label: t.back, href: paths.profile }} />
      {query.data ? (
        <MyDataContent data={query.data} />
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
