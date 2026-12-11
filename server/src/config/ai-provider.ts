import { createAnthropicAiProvider, createFakeAiProvider, type AiProvider } from '../ai/index.js';
import { env } from './env.js';

/** The AI provider the settings choose (`AI_PROVIDER`); `env.ts` already refused a fake in production and a missing key. */
export function createConfiguredAiProvider(): AiProvider {
  if (env.AI_PROVIDER === 'anthropic') {
    return createAnthropicAiProvider({ apiKey: env.ANTHROPIC_API_KEY!, model: env.AI_MODEL });
  }
  return createFakeAiProvider();
}
