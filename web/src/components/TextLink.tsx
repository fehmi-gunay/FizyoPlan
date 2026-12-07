import { Link, type LinkProps } from 'react-aria-components';
import styles from './TextLink.module.css';

// Link inside text: primary colour, underlined (tasarim-dili.md § 7.5). Goes to another page.
export function TextLink(props: Omit<LinkProps, 'className' | 'style'>) {
  return <Link {...props} className={styles.link} />;
}
