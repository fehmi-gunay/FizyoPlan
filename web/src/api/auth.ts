import { api, isApiError } from './client.ts';

// KAPSAM § 4.3 K-2: the role comes from the server, the client never sends it
export type Role = 'user' | 'expert' | 'admin';

export interface SessionUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
}

export interface SignUpInput {
  firstName: string;
  lastName: string;
  // "YYYY-MM-DD"
  birthDate: string;
  email: string;
  password: string;
  kvkkConsent: true;
}

export interface SignInInput {
  email: string;
  password: string;
}

export async function signUp(input: SignUpInput): Promise<SessionUser> {
  const answer = await api.post<{ user: SessionUser }>('/auth/signup', input);
  return answer.user;
}

export async function signIn(input: SignInInput): Promise<SessionUser> {
  const answer = await api.post<{ user: SessionUser }>('/auth/signin', input);
  return answer.user;
}

export async function signOut(): Promise<void> {
  await api.post<undefined>('/auth/signout');
}

// null = nobody is signed in (401 ERR_UNAUTHENTICATED is an answer here, not a failure)
export async function fetchMe(signal?: AbortSignal): Promise<SessionUser | null> {
  try {
    const answer = await api.get<{ user: SessionUser }>('/auth/me', signal);
    return answer.user;
  } catch (error) {
    if (isApiError(error) && error.status === 401 && error.code === 'ERR_UNAUTHENTICATED') return null;
    throw error;
  }
}
