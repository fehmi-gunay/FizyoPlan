// Turkish email texts of the "password-reset" area (CLAUDE.md "Decisions"). KAPSAM § 5: the text names the code and its
// lifetime and holds no health data.
export function resetCodeMail(code: string): { subject: string; text: string } {
  return {
    subject: 'FizyoPlan şifre sıfırlama kodunuz',
    text: [
      `Şifre sıfırlama kodunuz: ${code} (15 dakika geçerli).`,
      '',
      'Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz; şifreniz değişmez.',
    ].join('\n'),
  };
}
