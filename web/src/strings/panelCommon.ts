// Generic panel texts shared by every panel page (tasarim-dili.md § 7.19, § 7.20, § 7.28; ekranlar.md § 14, § 16)
export const panelCommonStrings = {
  panelCommon: {
    filters: {
      clear: 'Filtreleri temizle',
    },
    pagination: {
      navLabel: 'Sayfalama',
      previous: 'Önceki',
      next: 'Sonraki',
      pageOf: (page: number, count: number) => `Sayfa ${page} / ${count}`,
      pageLabel: (page: number) => `Sayfa ${page}`,
    },
    // Unsaved-changes window (§ 7.28, XP-4d)
    unsaved: {
      title: 'Değişiklikler kaydedilmedi',
      text: 'Çıkarsanız bu sayfada yazdıklarınız silinir.',
      stay: 'Sayfada kal',
      leave: 'Kaydetmeden çık',
    },
  },
} as const;
