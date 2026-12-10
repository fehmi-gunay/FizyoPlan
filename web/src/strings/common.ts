import type { Message } from './message.ts';

// Texts shared by every area: app name, loading, K-28 notice, notification region, GE-1/GE-2, form parts.
export const commonStrings = {
  appName: 'FizyoPlan',

  common: {
    loading: 'Yükleniyor',
    retry: 'Tekrar dene',
  },

  // K-28 notice on every user page (KAPSAM § 4.5, tasarim-dili.md § 7.2)
  diagnosisNotice: 'FizyoPlan tanı koymaz, muayenenin yerini almaz.',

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

  // Notification region (tasarim-dili.md § 7.16); DECISION: screen-reader name of the region
  notifications: 'Bildirimler',
} as const;
