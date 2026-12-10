import { bigint, boolean, date, datetime, int, mysqlEnum, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

export const USER_ROLES = ['user', 'expert', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// KAPSAM § 4.1 `User`. The email is stored trimmed and lower-case; `sessionVersion` ends older sessions when it
// is raised (sign-out, deactivation, password reset; K-2, K-23). Times are UTC.
export const user = mysqlTable('User', {
  id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
  firstName: varchar('first_name', { length: 50 }).notNull(),
  lastName: varchar('last_name', { length: 50 }).notNull(),
  // Optional title of a specialist ("Fzt."), at most 30 characters (KAPSAM § 6); null for everyone else
  title: varchar('title', { length: 30 }),
  birthDate: date('birth_date', { mode: 'string' }).notNull(),
  email: varchar('email', { length: 254 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 100 }).notNull(),
  role: mysqlEnum('role', USER_ROLES).notNull().default('user'),
  status: mysqlEnum('status', ['active', 'deactivated']).notNull().default('active'),
  sessionVersion: int('session_version').notNull().default(0),
  // K-24: an expert created by an admin must set a new password at first sign-in (built in İP-34a)
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  // Set at sign-up (K-1). Null for staff accounts made by the seed command or by an admin (K-24): they consent to
  // nothing at creation.
  kvkkConsentAt: datetime('kvkk_consent_at', { fsp: 3 }),
  createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  updatedAt: datetime('updated_at', { fsp: 3 }).notNull(),
});
