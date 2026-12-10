// Page addresses: every page the designs name (design/ekranlar.md), so no page package edits this file for an
// address. A page that is not built yet is not routed: it shows GE-2 "Not found" until its package fills its area's
// `pages/<area>/routes.tsx` (CLAUDE.md: one package owns the route entries of its pages).
// DECISION: ekranlar.md gives screens, not addresses; every address marked "(DECISION)" below is a Turkish slug
// chosen here in the style of the existing ones — chose readable slugs over bare ids because the design is
// silent and a slug is easiest to change later.
export const paths = {
  // TD-1 "Bugün"
  today: '/',
  // PL-5 "Planım"
  plan: '/plan',
  // PL-1 plan preparing, PL-4 preview and approval (DECISION)
  planCreate: '/plan/olustur',
  planPreview: '/plan/onizleme',
  // PL-6 suspended plan and reassessment (DECISION)
  planSuspended: '/plan/askida',
  planReassess: '/plan/yeniden-degerlendir',
  // PL-5e/f past plans (DECISION)
  planHistory: '/plan/gecmis',
  planHistoryDetail: '/plan/gecmis/:planId',
  // PR-1
  progress: '/ilerleme',
  // ST-1 "Profil"
  profile: '/profil',
  // ST-2 settings, ST-3 data and account deletion (DECISION)
  settings: '/profil/ayarlar',
  myData: '/profil/verilerim',
  // EX-1 pages open under this address (İP-13); "Bugün" stays selected on them. EX-1 is one exercise on one day:
  // `/egzersiz/:planExerciseId` (DECISION: the day comes from the plan row)
  exercise: '/egzersiz',
  exerciseDetail: '/egzersiz/:planExerciseId',
  signIn: '/giris',
  signUp: '/kayit',
  // SV-1 health survey (İP-10b)
  survey: '/anket',
  // AU-3 "Şifremi unuttum" (İP-31 / İP-33b)
  resetRequest: '/sifremi-unuttum',
  // AU-4 reset code step, AU-5 an expert's first sign-in step (DECISION)
  resetCode: '/sifre-sifirla',
  firstSignIn: '/yeni-sifre',
  // SU-1 usability survey (SUS) (DECISION)
  sus: '/kullanilabilirlik-anketi',
  // LA-1 landing page for signed-out visitors, AU-6 legal texts (DECISION)
  landing: '/tanitim',
  legal: '/yasal',
  panel: {
    root: '/panel',
    // XP-1 plans, XP-2 plan review (the plan of one user code)
    plans: '/panel/planlar',
    planReview: '/panel/planlar/:planId',
    // XP-3 exercises, XP-4 form, XP-7 detail (DECISION)
    exercises: '/panel/egzersizler',
    exerciseNew: '/panel/egzersizler/yeni',
    exerciseDetail: '/panel/egzersizler/:exerciseId',
    exerciseEdit: '/panel/egzersizler/:exerciseId/duzenle',
    // XP-5 clinical rules, XP-6 form, XP-8 detail (DECISION)
    clinicalRules: '/panel/klinik-kurallar',
    clinicalRuleNew: '/panel/klinik-kurallar/yeni',
    clinicalRuleDetail: '/panel/klinik-kurallar/:ruleId',
    clinicalRuleEdit: '/panel/klinik-kurallar/:ruleId/duzenle',
    // AD-1 overview
    overview: '/panel/genel-bakis',
    // AD-2 users, AD-3 expert account (DECISION: no detail page for users, AD-2 notes)
    users: '/panel/kullanicilar',
    expertNew: '/panel/kullanicilar/uzman/yeni',
    expertDetail: '/panel/kullanicilar/uzman/:expertId',
    // AD-4 login logs
    loginLogs: '/panel/giris-kayitlari',
    // AD-5 statistics
    statistics: '/panel/istatistik',
    // ST-2b panel settings (DECISION)
    settings: '/panel/ayarlar',
  },
} as const;

export type PanelRole = 'expert' | 'admin';

// The first page of each role after sign-in (KAPSAM § 9.3); also where "Panele dön" on GE-2 goes
export function panelHome(role: PanelRole): string {
  return role === 'admin' ? paths.panel.overview : paths.panel.plans;
}
