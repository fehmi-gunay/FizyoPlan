import { z } from 'zod';

// Contract of docs/api/admin.md (KAPSAM § 3, K-24, K-25, § 6, § 9.4 AD-1..AD-4, § 4.3 AU-5). Pure schemas: no
// imports from feature code. Requests are plain z.object: `role`, `status`, `userId` and the like are dropped, never
// read (K-2). This is the one panel area that shows names and emails (AD-2, AD-3), and only to an admin (KAPSAM § 8).

export const USER_ROLES = ['user', 'expert', 'admin'] as const;
export const LOG_EVENTS = [
  'sign_in',
  'sign_out',
  'password_reset_requested',
  'password_reset',
  'password_set',
  'expert_created',
  'expert_deactivated',
  'expert_reactivated',
] as const;
export const LOG_FAILURE_REASONS = [
  'wrong_password',
  'unknown_account',
  'account_closed',
  'rate_limited',
  'wrong_code',
  'code_expired',
] as const;

const isoTime = z.iso.datetime();
const calendarDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const count = z.number().int().min(0);
const person = z.strictObject({ displayName: z.string() });

/** Same rule as sign-up and reset (K-1): zod trims, lower-cases and checks the format. */
const email = z
  .string()
  .trim()
  .pipe(z.email().max(254))
  .transform((value) => value.toLowerCase());

/** K-1: at least 8 characters, a letter and a digit; over 72 bytes bcrypt would cut it, so it is `too_big`. */
const newSecret = z
  .string()
  .min(8)
  .refine((value) => /\p{L}/u.test(value))
  .refine((value) => /\d/.test(value))
  .superRefine((value, ctx) => {
    if (new TextEncoder().encode(value).length > 72) {
      ctx.addIssue({ code: 'too_big', origin: 'string', maximum: 72, inclusive: true, input: value });
    }
  });

// ---------- requests ----------

export const expertIdParams = z.object({ id: z.coerce.number().int().positive() });

/** AD-2 filters. */
export const usersQuery = z.object({
  q: z.string().trim().max(254).optional(),
  role: z.enum(['all', ...USER_ROLES]).default('all'),
  account: z.enum(['all', 'open', 'closed']).default('all'),
  sort: z.enum(['name', 'createdAt', 'lastSignInAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/** AD-3a: a new expert account. The temporary secret is made by the server and emailed, never sent or returned. */
export const createExpertBody = z.object({
  // Optional, at most 30 characters; an empty text means no title (KAPSAM § 6)
  title: z.string().trim().max(30).optional(),
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  email,
});

/** AD-4 filters. `from` and `to` are calendar days in Europe/Istanbul, both included. */
export const loginLogsQuery = z
  .object({
    // Name or email of a known account; the typed email of a failed sign-in is not stored (K-25)
    q: z.string().trim().max(254).optional(),
    from: calendarDay.optional(),
    to: calendarDay.optional(),
    event: z.enum(['all', ...LOG_EVENTS]).default('all'),
    result: z.enum(['all', 'success', 'failure']).default('all'),
    order: z.enum(['asc', 'desc']).default('desc'),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
  })
  .superRefine((value, ctx) => {
    // AD-4e "Bitiş tarihi başlangıçtan önce olamaz."
    if (value.from && value.to && value.to < value.from) ctx.addIssue({ code: 'custom', path: ['to'] });
  });

/** AU-5: the signed-in expert (or seed admin) sets their own login secret. The "repeat" box is checked in the page. */
export const setPasswordBody = z.object({ newPassword: newSecret });

// ---------- responses ----------

export const overviewResponse = z.strictObject({
  // Today in Europe/Istanbul, "Bugün, 7 Nisan 2027 Çarşamba"
  today: calendarDay,
  accounts: z.strictObject({ users: count, experts: count, admins: count }),
  plans: z.strictObject({ active: count, suspended: count, pendingApproval: count }),
  plansToday: z.strictObject({ count, lastCreatedAt: isoTime.nullable() }),
  exercises: z.strictObject({ approved: count, pending: count }),
});

export const userListItem = z.strictObject({
  id: z.number().int().positive(),
  title: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  role: z.enum(USER_ROLES),
  createdAt: isoTime,
  lastSignInAt: isoTime.nullable(),
  // false = "Pasif" (deactivated)
  active: z.boolean(),
  // Expert or seed admin who has not set their own login secret yet ("İlk giriş bekleniyor")
  firstSignInPending: z.boolean(),
});

export const usersResponse = z.strictObject({
  items: z.array(userListItem),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: count,
  // Every account, ignoring the filters: "48 hesap · 44 kullanıcı, 3 uzman, 1 yönetici", chips "Kullanıcı · 44"
  summary: z.strictObject({ total: count, users: count, experts: count, admins: count }),
});

export const expertResponse = z.strictObject({
  id: z.number().int().positive(),
  title: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  role: z.literal('expert'),
  active: z.boolean(),
  firstSignInPending: z.boolean(),
  createdAt: isoTime,
  // The admin who opened / closed the account; null when unknown (seeded account)
  createdBy: person.nullable(),
  lastSignInAt: isoTime.nullable(),
  deactivatedBy: person.nullable(),
  deactivatedAt: isoTime.nullable(),
});

export const loginLogItem = z.strictObject({
  id: z.number().int().positive(),
  at: isoTime,
  // `user`: a known account; `unknown_email`: failed sign-in with an email that has no account; `deleted_user`: K-22
  subject: z.enum(['user', 'unknown_email', 'deleted_user']),
  // Null unless `subject` is `user`; the title is part of displayName for experts
  user: z.strictObject({ displayName: z.string(), role: z.enum(USER_ROLES) }).nullable(),
  event: z.enum(LOG_EVENTS),
  result: z.enum(['success', 'failure']),
  failureReason: z.enum(LOG_FAILURE_REASONS).nullable(),
  // The admin who did an expert-account event (`expert_*`); null for the others
  actor: person.nullable(),
  ip: z.string().max(45),
});

export const loginLogsResponse = z.strictObject({
  items: z.array(loginLogItem),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: count,
  summary: z.strictObject({
    // The range that was used (the default when `from` / `to` were left out)
    from: calendarDay,
    to: calendarDay,
    // Failed rows in the range with the same `q` and `event`, ignoring `result`: chip "Başarısız · 23"
    failureCount: count,
  }),
});

export const setPasswordResponse = z.strictObject({ mustChangePassword: z.literal(false) });

export type UsersQuery = z.infer<typeof usersQuery>;
export type CreateExpertBody = z.infer<typeof createExpertBody>;
export type LoginLogsQuery = z.infer<typeof loginLogsQuery>;
export type SetPasswordBody = z.infer<typeof setPasswordBody>;
export type OverviewResponse = z.infer<typeof overviewResponse>;
export type UsersResponse = z.infer<typeof usersResponse>;
export type ExpertResponse = z.infer<typeof expertResponse>;
export type LoginLogsResponse = z.infer<typeof loginLogsResponse>;

/** The exact JSON of docs/api/admin.md (checked by tests/contracts/admin.test.ts). */
export const examples = {
  overview: {
    today: '2027-04-07',
    accounts: { users: 44, experts: 3, admins: 1 },
    plans: { active: 18, suspended: 1, pendingApproval: 2 },
    plansToday: { count: 1, lastCreatedAt: '2027-04-07T06:12:00.000Z' },
    exercises: { approved: 125, pending: 3 },
  },
  usersQuery: { role: 'expert', account: 'all', sort: 'createdAt', order: 'desc', page: 1, pageSize: 20 },
  users: {
    items: [
      {
        id: 52,
        title: 'Fzt.',
        firstName: 'Selin',
        lastName: 'Koç',
        email: 'selin.koc@ornek.com',
        role: 'expert',
        createdAt: '2027-04-07T06:52:00.000Z',
        lastSignInAt: null,
        active: true,
        firstSignInPending: true,
      },
      {
        id: 31,
        title: 'Fzt.',
        firstName: 'Deniz',
        lastName: 'Uçar',
        email: 'deniz.ucar@ornek.com',
        role: 'expert',
        createdAt: '2027-03-15T07:05:00.000Z',
        lastSignInAt: '2027-04-06T15:05:00.000Z',
        active: true,
        firstSignInPending: false,
      },
      {
        id: 24,
        title: 'Fzt.',
        firstName: 'Burak',
        lastName: 'Tekin',
        email: 'burak.tekin@ornek.com',
        role: 'expert',
        createdAt: '2027-03-01T11:00:00.000Z',
        lastSignInAt: '2027-03-31T13:20:00.000Z',
        active: false,
        firstSignInPending: false,
      },
    ],
    page: 1,
    pageSize: 20,
    total: 3,
    summary: { total: 48, users: 44, experts: 3, admins: 1 },
  },
  createExpertBody: { title: 'Fzt.', firstName: 'Selin', lastName: 'Koç', email: 'selin.koc@ornek.com' },
  expertPending: {
    id: 52,
    title: 'Fzt.',
    firstName: 'Selin',
    lastName: 'Koç',
    email: 'selin.koc@ornek.com',
    role: 'expert',
    active: true,
    firstSignInPending: true,
    createdAt: '2027-04-07T06:52:00.000Z',
    createdBy: { displayName: 'Kerem Aydın' },
    lastSignInAt: null,
    deactivatedBy: null,
    deactivatedAt: null,
  },
  expertClosed: {
    id: 24,
    title: 'Fzt.',
    firstName: 'Burak',
    lastName: 'Tekin',
    email: 'burak.tekin@ornek.com',
    role: 'expert',
    active: false,
    firstSignInPending: false,
    createdAt: '2027-03-01T11:00:00.000Z',
    createdBy: { displayName: 'Kerem Aydın' },
    lastSignInAt: '2027-03-31T13:20:00.000Z',
    deactivatedBy: { displayName: 'Kerem Aydın' },
    deactivatedAt: '2027-04-02T07:15:00.000Z',
  },
  loginLogsQuery: { from: '2027-04-01', to: '2027-04-07', event: 'all', result: 'all', order: 'desc', page: 1, pageSize: 20 },
  loginLogs: {
    items: [
      {
        id: 9412,
        at: '2027-04-07T06:52:00.000Z',
        subject: 'user',
        user: { displayName: 'Fzt. Selin Koç', role: 'expert' },
        event: 'expert_created',
        result: 'success',
        failureReason: null,
        actor: { displayName: 'Kerem Aydın' },
        ip: '85.105.12.40',
      },
      {
        id: 9411,
        at: '2027-04-07T06:28:00.000Z',
        subject: 'user',
        user: { displayName: 'Ayşe Yılmaz', role: 'user' },
        event: 'sign_in',
        result: 'success',
        failureReason: null,
        actor: null,
        ip: '78.180.44.21',
      },
      {
        id: 9408,
        at: '2027-04-07T06:14:00.000Z',
        subject: 'unknown_email',
        user: null,
        event: 'sign_in',
        result: 'failure',
        failureReason: 'unknown_account',
        actor: null,
        ip: '176.88.3.9',
      },
      {
        id: 9402,
        at: '2027-04-07T05:15:00.000Z',
        subject: 'user',
        user: { displayName: 'Hasan Öztürk', role: 'user' },
        event: 'sign_in',
        result: 'failure',
        failureReason: 'wrong_password',
        actor: null,
        ip: '31.142.90.18',
      },
    ],
    page: 1,
    pageSize: 20,
    total: 4,
    summary: { from: '2027-04-01', to: '2027-04-07', failureCount: 2 },
  },
  setPassword: { mustChangePassword: false },
  sameAsTemporary: { code: 'ERR_PASSWORD_SAME_AS_TEMPORARY' },
  changeRequired: { code: 'ERR_PASSWORD_CHANGE_REQUIRED' },
} satisfies Record<string, unknown>;
