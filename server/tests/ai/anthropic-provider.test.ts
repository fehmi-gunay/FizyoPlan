import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import {
  buildOutputSchema,
  createAnthropicAiProvider,
  type AnthropicLikeClient,
  type AnthropicLikeResponse,
} from '../../src/ai/anthropic-provider.js';
import { parseAiAnswer, type AiErrorCode, type AiPlanRequest, type AiPrompt } from '../../src/ai/index.js';

// KAPSAM § 4.4 K-5, K-6, § 4.7 K-26: the request holds only the rendered prompt; every failure is an ERR_AI_* code.
// No test calls the real API: a fake SDK client is injected.

const prompt: AiPrompt = { version: 'v-test', system: 'SYSTEM-TEXT', user: 'USER-TEXT-WITH-REQUEST' };
// The provider ignores the structured request: only the rendered prompt may be sent
const request = {} as AiPlanRequest;
const model = 'claude-haiku-5-5';

const goodItems = [{ exerciseId: 3, week: 1, day: 2, sets: 2, reps: 10, durationSeconds: 30 }];

function reply(overrides: Partial<AnthropicLikeResponse> = {}): AnthropicLikeResponse {
  return {
    stop_reason: 'end_turn',
    content: [{ type: 'text', text: JSON.stringify({ suggestions: goodItems }) }],
    usage: { input_tokens: 100, output_tokens: 20 },
    ...overrides,
  };
}

function fakeClient(handler: (params: Anthropic.MessageCreateParamsNonStreaming, signal: AbortSignal) => Promise<AnthropicLikeResponse>) {
  const calls: Array<{ params: Anthropic.MessageCreateParamsNonStreaming; signal: AbortSignal }> = [];
  const client: AnthropicLikeClient = {
    messages: {
      create(params, options) {
        calls.push({ params, signal: options.signal });
        return handler(params, options.signal);
      },
    },
  };
  return { client, calls };
}

function providerWith(client: AnthropicLikeClient) {
  return createAnthropicAiProvider({ apiKey: 'fake-key', model, client });
}

async function codeOf(promise: Promise<unknown>): Promise<AiErrorCode | 'no error'> {
  try {
    await promise;
    return 'no error';
  } catch (error) {
    return (error as { code: AiErrorCode }).code;
  }
}

describe('K-6 the real provider sends only the rendered prompt', () => {
  it('sends the configured model, system and one user message, nothing else of the request', async () => {
    const { client, calls } = fakeClient(() => Promise.resolve(reply()));
    const signal = new AbortController().signal;
    await providerWith(client).suggest(prompt, request, { signal });

    expect(calls).toHaveLength(1);
    const params = calls[0]!.params;
    expect(params.model).toBe(model);
    expect(params.system).toBe('SYSTEM-TEXT');
    expect(params.messages).toEqual([{ role: 'user', content: 'USER-TEXT-WITH-REQUEST' }]);
    // no metadata (user id), no extra free text: only these keys travel
    expect(Object.keys(params).sort()).toEqual(['max_tokens', 'messages', 'model', 'output_config', 'system']);
    expect(calls[0]!.signal).toBe(signal);
  });

  it('asks for a JSON object with a suggestions array and no unsupported keywords', () => {
    const schema = JSON.stringify(buildOutputSchema());
    expect(schema).toContain('"suggestions"');
    expect(schema).not.toContain('"$schema"');
    expect(schema).not.toContain('"maxItems"');
    expect(schema).not.toContain('"minimum"');
  });

  it('keeps the null branch of the nullable reps and durationSeconds after stripping (İP-51a)', () => {
    const root = buildOutputSchema() as { properties: { suggestions: { items: { properties: Record<string, unknown> } } } };
    const props = root.properties.suggestions.items.properties;
    for (const key of ['reps', 'durationSeconds']) {
      const text = JSON.stringify(props[key]);
      expect(text).toContain('"anyOf"');
      expect(text).toContain('"type":"null"');
      expect(text).toContain('"type":"integer"');
      expect(text).not.toContain('"minimum"');
      expect(text).not.toContain('"exclusiveMinimum"');
    }
    // sets stays a plain integer, never null
    expect(JSON.stringify(props['sets'])).not.toContain('null');
  });

  it('returns the unwrapped array, which the caller then checks with parseAiAnswer', async () => {
    const { client } = fakeClient(() => Promise.resolve(reply()));
    const raw = await providerWith(client).suggest(prompt, request, { signal: new AbortController().signal });
    expect(raw).toEqual(goodItems);
    expect(parseAiAnswer(raw)).toEqual(goodItems);
  });

  it('reports only counts through onUsage', async () => {
    const { client } = fakeClient(() => Promise.resolve(reply()));
    const seen: unknown[] = [];
    const provider = createAnthropicAiProvider({ apiKey: 'fake-key', model, client, onUsage: (u) => seen.push(u) });
    await provider.suggest(prompt, request, { signal: new AbortController().signal });
    expect(Object.keys(seen[0] as object).sort()).toEqual(['inputTokens', 'latencyMs', 'model', 'outputTokens']);
  });
});

describe('K-5 every failure maps to an ERR_AI_* code that carries nothing else', () => {
  const signal = () => new AbortController().signal;
  const headers = new Headers();

  it.each([
    ['429 rate limit', new Anthropic.RateLimitError(429, undefined, 'SECRET-DETAIL', headers), 'ERR_AI_UNAVAILABLE'],
    ['500 server error', new Anthropic.InternalServerError(500, undefined, 'SECRET-DETAIL', headers), 'ERR_AI_UNAVAILABLE'],
    ['401 auth error', new Anthropic.AuthenticationError(401, undefined, 'SECRET-DETAIL', headers), 'ERR_AI_UNAVAILABLE'],
    ['connection error', new Anthropic.APIConnectionError({ message: 'SECRET-DETAIL' }), 'ERR_AI_UNAVAILABLE'],
    ['connection timeout', new Anthropic.APIConnectionTimeoutError({ message: 'SECRET-DETAIL' }), 'ERR_AI_TIMEOUT'],
    ['user abort', new Anthropic.APIUserAbortError(), 'ERR_AI_TIMEOUT'],
    ['unknown error', new Error('SECRET-DETAIL'), 'ERR_AI_UNAVAILABLE'],
  ] as const)('%s', async (_name, thrown, expected) => {
    const { client } = fakeClient(() => Promise.reject(thrown));
    const result = providerWith(client).suggest(prompt, request, { signal: signal() });
    expect(await codeOf(result)).toBe(expected);
    const error = await result.catch((e: Error) => e);
    expect((error as Error).message).toBe(expected); // the SDK message never travels
  });

  it('an aborted signal is a timeout whatever the SDK threw', async () => {
    const controller = new AbortController();
    const { client } = fakeClient(() => {
      controller.abort();
      return Promise.reject(new Error('whatever'));
    });
    expect(await codeOf(providerWith(client).suggest(prompt, request, { signal: controller.signal }))).toBe(
      'ERR_AI_TIMEOUT',
    );
  });

  it.each([
    ['refusal', reply({ stop_reason: 'refusal', content: [] })],
    ['max_tokens', reply({ stop_reason: 'max_tokens' })],
    ['no text block', reply({ content: [{ type: 'thinking' }] })],
    ['text that is not JSON', reply({ content: [{ type: 'text', text: 'not json' }] })],
    ['JSON without suggestions', reply({ content: [{ type: 'text', text: '{"other":1}' }] })],
    ['JSON that is not an object', reply({ content: [{ type: 'text', text: '[1]' }] })],
  ])('%s is ERR_AI_INVALID_RESPONSE', async (_name, response) => {
    const { client } = fakeClient(() => Promise.resolve(response));
    expect(await codeOf(providerWith(client).suggest(prompt, request, { signal: signal() }))).toBe(
      'ERR_AI_INVALID_RESPONSE',
    );
  });

  it('an answer with the wrong shape is rejected by the caller check', async () => {
    const bad = reply({ content: [{ type: 'text', text: JSON.stringify({ suggestions: [{ exerciseId: 'x' }] }) }] });
    const { client } = fakeClient(() => Promise.resolve(bad));
    const raw = await providerWith(client).suggest(prompt, request, { signal: signal() });
    expect(() => parseAiAnswer(raw)).toThrow();
  });
});
