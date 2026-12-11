export type AiProviderName = 'anthropic' | 'fake';

export interface AiConfigInput {
  NODE_ENV: 'development' | 'test' | 'production';
  /** `local` (default) or `live`: whether this server answers real users. Not the same as NODE_ENV. */
  DEPLOY_ENV: 'local' | 'live';
  AI_PROVIDER?: AiProviderName | undefined;
  ANTHROPIC_API_KEY?: string | undefined;
}

export interface AiConfigResult {
  provider: AiProviderName;
  issues: Array<{ path: string; message: string }>;
}

/**
 * Which AI provider runs, and what is wrong with the settings (pure, so the rules are testable).
 *
 * DECISION: the real model only when chosen — chose `fake` as the default everywhere except a live deploy, over
 * defaulting to `anthropic` in a production build, because the local Docker app is a production build and must
 * not need a key or make paid calls; KAPSAM silent. Only `DEPLOY_ENV=live` refuses `fake` (a fake plan would reach
 * real users as if a model made it) and requires `AI_PROVIDER=anthropic` with a key (a misconfigured server should
 * not start). Tests (NODE_ENV=test) always use `fake`, whatever the root settings file says.
 */
export function resolveAiConfig(input: AiConfigInput): AiConfigResult {
  if (input.NODE_ENV === 'test') return { provider: 'fake', issues: [] };

  const issues: AiConfigResult['issues'] = [];
  const provider = input.AI_PROVIDER ?? 'fake';
  if (input.DEPLOY_ENV === 'live') {
    if (provider !== 'anthropic') {
      issues.push({ path: 'AI_PROVIDER', message: 'must be anthropic when DEPLOY_ENV is live' });
    }
    if (input.ANTHROPIC_API_KEY === undefined) {
      issues.push({ path: 'ANTHROPIC_API_KEY', message: 'required when DEPLOY_ENV is live' });
    }
  } else if (provider === 'anthropic' && input.ANTHROPIC_API_KEY === undefined) {
    issues.push({ path: 'ANTHROPIC_API_KEY', message: 'required when AI_PROVIDER is anthropic' });
  }
  return { provider, issues };
}
