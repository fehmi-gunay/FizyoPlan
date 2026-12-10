import { useEffect, useRef, type ReactNode } from 'react';
import { Alert } from '../Alert.tsx';
import { TextLink } from '../TextLink.tsx';

interface VersionConflictAlertProps {
  // "Bu egzersiz siz düzenlerken değişti." (the page names the record: exercise or rule)
  title: string;
  // "Kerem Aydın bugün 09:41'de 3. sürümü kaydetti. Yazdıklarınız duruyor. …"
  children: ReactNode;
  // The newer version's detail address and the link text ("3. sürümü yeni sekmede aç"); opens in a new tab (§ 7.5)
  href: string;
  linkText: string;
}

// Warning that replaces the status box when the server refused a save because someone saved a newer version
// (ekranlar.md XP-4f, KAPSAM K-16): `role="alert"`, focus moves into the box when it appears. The page keeps the typed
// values and shows "Vazgeç" and "Yine de kaydet" itself.
export function VersionConflictAlert({ title, children, href, linkText }: VersionConflictAlertProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
  }, []);
  return (
    <Alert tone="warning" title={title} announce focusRef={box}>
      <p>{children}</p>
      <p>
        <TextLink href={href} target="_blank" rel="noopener noreferrer">
          {linkText}
        </TextLink>
      </p>
    </Alert>
  );
}
