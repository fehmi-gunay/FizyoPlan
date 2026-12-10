import { Badge } from '../../components/Badge.tsx';
import { Icon } from '../../components/Icon.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { tr } from '../../strings/tr.ts';
import pageStyles from './Pages.module.css';
import { useFocusHeading } from './useFocusHeading.ts';

const t = tr.reassessment.waiting;

// PL-6c "Değerlendiriliyor" (ekranlar.md § 18.3): the badge "Yeniden değerlendiriliyor" in the title place and the
// waiting block of § 7.21; no way to cancel.
// DECISION: the block's title is the page's h1 (one heading, not two with the same words) — chose that over an h1
// plus a repeated bold title because a screen reader would read the same sentence twice; the design shows both
// as one visual title.
export function WaitingView() {
  useFocusHeading(true);
  return (
    <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
      <PageHeader title={t.title} badge={<Badge variant="underReview" />} />
      <div className={pageStyles.waiting} role="status">
        <span className={pageStyles.waitingIcon}>
          <Icon name="autorenew" size={3} />
        </span>
        <p>{t.text}</p>
      </div>
    </div>
  );
}
