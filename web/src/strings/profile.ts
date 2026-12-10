import type { Message } from './message.ts';

// Texts of the "profile" area: ST-1 Profil, ST-2 Ayarlar, ST-3 Verilerim ve hesap silme (ekranlar.md § 28-30).
export const profileStrings = {
  profile: {
    // Label of the "Ayarlar" item in the expert and admin panel menu (ST-2b)
    panelMenuSettings: 'Ayarlar',

    // ST-1
    title: 'Profil',
    personal: {
      title: 'Kişisel bilgiler',
      name: 'Ad soyad',
      edit: 'Düzenle',
      editLabel: 'Adınızı düzenleyin',
      email: 'E-posta',
      birthDate: 'Doğum tarihi',
      // "14 Mayıs 1974 (52 yaş)"
      birthDateWithAge: (date: string, age: number) => `${date} (${age} yaş)`,
      member: 'Üyelik',
      fixedNote: 'E-posta ve doğum tarihi değiştirilemez.',
    },
    nameForm: {
      firstName: 'Ad',
      lastName: 'Soyad',
      cancel: 'Vazgeç',
      save: 'Kaydet',
      saving: 'Kaydediliyor…',
      saved: 'Adınız kaydedildi.',
      firstNameRequired: 'Adınızı yazın.',
      lastNameRequired: 'Soyadınızı yazın.',
      firstNameTooLong: 'Ad en çok 50 karakter olabilir.',
      lastNameTooLong: 'Soyad en çok 50 karakter olabilir.',
    },
    survey: {
      title: 'Sağlık anketi',
      lastUpdate: (date: string) => `Son güncelleme: ${date}`,
      heightWeight: 'Boy ve kilo',
      activity: 'Aktivite düzeyi',
      regions: 'Ağrı bölgeleri',
      chronic: 'Kronik rahatsızlık',
      symptoms: 'Belirtiler',
      surgeryTrauma: 'Ameliyat / travma',
      none: 'Yok',
      update: 'Anketi güncelle',
      empty: 'Henüz sağlık anketi doldurmadınız.',
      fill: 'Anketi doldur',
    },
    sus: {
      title: 'Kullanılabilirlik anketi',
      offer: "FizyoPlan'ı geliştirmemize yardım edin: 10 kısa soru, yaklaşık 2 dakika.",
      start: 'Ankete başla',
      // `dateAt` already carries the suffix: "7 Nisan 2027'de"
      answered: (dateAt: string) => `${dateAt} cevapladınız. Teşekkür ederiz.`,
    },
    account: {
      title: 'Hesap',
      settings: 'Ayarlar',
      settingsText: 'Tema ve yazı boyutu',
      myData: 'Verilerim ve hesap silme',
      myDataText: 'Saklanan bütün verileriniz',
    },
    signOut: {
      button: 'Çıkış yap',
      note: 'Bütün cihazlardaki oturumlarınız kapanır.',
    },

    // ST-2
    settings: {
      title: 'Ayarlar',
      intro: 'Seçimleriniz hemen uygulanır ve bu tarayıcıda saklanır.',
      back: 'Profil',
      themeTitle: 'Tema',
      themeLabel: 'Tema',
      themes: {
        system: { title: 'Cihaz ayarı', text: 'Cihazınızın açık ya da koyu ayarını izler.' },
        light: { title: 'Açık', text: 'Beyaz zemin, koyu yazı.' },
        dark: { title: 'Koyu', text: 'Koyu zemin, açık yazı; karanlıkta göz yormaz.' },
        hc: { title: 'Yüksek kontrast', text: 'Siyah yazı, beyaz zemin, kalın kenarlar; en okunaklı hâli.' },
      },
      textTitle: 'Yazı boyutu',
      textLabel: 'Yazı boyutu',
      textSizes: { 100: 'Normal', 115: 'Büyük', 130: 'Çok büyük' },
      sample: 'Örnek: Köprü kurma · 3 × 12 tekrar',
      note: 'Başka bir cihazda ya da tarayıcıda yeniden seçmeniz gerekir.',
    },

    // ST-3
    data: {
      title: 'Verilerim ve hesap silme',
      intro: "FizyoPlan'da sizinle ilgili saklanan her şey burada.",
      back: 'Profil',
      account: {
        title: 'Hesap',
        consent: 'Açık rıza',
        // "Verildi · 22 Mart 2027, 10:02"
        consentGiven: (dateTime: string, separator: string) => `Verildi${separator}${dateTime}`,
        lastSignIn: 'Son giriş',
        // DECISION: no sign-in recorded (lastSignInAt null) — chose a plain "Kayıt yok" over hiding the row
        // because the row is part of "everything stored" and a hidden row looks like a missing field; KAPSAM silent
        noSignIn: 'Kayıt yok',
      },
      surveys: {
        title: 'Sağlık anketleri',
        empty: 'Henüz sağlık anketi doldurmadınız.',
        age: 'Yaş',
        height: 'Boy',
        weight: 'Kilo',
        cm: (value: string) => `${value} cm`,
        kg: (value: string) => `${value} kg`,
        surgery: 'Yakın zamanda ameliyat',
        trauma: 'Travma',
      },
      plans: {
        title: 'Planlar',
        empty: 'Henüz planınız yok.',
        // "41 / 80 egzersiz (%51)"
        progress: (done: number, total: number, percent: number) => `${done} / ${total} egzersiz (%${percent})`,
        // DECISION: a plan that was never approved has no dates — chose this plain name over an empty line
        // because the row still needs a title; KAPSAM silent
        noDates: 'Onaylanmamış plan',
        view: 'Planı gör',
        // Spoken name of the link: "Planı gör: 22 Mart – 18 Nisan 2027"
        viewLabel: (range: string) => `Planı gör: ${range}`,
      },
      marks: {
        title: 'İşaretler ve notlar',
        empty: 'Henüz işaretlediğiniz egzersiz yok.',
        mark: (count: number) => `${count} işaret`,
        done: 'Yapıldı',
        // "Ağrı 2, Zorluk 3"
        detail: (pain: number, difficulty: number, separator: string) => `Ağrı ${pain}${separator}Zorluk ${difficulty}`,
        note: 'Not:',
        showOlder: (days: number) => `Daha eski günleri göster (${days} gün)`,
        listLabel: 'İşaretlenen günler',
      },
      sus: {
        title: 'Kullanılabilirlik anketi',
        none: 'Henüz cevaplanmadı.',
        answeredAt: (dateAt: string) => `${dateAt} cevaplandı`,
        question: (n: number) => `Soru ${n}`,
      },
      remove: {
        title: 'Hesabı sil',
        text: 'Hesabınızı silerseniz bilgileriniz, anketleriniz, planlarınız, işaretleriniz ve notlarınız hemen ve kalıcı olarak silinir. Giriş kayıtlarında adınızın yerine "silinmiş kullanıcı" yazar. Yedeklerden bir sonraki yedekleme döneminde silinir.',
        button: 'Hesabımı sil',
      },
      dialog: {
        title: 'Hesabınız kalıcı olarak silinsin mi?',
        text: 'Bu işlem geri alınamaz. Hesabınız, sağlık anketleriniz, planlarınız, işaretleriniz, notlarınız ve kullanılabilirlik anketi cevabınız silinir.',
        field: 'Şifreniz',
        help: 'Onaylamak için şifrenizi yazın.',
        cancel: 'Vazgeç',
        confirm: 'Hesabımı kalıcı olarak sil',
        deleting: 'Siliniyor…',
        emptyField: 'Şifrenizi yazın.',
        wrong: 'Şifre yanlış. Tekrar deneyin.',
      },
    },

    // Option names (the API sends keys)
    activityLevels: { low: 'Az hareketli', medium: 'Orta', high: 'Çok hareketli' },
    painRegions: { neck: 'Boyun', shoulder: 'Omuz', lower_back: 'Bel', knee: 'Diz' },
    yes: 'Evet',
    no: 'Hayır',
    // Separators of joined texts
    separators: { dot: ' · ', list: ', ', slash: ' / ', range: ' – ' },
  },
} as const;

// ERR_ messages owned by this area: none is new (docs/api/profile.md); the shared ones in errors.ts apply
export const profileErrors = {} satisfies Record<string, Message>;
