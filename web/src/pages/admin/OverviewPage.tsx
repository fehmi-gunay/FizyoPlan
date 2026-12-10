import { useQuery } from '@tanstack/react-query';
import { adminQueryKeys, fetchOverview, type AdminOverview } from '../../api/admin.ts';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Icon } from '../../components/Icon.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { StatTile, StatTileGrid } from '../../components/panel/StatTile.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { TextLink } from '../../components/TextLink.tsx';
import { paths } from '../../routes.ts';
import { dateLocative } from '../../strings/admin.ts';
import { tr } from '../../strings/tr.ts';
import styles from './AdminPage.module.css';
import { formatLongDay, formatTime, todayInIstanbul } from './format.ts';

const t = tr.admin.overview;

function TileLink({ href, children }: { href: string; children: string }) {
  return (
    <div className={styles.tileLink}>
      <TextLink href={href}>
        <span className={styles.tileLinkContent}>
          {children}
          <Icon name="chevron_right" size={1.25} />
        </span>
      </TextLink>
    </div>
  );
}

// DECISION: the plan list (XP-1) and the exercise list (XP-3) read their filters from `?durum=` and `?onay=`; their
// packages own the real names — chose these two guesses over no filter because the design asks for the filtered
// lists (ekranlar.md § 34.1); an unknown parameter is ignored by the list, so a wrong guess only shows the full list
const ACTIVE_PLANS_LINK = `${paths.panel.plans}?durum=aktif`;
const PENDING_EXERCISES_LINK = `${paths.panel.exercises}?onay=bekleyen`;

function plansDescription(data: AdminOverview): string {
  const parts: string[] = [];
  if (data.plans.suspended > 0) parts.push(t.plans.suspended(data.plans.suspended));
  if (data.plans.pendingApproval > 0) parts.push(t.plans.pending(data.plans.pendingApproval));
  if (parts.length > 0) return `${parts.join(', ')}.`;
  return data.plans.active > 0 ? t.plans.none : t.plans.empty;
}

function Tiles({ data }: { data: AdminOverview }) {
  const exercisesPending = data.exercises.pending > 0;
  return (
    <StatTileGrid>
      <StatTile
        title={t.users.title}
        value={String(data.accounts.users)}
        description={
          data.accounts.users === 0 ? t.users.empty : t.users.description(data.accounts.experts, data.accounts.admins)
        }
        link={data.accounts.users > 0 ? <TileLink href={paths.panel.users}>{t.users.link}</TileLink> : undefined}
      />
      <StatTile
        title={t.plans.title}
        value={String(data.plans.active)}
        description={plansDescription(data)}
        link={data.plans.active > 0 ? <TileLink href={ACTIVE_PLANS_LINK}>{t.plans.link}</TileLink> : undefined}
      />
      <StatTile
        title={t.today.title}
        value={String(data.plansToday.count)}
        description={
          data.plansToday.count > 0 && data.plansToday.lastCreatedAt
            ? t.today.last(dateLocative(formatTime(data.plansToday.lastCreatedAt)))
            : t.today.none
        }
        link={data.plansToday.count > 0 ? <TileLink href={paths.panel.plans}>{t.today.link}</TileLink> : undefined}
      />
      <StatTile
        title={t.exercises.title}
        value={String(data.exercises.approved)}
        description={
          exercisesPending
            ? t.exercises.pending(data.exercises.pending)
            : data.exercises.approved === 0
              ? t.exercises.empty
              : t.exercises.none
        }
        link={
          exercisesPending ? (
            <TileLink href={PENDING_EXERCISES_LINK}>{t.exercises.link}</TileLink>
          ) : data.exercises.approved === 0 ? (
            <TileLink href={paths.panel.exercises}>{t.exercises.goTo}</TileLink>
          ) : undefined
        }
      />
    </StatTileGrid>
  );
}

// AD-1d: four tile-shaped skeletons (ekranlar.md § 34.2)
function TilesSkeleton() {
  return (
    <Loading>
      <StatTileGrid>
        {[0, 1, 2, 3].map((n) => (
          <Skeleton key={n} height="9rem" card />
        ))}
      </StatTileGrid>
    </Loading>
  );
}

// AD-1 "Genel bakış" (ekranlar.md § 34): counts read when the page opens, no refresh (no real time)
export function OverviewPage() {
  const query = useQuery({
    queryKey: adminQueryKeys.overview,
    queryFn: ({ signal }) => fetchOverview(signal),
    // Numbers are read when the page opens, so every visit asks again
    staleTime: 0,
  });

  return (
    <div className={styles.page}>
      <PageHeader title={t.title} description={t.description(formatLongDay(query.data?.today ?? todayInIstanbul()))} />
      {query.isPending ? (
        <TilesSkeleton />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <Tiles data={query.data} />
      )}
    </div>
  );
}
