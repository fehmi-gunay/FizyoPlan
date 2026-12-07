// Page addresses. Pages that do not exist yet are not routed: they show GE-2 "Not found" until their package
// adds the route (CLAUDE.md: one package owns the router entries of its pages).
export const paths = {
  today: '/',
  plan: '/plan',
  progress: '/ilerleme',
  profile: '/profil',
  signIn: '/giris',
  signUp: '/kayit',
  panel: {
    root: '/panel',
    plans: '/panel/planlar',
    exercises: '/panel/egzersizler',
    clinicalRules: '/panel/klinik-kurallar',
    overview: '/panel/genel-bakis',
    users: '/panel/kullanicilar',
    loginLogs: '/panel/giris-kayitlari',
    statistics: '/panel/istatistik',
  },
} as const;

export type PanelRole = 'expert' | 'admin';

// The first page of each role after sign-in (KAPSAM § 9.3); also where "Panele dön" on GE-2 goes
export function panelHome(role: PanelRole): string {
  return role === 'admin' ? paths.panel.overview : paths.panel.plans;
}
