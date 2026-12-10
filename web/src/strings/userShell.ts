// User shell (tasarim-dili.md § 7.1)
export const userShellStrings = {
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
} as const;
