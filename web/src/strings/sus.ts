import type { Message } from './message.ts';

// Texts of the "sus" area: SU-1 "Kullanılabilirlik anketi" and its offer card on TD-1 (ekranlar.md § 31, § 4 TD-1n).
// The ten items are the SUS-TR wording word for word (Demirkol and Şeneler 2018, Table A2, KAPSAM § 7): "bir çok" in
// item 10 is written as the source has it. Never change an item text to "fix" it.
export const susStrings = {
  sus: {
    title: 'Kullanılabilirlik anketi',
    description: "FizyoPlan'ı kullanma deneyiminizi 10 soruyla değerlendirin. Yaklaşık 2 dakika sürer.",
    intro:
      'Her cümleye ne kadar katıldığınızı 1\'den 5\'e kadar seçin. Bu ankette "sistem" FizyoPlan demektir. Cevaplarınızı yönetici adınız olmadan, toplu olarak görür. Gönderdikten sonra değiştirilemez.',
    items: [
      'Bu sistemi sıklıkla kullanmak isteyeceğimi düşünüyorum.',
      'Bu sistemi gereksiz bir şekilde karmaşık buldum.',
      'Bu sistemin kullanımının kolay olduğunu düşündüm.',
      'Bu sistemi kullanabilmek için daha teknik bir kişinin desteğine ihtiyaç duyacağımı düşünüyorum.',
      'Bu sistemdeki çeşitli fonksiyonları iyi entegre edilmiş buldum.',
      'Bu sistemde çok fazla tutarsızlık olduğunu düşündüm.',
      'Birçok insanın bu sistemi kullanmayı çok çabuk öğreneceğini sanıyorum.',
      'Bu sistemin kullanımını çok elverişsiz buldum.',
      'Bu sistemi kullanırken kendimden çok emin hissettim.',
      'Bu sistemde bir şeyler yapabilmek için öncelikle bir çok şey öğrenmem gerekti.',
    ],
    // Item card: "4. Bu sistemi …"
    itemText: (n: number, text: string) => `${n}. ${text}`,
    scale: {
      min: '1 Hiç katılmıyorum',
      max: '5 Tamamen katılıyorum',
      // Spoken name of the end buttons; the ones between read only their number
      optionLabel: (n: number) => (n === 1 ? '1, Hiç katılmıyorum' : n === 5 ? '5, Tamamen katılıyorum' : String(n)),
      missing: 'Bir seçenek seçin.',
    },
    summaryTitle: (count: number) => `${count} soruyu cevaplayın:`,
    summaryLink: (n: number) => `Soru ${n}`,
    listLabel: 'Anket maddeleri',
    actions: {
      later: 'Sonra',
      send: 'Gönder',
      sending: 'Gönderiliyor…',
      backToToday: "Bugün'e dön",
    },
    toasts: {
      thanks: 'Teşekkürler, cevaplarınız kaydedildi.',
      later: 'Yarın yeniden soracağız.',
    },
    // SU-1 opened by hand before the offer
    notOpened: {
      title: 'Bu anket henüz açılmadı.',
      text: 'Planınızın 7. gününden sonra ya da planınız bitince cevaplayabilirsiniz.',
    },
    // SU-1d; `dateAt` carries the suffix ("7 Nisan 2027'de")
    answered: {
      title: (dateAt: string) => `Bu anketi ${dateAt} cevapladınız.`,
      titleNoDate: 'Bu anketi cevapladınız.',
      text: 'Teşekkür ederiz. Anket bir kez cevaplanabilir.',
    },
    // The card on TD-1 (TD-1n)
    offer: {
      title: 'Kullanılabilirlik anketi',
      text: "FizyoPlan'ı geliştirmemize yardım edin: 10 kısa soru, yaklaşık 2 dakika.",
      start: 'Ankete başla',
      later: 'Sonra',
    },
  },
} as const;

// ERR_ messages owned by this area: none (docs/api/sus.md "No ERR_ code is new in this area"). A failed send or "Sonra"
// shows the common message of its code.
export const susErrors = {} satisfies Record<string, Message>;
