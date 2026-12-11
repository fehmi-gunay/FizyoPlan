import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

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
  // The AI behind plan requests (KAPSAM § 4.4 K-6). Not set: `fake` in development and test, `anthropic` in production.
  AI_PROVIDER: optional(z.enum(['anthropic', 'fake'])),
  // Exact model id, never with a date suffix (Fehmi, İP-27)
  AI_MODEL: z.preprocess((value) => (value === '' ? undefined : value), z.string().min(1).default('claude-haiku-5-5')),
  ANTHROPIC_API_KEY: optional(z.string().min(1)),
});

const parsed = envSchema
  .superRefine((raw, ctx) => {
    const provider = raw.AI_PROVIDER ?? (raw.NODE_ENV === 'production' ? 'anthropic' : 'fake');
    // DECISION: the fake AI in production — chose to refuse it at startup over allowing it because a fake plan
    // would reach real users as if a model made it; KAPSAM silent
    if (provider === 'fake' && raw.NODE_ENV === 'production') {
      ctx.addIssue({ code: 'custom', path: ['AI_PROVIDER'], message: 'fake is not allowed in production' });
    }
    // DECISION: a missing key — chose to fail at startup over failing on the first plan request because a
    // misconfigured server should not look healthy; KAPSAM silent
    if (provider === 'anthropic' && raw.ANTHROPIC_API_KEY === undefined) {
      ctx.addIssue({ code: 'custom', path: ['ANTHROPIC_API_KEY'], message: 'required when AI_PROVIDER is anthropic' });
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
  AI_PROVIDER: values.AI_PROVIDER ?? (values.NODE_ENV === 'production' ? ('anthropic' as const) : ('fake' as const)),
  // Tests always run against the separate test database (<DB_NAME>_test), never the development one
  DB_DATABASE: values.NODE_ENV === 'test' ? `${values.DB_NAME}_test` : values.DB_NAME,
};
