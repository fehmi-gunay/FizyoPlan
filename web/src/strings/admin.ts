import type { Message } from './message.ts';

// Texts of the "admin" area: AD-1 to AD-4 and AU-5 (ekranlar.md § 27, § 34 to § 37). Dates and times are formatted
// in `pages/admin/format.ts`; the words around them live here.

const VOWELS = 'aeıioöuü';

function lastVowel(text: string): string {
  const lower = text.toLocaleLowerCase('tr-TR');
  for (let i = lower.length - 1; i >= 0; i -= 1) {
    if (VOWELS.includes(lower[i] ?? '')) return lower[i] ?? 'a';
  }
  return 'a';
}

// Turkish genitive with an apostrophe: "Deniz Uçar'ın", "Selin Koç'un", "Ayşe'nin" (vowel harmony of the last
// vowel; an "n" is added after a vowel). Names only.
export function genitive(name: string): string {
  const vowel = lastVowel(name);
  const suffix = 'aı'.includes(vowel) ? 'ın' : 'ei'.includes(vowel) ? 'in' : 'ou'.includes(vowel) ? 'un' : 'ün';
  const endsInVowel = VOWELS.includes(name.toLocaleLowerCase('tr-TR').slice(-1));
  return `${name}'${endsInVowel ? 'n' : ''}${suffix}`;
}

// Turkish locative of a written date that ends in the year ("2 Nisan 2027'de"): "da" after a number that is read
// with a back vowel last (altı, dokuz, otuz, kırk, altmış, doksan, sıfır), "de" after the others.
export function dateLocative(date: string): string {
  const digits = date.replace(/\D/g, '');
  const last = Number(digits.slice(-1));
  let back: boolean;
  if (last === 0) back = ['0', '1', '3', '4', '6', '9'].includes(digits.slice(-2, -1));
  else back = last === 6 || last === 9;
  return `${date}'${back ? 'da' : 'de'}`;
}

export const adminStrings = {
  admin: {
    roles: { user: 'Kullanıcı', expert: 'Uzman', admin: 'Yönetici' },
    // A name that has no value in a cell or a card row (never "—", § 7.18)
    never: 'Henüz girmedi',
    neverSigned: 'Henüz giriş yapmadı',
    none: 'Yok',
    backToUsers: 'Kullanıcılara dön',

    // AD-1 (ekranlar.md § 34)
    overview: {
      title: 'Genel bakış',
      description: (date: string) => `Bugün, ${date}`,
      users: {
        title: 'Kullanıcılar',
        description: (experts: number, admins: number) =>
          `Kullanıcı hesabı; ${experts} uzman ve ${admins} yönetici ayrıca sayılır.`,
        empty: 'Henüz kullanıcı yok; kayıtlar tanıtım sayfasından gelir.',
        link: 'Kullanıcıları gör',
      },
      plans: {
        title: 'Aktif planlar',
        suspended: (count: number) => `${count} plan askıda`,
        pending: (count: number) => `${count} plan onay bekliyor`,
        none: 'Askıda ya da onay bekleyen plan yok.',
        empty: 'Henüz plan yok.',
        link: 'Planları gör',
      },
      today: {
        title: 'Bugün oluşturulan planlar',
        // "Son plan 09:12'de oluşturuldu.": pass the time with its suffix (`dateLocative`)
        last: (timeWithSuffix: string) => `Son plan ${timeWithSuffix} oluşturuldu.`,
        none: 'Bugün plan oluşturulmadı.',
        link: 'Planları gör',
      },
      exercises: {
        title: 'Onaylı egzersizler',
        pending: (count: number) => `${count} egzersiz uzman onayı bekliyor.`,
        none: 'Onay bekleyen egzersiz yok.',
        empty: 'Henüz onaylı egzersiz yok; uzmanlar ekleyip onayladıkça artar.',
        link: 'Onay bekleyenleri gör',
        goTo: 'Egzersizlere git',
      },
    },

    // AD-2 (ekranlar.md § 35)
    users: {
      title: 'Kullanıcılar',
      description: (total: number, users: number, experts: number, admins: number) =>
        `${total} hesap · ${users} kullanıcı, ${experts} uzman, ${admins} yönetici`,
      newExpert: 'Yeni uzman hesabı',
      search: 'Ad ya da e-posta ara',
      accountFilter: 'Hesap',
      accountOptions: { all: 'Tümü', open: 'Açık', closed: 'Pasif' },
      roleChips: 'Rol',
      all: 'Tümü',
      columns: {
        name: 'Ad soyad',
        role: 'Rol',
        createdAt: 'Kayıt',
        lastSignIn: 'Son giriş',
        account: 'Hesap',
      },
      open: 'Açık',
      caption: (sort: string) => `Hesaplar, ${sort}`,
      captions: {
        name: 'ada göre sıralı',
        createdAt: 'kayıt tarihine göre sıralı',
        lastSignInAt: 'son girişe göre sıralı',
      },
      summary: (from: number, to: number, total: number) => `${from}–${to} / ${total} hesap`,
      announce: (total: number) => `${total} hesap`,
      cardRegistered: 'Kayıt',
      cardLastSignIn: 'Son giriş',
      empty: {
        title: 'Bu filtrelere uyan hesap yok.',
        text: 'Aramayı ya da filtreleri değiştirip tekrar deneyin.',
      } satisfies Message,
    },

    // AD-3 (ekranlar.md § 36)
    expertForm: {
      title: 'Yeni uzman hesabı',
      back: 'Kullanıcılar',
      info: {
        title: 'Uzmana geçici şifre e-postayla gider.',
        text: 'Uzman ilk girişte kendi şifresini belirler. Uzman hesabı silinmez; gerekirse kapatılır.',
      } satisfies Message,
      section: 'Uzman bilgileri',
      fields: {
        title: 'Unvan',
        titleHelp: 'Örnek: Fzt., Dr. Fzt.',
        firstName: 'Ad',
        lastName: 'Soyad',
        email: 'E-posta',
        emailHelp: 'Geçici şifre bu adrese gönderilir. Sonradan değiştirilemez.',
      },
      cancel: 'Vazgeç',
      submit: 'Hesabı oluştur',
      submitting: 'Oluşturuluyor…',
      errors: {
        titleTooLong: 'Unvan en çok 30 karakter olabilir.',
        firstNameRequired: 'Adı yazın.',
        firstNameTooLong: 'Ad en çok 50 karakter olabilir.',
        lastNameRequired: 'Soyadı yazın.',
        lastNameTooLong: 'Soyad en çok 50 karakter olabilir.',
        emailRequired: 'E-posta adresini yazın.',
        emailInvalid: 'E-posta adresini ad@ornek.com biçiminde yazın.',
        emailTooLong: 'E-posta en çok 254 karakter olabilir.',
        emailExists: 'Bu e-postayla bir hesap var. Başka bir e-posta yazın.',
      },
      created: 'Uzman hesabı oluşturuldu. Geçici şifre e-postayla gönderildi.',
      // DECISION: the design gives no text for "the account was created but the email did not go out"; the notice is
      // a warning box on the detail page, the account is in the list as "İlk giriş bekleniyor" — chose a warning box
      // over a toast because an error is never a toast (§ 7.16); KAPSAM silent
      emailNotSent: {
        title: 'Hesap açıldı ama geçici şifre e-postası gönderilemedi.',
        text: 'Uzman, giriş sayfasındaki "Şifremi unuttum" bağlantısıyla kendi şifresini belirleyebilir.',
      } satisfies Message,
    },
    expertDetail: {
      back: 'Kullanıcılar',
      description: (email: string) => `Uzman · ${email}`,
      pendingBox: {
        title: (email: string) => `Geçici şifre ${email} adresine gönderildi.`,
        text: 'E-posta gelmediyse yeni bir geçici şifre gönderebilirsiniz; eski geçici şifre o zaman çalışmaz. Uzman, giriş sayfasındaki "Şifremi unuttum" bağlantısıyla da kendi şifresini belirleyebilir.',
      },
      // İP-52 (ekranlar.md § 36.2, AD-3h, AD-3i)
      resend: {
        button: 'Geçici şifreyi yeniden gönder',
        sending: 'Gönderiliyor…',
        toast: (email: string) => `Yeni geçici şifre ${email} adresine gönderildi.`,
        emailNotSent: {
          title: 'E-posta gönderilemedi.',
          text: 'Eski geçici şifre hâlâ geçerli. Biraz sonra yeniden deneyin.',
        } satisfies Message,
        ownPasswordBox: 'Uzman kendi şifresini belirlemiş; yeni geçici şifre gerekmiyor.',
      },
      closedBox: {
        title: 'Bu hesap kapalı.',
        // "Kerem Aydın 2 Nisan 2027'de kapattı. Uzman giriş yapamaz; onayları ve kararları adıyla duruyor."
        text: (by: string, dateWithSuffix: string) =>
          `${by} ${dateWithSuffix} kapattı. Uzman giriş yapamaz; onayları ve kararları adıyla duruyor.`,
        textNoActor: (dateWithSuffix: string) =>
          `Hesap ${dateWithSuffix} kapatıldı. Uzman giriş yapamaz; onayları ve kararları adıyla duruyor.`,
      },
      close: 'Hesabı kapat',
      reopen: 'Hesabı yeniden aç',
      card: 'Hesap bilgileri',
      rows: {
        title: 'Unvan',
        name: 'Ad soyad',
        email: 'E-posta',
        role: 'Rol',
        createdBy: 'Hesabı açan',
        deactivatedBy: 'Hesabı kapatan',
        lastSignIn: 'Son giriş',
        password: 'Şifre',
      },
      passwordPending: 'Geçici şifre; ilk girişte değişecek',
      passwordOwn: 'Uzmanın kendi şifresi',
      viewLogs: 'Giriş kayıtlarını gör',
      dialog: {
        title: (nameGenitive: string) => `${nameGenitive} hesabını kapatmak istiyor musunuz?`,
        text: 'Uzman hemen çıkış yapar ve giriş yapamaz. Verdiği onaylar ve plan kararları adıyla kalır. Hesabı istediğiniz zaman yeniden açabilirsiniz.',
        cancel: 'Vazgeç',
        confirm: 'Hesabı kapat',
      },
      closedToast: 'Hesap kapatıldı.',
      reopenedToast: 'Hesap yeniden açıldı.',
      // GE-2a on an expert address that does not exist (ekranlar.md § 36.2)
      notFound: {
        title: 'Bu sayfayı bulamadık.',
        text: 'Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.',
      } satisfies Message,
    },

    // AD-4 (ekranlar.md § 37, tasarim-dili.md § 7.39)
    logs: {
      title: 'Giriş kayıtları',
      description: (range: string, total: number, keptNote: boolean) =>
        `${range} · ${total} kayıt${keptNote ? ' · Kayıtlar 1 yıl saklanır.' : ''}`,
      search: 'Ad ya da e-posta ara',
      dateFilter: 'Tarih',
      eventFilter: 'Olay',
      resultChips: 'Sonuç',
      all: 'Tümü',
      success: 'Başarılı',
      failure: 'Başarısız',
      ranges: {
        today: 'Bugün',
        week: 'Son 7 gün',
        month: 'Son 30 gün',
        year: 'Son 1 yıl',
        custom: 'Tarih aralığı…',
      },
      range: {
        legend: 'Tarih aralığı',
        start: 'Başlangıç',
        end: 'Bitiş',
        between: '–',
        endBeforeStart: 'Bitiş tarihi başlangıçtan önce olamaz.',
        tooOld: (date: string) => `Kayıtlar 1 yıl saklanır; ${date} ve sonrasını seçin.`,
        // DECISION: the design gives no text for a date after today — chose a blocking message over silently
        // clamping because the person should see why the table did not change; KAPSAM silent
        inFuture: 'Bugünden sonraki bir tarih seçilemez.',
      },
      events: {
        sign_in: 'Giriş',
        sign_out: 'Çıkış',
        password_reset_requested: 'Şifre sıfırlama kodu istendi',
        password_reset: 'Şifre sıfırlandı',
        password_set: 'Yeni şifre belirlendi (ilk giriş)',
        expert_created: 'Uzman hesabı açıldı',
        expert_deactivated: 'Uzman hesabı kapatıldı',
        expert_reactivated: 'Uzman hesabı yeniden açıldı',
        expert_password_resent: 'Geçici şifre yeniden gönderildi',
      },
      eventWithActor: (event: string, actor: string) => `${event} (${actor})`,
      failures: {
        wrong_password: 'Şifre yanlış',
        unknown_account: 'Hesap yok',
        account_closed: 'Hesap kapalı',
        rate_limited: 'Çok deneme',
        wrong_code: 'Kod yanlış',
        code_expired: 'Kodun süresi doldu',
      },
      unknownAccount: 'Bilinmeyen hesap',
      deletedUser: 'Silinmiş kullanıcı',
      columns: { at: 'Zaman', user: 'Kullanıcı', event: 'Olay', result: 'Sonuç', ip: 'IP adresi' },
      caption: (order: 'asc' | 'desc') => `Giriş kayıtları, ${order === 'desc' ? 'yeniden eskiye' : 'eskiden yeniye'}`,
      summary: (from: number, to: number, total: number) => `${from}–${to} / ${total} kayıt`,
      announce: (total: number) => `${total} kayıt`,
      empty: {
        title: 'Bu filtrelere uyan kayıt yok.',
        text: 'Aramayı, tarihi ya da filtreleri değiştirip tekrar deneyin.',
      } satisfies Message,
    },

    // AU-5 (ekranlar.md § 27)
    firstSignIn: {
      title: 'Kendi şifrenizi belirleyin',
      welcome: (name: string) => `Hoş geldiniz, ${name}.`,
      welcomeText:
        'Hesabınız geçici bir şifreyle açıldı. Panele geçmeden önce yalnız sizin bildiğiniz yeni bir şifre belirleyin.',
      // DECISION: no name is known (the session answer has none) — chose the plain greeting over an empty name
      welcomePlain: 'Hoş geldiniz.',
      newPassword: 'Yeni şifre',
      newPasswordHelp: 'En az 8 karakter; harf ve rakam içersin. Geçici şifreden farklı olsun.',
      repeat: 'Yeni şifre (tekrar)',
      submit: 'Şifreyi kaydet',
      submitting: 'Kaydediliyor…',
      signOut: 'Çıkış yap',
      saved: 'Şifreniz kaydedildi.',
      errors: {
        rule: 'Şifre en az 8 karakter olmalı, harf ve rakam içermeli.',
        tooLong: 'Şifre çok uzun; daha kısa bir şifre seçin.',
        repeatRequired: 'Şifreyi tekrar yazın.',
        mismatch: 'İki şifre aynı değil.',
        sameAsTemporary: 'Yeni şifre geçici şifreden farklı olmalı.',
      },
    },
  },
} as const;

// ERR_ messages owned by this area
export const adminErrors = {
  // K-24: every route answers it while the temporary password stands; the page sends the user to AU-5, the text is
  // only a fallback (DECISION: the design has none; the title is ours)
  ERR_PASSWORD_CHANGE_REQUIRED: {
    title: 'Önce yeni şifrenizi belirleyin.',
    text: 'Panele geçmeden önce geçici şifrenizi değiştirmeniz gerekiyor.',
  },
  // AU-5b
  ERR_PASSWORD_SAME_AS_TEMPORARY: {
    title: 'Yeni şifre geçici şifreyle aynı.',
    text: 'Yeni şifre geçici şifreden farklı olmalı.',
  },
  // DECISION: see `expertForm.emailNotSent`
  ERR_EMAIL_NOT_SENT: {
    title: 'E-posta gönderilemedi.',
    text: 'Geçici şifre e-postası gönderilemedi. Birkaç dakika sonra tekrar deneyin.',
  },
} satisfies Record<string, Message>;
