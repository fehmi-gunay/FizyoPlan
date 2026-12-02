import 'dotenv/config';
import { z } from 'zod';

// Validates env values at startup; the app does not start if any are missing or invalid.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  CLIENT_URL: z.string().default('http://localhost:5173'),

  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().default(3306),
  DB_NAME: z.string().min(1),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET en az 32 karakter olmalı'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  // Until migrations exist: if true, tables are created from the models at startup (on in Docker)
  DB_SYNC: z.stringbool().default(false),
  // Behind a reverse proxy (nginx etc.) so the rate limit sees the real IP
  TRUST_PROXY: z.stringbool().default(false),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables (.env):');
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production' && parsed.data.JWT_SECRET.startsWith('degistir-bunu')) {
  console.error('The example JWT_SECRET cannot be used in production');
  process.exit(1);
}

export const env = parsed.data;
