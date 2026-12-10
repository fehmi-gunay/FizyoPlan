import { useEffect, useState } from 'react';
import { Link } from 'react-aria-components';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Alert } from '../../components/Alert.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { Icon } from '../../components/Icon.tsx';
import { paths } from '../../routes.ts';
import { homeFor } from '../../session/destination.ts';
import { endSession } from '../../session/sessionCache.ts';
import { useSession } from '../../session/useSession.ts';
import { tr } from '../../strings/tr.ts';
import { readLandingState } from './state.ts';
import styles from './LandingPage.module.css';

const t = tr.landing;

const legalLinks = [
  { id: 'aydinlatma', label: tr.legal.sections[0].title },
  { id: 'acik-riza', label: tr.legal.sections[1].title },
  { id: 'gizlilik', label: tr.legal.sections[2].title },
] as const;

// LA-1 Tanıtım (ekranlar.md § 32): text only, no data from the server, so no loading or error state.
// A signed-in visitor never sees it: they are sent to the start page of their role (KAPSAM § 9.1).
export function LandingPage() {
  const user = useSession().data?.user;
  const client = useQueryClient();
  const { state } = useLocation();
  // LA-1c: the deletion page (ST-3) opens this page while the session still exists, because ending it there would
  // make the route guard send the user to the sign-in page first. The session ends here, at the first draw.
  const accountDeleted = readLandingState(state).accountDeleted === true;
  useEffect(() => {
    if (accountDeleted && user) endSession(client, 'signout', user);
  }, [accountDeleted, user, client]);
  if (user && !accountDeleted) return <Navigate to={homeFor(user)} replace />;
  return <Landing />;
}

function Landing() {
  const location = useLocation();
  const navigate = useNavigate();
  // LA-1c: read once, then drop the state so a reload shows LA-1a again
  const [deleted] = useState(() => readLandingState(location.state).accountDeleted === true);
  useEffect(() => {
    if (deleted && location.state !== null) {
      void navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null });
    }
  }, [deleted, location, navigate]);

  return (
    <div className={styles.page}>
      {deleted ? <Alert tone="success" title={t.deleted.title}>{t.deleted.text}</Alert> : null}

      <section className={styles.hero} aria-labelledby="landing-title">
        <div className={styles.heroText}>
          <h1 id="landing-title" className={styles.display}>
            {t.hero.title}
          </h1>
          <p className={styles.lead}>{t.hero.text}</p>
          <p className={styles.facts}>{t.hero.facts}</p>
          <div className={styles.actions}>
            <ButtonLink variant="primary" href={paths.signUp}>
              {t.hero.signUp}
            </ButtonLink>
            <ButtonLink variant="outline" href={paths.signIn}>
              {t.hero.signIn}
            </ButtonLink>
          </div>
        </div>
        <div className={styles.preview} aria-hidden="true" inert>
          <p className={styles.previewCaption}>{t.preview.today}</p>
          <p className={styles.previewWeek}>{t.preview.week}</p>
          <div className={styles.previewRow}>
            <span className={styles.previewName}>{t.preview.exercise}</span>
            <span>
              <span className={styles.previewDose}>{t.preview.dose}</span> {t.preview.doseUnit}
            </span>
          </div>
          <div className={styles.bar}>
            <div className={styles.barFill} />
          </div>
          <p className={styles.previewProgress}>
            <span>{t.preview.progressLabel}</span>
            <span>{t.preview.progressValue}</span>
          </p>
        </div>
      </section>

      <section aria-labelledby="landing-steps">
        <h2 id="landing-steps" className={styles.headline}>
          {t.steps.title}
        </h2>
        <ol className={styles.steps}>
          {t.steps.items.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.stepNumber} aria-hidden="true">
                {index + 1}
              </span>
              <h3 className={styles.itemTitle}>{step.title}</h3>
              <p className={styles.itemText}>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="landing-safety">
        <h2 id="landing-safety" className={styles.headline}>
          {t.safety.title}
        </h2>
        <ul className={styles.safety}>
          {t.safety.items.map((item) => (
            <li key={item.title} className={styles.safetyItem}>
              <span className={styles.itemIcon}>
                <Icon name={item.icon} />
              </span>
              <div>
                <h3 className={styles.itemTitle}>{item.title}</h3>
                <p className={styles.itemText}>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.notice}>
        <Alert tone="info" title={t.notice.title}>
          {t.notice.text}
        </Alert>
      </div>

      <section className={styles.closing} aria-labelledby="landing-closing">
        <h2 id="landing-closing" className={styles.closingTitle}>
          {t.closing.title}
        </h2>
        <p className={styles.itemText}>{t.closing.text}</p>
        <ButtonLink variant="primary" href={paths.signUp}>
          {t.closing.signUp}
        </ButtonLink>
      </section>

      <footer className={styles.footer}>
        <p className={styles.footerText}>{t.footer.text}</p>
        <nav aria-label={t.footer.navLabel}>
          <ul className={styles.footerLinks}>
            {legalLinks.map((link) => (
              <li key={link.id}>
                <Link href={`${paths.legal}#${link.id}`} className={styles.footerLink}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </footer>
    </div>
  );
}
