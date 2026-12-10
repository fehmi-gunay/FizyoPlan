import styles from './ProgressBar.module.css';

interface ProgressBarProps {
  value: number;
  max: number;
  // Name of what progresses, read by screen readers: "Bu hafta"
  label: string;
  // The line under the bar, also the spoken value: "9 / 14 egzersiz · %64"
  valueText: string;
  // Hide the visible line (when the page shows the same numbers next to the bar); the spoken text stays
  hideText?: boolean;
}

// Progress bar (tasarim-dili.md § 7.14): 12 high, full radius, filled part `primary`.
export function ProgressBar({ value, max, label, valueText, hideText }: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={styles.wrap}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={valueText}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
      {hideText ? null : <p className={styles.text}>{valueText}</p>}
    </div>
  );
}
