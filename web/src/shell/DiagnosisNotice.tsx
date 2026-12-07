import { Icon } from '../components/Icon.tsx';
import { tr } from '../strings/tr.ts';
import styles from './DiagnosisNotice.module.css';

// K-28 strip on every user page (KAPSAM § 4.5, tasarim-dili.md § 7.2). It cannot be closed.
// The video page adds its second line itself (EX-1).
export function DiagnosisNotice() {
  return (
    <div className={styles.notice}>
      <Icon name="info" size={1.25} />
      <span>{tr.diagnosisNotice}</span>
    </div>
  );
}
