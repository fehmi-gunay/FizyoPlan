// Every Turkish text the user sees lives here (CLAUDE.md "Decisions"). Texts are copied from design/ekranlar.md
// and design/tasarim-dili.md; a text that the design does not give is marked DECISION in a comment.

export interface Message {
  title: string;
  text: string;
}

// AU-2 alert texts (ekranlar.md § 3.1 table); also the messages of their ERR_ codes
const signInAlerts = {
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

export const tr = {
  appName: 'FizyoPlan',

  // Temporary Today page until TD-1 (İP-12b)
  today: {
    title: 'Bugün',
  },

  common: {
    loading: 'Yükleniyor',
    retry: 'Tekrar dene',
  },

  // K-28 notice on every user page (KAPSAM § 4.5, tasarim-dili.md § 7.2)
  diagnosisNotice: 'FizyoPlan tanı koymaz, muayenenin yerini almaz.',

  // User shell (tasarim-dili.md § 7.1)
  userShell: {
    mainMenuLabel: 'Ana menü',
    menuOpen: 'Menü',
    menuClose: 'Kapat',
    skipToContent: 'İçeriğe geç',
    items: {
      today: 'Bugün',
      plan: 'Planım',
      progress: 'İlerleme',
      profile: 'Profil',
    },
    // Profile circle link name, e.g. "Profil: Ayşe Yılmaz"
    profileLinkLabel: (fullName: string) => `Profil: ${fullName}`,
    signIn: 'Giriş yap',
    signUp: 'Kayıt ol',
  },

  // Panel shell (tasarim-dili.md § 7.17)
  panelShell: {
    navLabel: 'Panel menüsü',
    menuOpen: 'Menü',
    menuClose: 'Kapat',
    groupManagement: 'Yönetim',
    groupContent: 'İçerik',
    items: {
      overview: 'Genel bakış',
      users: 'Kullanıcılar',
      loginLogs: 'Giriş kayıtları',
      statistics: 'İstatistik',
      plans: 'Planlar',
      exercises: 'Egzersizler',
      clinicalRules: 'Klinik kurallar',
    },
    roles: {
      expert: 'Uzman',
      admin: 'Yönetici',
    },
    signOut: 'Çıkış yap',
  },

  // GE-1: empty, loading and error blocks (ekranlar.md § 12)
  ge1: {
    connection: {
      title: 'Bağlantı kurulamadı.',
      text: 'İnternet bağlantınızı kontrol edip tekrar deneyin.',
    } satisfies Message,
  },

  // GE-2: not found and no permission (ekranlar.md § 12)
  ge2: {
    notFound: {
      title: 'Bu sayfayı bulamadık.',
      text: 'Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.',
    } satisfies Message,
    forbidden: {
      title: 'Bu sayfayı görme izniniz yok.',
      text: 'Bu sayfa hesabınızın erişebileceği sayfalardan biri değil.',
    } satisfies Message,
    backToToday: "Bugün'e dön",
    backToSignIn: 'Giriş sayfasına dön',
    backToPanel: 'Panele dön',
  },

  form: {
    optional: '(isteğe bağlı)',
    // Error summary (tasarim-dili.md § 7.8): "3 alanı düzeltin:"
    summaryTitle: (count: number) => `${count} alanı düzeltin:`,
    showPassword: 'Göster',
    hidePassword: 'Gizle',
    // Date field (tasarim-dili.md § 7.8)
    choose: 'Seçin',
    day: 'Gün',
    month: 'Ay',
    year: 'Yıl',
    months: [
      'Ocak',
      'Şubat',
      'Mart',
      'Nisan',
      'Mayıs',
      'Haziran',
      'Temmuz',
      'Ağustos',
      'Eylül',
      'Ekim',
      'Kasım',
      'Aralık',
    ],
  },

  // AU-1 and AU-2 (ekranlar.md § 2, § 3)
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

  // SV-1 "Sağlık anketi" (ekranlar.md § 5)
  survey: {
    title: 'Sağlık anketi',
    intro: 'Cevaplarınız yalnız planınızı hazırlamak için kullanılır.',
    stepLabel: (step: number, total: number, name: string) => `Adım ${step} / ${total} · ${name}`,
    // Read out when the step changes (focus moves to the step heading)
    stepAnnounce: (step: number, total: number) => `Adım ${step} / ${total}`,
    stepNames: ['Vücut', 'Aktivite', 'Ağrı bölgesi', 'Kronik', 'Belirtiler', 'Özet'],
    actions: {
      cancel: 'Vazgeç',
      back: 'Geri',
      next: 'İleri',
      backToSummary: 'Özete dön',
      save: 'Kaydet',
      saving: 'Kaydediliyor…',
      edit: 'Düzenle',
    },
    saved: 'Anketiniz kaydedildi.',
    steps: {
      body: {
        title: 'Vücut bilgileriniz',
        age: 'Yaş',
        ageHelp: 'Doğum tarihinizden hesaplanır.',
        height: 'Boy',
        weight: 'Kilo',
        cm: 'cm',
        kg: 'kg',
      },
      activity: {
        title: 'Gün içinde ne kadar hareketlisiniz?',
        label: 'Aktivite düzeyi',
        options: {
          low: { title: 'Az hareketli', text: 'Günün çoğu oturarak geçiyor.' },
          medium: { title: 'Orta', text: 'Haftada 1-3 gün yürüyüş ya da spor.' },
          high: { title: 'Çok hareketli', text: 'Haftada 4 gün ve üstü spor.' },
        },
      },
      region: {
        title: 'Ağrınız nerede?',
        help: 'Birden fazla seçebilirsiniz.',
        label: 'Ağrı bölgesi',
        names: { neck: 'Boyun', shoulder: 'Omuz', lower_back: 'Bel', knee: 'Diz' },
      },
      chronic: {
        title: 'Kronik bir rahatsızlığınız var mı?',
        help: 'Doktorunuzun koyduğu bir tanı varsa seçin.',
        label: 'Kronik rahatsızlık',
      },
      symptoms: {
        title: 'Şu belirtilerden biri var mı?',
        label: 'Belirtiler',
        surgery: 'Yakın zamanda ameliyat oldunuz mu?',
        surgeryShort: 'Ameliyat',
        trauma: 'Ağrınız bir düşme, kaza ya da darbeyle mi başladı?',
        traumaShort: 'Darbe',
      },
      summary: {
        title: 'Cevaplarınızı kontrol edin',
        note: 'Kaydettiğinizde planınız bu cevaplara göre hazırlanır.',
        bodyQuestion: 'Boy ve kilo',
        activityQuestion: 'Aktivite düzeyi',
        regionQuestion: 'Ağrı bölgeleri',
        chronicQuestion: 'Kronik rahatsızlıklar',
        symptomsQuestion: 'Belirtiler',
        surgeryQuestion: 'Yakın zamanda ameliyat',
        traumaQuestion: 'Darbeyle başlayan ağrı',
        editBody: 'Boy ve kiloyu düzenle',
        editActivity: 'Aktivite düzeyini düzenle',
        editRegion: 'Ağrı bölgelerini düzenle',
        editChronic: 'Kronik rahatsızlıkları düzenle',
        editSymptoms: 'Belirtileri düzenle',
        editSurgery: 'Ameliyat cevabını düzenle',
        editTrauma: 'Darbe cevabını düzenle',
        heightWeight: (height: string, weight: string) => `${height} cm · ${weight} kg`,
      },
    },
    none: 'Hiçbiri',
    notAnswered: 'Cevaplanmadı',
    yes: 'Evet',
    no: 'Hayır',
    errors: {
      heightRequired: 'Boyunuzu yazın.',
      heightRange: 'Boy 100 ile 250 cm arasında olmalı.',
      heightWhole: 'Boyunuzu tam sayı olarak yazın.',
      weightRequired: 'Kilonuzu yazın.',
      weightRange: 'Kilo 30 ile 300 kg arasında olmalı.',
      weightDecimals: 'Kiloyu en çok bir ondalıkla yazın.',
      activityRequired: 'Birini seçin.',
      regionRequired: 'En az bir bölge seçin.',
      listRequired: 'Birini seçin; yoksa "Hiçbiri"ni seçin.',
      yesNoRequired: 'Evet ya da Hayır\'ı seçin.',
    },
  },

  // Notification region (tasarim-dili.md § 7.16); DECISION: screen-reader name of the region
  notifications: 'Bildirimler',

  // Messages for every ERR_ code: the API sends codes, never text (CLAUDE.md "Decisions").
  // Texts from the design are copied; the rest are DECISION and marked.
  errors: {
    // DECISION: text for a code that is not in the table below (the GE-1c server-error text)
    unknown: {
      title: 'Bir sorun oluştu.',
      text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
    } satisfies Message,
    byCode: {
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
      // DECISION: generic text; each form shows the field messages and its own summary (K-3)
      ERR_INVALID_INPUT: {
        title: 'Bazı alanlar eksik ya da hatalı.',
        text: 'Alanları kontrol edip tekrar deneyin.',
      },
      // K-2, ekranlar.md § 12.1
      ERR_FORBIDDEN: {
        title: 'Bu sayfayı görme izniniz yok.',
        text: 'Bu sayfa hesabınızın erişebileceği sayfalardan biri değil.',
      },
      // DECISION: screens with their own text (PL-4 "Bu plan artık onay beklemiyor.") override it
      ERR_INVALID_STATE: {
        title: 'Bu işlem şu anda yapılamıyor.',
        text: 'Durum değişmiş olabilir. Sayfayı yenileyip güncel durumu görün.',
      },
      // PL-3b
      ERR_PLAN_NOT_CREATED: {
        title: 'Size uygun egzersiz bulamadık.',
        text: 'Kütüphanemizde şu an ağrı bölgelerinize ve sağlık durumunuza uyan egzersiz yok. Bu sizinle ilgili bir sorun değil; kütüphane büyüdükçe tekrar deneyebilirsiniz.',
      },
      // PL-3c (the same text for all AI and rule-reading errors)
      ERR_AI_TIMEOUT: {
        title: 'Plan şu anda hazırlanamadı.',
        text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
      },
      ERR_AI_INVALID_RESPONSE: {
        title: 'Plan şu anda hazırlanamadı.',
        text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
      },
      ERR_AI_UNAVAILABLE: {
        title: 'Plan şu anda hazırlanamadı.',
        text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
      },
      ERR_RULE_NOT_FOUND: {
        title: 'Plan şu anda hazırlanamadı.',
        text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
      },
      // GE-1c server error
      ERR_DB_CONNECTION: {
        title: 'Bir sorun oluştu.',
        text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
      },
      ERR_INTERNAL: {
        title: 'Bir sorun oluştu.',
        text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
      },
      // GE-2 404 text; DECISION: used when the API says a record does not exist
      ERR_NOT_FOUND: {
        title: 'Bu sayfayı bulamadık.',
        text: 'Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.',
      },
      // K-2: session codes, the same texts as the AU-2 alerts (ekranlar.md § 3.1 table)
      // DECISION: ERR_UNAUTHENTICATED has no text of its own in the design; the "Oturum doldu" notice is used
      ERR_UNAUTHENTICATED: signInAlerts.expired,
      ERR_INVALID_CREDENTIALS: signInAlerts.invalidCredentials,
      ERR_ACCOUNT_DEACTIVATED: signInAlerts.deactivated,
      // DECISION: generic text for K-27 limits; sign-in (AU-2: "Çok fazla deneme yaptınız.") and plan requests
      // (PL-3d) have their own text on their screens
      ERR_RATE_LIMITED: {
        title: 'Çok fazla deneme yaptınız.',
        text: 'Güvenliğiniz için işlemi kısa bir süre durdurduk. Biraz bekleyip tekrar deneyin.',
      },
    } satisfies Record<string, Message>,
  },

  // The four reasons of an API field error (DECISION: generic wording; forms with a designed text for a field
  // use that text instead, e.g. AU-1 "Adınızı yazın.")
  fieldErrors: {
    required: 'Bu alanı doldurun.',
    invalid: 'Bu alandaki değer geçerli değil.',
    too_small: 'Girdiğiniz değer çok kısa ya da çok küçük.',
    too_big: 'Girdiğiniz değer çok uzun ya da çok büyük.',
    unknown: 'Bu alanı kontrol edin.',
  },
} as const;

export type ErrorCode = keyof typeof tr.errors.byCode;
