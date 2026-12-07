// Every Turkish text the user sees lives here (CLAUDE.md "Decisions"). Texts are copied from design/ekranlar.md
// and design/tasarim-dili.md; a text that the design does not give is marked DECISION in a comment.

export interface Message {
  title: string;
  text: string;
}

export const tr = {
  appName: 'FizyoPlan',

  // Temporary home page health check (skeleton İP-04; replaced by TD-1 in İP-12b)
  health: {
    checking: 'Sunucu kontrol ediliyor…',
    ok: 'Sunucu ve veritabanı çalışıyor.',
    error: 'Sunucuya ya da veritabanına ulaşılamıyor.',
  },

  common: {
    loading: 'Yükleniyor',
    close: 'Kapat',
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
    server: {
      title: 'Bir sorun oluştu.',
      text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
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
  },

  // Notification region (tasarim-dili.md § 7.16); DECISION: screen-reader name of the region
  notifications: 'Bildirimler',

  // Dialog and unsaved changes (tasarim-dili.md § 7.15, § 7.28)
  dialog: {
    cancel: 'Vazgeç',
  },

  // Messages for every ERR_ code: the API sends codes, never text (CLAUDE.md "Decisions").
  // Texts from the design are copied; the rest are DECISION and marked.
  errors: {
    // Used when the code is not in the table below
    unknown: {
      title: 'Bir sorun oluştu.',
      text: 'Sorun bizden kaynaklanıyor. Birkaç dakika sonra tekrar deneyin.',
    } satisfies Message,
    byCode: {
      // K-1 (ekranlar.md § 2.1 error table)
      ERR_AGE_RESTRICTED: {
        title: 'Yaş sınırı',
        text: "FizyoPlan'ı 18 yaşından büyükler kullanabilir.",
      },
      ERR_EMAIL_EXISTS: {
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
