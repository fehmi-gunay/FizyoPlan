import { Link, type LinkProps } from 'react-aria-components';
import { Icon } from './Icon.tsx';
import styles from './BackLink.module.css';

// Back link above the title of a sub page that is not in the menu (tasarim-dili.md § 7.3): a real link (`<a>`)
// that goes to the page named in the text, e.g. "Bugün".
export function BackLink({ children, ...rest }: Omit<LinkProps, 'className' | 'style' | 'children'> & { children: string }) {
  return (
    <Link {...rest} className={styles.link}>
      <Icon name="chevron_left" size={1.25} />
      {children}
    </Link>
  );
}
