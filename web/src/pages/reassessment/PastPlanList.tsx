import { Link } from 'react-aria-components';
import type { PastPlanSummary } from '../../api/reassessment.ts';
import { Badge } from '../../components/Badge.tsx';
import { Icon } from '../../components/Icon.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { formatRange, withPossessive } from './format.ts';
import styles from './PastPlanList.module.css';

const t = tr.reassessment.history;

interface PastPlanListProps {
  plans: readonly PastPlanSummary[];
}

// Past plan rows (tasarim-dili.md § 7.30): "Geçmiş planlar" h2, a card with one link row per plan, newest first.
export function PastPlanList({ plans }: PastPlanListProps) {
  return (
    <section className={styles.section} aria-labelledby="past-plans-title">
      <h2 id="past-plans-title" className={styles.title}>
        {t.title}
      </h2>
      <div className={styles.card}>
        <ul className={styles.list}>
          {plans.map((plan) => {
            const badge = plan.status === 'completed' ? 'completed' : 'terminated';
            const range = formatRange(plan.startDate, plan.endDate, true);
            const summary = t.summary(plan.totalCount, withPossessive(plan.doneCount), plan.percent);
            const statusWord = tr.badge[plan.status].toLocaleLowerCase('tr');
            return (
              <li key={plan.id} className={styles.item}>
                <Link
                  href={`${paths.planHistory}/${plan.id}`}
                  aria-label={t.rowLabel(range, statusWord, summary)}
                  className={styles.row}
                >
                  <span className={styles.main}>
                    <span className={styles.range}>{range}</span>
                    <span className={styles.summary}>{summary}</span>
                  </span>
                  <span className={styles.end}>
                    <Badge variant={badge} />
                    <Icon name="chevron_right" size={1.5} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
