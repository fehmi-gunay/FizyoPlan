import styles from './Stepper.module.css';

interface StepperProps {
  // 1-based
  current: number;
  names: readonly string[];
  // The text above the bar, e.g. "Adım 2 / 6 · Aktivite"
  label: string;
}

// Step indicator of a stepped form: "Adım 2 / 6 · Aktivite" and a bar of parts; names under the parts from 44 em up
// (tasarim-dili.md § 7.10). The step change is announced by the form (focus moves to the step heading).
export function Stepper({ current, names, label }: StepperProps) {
  return (
    <div className={styles.stepper}>
      <p className={styles.label}>{label}</p>
      <ol className={styles.bars} aria-hidden="true">
        {names.map((name, index) => (
          <li
            key={name}
            className={index < current - 1 ? styles.done : index === current - 1 ? styles.now : styles.todo}
          />
        ))}
      </ol>
      <ol className={styles.names} aria-hidden="true">
        {names.map((name, index) => (
          <li key={name} className={index === current - 1 ? styles.nameNow : undefined}>
            {name}
          </li>
        ))}
      </ol>
    </div>
  );
}
