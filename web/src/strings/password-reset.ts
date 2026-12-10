import type { Message } from './message.ts';

// Texts of the "password-reset" area (AU-3, AU-4; AU-5 is İP-34b). Source: design/ekranlar.md § 25, § 26.

const codeWrong: Message = {
  title: 'Kod yanlış.',
  text: 'E-postadaki kodla karşılaştırıp tekrar yazın.',
};

// AU-4c
const codeInvalid: Message = {
  title: 'Bu kod artık geçerli değil.',
  text: 'Kodun süresi dolmuş, kullanılmış ya da çok kez yanlış yazılmış olabilir. Yeni bir kod isteyin.',
};

export const resetStrings = {
  reset: {
    // AU-3 "Şifremi unuttum" (ekranlar.md § 25)
    request: {
      title: 'Şifrenizi mi unuttunuz?',
      intro: 'Hesabınızın e-posta adresini yazın. Size 6 haneli bir sıfırlama kodu göndereceğiz.',
      submit: 'Kod gönder',
      submitting: 'Gönderiliyor…',
      backToSignIn: 'Giriş sayfasına dön',
      rateLimited: {
        title: 'Çok fazla deneme yaptınız.',
        text: 'Güvenliğiniz için kod göndermeyi kısa bir süre durdurduk. Birkaç dakika sonra tekrar deneyin.',
      } satisfies Message,
    },
    // AU-4 "Şifre sıfırla" (ekranlar.md § 26)
    confirm: {
      title: 'Yeni şifre belirleyin',
      sentTitle: 'Kodu e-postanıza gönderdik.',
      sentText: (email: string) =>
        `${email} adresine bağlı bir hesap varsa 6 haneli kod gönderdik. Kod 15 dakika geçerlidir; gelen kutunuzda yoksa istenmeyen e-postalara bakın.`,
      fields: {
        code: 'Kod',
        password: 'Yeni şifre',
        passwordRepeat: 'Yeni şifre (tekrar)',
      },
      codeHelp: 'E-postanızdaki 6 haneli kod.',
      passwordHelp: 'En az 8 karakter; harf ve rakam içersin.',
      waitLine: (time: string) => `Kod gelmediyse ${time} sonra yeniden isteyebilirsiniz.`,
      resend: 'Kodu yeniden gönder',
      resending: 'Gönderiliyor…',
      resendReady: 'Yeni kod isteyebilirsiniz.',
      resent: 'Yeni kod gönderildi.',
      newCode: 'Yeni kod gönder',
      submit: 'Şifreyi değiştir',
      submitting: 'Değiştiriliyor…',
      changeEmail: 'E-postayı değiştir',
      changed: 'Şifreniz değiştirildi.',
      errors: {
        codeRequired: 'E-postanızdaki 6 haneli kodu yazın.',
        codeFormat: 'Kod 6 rakamdan oluşur.',
        codeWrong: `${codeWrong.title} ${codeWrong.text}`,
        passwordRepeatRequired: 'Yeni şifreyi tekrar yazın.',
        passwordRepeatDiffers: 'İki şifre aynı değil.',
      },
    },
  },
} as const;

// ERR_ messages owned by this area (the two codes are new, see docs/api/password-reset.md "Open points")
export const resetErrors = {
  ERR_RESET_CODE_WRONG: codeWrong,
  ERR_RESET_CODE_INVALID: codeInvalid,
} satisfies Record<string, Message>;
