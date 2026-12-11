import { describe, expect, it } from 'vitest';
import { resolveAiConfig, type AiConfigInput } from '../../src/config/ai-config.js';

// Which AI runs (K-6): the real one only when chosen; a live server never runs the fake; tests never reach the real API.

const base: AiConfigInput = {
  NODE_ENV: 'development',
  DEPLOY_ENV: 'local',
  AI_PROVIDER: undefined,
  ANTHROPIC_API_KEY: undefined,
};
const key = 'fake-key';

describe('AI provider settings', () => {
  it('local defaults to fake, also in a production build (the local Docker app)', () => {
    expect(resolveAiConfig(base)).toEqual({ provider: 'fake', issues: [] });
    expect(resolveAiConfig({ ...base, NODE_ENV: 'production' })).toEqual({ provider: 'fake', issues: [] });
  });

  it('local anthropic needs a key, and is used when chosen with one', () => {
    expect(resolveAiConfig({ ...base, AI_PROVIDER: 'anthropic' }).issues).toHaveLength(1);
    expect(resolveAiConfig({ ...base, AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: key })).toEqual({
      provider: 'anthropic',
      issues: [],
    });
  });

  it('live refuses fake, also when AI_PROVIDER is not set', () => {
    const live = { ...base, NODE_ENV: 'production' as const, DEPLOY_ENV: 'live' as const, ANTHROPIC_API_KEY: key };
    expect(resolveAiConfig({ ...live, AI_PROVIDER: 'fake' }).issues.map((i) => i.path)).toEqual(['AI_PROVIDER']);
    expect(resolveAiConfig(live).issues.map((i) => i.path)).toEqual(['AI_PROVIDER']);
  });

  it('live requires the key', () => {
    const live = { ...base, DEPLOY_ENV: 'live' as const, AI_PROVIDER: 'anthropic' as const };
    expect(resolveAiConfig(live).issues.map((i) => i.path)).toEqual(['ANTHROPIC_API_KEY']);
    expect(resolveAiConfig({ ...live, ANTHROPIC_API_KEY: key })).toEqual({ provider: 'anthropic', issues: [] });
  });

  it('tests are always fake, whatever the settings file says', () => {
    const test = { ...base, NODE_ENV: 'test' as const };
    expect(resolveAiConfig({ ...test, AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: key })).toEqual({
      provider: 'fake',
      issues: [],
    });
    expect(resolveAiConfig({ ...test, DEPLOY_ENV: 'live', AI_PROVIDER: 'anthropic' })).toEqual({
      provider: 'fake',
      issues: [],
    });
  });
});
