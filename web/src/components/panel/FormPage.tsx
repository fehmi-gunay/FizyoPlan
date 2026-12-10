import { useId, type ReactNode } from 'react';
import styles from './FormPage.module.css';

interface FormPageProps {
  children: ReactNode;
}

// Width frame of a panel form page (tasarim-dili.md § 7.28): at most 680, left-aligned. The page puts BackLink, the
// page header, the status box and the error summary above the sections inside it.
export function FormPage({ children }: FormPageProps) {
  return <div className={styles.page}>{children}</div>;
}

interface FormSectionProps {
  // Section heading, `h2` ("Temel bilgiler"): a short phrase
  title: string;
  // Help text under the heading, e.g. "Plan bu sınırların dışına çıkamaz."
  description?: string;
  children: ReactNode;
}

// Section of a form: `titleLarge` heading and its fields, `<section aria-labelledby>`; 20 between fields.
export function FormSection({ title, description, children }: FormSectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={styles.section}>
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {description ? <p className={styles.description}>{description}</p> : null}
      <div className={styles.fields}>{children}</div>
    </section>
  );
}

interface FormActionsProps {
  // "Vazgeç" (text button) and "Kaydet" (main button): the page passes the two buttons, main one last
  children: ReactNode;
}

// End of the form: right-aligned side by side from 44 em; below, stacked and full width with the main button on top.
// Does not stick to the page (§ 7.28).
export function FormActions({ children }: FormActionsProps) {
  return <div className={styles.actions}>{children}</div>;
}
