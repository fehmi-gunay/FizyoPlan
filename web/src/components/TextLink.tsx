import { Button, Link, type ButtonProps, type LinkProps } from 'react-aria-components';
import styles from './TextLink.module.css';

// Link inside text: primary colour, underlined (tasarim-dili.md § 7.5). Goes to another page.
export function TextLink(props: Omit<LinkProps, 'className' | 'style'>) {
  return <Link {...props} className={styles.link} />;
}

// Looks like a link but does something on this page, e.g. opens a window ("Aydınlatma metnini okuyun")
export function TextLinkButton(props: Omit<ButtonProps, 'className' | 'style'>) {
  return <Button {...props} className={`${styles.link} ${styles.button}`} />;
}
