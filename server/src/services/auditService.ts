import { Op, WhereOptions } from 'sequelize';
import { AuditLog, User } from '../models';
import type { AuditAction } from '../models/AuditLog';
import type { AuditQuery } from '../validators/admin.validators';

// Requester's IP / browser info (comes from the controller)
export interface RequestContext {
  ip?: string;
  userAgent?: string;
}

interface LogInput extends RequestContext {
  action: AuditAction;
  userId?: number | null;
  email?: string | null;
  meta?: Record<string, unknown> | null;
}

// If the log write fails, the main action still succeeds. No health data is written here.
export async function logEvent(input: LogInput): Promise<void> {
  try {
    await AuditLog.create({
      action: input.action,
      userId: input.userId ?? null,
      email: input.email ?? null,
      ip: input.ip?.slice(0, 45) ?? null,
      userAgent: input.userAgent?.slice(0, 255) ?? null,
      meta: input.meta ?? null,
    });
  } catch (err) {
    console.error('Could not write activity log:', err instanceof Error ? err.message : err);
  }
}

// KVKK (data protection law): once an account is deleted, no email stays in past records (userId is nulled by the FK)
export async function anonymizeUser(userId: number): Promise<void> {
  await AuditLog.update({ email: null }, { where: { userId } });
}

export async function listLogs(q: AuditQuery) {
  const where: WhereOptions = {};
  if (q.action) Object.assign(where, { action: q.action });
  if (q.userId) Object.assign(where, { userId: q.userId });
  if (q.email) Object.assign(where, { email: { [Op.like]: `%${q.email}%` } });
  if (q.from || q.to) {
    Object.assign(where, {
      createdAt: {
        ...(q.from ? { [Op.gte]: q.from } : {}),
        ...(q.to ? { [Op.lte]: q.to } : {}),
      },
    });
  }

  const { rows, count } = await AuditLog.findAndCountAll({
    where,
    include: [{ model: User, as: 'user', attributes: ['id', 'email', 'role'] }],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: q.pageSize,
    offset: (q.page - 1) * q.pageSize,
  });
  return { logs: rows, page: q.page, pageSize: q.pageSize, total: count };
}
