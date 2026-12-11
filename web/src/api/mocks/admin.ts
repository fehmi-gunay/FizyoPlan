import type {
  AccountListItem,
  AccountRole,
  AdminOverview,
  ExpertAccount,
  LoginLogItem,
  FailureReason,
  LogEvent,
} from '../admin.ts';
import { todayInIstanbul } from '../../pages/admin/format.ts';
import { registerMocks, type MockRequest, type MockResponse } from './registry.ts';

// Mocks of the "admin" area (AD-1 to AD-4, AU-5). Dev tool only (`VITE_API_MOCK=1 npm run dev`), data lives in memory
// and starts again on a page reload.
//
// States: `?mockAdmin=<state>` on any address (kept in localStorage `fizyoplan.mockAdmin`; `?mockAdmin=normal` or
// `none` clears it). Pair it with `?mockRole=admin` (or `expert` for AU-5).
//   normal       the full data of the designs (48 accounts, about 300 sign-in log entries)
//   empty        first setup (AD-1b): zero counts, only the admin account, no log entries
//   error        every admin read fails like a lost connection (AD-1d, AD-2e, AD-3 error, AD-4g)
//   slow         every answer takes 4 seconds (loading skeletons AD-1c, AD-2d, AD-3g, AD-4f)
//   mailfail     creating an expert keeps the account but answers ERR_EMAIL_NOT_SENT (AD-3 warning box); resending
//                a temporary password answers ERR_EMAIL_NOT_SENT too (AD-3i)
//   ownpassword  resending a temporary password finds that the expert set their own password meanwhile:
//                ERR_INVALID_STATE, the account then reads as an open one with its own password (AD-3 info box)
//   firstsignin  the signed-in expert (or admin) must set their own credential first: any other route answers
//                ERR_PASSWORD_CHANGE_REQUIRED and the pages open AU-5. A new value that starts with "gecici" answers
//                ERR_PASSWORD_SAME_AS_TEMPORARY (AU-5b). A valid one ends the state; `?mockAdmin=firstsignin` again
//                starts it over.
// A date range with its end before its start answers `fields.to: invalid` (AD-4e). An unknown expert id
// (/panel/kullanicilar/uzman/999) answers ERR_NOT_FOUND (GE-2a). Search "ozan" for the empty result (AD-2c, AD-4d).

const STATE_KEY = 'fizyoplan.mockAdmin';
const FIRST_SIGNIN_DONE_KEY = 'fizyoplan.mockAdminFirstSignInDone';
// Same key as mocks/auth.ts (not imported: importing it would register its handlers before these)
const ROLE_KEY = 'fizyoplan.mockRole';

type State = 'normal' | 'empty' | 'error' | 'slow' | 'mailfail' | 'firstsignin' | 'ownpassword';
const STATES: readonly string[] = ['normal', 'empty', 'error', 'slow', 'mailfail', 'firstsignin', 'ownpassword'];

function currentState(): State {
  const fromQuery = new URLSearchParams(window.location.search).get('mockAdmin');
  if (fromQuery !== null) {
    if (STATES.includes(fromQuery)) {
      window.localStorage.setItem(STATE_KEY, fromQuery);
      // A new start of the first sign-in
      if (fromQuery === 'firstsignin') window.localStorage.removeItem(FIRST_SIGNIN_DONE_KEY);
    } else {
      window.localStorage.removeItem(STATE_KEY);
    }
  }
  const stored = window.localStorage.getItem(STATE_KEY);
  return stored !== null && STATES.includes(stored) ? (stored as State) : 'normal';
}

function firstSignInOpen(): boolean {
  return currentState() === 'firstsignin' && window.localStorage.getItem(FIRST_SIGNIN_DONE_KEY) !== '1';
}

const ADMIN_NAME = 'Kerem Aydın';
const NOW = Date.now();
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const iso = (offsetMs: number) => new Date(NOW - offsetMs).toISOString();

// ---- accounts ------------------------------------------------------------------------------------------------

interface MockAccount extends AccountListItem {
  createdBy: string | null;
  deactivatedBy: string | null;
  deactivatedAt: string | null;
}

function asciiEmail(firstName: string, lastName: string): string {
  return `${firstName}.${lastName}@ornek.com`
    .toLocaleLowerCase('tr-TR')
    .replaceAll('ı', 'i')
    .replaceAll('ö', 'o')
    .replaceAll('ü', 'u')
    .replaceAll('ş', 's')
    .replaceAll('ç', 'c')
    .replaceAll('ğ', 'g');
}

function user(id: number, firstName: string, lastName: string, ageDays: number, lastDays: number | null): MockAccount {
  return {
    id,
    title: null,
    firstName,
    lastName,
    email: asciiEmail(firstName, lastName),
    role: 'user',
    createdAt: iso(ageDays * DAY),
    lastSignInAt: lastDays === null ? null : iso(lastDays * DAY + 3 * HOUR),
    active: true,
    firstSignInPending: false,
    createdBy: null,
    deactivatedBy: null,
    deactivatedAt: null,
  };
}

const USER_NAMES: ReadonlyArray<[string, string]> = [
  ['Mehmet', 'Arslan'], ['Zeynep', 'Çelik'], ['Hasan', 'Öztürk'], ['Esra', 'Şahin'], ['Murat', 'Kaya'],
  ['Fatma', 'Demir'], ['Ali', 'Yıldız'], ['Gül', 'Aksoy'], ['Emre', 'Polat'], ['Merve', 'Aydemir'],
  ['Hakan', 'Erdoğan'], ['Seda', 'Kurt'], ['Burcu', 'Özkan'], ['Okan', 'Yalçın'], ['Derya', 'Güneş'],
  ['Cem', 'Aslan'], ['Ayşe', 'Yılmaz'], ['Nur', 'Ateş'], ['Kemal', 'Doğan'], ['Pınar', 'Avcı'],
  ['Tuğba', 'Korkmaz'], ['Serkan', 'Bozkurt'], ['Büşra', 'Tunç'], ['Volkan', 'Işık'], ['Elif', 'Çakır'],
  ['Onur', 'Karaca'], ['Selma', 'Erdem'], ['Yusuf', 'Aktaş'], ['Dilek', 'Sönmez'], ['Barış', 'Akın'],
  ['Hülya', 'Tekin'], ['Mert', 'Uysal'], ['Sibel', 'Çetin'], ['Tolga', 'Bulut'], ['Aylin', 'Yavuz'],
  ['Kaan', 'Özdemir'], ['Gizem', 'Koç'], ['Umut', 'Sezer'], ['Leyla', 'Başaran'], ['Ferhat', 'Acar'],
  ['Neslihan', 'Duman'], ['İbrahim', 'Eren'], ['Rabia', 'Taş'], ['Songül', 'Bilgin'],
];

function seedAccounts(): MockAccount[] {
  const admin: MockAccount = {
    id: 1,
    title: null,
    firstName: 'Kerem',
    lastName: 'Aydın',
    email: 'kerem.aydin@ornek.com',
    role: 'admin',
    createdAt: iso(78 * DAY),
    lastSignInAt: iso(2 * HOUR),
    active: true,
    firstSignInPending: false,
    createdBy: null,
    deactivatedBy: null,
    deactivatedAt: null,
  };
  if (currentState() === 'empty') return [admin];
  const users = USER_NAMES.map(([first, last], index) =>
    user(100 + index, first, last, index + 1 + Math.floor(index / 3), index % 7 === 6 ? null : index % 5),
  );
  const expert = (
    id: number,
    title: string,
    firstName: string,
    lastName: string,
    ageDays: number,
    lastDays: number,
  ): MockAccount => ({
    id,
    title,
    firstName,
    lastName,
    email: asciiEmail(firstName, lastName),
    role: 'expert',
    createdAt: iso(ageDays * DAY),
    lastSignInAt: iso(lastDays * DAY),
    active: true,
    firstSignInPending: false,
    createdBy: ADMIN_NAME,
    deactivatedBy: null,
    deactivatedAt: null,
  });
  const burak = expert(24, 'Fzt.', 'Burak', 'Tekin', 40, 8);
  burak.active = false;
  burak.deactivatedBy = ADMIN_NAME;
  burak.deactivatedAt = iso(6 * DAY);
  return [
    ...users,
    expert(31, 'Fzt.', 'Deniz', 'Uçar', 26, 1),
    burak,
    expert(18, 'Dr. Fzt.', 'Elif', 'Kara', 67, 0),
    admin,
  ];
}

let accounts: MockAccount[] | null = null;
let accountsState: State | null = null;
let logs: LoginLogItem[] | null = null;
let nextLogId = 9500;

function store(): MockAccount[] {
  const state = currentState();
  // A different state starts its own data
  if (accounts === null || accountsState !== state) {
    accounts = seedAccounts();
    accountsState = state;
    logs = null;
  }
  return accounts;
}

function displayName(a: { title: string | null; firstName: string; lastName: string }): string {
  return [a.title, a.firstName, a.lastName].filter((part) => part && part !== '').join(' ');
}

function listItem(a: MockAccount): AccountListItem {
  return {
    id: a.id,
    title: a.title,
    firstName: a.firstName,
    lastName: a.lastName,
    email: a.email,
    role: a.role,
    createdAt: a.createdAt,
    lastSignInAt: a.lastSignInAt,
    active: a.active,
    firstSignInPending: a.firstSignInPending,
  };
}

function expertView(a: MockAccount): ExpertAccount {
  return {
    id: a.id,
    title: a.title,
    firstName: a.firstName,
    lastName: a.lastName,
    email: a.email,
    role: 'expert',
    active: a.active,
    firstSignInPending: a.firstSignInPending,
    createdAt: a.createdAt,
    createdBy: a.createdBy ? { displayName: a.createdBy } : null,
    lastSignInAt: a.lastSignInAt,
    deactivatedBy: a.deactivatedBy ? { displayName: a.deactivatedBy } : null,
    deactivatedAt: a.deactivatedAt,
  };
}

// ---- sign-in log ---------------------------------------------------------------------------------------------

function seedLogs(): LoginLogItem[] {
  if (currentState() === 'empty') return [];
  const list: LoginLogItem[] = [];
  let id = 9000;
  const all = store();
  const byId = (accountId: number) => all.find((a) => a.id === accountId) ?? null;
  const add = (
    ageMs: number,
    who: MockAccount | null,
    event: LogEvent,
    result: 'success' | 'failure',
    failureReason: FailureReason | null,
    ip: string,
    actor: string | null = null,
    subject: LoginLogItem['subject'] = who ? 'user' : 'unknown_email',
  ) => {
    id += 1;
    list.push({
      id,
      at: iso(ageMs),
      subject,
      user: who ? { displayName: displayName(who), role: who.role } : null,
      event,
      result,
      failureReason,
      actor: actor ? { displayName: actor } : null,
      ip,
    });
  };
  const deniz = byId(31);
  // The newest entries follow the designed first page (ekranlar.md § 37.1)
  add(3 * MINUTE, byId(1), 'sign_in', 'success', null, '85.105.12.40');
  add(7 * MINUTE, null, 'sign_in', 'failure', 'unknown_account', '176.88.3.9');
  add(40 * MINUTE, byId(102), 'password_reset', 'success', null, '31.142.90.18');
  add(44 * MINUTE, byId(102), 'password_reset_requested', 'success', null, '31.142.90.18');
  add(66 * MINUTE, byId(102), 'sign_in', 'failure', 'wrong_password', '31.142.90.18');
  if (deniz) {
    add(DAY, deniz, 'sign_in', 'success', null, '193.140.28.9');
    add(DAY + 2 * MINUTE, deniz, 'sign_in', 'failure', 'wrong_password', '193.140.28.9');
    add(12 * DAY, deniz, 'password_set', 'success', null, '193.140.28.9');
    add(12 * DAY + 2 * MINUTE, deniz, 'sign_in', 'success', null, '193.140.28.9');
    add(12 * DAY + 75 * MINUTE, deniz, 'expert_created', 'success', null, '85.105.12.40', ADMIN_NAME);
    add(11 * DAY, deniz, 'expert_password_resent', 'success', null, '85.105.12.40', ADMIN_NAME);
  }
  add(5 * HOUR, null, 'sign_in', 'failure', 'rate_limited', '176.88.3.9');
  add(6 * DAY, byId(24), 'sign_in', 'failure', 'account_closed', '95.70.130.2');
  add(6 * DAY + HOUR, byId(24), 'expert_deactivated', 'success', null, '85.105.12.40', ADMIN_NAME);
  add(9 * DAY, null, 'password_reset', 'failure', 'code_expired', '78.165.9.33', null, 'deleted_user');
  add(9 * DAY + HOUR, byId(105), 'password_reset', 'failure', 'wrong_code', '78.165.9.33');
  // Older entries over the last year
  for (let n = 0; n < 280; n += 1) {
    const person = all[(n * 7 + 3) % all.length];
    if (!person) continue;
    const age = 2 * DAY + n * 1.2 * DAY + ((n * 37) % 23) * HOUR;
    if (age > 364 * DAY) break;
    const kind = n % 6;
    const ip = `${78 + (n % 90)}.${(n * 13) % 250}.${(n * 7) % 250}.${(n % 200) + 1}`;
    if (kind === 5) add(age, person, 'sign_in', 'failure', 'wrong_password', ip);
    else if (kind === 4) add(age, person, 'sign_out', 'success', null, ip);
    else add(age, person, 'sign_in', 'success', null, ip);
  }
  list.sort((a, b) => (a.at < b.at ? 1 : -1));
  return list;
}

function logStore(): LoginLogItem[] {
  store();
  if (logs === null) logs = seedLogs();
  return logs;
}

function writeLog(who: MockAccount, event: LogEvent) {
  nextLogId += 1;
  logStore().unshift({
    id: nextLogId,
    at: new Date().toISOString(),
    subject: 'user',
    user: { displayName: displayName(who), role: who.role },
    event,
    result: 'success',
    failureReason: null,
    actor: { displayName: ADMIN_NAME },
    ip: '85.105.12.40',
  });
}

// ---- helpers -------------------------------------------------------------------------------------------------

function fail(code: string, status: number, fields?: Record<string, string>): MockResponse {
  return { status, body: { code, ...(fields ? { fields } : {}) } };
}

// The answer of a read in the chosen state; null = go on
function gate(): MockResponse | null {
  if (firstSignInOpen()) return fail('ERR_PASSWORD_CHANGE_REQUIRED', 403);
  // A body that is not the error contract is a lost connection (api/client.ts)
  if (currentState() === 'error') return { status: 400 };
  return null;
}

function numberParam(request: MockRequest, name: string, fallback: number, min: number, max: number): number {
  const value = Number(request.query.get(name));
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

function pageOf<T>(items: T[], request: MockRequest): { items: T[]; page: number; pageSize: number; total: number } {
  const pageSize = numberParam(request, 'pageSize', 20, 1, 50);
  const page = numberParam(request, 'page', 1, 1, 100_000);
  return { items: items.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: items.length };
}

function matches(text: string, q: string): boolean {
  return text.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR'));
}

const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });

function slow(handler: (request: MockRequest) => MockResponse) {
  return (request: MockRequest): MockResponse | Promise<MockResponse> => {
    if (currentState() !== 'slow') return handler(request);
    return new Promise((resolve) => {
      setTimeout(() => resolve(handler(request)), 4000);
    });
  };
}

function overview(): AdminOverview {
  const all = store();
  const count = (role: AccountRole) => all.filter((a) => a.role === role).length;
  if (currentState() === 'empty') {
    return {
      today: todayInIstanbul(),
      accounts: { users: 0, experts: 0, admins: 1 },
      plans: { active: 0, suspended: 0, pendingApproval: 0 },
      plansToday: { count: 0, lastCreatedAt: null },
      exercises: { approved: 0, pending: 0 },
    };
  }
  return {
    today: todayInIstanbul(),
    accounts: { users: count('user'), experts: count('expert'), admins: count('admin') },
    plans: { active: 18, suspended: 1, pendingApproval: 2 },
    plansToday: { count: 1, lastCreatedAt: iso(3 * HOUR) },
    exercises: { approved: 125, pending: 3 },
  };
}

registerMocks([
  // ---- AU-5 and the session answer of the first sign-in -------------------------------------------------------
  {
    // Shadows mocks/auth.ts (registered after this file) to add `mustChangePassword` and the expert's title
    method: 'GET',
    path: '/auth/me',
    respond: () => {
      const stored = window.localStorage.getItem(ROLE_KEY);
      const fromQuery = new URLSearchParams(window.location.search).get('mockRole');
      const role = fromQuery ?? stored ?? 'user';
      if (fromQuery !== null) window.localStorage.setItem(ROLE_KEY, fromQuery);
      if (role === 'none') return { status: 401, body: { code: 'ERR_UNAUTHENTICATED' } };
      const names = {
        user: { firstName: 'Ayşe', lastName: 'Yılmaz' },
        expert: { firstName: 'Deniz', lastName: 'Uçar' },
        admin: { firstName: 'Burak', lastName: 'Tekin' },
      } as const;
      const known = role === 'expert' || role === 'admin' ? role : 'user';
      const body: Record<string, unknown> = {
        id: 1,
        ...names[known],
        email: `${known}@ornek.com`,
        role: known,
        ...(known === 'expert' ? { title: 'Fzt.' } : {}),
      };
      if (known !== 'user' && firstSignInOpen()) body.mustChangePassword = true;
      return { status: 200, body: { user: body } };
    },
  },
  {
    method: 'POST',
    path: '/auth/password',
    respond: (request) => {
      if (!firstSignInOpen()) return fail('ERR_INVALID_STATE', 409);
      const candidate = (request.body as Record<string, unknown> | undefined)?.newPassword;
      if (typeof candidate !== 'string' || candidate === '') return fail('ERR_INVALID_INPUT', 400, { newPassword: 'required' });
      if (new TextEncoder().encode(candidate).length > 72) return fail('ERR_INVALID_INPUT', 400, { newPassword: 'too_big' });
      if (candidate.length < 8 || !/\p{L}/u.test(candidate) || !/\d/.test(candidate)) {
        return fail('ERR_INVALID_INPUT', 400, { newPassword: 'invalid' });
      }
      if (candidate.toLocaleLowerCase('tr-TR').startsWith('gecici')) return fail('ERR_PASSWORD_SAME_AS_TEMPORARY', 400);
      window.localStorage.setItem(FIRST_SIGNIN_DONE_KEY, '1');
      return { status: 200, body: { mustChangePassword: false } };
    },
  },

  // ---- AD-1 -----------------------------------------------------------------------------------------------------
  {
    method: 'GET',
    path: '/admin/overview',
    respond: slow(() => gate() ?? { status: 200, body: overview() }),
  },

  // ---- AD-2 -----------------------------------------------------------------------------------------------------
  {
    method: 'GET',
    path: '/admin/users',
    respond: slow((request) => {
      const blocked = gate();
      if (blocked) return blocked;
      const all = store();
      const q = (request.query.get('q') ?? '').trim();
      const role = request.query.get('role') ?? 'all';
      const account = request.query.get('account') ?? 'all';
      const sort = request.query.get('sort') ?? 'createdAt';
      const order = request.query.get('order') === 'asc' ? 1 : -1;
      const filtered = all.filter(
        (a) =>
          (q === '' || matches(`${a.firstName} ${a.lastName} ${a.email}`, q)) &&
          (role === 'all' || a.role === role) &&
          (account === 'all' || (account === 'open' ? a.active : !a.active)),
      );
      filtered.sort((a, b) => {
        if (sort === 'name') return order * `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'tr');
        if (sort === 'lastSignInAt') return order * (a.lastSignInAt ?? '').localeCompare(b.lastSignInAt ?? '');
        return order * a.createdAt.localeCompare(b.createdAt);
      });
      const count = (r: AccountRole) => all.filter((a) => a.role === r).length;
      return {
        status: 200,
        body: {
          ...pageOf(filtered.map(listItem), request),
          summary: { total: all.length, users: count('user'), experts: count('expert'), admins: count('admin') },
        },
      };
    }),
  },

  // ---- AD-3 -----------------------------------------------------------------------------------------------------
  {
    method: 'POST',
    path: '/admin/experts',
    respond: slow((request) => {
      const blocked = gate();
      if (blocked) return blocked;
      const all = store();
      const body = (request.body ?? {}) as Record<string, unknown>;
      const text = (name: string) => (typeof body[name] === 'string' ? (body[name] as string).trim() : '');
      const fields: Record<string, string> = {};
      if (text('title').length > 30) fields.title = 'too_big';
      if (text('firstName') === '') fields.firstName = 'required';
      if (text('firstName').length > 50) fields.firstName = 'too_big';
      if (text('lastName') === '') fields.lastName = 'required';
      if (text('lastName').length > 50) fields.lastName = 'too_big';
      if (text('email') === '') fields.email = 'required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text('email'))) fields.email = 'invalid';
      if (Object.keys(fields).length > 0) return fail('ERR_INVALID_INPUT', 400, fields);
      const email = text('email').toLocaleLowerCase('tr-TR');
      if (all.some((a) => a.email === email)) return fail('ERR_EMAIL_EXISTS', 409);
      const created: MockAccount = {
        id: Math.max(...all.map((a) => a.id)) + 1,
        title: text('title') === '' ? null : text('title'),
        firstName: text('firstName'),
        lastName: text('lastName'),
        email,
        role: 'expert',
        createdAt: new Date().toISOString(),
        lastSignInAt: null,
        active: true,
        firstSignInPending: true,
        createdBy: ADMIN_NAME,
        deactivatedBy: null,
        deactivatedAt: null,
      };
      all.unshift(created);
      writeLog(created, 'expert_created');
      // The account stays, only the answer says the email did not go out (docs/api/admin.md)
      if (currentState() === 'mailfail') return fail('ERR_EMAIL_NOT_SENT', 503);
      return { status: 201, body: expertView(created) };
    }),
  },
  {
    method: 'GET',
    path: '/admin/experts/:id',
    respond: slow((request) => {
      const blocked = gate();
      if (blocked) return blocked;
      const found = store().find((a) => a.id === Number(request.params.id) && a.role === 'expert');
      return found ? { status: 200, body: expertView(found) } : fail('ERR_NOT_FOUND', 404);
    }),
  },
  {
    method: 'POST',
    path: '/admin/experts/:id/deactivate',
    respond: slow((request) => {
      const blocked = gate();
      if (blocked) return blocked;
      const found = store().find((a) => a.id === Number(request.params.id) && a.role === 'expert');
      if (!found) return fail('ERR_NOT_FOUND', 404);
      if (!found.active) return fail('ERR_INVALID_STATE', 409);
      found.active = false;
      found.deactivatedBy = ADMIN_NAME;
      found.deactivatedAt = new Date().toISOString();
      writeLog(found, 'expert_deactivated');
      return { status: 200, body: expertView(found) };
    }),
  },
  {
    method: 'POST',
    path: '/admin/experts/:id/resend-password',
    respond: slow((request) => {
      const blocked = gate();
      if (blocked) return blocked;
      const found = store().find((a) => a.id === Number(request.params.id) && a.role === 'expert');
      if (!found) return fail('ERR_NOT_FOUND', 404);
      if (!found.active || !found.firstSignInPending) return fail('ERR_INVALID_STATE', 409);
      // The old temporary password stays valid (docs/api/admin.md)
      if (currentState() === 'mailfail') return fail('ERR_EMAIL_NOT_SENT', 503);
      // Own try-out of the "own password set meanwhile" case: the account changes, then the answer is a conflict
      if (currentState() === 'ownpassword') {
        found.firstSignInPending = false;
        return fail('ERR_INVALID_STATE', 409);
      }
      writeLog(found, 'expert_password_resent');
      return { status: 200, body: expertView(found) };
    }),
  },
  {
    method: 'POST',
    path: '/admin/experts/:id/reactivate',
    respond: slow((request) => {
      const blocked = gate();
      if (blocked) return blocked;
      const found = store().find((a) => a.id === Number(request.params.id) && a.role === 'expert');
      if (!found) return fail('ERR_NOT_FOUND', 404);
      if (found.active) return fail('ERR_INVALID_STATE', 409);
      found.active = true;
      found.deactivatedBy = null;
      found.deactivatedAt = null;
      writeLog(found, 'expert_reactivated');
      return { status: 200, body: expertView(found) };
    }),
  },

  // ---- AD-4 -----------------------------------------------------------------------------------------------------
  {
    method: 'GET',
    path: '/admin/login-logs',
    respond: slow((request) => {
      const blocked = gate();
      if (blocked) return blocked;
      const today = todayInIstanbul();
      const from = request.query.get('from') ?? today;
      const to = request.query.get('to') ?? today;
      if (to < from) return fail('ERR_INVALID_INPUT', 400, { to: 'invalid' });
      const q = (request.query.get('q') ?? '').trim();
      const event = request.query.get('event') ?? 'all';
      const result = request.query.get('result') ?? 'all';
      const order = request.query.get('order') === 'asc' ? 1 : -1;
      const emailOf = new Map(store().map((a) => [displayName(a), a.email]));
      const inRange = logStore().filter((item) => {
        const day = dayKey.format(new Date(item.at));
        if (day < from || day > to) return false;
        if (event !== 'all' && item.event !== event) return false;
        if (q === '') return true;
        return item.user !== null && matches(`${item.user.displayName} ${emailOf.get(item.user.displayName) ?? ''}`, q);
      });
      const filtered = inRange.filter((item) => result === 'all' || item.result === result);
      filtered.sort((a, b) => order * a.at.localeCompare(b.at));
      return {
        status: 200,
        body: {
          ...pageOf(filtered, request),
          summary: { from, to, failureCount: inRange.filter((item) => item.result === 'failure').length },
        },
      };
    }),
  },
]);
