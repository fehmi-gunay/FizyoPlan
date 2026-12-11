import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { aiAnswerSchema } from './answer-schema.js';
import { AiError, type AiPrompt, type AiProvider } from './types.js';

/** Haiku 5.5 id as Fehmi decided (İP-27); never with a date suffix. */
export const DEFAULT_AI_MODEL = 'claude-haiku-5-5';

/** Room for the whole answer (K-6 allows up to MAX_SUGGESTIONS items); the 30-second limit is the real budget. */
const MAX_OUTPUT_TOKENS = 16_000;

/** The slice of the SDK response this provider reads; a test injects a fake with the same shape. */
export interface AnthropicLikeResponse {
  stop_reason: string | null;
  content: Array<{ type: string; text?: string }>;
  usage?: { input_tokens: number; output_tokens: number };
}

/** The slice of the SDK client this provider calls (`client.messages.create`). */
export interface AnthropicLikeClient {
  messages: {
    create(params: Anthropic.MessageCreateParamsNonStreaming, options: { signal: AbortSignal }): Promise<AnthropicLikeResponse>;
  };
}

export interface AnthropicUsage {
  model: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}

export interface AnthropicProviderOptions {
  apiKey: string;
  model?: string;
  /** Test seam: a fake client; the real SDK client is made from `apiKey` when absent. */
  client?: AnthropicLikeClient;
  /** Called after each successful call with counts only (no prompt, no answer: K-26). */
  onUsage?: (usage: AnthropicUsage) => void;
}

/** Keywords the structured-output schema subset does not take; the real range check is `parseAiAnswer` (K-6). */
const UNSUPPORTED_KEYWORDS = new Set([
  '$schema',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
  'minItems',
  'maxItems',
  'minLength',
  'maxLength',
  'pattern',
  'format',
]);

function stripUnsupported(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(stripUnsupported);
  if (node !== null && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node)) {
      if (UNSUPPORTED_KEYWORDS.has(key)) continue;
      out[key] = stripUnsupported(value);
    }
    return out;
  }
  return node;
}

/** The answer schema as the API needs it: an object root `{ suggestions: [...] }`, derived from `aiAnswerSchema`. */
export function buildOutputSchema(): { [key: string]: unknown } {
  const wrapped = z.strictObject({ suggestions: aiAnswerSchema });
  return stripUnsupported(z.toJSONSchema(wrapped)) as { [key: string]: unknown };
}

function isAbort(error: unknown, signal: AbortSignal): boolean {
  return (
    signal.aborted ||
    error instanceof Anthropic.APIUserAbortError ||
    error instanceof Anthropic.APIConnectionTimeoutError
  );
}

/**
 * The real provider: Claude through the official SDK (KAPSAM § 4.4 K-6). Sends only the rendered prompt (system + one
 * user message) and the schema; the answer comes back as the unwrapped array, unchecked (`parseAiAnswer` is the
 * caller's job). Every failure is an `AiError` carrying only its code (K-26).
 */
export function createAnthropicAiProvider(options: AnthropicProviderOptions): AiProvider {
  const model = options.model ?? DEFAULT_AI_MODEL;
  // maxRetries 0: the 30-second K-6 limit is the whole budget, a retry would only eat it
  const client: AnthropicLikeClient =
    options.client ??
    new Anthropic({
      apiKey: options.apiKey,
      // Fixed HTTPS address: ANTHROPIC_BASE_URL is ignored (K-6). No SDK logging: a debug log holds request bodies (K-26)
      baseURL: 'https://api.anthropic.com',
      logLevel: 'off',
      maxRetries: 0,
      timeout: 30_000,
    });
  const outputSchema = buildOutputSchema();

  return {
    async suggest(prompt: AiPrompt, _request, { signal }) {
      const started = Date.now();
      let response: AnthropicLikeResponse;
      try {
        response = await client.messages.create(
          {
            model,
            max_tokens: MAX_OUTPUT_TOKENS,
            system: prompt.system,
            messages: [{ role: 'user', content: prompt.user }],
            // Speed and cost first (İP-27); Haiku 5.5 thinks adaptively by default and rejects `budget_tokens`
            output_config: { effort: 'low', format: { type: 'json_schema', schema: outputSchema } },
          },
          { signal },
        );
      } catch (error) {
        if (isAbort(error, signal)) throw new AiError('ERR_AI_TIMEOUT');
        throw new AiError('ERR_AI_UNAVAILABLE'); // 429, 5xx, connection, auth and anything unknown
      }

      // Stop reason first: a refusal or a cut-off answer is never read as an answer
      if (response.stop_reason !== 'end_turn' && response.stop_reason !== 'stop_sequence') {
        throw new AiError('ERR_AI_INVALID_RESPONSE');
      }
      const textBlock = response.content.find((block) => block.type === 'text');
      if (!textBlock || typeof textBlock.text !== 'string') throw new AiError('ERR_AI_INVALID_RESPONSE');

      let parsed: unknown;
      try {
        parsed = JSON.parse(textBlock.text);
      } catch {
        throw new AiError('ERR_AI_INVALID_RESPONSE');
      }
      if (parsed === null || typeof parsed !== 'object' || !('suggestions' in parsed)) {
        throw new AiError('ERR_AI_INVALID_RESPONSE');
      }

      if (response.usage) {
        options.onUsage?.({
          model,
          latencyMs: Date.now() - started,
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        });
      }
      return parsed.suggestions;
    },
  };
}
