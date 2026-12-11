import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { resolveAiConfig } from './ai-config.js';

// Local development reads the root .env (the one Docker Compose uses). In Docker and CI the variables come
// from the environment and there is no file; variables that are already set always win over the file.
const rootEnvFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}

// An empty value (Docker Compose passes `${VAR:-}`) counts as not set
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DB_HOST: z.string().min(1).default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().positive().default(3308),
  DB_NAME: z.string().min(1).default('fizyoplan'),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  // Signs the session token (KAPSAM § 4.3 K-2); a short secret is rejected
  JWT_SECRET: z.string().min(32),
  // Outgoing email (KAPSAM § 5). The defaults reach Mailpit on the host (`docker compose up -d mailpit`);
  // Docker Compose sets SMTP_HOST=mailpit for the server container.
  SMTP_HOST: z.string().min(1).default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  MAIL_FROM: z.string().min(1).default('FizyoPlan <noreply@fizyoplan.local>'),
  // `local` (default) or `live`: only a live server refuses the fake AI and demands the real one (see ai-config.ts)
  DEPLOY_ENV: z.preprocess((value) => (value === '' ? undefined : value), z.enum(['local', 'live']).default('local')),
  // The AI behind plan requests (KAPSAM § 4.4 K-6). Not set: `fake`. Ignored (always fake) when NODE_ENV=test.
  AI_PROVIDER: optional(z.enum(['anthropic', 'fake'])),
  // Exact model id, never with a date suffix (Fehmi, İP-27)
  AI_MODEL: z.preprocess((value) => (value === '' ? undefined : value), z.string().min(1).default('claude-haiku-5-5')),
  ANTHROPIC_API_KEY: optional(z.string().min(1)),
});

const parsed = envSchema
  .superRefine((raw, ctx) => {
    for (const issue of resolveAiConfig(raw).issues) {
      ctx.addIssue({ code: 'custom', path: [issue.path], message: issue.message });
    }
  })
  .safeParse(process.env);
if (!parsed.success) {
  // Only variable names and problems are printed, never values
  const problems = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment variables:\n${problems.join('\n')}`);
}

const values = parsed.data;

export const env = {
  ...values,
  AI_PROVIDER: resolveAiConfig(values).provider,
  // Tests always run against the separate test database (<DB_NAME>_test), never the development one
  DB_DATABASE: values.NODE_ENV === 'test' ? `${values.DB_NAME}_test` : values.DB_NAME,
};
