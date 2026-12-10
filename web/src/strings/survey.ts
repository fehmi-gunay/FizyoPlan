import type { Message } from './message.ts';

// SV-1 "Sağlık anketi" (ekranlar.md § 5)
export const surveyStrings = {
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
} as const;

// ERR_ messages owned by this area
export const surveyErrors = {} satisfies Record<string, Message>;
