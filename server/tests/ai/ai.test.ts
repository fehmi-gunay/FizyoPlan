import { describe, expect, it } from 'vitest';
import {
  AiError,
  buildAiRequest,
  createFakeAiProvider,
  parseAiAnswer,
  PROMPT_VERSION,
  renderPrompt,
  requestSuggestions,
  type AiCandidate,
} from '../../src/ai/index.js';

// KAPSAM § 4.4 K-6: only the listed fields leave the server; the answer must match the JSON schema; 30-second timeout.

const candidate: AiCandidate = {
  exerciseId: 7,
  measure: 'reps',
  region: 'lower_back',
  difficulty: 'easy',
  setsMin: 1,
  setsMax: 3,
  repsMin: 5,
  repsMax: 15,
  durationMin: null,
  durationMax: null,
};

describe('K-6 the AI request holds only the allowed fields', () => {
  it('has exactly the K-6 keys, even when the survey carries identity data', () => {
    const survey = {
      age: 35,
      heightCm: 175,
      weightKg: 70,
      activityLevel: 'medium' as const,
      painRegions: ['lower_back'],
      chronicConditions: ['diabetes'],
      // identity and extras a careless caller might pass along
      userId: 5,
      email: 'a@example.com',
      firstName: 'Ayşe',
      birthDate: '1990-05-20',
      note: 'free text',
      redFlags: ['night_pain'],
    };
    const request = buildAiRequest(survey, [{ ...candidate, name: 'Köprü', videoUrl: 'https://x' } as AiCandidate]);
    expect(Object.keys(request).sort()).toEqual(
      ['activityLevel', 'age', 'candidates', 'chronicConditions', 'heightCm', 'painRegions', 'weightKg'],
    );
    expect(Object.keys(request.candidates[0]!).sort()).toEqual(
      ['difficulty', 'exerciseId', 'measure', 'region', 'repsMax', 'repsMin', 'setsMax', 'setsMin', 'durationMax', 'durationMin'].sort(),
    );
    // Only the exercise's own range leaves the server, even when the row carries both (K-6, K-8)
    const [both] = buildAiRequest(survey, [{ ...candidate, durationMin: 30, durationMax: 120 }]).candidates;
    expect(both).toMatchObject({ measure: 'reps', repsMin: 5, repsMax: 15, durationMin: null, durationMax: null });
    const [timed] = buildAiRequest(survey, [{ ...candidate, measure: 'duration', durationMin: 20, durationMax: 60 }]).candidates;
    expect(timed).toMatchObject({ measure: 'duration', repsMin: null, repsMax: null, durationMin: 20, durationMax: 60 });
    const prompt = renderPrompt(request);
    const sent = prompt.system + prompt.user;
    for (const forbidden of ['a@example.com', 'Ayşe', '1990-05-20', 'free text', 'night_pain', 'Köprü', 'userId']) {
      expect(sent).not.toContain(forbidden);
    }
    expect(prompt.version).toBe(PROMPT_VERSION);
  });
});

describe('K-6 the answer is checked against the JSON schema', () => {
  const ok = { exerciseId: 1, week: 1, day: 1, sets: 2, reps: 10, durationSeconds: null };

  it('accepts a list of valid items, including an empty list', () => {
    expect(parseAiAnswer([ok])).toEqual([ok]);
    expect(parseAiAnswer([])).toEqual([]);
    const timed = { ...ok, reps: null, durationSeconds: 45 };
    expect(parseAiAnswer([timed])).toEqual([timed]);
  });

  it.each([
    ['not a list', { suggestions: [ok] }],
    ['week 5', [{ ...ok, week: 5 }]],
    ['day 0', [{ ...ok, day: 0 }]],
    ['missing field', [{ exerciseId: 1, week: 1, day: 1, sets: 2, reps: 10 }]],
    ['a text number', [{ ...ok, sets: '2' }]],
    ['a fraction', [{ ...ok, reps: 1.5 }]],
    ['zero seconds', [{ ...ok, durationSeconds: 0 }]],
    ['an extra field', [{ ...ok, note: 'hi' }]],
    ['null', null],
  ])('rejects %s as ERR_AI_INVALID_RESPONSE', (_name, raw) => {
    expect(() => parseAiAnswer(raw)).toThrowError(expect.objectContaining({ code: 'ERR_AI_INVALID_RESPONSE' }) as Error);
  });
});

describe('requestSuggestions', () => {
  const request = buildAiRequest(
    { age: 35, heightCm: 175, weightKg: 70, activityLevel: 'low', painRegions: ['knee'], chronicConditions: [] },
    [candidate],
  );

  it('maps a hang to ERR_AI_TIMEOUT and aborts the call', async () => {
    let aborted = false;
    const provider = {
      suggest: (_p: unknown, _r: unknown, options: { signal: AbortSignal }) =>
        new Promise<never>(() => options.signal.addEventListener('abort', () => (aborted = true))),
    };
    await expect(requestSuggestions(provider as never, request, 30)).rejects.toMatchObject({ code: 'ERR_AI_TIMEOUT' });
    expect(aborted).toBe(true);
  });

  it('maps any other provider failure to ERR_AI_UNAVAILABLE without its message', async () => {
    const provider = { suggest: () => Promise.reject(new Error('contains survey text')) };
    const error = await requestSuggestions(provider, request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AiError);
    expect((error as AiError).code).toBe('ERR_AI_UNAVAILABLE');
    expect((error as AiError).message).toBe('ERR_AI_UNAVAILABLE');
  });
});

describe('fake provider', () => {
  const request = buildAiRequest(
    { age: 35, heightCm: 175, weightKg: 70, activityLevel: 'low', painRegions: ['lower_back'], chronicConditions: [] },
    [candidate, { ...candidate, exerciseId: 8 }],
  );

  it('is deterministic, passes the schema and picks only from the candidates', async () => {
    const provider = createFakeAiProvider();
    const options = { signal: new AbortController().signal };
    const a = parseAiAnswer(await provider.suggest(renderPrompt(request), request, options));
    const b = parseAiAnswer(await provider.suggest(renderPrompt(request), request, options));
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    expect(a.every((item) => [7, 8].includes(item.exerciseId))).toBe(true);
    expect(new Set(a.map((item) => item.week))).toEqual(new Set([1, 2, 3, 4]));
    // the value of the candidate's own measure only (reps candidates here)
    expect(a.every((item) => item.reps !== null && item.durationSeconds === null)).toBe(true);
  });

  it('fills the duration of a timed candidate and leaves reps null', async () => {
    const timedRequest = buildAiRequest(
      { age: 35, heightCm: 175, weightKg: 70, activityLevel: 'low', painRegions: ['lower_back'], chronicConditions: [] },
      [{ ...candidate, measure: 'duration', repsMin: null, repsMax: null, durationMin: 20, durationMax: 60 }],
    );
    const answer = parseAiAnswer(await createFakeAiProvider().suggest(renderPrompt(timedRequest), timedRequest, { signal: new AbortController().signal }));
    expect(answer.every((item) => item.reps === null && item.durationSeconds === 20)).toBe(true);
  });

  it('answers an empty list when there is no candidate', async () => {
    const empty = { ...request, candidates: [] };
    const answer = await createFakeAiProvider().suggest(renderPrompt(empty), empty, { signal: new AbortController().signal });
    expect(answer).toEqual([]);
  });
});
