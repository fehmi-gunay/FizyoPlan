import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { Icon, type IconName } from '../../components/Icon.tsx';
import { ProgressBar } from '../../components/ProgressBar.tsx';
import type { TodayWeek, WeekStripDay } from '../../api/today.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { dayMonthWeekday, dayOfMonth, weekdayShort } from './dates.ts';
import styles from './WeekCard.module.css';

const t = tr.today.week;

type DayKind = 'today' | 'rest' | 'done' | 'partial' | 'future';

// "yapıldı / kısmen / bugün / gelecek / dinlenme" from the numbers of the API (docs/api/today.md)
function kindOf(day: WeekStripDay): DayKind {
  if (day.isToday) return 'today';
  if (day.total === 0) return 'rest';
  if (day.done >= day.total) return 'done';
  // A past day with some done is "kısmen"; a day with nothing done is shown like a future day (tasarim-dili.md § 7.14)
  return day.done > 0 ? 'partial' : 'future';
}

const kindIcons: Partial<Record<DayKind, IconName>> = {
  done: 'check',
  rest: 'bedtime',
  today: 'radio_button_checked',
};

function Day({ day }: { day: WeekStripDay }) {
  const kind = kindOf(day);
  const icon = kindIcons[kind];
  const caption = (kind === 'partial' || kind === 'today') && day.total > 0 ? `${day.done}/${day.total}` : null;
  return (
    <li className={`${styles.day} ${styles[kind]}`} aria-current={day.isToday ? 'date' : undefined}>
      <span className="visually-hidden">{t.dayLabel(dayMonthWeekday(day.date), kind, day.done, day.total)}</span>
      <span className={styles.number} aria-hidden="true">
        {dayOfMonth(day.date)}
      </span>
      <span className={styles.name} aria-hidden="true">
        {weekdayShort(day.date)}
      </span>
      {icon ? <Icon name={icon} size={1} /> : null}
      {caption ? (
        <span className={styles.caption} aria-hidden="true">
          {caption}
        </span>
      ) : null}
    </li>
  );
}

// "Bu hafta" card (tasarim-dili.md § 7.14): progress bar, week strip, legend, link to the whole plan. Read-only.
export function WeekCard({ week }: { week: TodayWeek }) {
  return (
    <Card as="section">
      <div className={styles.body}>
        <CardTitle>{t.title}</CardTitle>
        <ProgressBar
          value={week.doneCount}
          max={week.totalCount}
          label={t.progressLabel}
          valueText={t.progressText(week.doneCount, week.totalCount, week.percent)}
        />
        <ol className={styles.strip} aria-label={t.stripLabel}>
          {week.days.map((day) => (
            <Day key={day.date} day={day} />
          ))}
        </ol>
        <ul className={styles.legend}>
          <li>
            <Icon name="check" size={1} />
            {t.legendDone}
          </li>
          <li>
            <Icon name="radio_button_checked" size={1} />
            {t.legendToday}
          </li>
          <li>
            <Icon name="bedtime" size={1} />
            {t.legendRest}
          </li>
        </ul>
        <div>
          <ButtonLink href={paths.plan} variant="text">
            {t.wholePlan}
            <Icon name="chevron_right" size={1.25} />
          </ButtonLink>
        </div>
      </div>
    </Card>
  );
}
