import { useTheme } from '../../theme/ThemeContext.ts';
import { TEXT_SIZES, THEME_PREFERENCES, parseTextSize, isThemePreference } from '../../lib/theme.ts';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ChoiceCards } from '../../components/ChoiceCards.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Segmented } from '../../components/Segmented.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import styles from './Profile.module.css';

const t = tr.profile.settings;

// ST-2 "Ayarlar" (ekranlar.md § 29): theme and text size, applied at once and kept in this browser (no API).
// `panel` = ST-2b, drawn in the expert / admin panel: no back link.
export function SettingsPage({ panel }: { panel?: boolean }) {
  const { themePreference, textSize, setThemePreference, setTextSize } = useTheme();

  return (
    <div className={styles.page}>
      <PageHeader
        title={t.title}
        description={t.intro}
        back={panel ? undefined : { label: t.back, href: paths.profile }}
      />
      <Card as="section">
        <div className={styles.cardHead}>
          <CardTitle>{t.themeTitle}</CardTitle>
        </div>
        <ChoiceCards
          label={t.themeLabel}
          options={THEME_PREFERENCES.map((value) => ({ value, title: t.themes[value].title, text: t.themes[value].text }))}
          columns={2}
          value={themePreference}
          onChange={(value) => {
            if (isThemePreference(value)) setThemePreference(value);
          }}
        />
      </Card>
      <Card as="section">
        <div className={styles.cardHead}>
          <CardTitle>{t.textTitle}</CardTitle>
        </div>
        <Segmented
          label={t.textLabel}
          hideLabel
          fullWidth
          options={TEXT_SIZES.map((size) => ({ value: String(size), label: t.textSizes[size] }))}
          value={String(textSize)}
          onChange={(value) => {
            const size = parseTextSize(value);
            if (size) setTextSize(size);
          }}
        />
        <p className={styles.sample}>{t.sample}</p>
      </Card>
      <p className={styles.muted}>{t.note}</p>
    </div>
  );
}
