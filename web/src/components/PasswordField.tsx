import { useState, type ComponentProps } from 'react';
import { tr } from '../strings/tr.ts';
import { Button } from './Button.tsx';
import { TextField } from './TextField.tsx';

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, 'type' | 'trailing' | 'unit' | 'optional'>;

// Password box with "Göster" / "Gizle" on its right (tasarim-dili.md § 7.8)
export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <Button variant="text" size="sm" icon={visible ? 'visibility_off' : 'visibility'} onPress={() => setVisible((v) => !v)}>
          {visible ? tr.form.hidePassword : tr.form.showPassword}
        </Button>
      }
    />
  );
}
