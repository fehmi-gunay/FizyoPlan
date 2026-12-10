import { parseAiAnswer, type AiAnswer } from './answer-schema.js';
import { AiError, type AiPlanRequest, type AiProvider } from './types.js';
import { renderPrompt } from './prompt.js';

/** The AI limit (KAPSAM § 4.4 K-6). */
export const AI_TIMEOUT_MS = 30_000;

/**
 * Asks the provider for suggestions: renders the versioned prompt, enforces the timeout, checks the answer against the
 * schema. Every failure is an `AiError` (ERR_AI_TIMEOUT / ERR_AI_INVALID_RESPONSE / ERR_AI_UNAVAILABLE); whatever a
 * provider throws, no message of it is kept (it could echo the request, K-26).
 */
export async function requestSuggestions(
  provider: AiProvider,
  request: AiPlanRequest,
  timeoutMs: number = AI_TIMEOUT_MS,
): Promise<{ suggestions: AiAnswer; promptVersion: string }> {
  const prompt = renderPrompt(request);
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AiError('ERR_AI_TIMEOUT'));
    }, timeoutMs);
  });
  try {
    const raw = await Promise.race([provider.suggest(prompt, request, { signal: controller.signal }), timeout]);
    return { suggestions: parseAiAnswer(raw), promptVersion: prompt.version };
  } catch (error) {
    if (error instanceof AiError) throw error;
    throw new AiError('ERR_AI_UNAVAILABLE');
  } finally {
    clearTimeout(timer);
  }
}
