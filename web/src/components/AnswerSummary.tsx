import { Button } from './Button.tsx';
import { Card } from './Card.tsx';
import styles from './AnswerSummary.module.css';

export interface AnswerRow {
  id: string;
  question: string;
  answer: string;
  // Full accessible name of the edit button, e.g. "Boy ve kiloyu düzenle"
  editLabel: string;
  onEdit: () => void;
}

interface AnswerSummaryProps {
  rows: readonly AnswerRow[];
  editText: string;
  // No edit while the survey is being saved
  isDisabled?: boolean;
}

// Summary list: the answers given, one row each with an edit button (tasarim-dili.md § 7.26). "Düzenle" changes
// the step on this page and does not leave it, so it is a button.
export function AnswerSummary({ rows, editText, isDisabled }: AnswerSummaryProps) {
  return (
    <Card>
      <dl className={styles.list}>
        {rows.map((row) => (
          <div key={row.id} className={styles.row}>
            <dt className={styles.question}>{row.question}</dt>
            <dd className={styles.answer}>
              <span className={styles.value}>{row.answer}</span>
              <Button variant="text" icon="edit" aria-label={row.editLabel} onPress={row.onEdit} isDisabled={isDisabled}>
                {editText}
              </Button>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
