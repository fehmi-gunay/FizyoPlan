import type { Message } from './message.ts';

// Texts of the "panel-rules" area (XP-5 list, XP-8 detail, XP-6 form; design/ekranlar.md § 22, § 23, § 24).
// Specialist content (rule descriptions, list labels) comes from the API as stored and is not written here.
export const panelRulesStrings = {
  panelRules: {
    types: {
      red_flag: 'Kırmızı bayrak',
      threshold: 'Eşik',
      intensity_limit: 'Yoğunluk sınırı',
    },
    sectionTitles: {
      red_flag: 'Kırmızı bayraklar',
      threshold: 'Eşik',
      intensity_limit: 'Yoğunluk sınırları',
    },
    regions: {
      lower_back: 'Bel',
      neck: 'Boyun',
      shoulder: 'Omuz',
      knee: 'Diz',
    },
    activityLevels: {
      low: 'Az hareketli',
      medium: 'Orta',
      high: 'Çok hareketli',
    },
    appliesToKinds: {
      chronic_condition: 'Kronik rahatsızlık',
      region: 'Ağrı bölgesi',
      activity_level: 'Aktivite düzeyi',
    },
    // The second drop-down's label follows the first choice (ekranlar.md § 24.1)
    appliesToValueLabels: {
      chronic_condition: 'Rahatsızlık',
      region: 'Bölge',
      activity_level: 'Aktivite düzeyi',
    },
    none: 'Sınır yok',
    // Date and "who saved when"; "bugün" for the current day (Europe/Istanbul)
    today: 'bugün',
    dateTime: (when: string, time: string) => `${when} ${time}`,
    personAt: (name: string, when: string) => `${name} · ${when}`,
    draftSuffix: '(taslak)',

    // XP-5
    list: {
      title: 'Klinik kurallar',
      newRule: 'Yeni kural',
      // "8 kural · 2'si onay bekliyor"; `pendingText` is the number with its Turkish suffix ("2'si")
      description: (total: number, pendingText: string) => `${total} kural · ${pendingText} onay bekliyor`,
      // DECISION: ekranlar.md gives only the "2'si" form; with no pending rule the sentence names it instead
      descriptionNonePending: (total: number) => `${total} kural · onay bekleyen yok`,
      search: 'Kural ara',
      approvalLabel: 'Onay durumu',
      chips: { all: 'Tümü', pending: 'Onay bekleyen', approved: 'Onaylı' },
      sectionHeading: (title: string, count: number) => `${title} (${count})`,
      tableCaption: (title: string) => `${title}, açıklamaya göre sıralı`,
      columns: {
        rule: 'Kural',
        status: 'Durum',
        version: 'Sürüm',
        inForce: 'Kullanılan sürüm',
        updated: 'Güncellendi',
      },
      cardMeta: (version: number, inForce: string) => `Sürüm ${version} · kullanılan ${inForce}`,
      announce: (count: number) => `${count} kural`,
      noMatch: {
        title: 'Bu filtrelere uyan kural yok.',
        text: 'Aramayı ya da filtreleri değiştirip tekrar deneyin.',
      } satisfies Message,
      lists: {
        title: 'Listeler',
        description:
          'Kullanıcının ankette seçtiği listeler. Panelden değiştirilmez; bir değişiklik için proje ekibine yazın.',
        chronicConditions: 'Kronik rahatsızlıklar',
        redFlags: 'Belirtiler (kırmızı bayrak)',
        optionCount: (count: number) => `${count} seçenek`,
        // The list badge: the whole list is approved or it awaits the specialist
        itemsLabel: (title: string) => `${title}, maddeler`,
      },
    },

    // XP-8
    detail: {
      back: 'Klinik kurallar',
      versionLine: (type: string, version: number) => `${type} · Sürüm ${version}`,
      approve: 'Onayla',
      approving: 'Onaylanıyor…',
      edit: 'Düzenle',
      approved: 'Kural onaylandı.',
      values: 'Değerler',
      approvalCard: 'Onay ve sürüm',
      pendingChanges: 'Onay bekleyen değişiklik',
      otherValuesSame: 'Diğer değerler aynı.',
      fields: {
        description: 'Açıklama',
        painThreshold: 'Ağrı eşiği',
        difficultyThreshold: 'Zorluk eşiği',
        symptom: 'Belirti',
        condition: 'Koşul',
        maxSets: 'En çok set',
        maxReps: 'En çok tekrar',
        maxDuration: 'En çok süre',
      },
      // "Koşul: Kronik rahatsızlık · Kemik erimesi (osteoporoz)"
      conditionValue: (kind: string, value: string) => `${kind} · ${value}`,
      seconds: (value: number) => `${value} sn`,
      sentences: {
        threshold:
          'Kullanıcı bir egzersizi işaretlerken ağrıyı ya da zorluğu bu değerde ya da üstünde bildirirse plan askıya alınır.',
        red_flag: 'Bu belirtiyi seçen kullanıcıya plan verilmez; bir uzmana başvurması söylenir.',
        intensity_limit:
          'Koşula uyan kullanıcının planında doz bu sınırları aşamaz; egzersizin kendi sınırı daha sıkıysa o geçerlidir.',
      },
      info: {
        status: 'Onay durumu',
        inForce: 'Geçerli sürüm',
        approvedBy: 'Onaylayan',
        approvedAt: 'Onay tarihi',
        version: 'Sürüm',
        savedBy: 'Düzenleyen',
      },
      inForceValue: (version: number, who: string) => `${version} · ${who}`,
      inForceDraftValue: (version: number) => `${version} (taslak)`,
      statusBoxes: {
        pendingVersion: {
          title: 'Bu sürüm uzman onayı bekliyor.',
          // "Onaylanana kadar 1. sürüm geçerli: ağrı 7, zorluk 9."
          text: (version: number, summary: string) => `Onaylanana kadar ${version}. sürüm geçerli: ${summary}.`,
        },
        neverApproved: {
          title: 'Bu kural henüz onaylanmadı.',
          // "Onaylı sürümü olmadığı için bu taslak şimdiden kullanılıyor: <effect>."
          text: (effect: string) => `Onaylı sürümü olmadığı için bu taslak şimdiden kullanılıyor: ${effect}.`,
        },
        adminNote: 'Onaylamayı yalnız uzman yapabilir.',
      },
      // The "in force" summaries and the draft effect sentences are built from the values
      summary: {
        threshold: (pain: number, difficulty: number) => `ağrı ${pain}, zorluk ${difficulty}`,
        // DECISION: the design gives one example ("kemik erimesi seçen kullanıcıların planında set sayısı en çok 2");
        // the web builds the same sentence for every condition kind from the stored values
        effectThreshold: (pain: number, difficulty: number) =>
          `ağrı ${pain} ya da zorluk ${difficulty} ve üstü bildirilirse plan askıya alınır`,
        effectRedFlag: (label: string) => `"${label}" seçen kullanıcıya plan verilmez`,
        effectIntensity: (who: string, limits: string) => `${who} planında ${limits}`,
        whoChronic: (label: string) => `"${label}" seçen kullanıcıların`,
        whoRegion: (region: string) => `${region} bölgesinde ağrısı olan kullanıcıların`,
        whoActivity: (level: string) => `"${level}" aktivite düzeyindeki kullanıcıların`,
        limitSets: (value: number) => `set sayısı en çok ${value}`,
        limitReps: (value: number) => `tekrar sayısı en çok ${value}`,
        limitDuration: (value: number) => `süre en çok ${value} sn`,
        noLimits: 'sınır yok',
      },
      // The approve button was pressed on a version that is no longer the newest
      approveConflict: {
        title: 'Bu kural siz bakarken değişti.',
        text: 'Yeni sürüm aşağıda. İncelemeden sonra tekrar onaylayabilirsiniz.',
      } satisfies Message,
      approveInvalidState: {
        title: 'Bu sürüm zaten onaylı.',
        text: 'Güncel durum aşağıda.',
      } satisfies Message,
      notFound: {
        title: 'Bu sayfayı bulamadık.',
        text: 'Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.',
        action: 'Klinik kurallara dön',
      },
      loadingLabel: 'Kural yükleniyor',
    },

    // XP-6
    form: {
      editTitle: 'Kuralı düzenle',
      newTitle: 'Yeni kural',
      newBack: 'Klinik kurallar',
      save: 'Kaydet',
      saving: 'Kaydediliyor…',
      saveAnyway: 'Yine de kaydet',
      cancel: 'Vazgeç',
      saved: 'Kaydedildi. Yeni sürüm uzman onayı bekliyor.',
      created: 'Kural eklendi. Uzman onayı bekliyor.',
      sections: {
        rule: 'Kural',
        threshold: 'Eşik değerleri',
        symptom: 'Belirti',
        condition: 'Koşul',
        limits: 'Sınırlar',
      },
      type: {
        label: 'Kuralın türü',
        // "Tür: Eşik" read-only row (edit)
        readOnlyLabel: 'Tür',
        readOnlyHelp: 'Tür kayıttan sonra değişmez.',
        pickToOpen: 'Türü seçince kuralın alanları açılır.',
        options: {
          red_flag: { title: 'Kırmızı bayrak', text: 'Bu belirtiyi seçen kullanıcıya plan verilmez.' },
          threshold: { title: 'Eşik', text: 'Ağrı ya da zorluk bu değere ulaşınca plan durur.' },
          intensity_limit: {
            title: 'Yoğunluk sınırı',
            text: 'Bir rahatsızlıkta, bölgede ya da aktivite düzeyinde daha sıkı doz sınırı.',
          },
        },
        disabledReasons: {
          threshold: 'Eşik kuralı zaten var; değiştirmek için onu düzenleyin.',
          red_flag: 'Listedeki her belirtinin kuralı var. Yeni belirti önce belirti listesine eklenmeli.',
        },
      },
      description: {
        label: 'Açıklama',
        help: 'Listede ve sayfa başlığında görünür; kısa yazın.',
        counter: (length: number) => `${length} / 500`,
      },
      thresholdHelp: 'Kullanıcı bu değeri ya da üstünü bildirirse plan askıya alınır.',
      painThreshold: 'Ağrı eşiği',
      difficultyThreshold: 'Zorluk eşiği',
      symptom: 'Belirti',
      symptomHelp: 'Belirti kayıttan sonra değişmez.',
      appliesTo: 'Neye uygulanır?',
      choose: 'Seçin',
      limitsHelp: 'En az birini yazın; boş bıraktığınız sınırda egzersizin kendi sınırı geçerli kalır.',
      maxSets: 'En çok set',
      maxReps: 'En çok tekrar',
      maxDuration: 'En çok süre',
      secondsUnit: 'sn',
      statusBoxes: {
        // `info` tone: "Kaydedince 3. sürüm oluşur ve uzman onayı bekler."
        edit: {
          title: (nextVersion: number) => `Kaydedince ${nextVersion}. sürüm oluşur ve uzman onayı bekler.`,
          approvedText: (version: number, summary: string) =>
            `Onaylanana kadar ${version}. sürüm geçerli kalır (${summary}).`,
          draftText: 'Onaylı sürümü olmadığı için kaydettiğiniz hâli hemen kullanılır.',
        },
        create: {
          title: 'Kaydedince kural uzman onayı bekler.',
          text: 'Onaylı sürümü olmadığı için kaydettiğiniz anda taslak olarak planlarda kullanılır.',
        },
      },
      conflict: {
        title: 'Bu kural siz düzenlerken değişti.',
        // `when` already has its suffix ("bugün 09:41'de", "10:30'da")
        // "Kerem Aydın bugün 09:41'de 3. sürümü kaydetti. Yazdıklarınız duruyor. ..."
        text: (who: string, when: string, version: number, nextVersion: number) =>
          `${who} ${when} ${version}. sürümü kaydetti. Yazdıklarınız duruyor. "Yine de kaydet"e basarsanız sizin hâliniz ${nextVersion}. sürüm olur ve onun değişikliklerinin yerine geçer; o da uzman onayı bekler.`,
        openVersion: (version: number) => `${version}. sürümü yeni sekmede aç`,
        // The saver is unknown (the answer's `savedBy` is null); same wording as the exercise form
        someone: 'Başka bir kullanıcı',
      },
      // Field messages (ekranlar.md § 24.1)
      errors: {
        type: 'Kuralın türünü seçin.',
        descriptionRequired: 'Kuralı kısaca açıklayın.',
        descriptionTooLong: 'Açıklama en çok 500 karakter olabilir.',
        thresholdRequired: 'Eşiği yazın.',
        thresholdRange: '0 ile 10 arasında bir tam sayı yazın.',
        symptom: 'Bir belirti seçin.',
        appliesTo: 'Kuralın neye uygulanacağını seçin.',
        limitsNone: 'En az bir sınır yazın.',
        limitInvalid: "0'dan büyük bir tam sayı yazın.",
        // DECISION: see ruleFormSchema.ts (the API's upper caps)
        limitTooBig: (max: number) => `En çok ${max} yazabilirsiniz.`,
      },
      // Names of fields in the error summary links
      summaryLabels: {
        type: 'Tür',
        description: 'Açıklama',
        painThreshold: 'Ağrı eşiği',
        difficultyThreshold: 'Zorluk eşiği',
        symptom: 'Belirti',
        appliesTo: 'Koşul',
        limits: 'Sınırlar',
      },
    },
  },
} as const;

// ERR_ messages owned by this area: none. İP-16a adds no code (docs/api/panel-rules.md); ERR_VERSION_CONFLICT belongs
// to the exercise area and both pages show their own conflict box.
export const panelRulesErrors = {} satisfies Record<string, Message>;
