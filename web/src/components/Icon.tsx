import styles from './Icon.module.css';

// Material Symbols Outlined (weight 400, fill 0), SVG copies in src/assets/icons (tasarim-dili.md § 6).
// A new icon: copy its SVG into that folder; the name is its file name.
const files = import.meta.glob('../assets/icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const VIEW_BOX = '0 -960 960 960';

function pathOf(svg: string): string {
  const match = /<path[^>]* d="([^"]+)"/.exec(svg);
  return match?.[1] ?? '';
}

const paths: Record<string, string> = {};
for (const [file, svg] of Object.entries(files)) {
  const name = file.slice(file.lastIndexOf('/') + 1, -'.svg'.length);
  paths[name] = pathOf(svg);
}

export type IconName =
  | 'menu'
  | 'close'
  | 'today'
  | 'calendar_month'
  | 'show_chart'
  | 'person'
  | 'assignment'
  | 'directions_run'
  | 'rule'
  | 'dashboard'
  | 'group'
  | 'history'
  | 'monitoring'
  | 'logout'
  | 'info'
  | 'error'
  | 'warning'
  | 'check_circle'
  | 'report'
  | 'wifi_off'
  | 'refresh'
  | 'search_off'
  | 'lock_person'
  | 'person_off'
  | 'event_note'
  | 'visibility'
  | 'visibility_off'
  | 'check'
  | 'expand_more'
  | 'chevron_left'
  | 'edit'
  | 'search'
  | 'arrow_upward'
  | 'arrow_downward'
  | 'hourglass_top'
  | 'play_circle'
  | 'pause_circle'
  | 'autorenew'
  | 'task_alt'
  | 'block'
  | 'remove'
  | 'lock'
  | 'bedtime'
  | 'radio_button_checked'
  | 'verified'
  | 'health_and_safety'
  | 'pending'
  | 'thumb_up'
  | 'thumb_down'
  | 'mail'
  | 'chevron_right'
  | 'arrow_forward'
  | 'settings'
  | 'delete'
  | 'rate_review'
  | 'add'
  | 'videocam_off'
  | 'person_add'
  | 'table'
  | 'edit_note'
  | 'play_arrow'
  | 'pause';

interface IconProps {
  name: IconName;
  // Size in rem (scales with the font-size setting); the default 1.5 is the 24 px of the design
  size?: number;
  // Only an icon without text next to it needs a label (tasarim-dili.md § 6); otherwise it is decoration
  label?: string;
}

export function Icon({ name, size = 1.5, label }: IconProps) {
  const d = paths[name];
  return (
    <svg
      className={styles.icon}
      viewBox={VIEW_BOX}
      width={`${size}rem`}
      height={`${size}rem`}
      fill="currentColor"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
