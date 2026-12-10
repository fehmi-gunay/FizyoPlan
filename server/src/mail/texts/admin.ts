// Turkish email texts of the "admin" area (CLAUDE.md "Decisions"). KAPSAM § 4.3 K-24: the temporary password is sent to
// the new expert by email and must be replaced at first sign-in. The text holds no health data.
export function temporaryPasswordMail(firstName: string, temporaryPassword: string): { subject: string; text: string } {
  return {
    subject: 'FizyoPlan uzman hesabınız ve geçici şifreniz',
    text: [
      `Merhaba ${firstName},`,
      '',
      'FizyoPlan’da sizin için bir uzman hesabı açıldı.',
      `Geçici şifreniz: ${temporaryPassword}`,
      '',
      'Bu e-posta adresiyle giriş yapın; ilk girişte kendi şifrenizi belirlemeniz istenecek.',
      'Bu hesabı siz istemediyseniz bu e-postayı yok sayabilirsiniz.',
    ].join('\n'),
  };
}
