import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { User, UserRole } from '../models/User';
import { ChangePasswordInput, DeleteAccountInput, LoginInput, RegisterInput } from '../validators/auth.validators';
import { ApiError } from '../utils/ApiError';
import { anonymizeUser, logEvent, RequestContext } from './auditService';

const BCRYPT_ROUNDS = 12;
// Run bcrypt even when the user does not exist, so response time does not reveal whether the email is registered
const DUMMY_HASH = bcrypt.hashSync('zamanlama-saldirisina-karsi', BCRYPT_ROUNDS);

export interface PublicUser {
  id: number;
  email: string;
  role: UserRole;
}

export interface TokenPayload {
  id: number;
  role: UserRole;
}

function toPublicUser(user: User): PublicUser {
  return { id: user.id, email: user.email, role: user.role };
}

function signToken(user: User): string {
  return jwt.sign({ id: user.id }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    algorithm: 'HS256',
  } as SignOptions);
}

// The token carries only the id; the role is read from the database on every request,
// so a role change or account deletion takes effect immediately.
export async function verifyToken(token: string): Promise<TokenPayload> {
  let id: unknown;
  try {
    id = (jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload).id;
  } catch {
    throw ApiError.unauthorized('Oturum geçersiz veya süresi dolmuş');
  }
  if (typeof id !== 'number') throw ApiError.unauthorized('Oturum geçersiz veya süresi dolmuş');

  const user = await User.findByPk(id, { attributes: ['id', 'role'] });
  if (!user) throw ApiError.unauthorized('Oturum geçersiz veya süresi dolmuş');
  return { id: user.id, role: user.role };
}

export async function register(input: RegisterInput, ctx: RequestContext = {}) {
  const existing = await User.findOne({ where: { email: input.email } });
  if (existing) throw ApiError.conflict('Bu e-posta ile zaten bir hesap var');

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({ email: input.email, passwordHash });
  await logEvent({ action: 'register', userId: user.id, email: user.email, ...ctx });
  return { user: toPublicUser(user), token: signToken(user) };
}

export async function login(input: LoginInput, ctx: RequestContext = {}) {
  const user = await User.findOne({ where: { email: input.email } });
  // One message so it does not reveal which one was wrong
  const ok = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await logEvent({ action: 'login_failed', userId: user?.id ?? null, email: input.email, ...ctx });
    throw ApiError.unauthorized('E-posta veya parola hatalı');
  }
  await logEvent({ action: 'login_success', userId: user.id, email: user.email, ...ctx });

  return { user: toPublicUser(user), token: signToken(user) };
}

export async function getCurrentUser(id: number): Promise<PublicUser> {
  const user = await User.findByPk(id);
  if (!user) throw ApiError.unauthorized('Kullanıcı bulunamadı');
  return toPublicUser(user);
}

async function verifyPassword(id: number, password: string): Promise<User> {
  const user = await User.findByPk(id);
  if (!user) throw ApiError.unauthorized('Kullanıcı bulunamadı');
  // Not 401: the session is valid, only the confirmation password is wrong (the web app must not log out)
  if (!(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(403, 'INVALID_PASSWORD', 'Parola hatalı');
  return user;
}

export async function changePassword(id: number, input: ChangePasswordInput, ctx: RequestContext = {}) {
  const user = await verifyPassword(id, input.currentPassword);
  await user.update({ passwordHash: await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS) });
  await logEvent({ action: 'password_change', userId: user.id, email: user.email, ...ctx });
}

// KVKK: the account and all linked health data (profile, pain regions, plans, feedback) are deleted.
export async function deleteAccount(id: number, input: DeleteAccountInput, ctx: RequestContext = {}) {
  const user = await verifyPassword(id, input.password);
  await anonymizeUser(user.id);
  await user.destroy();
  // The log entry for a deleted account keeps no identity data (only action + time)
  await logEvent({ action: 'account_delete', ip: ctx.ip, userAgent: ctx.userAgent });
}
