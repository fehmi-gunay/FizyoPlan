import { api } from './client.ts';

// API of the admin area (docs/api/admin.md): AD-1 to AD-4 and the AU-5 password. Admin only (KAPSAM § 9.4), no
// health data (KAPSAM § 8). Passwords never appear in an answer.

export type AccountRole = 'user' | 'expert' | 'admin';

// ---- AD-1 overview -------------------------------------------------------------------------------------------

export interface AdminOverview {
  // Calendar day in Europe/Istanbul, "YYYY-MM-DD" (K-10)
  today: string;
  accounts: { users: number; experts: number; admins: number };
  plans: { active: number; suspended: number; pendingApproval: number };
  plansToday: { count: number; lastCreatedAt: string | null };
  exercises: { approved: number; pending: number };
}

// ---- AD-2 users ----------------------------------------------------------------------------------------------

export type RoleFilter = 'all' | AccountRole;
export type AccountFilter = 'all' | 'open' | 'closed';
export type UserSortKey = 'name' | 'createdAt' | 'lastSignInAt';
export type SortOrder = 'asc' | 'desc';

export interface UserListQuery {
  q: string;
  role: RoleFilter;
  account: AccountFilter;
  sort: UserSortKey;
  order: SortOrder;
  page: number;
  pageSize: number;
}

export interface AccountListItem {
  id: number;
  title: string | null;
  firstName: string;
  lastName: string;
  email: string;
  role: AccountRole;
  createdAt: string;
  lastSignInAt: string | null;
  active: boolean;
  firstSignInPending: boolean;
}

export interface UserList {
  items: AccountListItem[];
  page: number;
  pageSize: number;
  total: number;
  // Counts every account, ignoring the filters
  summary: { total: number; users: number; experts: number; admins: number };
}

// ---- AD-3 expert account -------------------------------------------------------------------------------------

export interface ExpertAccount {
  id: number;
  title: string | null;
  firstName: string;
  lastName: string;
  email: string;
  role: 'expert';
  active: boolean;
  firstSignInPending: boolean;
  createdAt: string;
  createdBy: { displayName: string } | null;
  lastSignInAt: string | null;
  deactivatedBy: { displayName: string } | null;
  deactivatedAt: string | null;
}

// KAPSAM § 6 limits; the role is never sent (K-2)
export interface ExpertInput {
  title: string;
  firstName: string;
  lastName: string;
  email: string;
}

// ---- AD-4 sign-in logs ---------------------------------------------------------------------------------------

export const LOG_EVENTS = [
  'sign_in',
  'sign_out',
  'password_reset_requested',
  'password_reset',
  'password_set',
  'expert_created',
  'expert_deactivated',
  'expert_reactivated',
  'expert_password_resent',
] as const;
export type LogEvent = (typeof LOG_EVENTS)[number];
export type LogEventFilter = 'all' | LogEvent;
export type LogResultFilter = 'all' | 'success' | 'failure';
export type FailureReason =
  | 'wrong_password'
  | 'unknown_account'
  | 'account_closed'
  | 'rate_limited'
  | 'wrong_code'
  | 'code_expired';

export interface LoginLogQuery {
  q: string;
  // Calendar days "YYYY-MM-DD" (Europe/Istanbul), both included
  from: string;
  to: string;
  event: LogEventFilter;
  result: LogResultFilter;
  order: SortOrder;
  page: number;
  pageSize: number;
}

export interface LoginLogItem {
  id: number;
  at: string;
  // `unknown_email`: failed sign-in with no account; `deleted_user`: K-22
  subject: 'user' | 'unknown_email' | 'deleted_user';
  user: { displayName: string; role: AccountRole } | null;
  event: LogEvent;
  result: 'success' | 'failure';
  failureReason: FailureReason | null;
  // The admin who did an `expert_*` event
  actor: { displayName: string } | null;
  ip: string;
}

export interface LoginLogList {
  items: LoginLogItem[];
  page: number;
  pageSize: number;
  total: number;
  summary: { from: string; to: string; failureCount: number };
}

// ---- keys and calls ------------------------------------------------------------------------------------------

export const adminQueryKeys = {
  overview: ['admin', 'overview'] as const,
  users: (query: UserListQuery) => ['admin', 'users', query] as const,
  expert: (id: number) => ['admin', 'expert', id] as const,
  loginLogs: (query: LoginLogQuery) => ['admin', 'login-logs', query] as const,
};

function search(values: Record<string, string | number>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text === '' ? '' : `?${text}`;
}

export function fetchOverview(signal?: AbortSignal): Promise<AdminOverview> {
  return api.get<AdminOverview>('/admin/overview', signal);
}

export function fetchUsers(query: UserListQuery, signal?: AbortSignal): Promise<UserList> {
  return api.get<UserList>(`/admin/users${search({ ...query })}`, signal);
}

export function fetchExpert(id: number, signal?: AbortSignal): Promise<ExpertAccount> {
  return api.get<ExpertAccount>(`/admin/experts/${id}`, signal);
}

export function createExpert(input: ExpertInput): Promise<ExpertAccount> {
  return api.post<ExpertAccount>('/admin/experts', input);
}

export function deactivateExpert(id: number): Promise<ExpertAccount> {
  return api.post<ExpertAccount>(`/admin/experts/${id}/deactivate`);
}

// ERR_INVALID_STATE 409 (own password already set, or closed), ERR_EMAIL_NOT_SENT 503 (the old temporary password stays valid)
export function resendExpertPassword(id: number): Promise<ExpertAccount> {
  return api.post<ExpertAccount>(`/admin/experts/${id}/resend-password`);
}

export function reactivateExpert(id: number): Promise<ExpertAccount> {
  return api.post<ExpertAccount>(`/admin/experts/${id}/reactivate`);
}

export function fetchLoginLogs(query: LoginLogQuery, signal?: AbortSignal): Promise<LoginLogList> {
  return api.get<LoginLogList>(`/admin/login-logs${search({ ...query })}`, signal);
}

// AU-5: the new password of an expert (or the seeded admin) who signed in with a temporary one (K-24). Not under
// `/admin`: an expert must reach it. The value is never logged or kept.
export function setFirstPassword(newPassword: string): Promise<{ mustChangePassword: boolean }> {
  return api.post<{ mustChangePassword: boolean }>('/auth/password', { newPassword });
}
