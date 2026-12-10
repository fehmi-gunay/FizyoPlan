import type { Message } from './message.ts';

// AU-2 alert texts (ekranlar.md § 3.1 table); also the messages of their ERR_ codes
export const signInAlerts = {
  invalidCredentials: {
    title: 'E-posta ya da şifre yanlış.',
    text: 'Bilgilerinizi kontrol edip tekrar deneyin. Şifrenizi unuttuysanız sıfırlayabilirsiniz.',
  },
  rateLimited: {
    title: 'Çok fazla deneme yaptınız.',
    text: 'Güvenliğiniz için girişi kısa bir süre durdurduk. Birkaç dakika sonra tekrar deneyin.',
  },
  deactivated: {
    title: 'Bu hesap kullanıma kapatılmış.',
    text: 'Bilgi için FizyoPlan yöneticisine başvurun.',
  },
  expired: {
    title: 'Oturumunuzun süresi doldu.',
    text: 'Kaldığınız yere dönmek için yeniden giriş yapın.',
  },
} satisfies Record<string, Message>;

// AU-1 and AU-2 (ekranlar.md § 2, § 3)
export const authStrings = {
  auth: {
    fields: {
      firstName: 'Ad',
      lastName: 'Soyad',
      birthDate: 'Doğum tarihi',
      email: 'E-posta',
      password: 'Şifre',
      consent: 'Açık rıza',
    },
    errors: {
      firstNameRequired: 'Adınızı yazın.',
      lastNameRequired: 'Soyadınızı yazın.',
      firstNameTooLong: 'Ad en çok 50 karakter olabilir.',
      lastNameTooLong: 'Soyad en çok 50 karakter olabilir.',
      birthDateIncomplete: 'Doğum tarihinin gününü, ayını ve yılını seçin.',
      birthDateNoSuchDay: 'Bu ayda bu gün yok.',
      emailRequired: 'E-posta adresinizi yazın.',
      // Texts for server rules the design did not know (approved by Fehmi)
      birthDateCheck: 'Doğum tarihini kontrol edin.',
      emailTooLong: 'E-posta en çok 254 karakter olabilir.',
      passwordTooLong: 'Şifre çok uzun; daha kısa bir şifre seçin.',
      emailInvalid: 'E-posta adresini ad@ornek.com biçiminde yazın.',
      passwordRule: 'Şifre en az 8 karakter olmalı, harf ve rakam içermeli.',
      consentRequired: 'Hesap açmak için açık rıza kutusunu işaretleyin.',
      signInPasswordRequired: 'Şifrenizi yazın.',
    },
    signUp: {
      title: 'Hesap oluşturun',
      intro: 'FizyoPlan ücretsizdir. 18 yaşından büyükler kullanabilir.',
      passwordHelp: 'En az 8 karakter; harf ve rakam içersin.',
      consent: 'Sağlık verilerimin aydınlatma metninde anlatıldığı gibi işlenmesine açık rıza veriyorum.',
      readDisclosure: 'Aydınlatma metnini okuyun',
      submit: 'Hesap oluştur',
      submitting: 'Hesap oluşturuluyor…',
      hasAccount: 'Hesabınız var mı? ',
      signInLink: 'Giriş yapın',
      created: 'Hesabınız oluşturuldu.',
      // K-27: sign-up is rate-limited like sign-in; AU-2 keeps its own text
      rateLimited: {
        title: 'Çok fazla deneme yaptınız.',
        text: 'Güvenliğiniz için işlemi kısa bir süre durdurduk. Birkaç dakika sonra tekrar deneyin.',
      } satisfies Message,
    },
    // AU-1c: draft text, the final text comes in İP-37 (ekranlar.md § 2.2)
    disclosure: {
      title: 'Aydınlatma metni',
      close: 'Kapat',
      paragraphs: [
        'Bu metin taslaktır; son hâli yayından önce yazılacaktır.',
        'FizyoPlan, sağlık anketinizdeki bilgileri (boy, kilo, aktivite düzeyi, ağrı bölgeleri, kronik rahatsızlıklar, belirtiler) yalnız size egzersiz planı hazırlamak ve planınızı izlemek için işler.',
        'Bilgileriniz yalnız bizim sunucumuzda saklanır. Plan hazırlanırken yapay zekâ hizmetine adınız, e-postanız ve doğum tarihiniz gönderilmez; yalnız yaşınız, boyunuz, kilonuz, aktivite düzeyiniz, ağrı bölgeleriniz ve kronik rahatsızlıklarınız gönderilir.',
        'Uzmanlar planları adınızı görmeden, bir kullanıcı koduyla inceler.',
        'Hesabınızı istediğiniz zaman Profil sayfasından silebilirsiniz; bütün verileriniz birlikte silinir.',
      ],
    },
    signIn: {
      title: 'Giriş yapın',
      forgotPassword: 'Şifremi unuttum',
      submit: 'Giriş yap',
      submitting: 'Giriş yapılıyor…',
      noAccount: 'Hesabınız yok mu? ',
      signUpLink: 'Kayıt olun',
      alerts: signInAlerts,
    },
    signedOut: 'Çıkış yaptınız.',
  },
} as const;

// ERR_ messages owned by sign-up and sign-in
export const authErrors = {
  // K-1 (ekranlar.md § 2.1 error table)
  ERR_AGE_RESTRICTED: {
    // DECISION: the design gives only the text; the title is ours
    title: 'Yaş sınırı',
    text: "FizyoPlan'ı 18 yaşından büyükler kullanabilir.",
  },
  ERR_EMAIL_EXISTS: {
    // DECISION: the design gives only the text; the title is ours
    title: 'E-posta kayıtlı',
    text: 'Bu e-postayla bir hesap var. Giriş yapın ya da başka bir e-posta yazın.',
  },
  // K-2: session codes, the same texts as the AU-2 alerts (ekranlar.md § 3.1 table)
  // DECISION: ERR_UNAUTHENTICATED has no text of its own in the design; the "Oturum doldu" notice is used
  ERR_UNAUTHENTICATED: signInAlerts.expired,
  ERR_INVALID_CREDENTIALS: signInAlerts.invalidCredentials,
  ERR_ACCOUNT_DEACTIVATED: signInAlerts.deactivated,
} satisfies Record<string, Message>;
