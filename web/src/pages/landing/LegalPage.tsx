import { useEffect } from 'react';
import { Link } from 'react-aria-components';
import { useLocation } from 'react-router';
import { Alert } from '../../components/Alert.tsx';
import { paths } from '../../routes.ts';
import type { LegalBlock } from '../../strings/landing.ts';
import { tr } from '../../strings/tr.ts';
import styles from './LegalPage.module.css';

const t = tr.legal;

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case 'h3':
      return <h3 className={styles.subTitle}>{block.text}</h3>;
    case 'p':
      return <p className={styles.text}>{block.text}</p>;
    case 'ul':
      return (
        <ul className={styles.list}>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
  }
}

// AU-6 Yasal metinler (ekranlar.md § 33): text only, so no loading or error state. Drawn in the shell of whoever
// looks at it (signed-out bar, user shell, panel shell).
export function LegalPage() {
  const { hash } = useLocation();
  const target = t.sections.find((section) => `#${section.id}` === hash)?.id;

  // An address with a section name opens on that heading and moves focus to it (ekranlar.md § 33.1)
  useEffect(() => {
    if (!target) return;
    const heading = document.getElementById(target);
    if (!heading) return;
    heading.focus();
    heading.scrollIntoView({ block: 'start' });
  }, [target]);

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <header className={styles.header}>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.description}>{t.description}</p>
        </header>
        <Alert tone="warning" title={t.draft.title}>
          {t.draft.text}
        </Alert>
      </div>

      <div className={styles.layout}>
        <nav aria-label={t.navLabel} className={styles.toc}>
          <p className={styles.tocTitle} aria-hidden="true">
            {t.navLabel}
          </p>
          <ul className={styles.tocList}>
            {t.sections.map((section) => (
              <li key={section.id}>
                <Link
                  href={`${paths.legal}#${section.id}`}
                  className={styles.tocLink}
                  aria-current={target === section.id ? 'true' : undefined}
                  data-current={target === section.id ? '' : undefined}
                >
                  {section.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.texts}>
          {t.sections.map((section) => (
            <section key={section.id} className={styles.section} aria-labelledby={section.id}>
              <h2 id={section.id} tabIndex={-1} className={styles.sectionTitle}>
                {section.title}
              </h2>
              <p className={styles.updated}>{t.updated}</p>
              {section.blocks.map((block, index) => (
                <Block key={index} block={block} />
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
