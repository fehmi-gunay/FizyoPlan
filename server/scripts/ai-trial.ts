import {
  AiError,
  AI_TIMEOUT_MS,
  buildAiRequest,
  createAnthropicAiProvider,
  DEFAULT_AI_MODEL,
  parseAiAnswer,
  renderPrompt,
  type AiCandidate,
  type AiProvider,
  type AnthropicUsage,
} from '../src/ai/index.js';
import { readClinicalRules, readCurrentLibrary, readExerciseVersions } from '../src/clinical-data/index.js';
import { env } from '../src/config/env.js';
import { pool, db } from '../src/db/client.js';
import { assessRisk, buildCandidateList, filterSuggestions, type SurveyValues } from '../src/domain/clinical/index.js';
import { TRIAL_PROFILES } from './ai-trial-profiles.js';

// Trial for İP-27 (model choice): runs ~20 fixed profiles through the real provider and prints latency, tokens, cost
// and what the K-8 filter dropped. Read-only: nothing is saved. Run by hand with a key: `npm run ai:trial`.

// Claude Haiku 5.5 prices, USD per million tokens
const HAIKU_5_5_INPUT_USD_PER_MILLION = 0.1;
const HAIKU_5_5_OUTPUT_USD_PER_MILLION = 0.5;

function costUsd(inputTokens: number, outputTokens: number): number {
  return (
    (inputTokens * HAIKU_5_5_INPUT_USD_PER_MILLION + outputTokens * HAIKU_5_5_OUTPUT_USD_PER_MILLION) / 1_000_000
  );
}

interface Row {
  name: string;
  status: 'ok' | 'timeout' | 'invalid' | 'unavailable' | 'risky' | 'no_candidates';
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  suggestions: number;
  dropped: number;
}

async function main(): Promise<void> {
  console.log(`Target database: ${env.DB_DATABASE}`);
  const apiKey = env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.log('ANTHROPIC_API_KEY is not set: the trial needs the real provider, nothing was run.');
    process.exitCode = 1;
    return;
  }

  let usage: AnthropicUsage | undefined;
  const provider: AiProvider = createAnthropicAiProvider({
    apiKey,
    model: env.AI_MODEL || DEFAULT_AI_MODEL,
    onUsage: (u) => {
      usage = u;
    },
  });
  console.log(`Model: ${env.AI_MODEL}`);

  // Same reads as plan creation (plan/create.ts), read-only
  const rules = await readClinicalRules(db);
  const library = await readCurrentLibrary(db);

  const rows: Row[] = [];
  for (const profile of TRIAL_PROFILES) {
    const survey: SurveyValues = {
      age: profile.age,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      activityLevel: profile.activityLevel,
      painRegions: profile.painRegions,
      chronicConditions: profile.chronicConditions,
      redFlags: [],
      recentSurgery: false,
      traumaHistory: false,
    };
    const row: Row = { name: profile.name, status: 'ok', latencyMs: 0, inputTokens: 0, outputTokens: 0, suggestions: 0, dropped: 0 };
    rows.push(row);

    if (assessRisk(survey, rules).kind !== 'eligible') {
      row.status = 'risky';
      continue;
    }
    const eligible = buildCandidateList(library, survey);
    const details = await readExerciseVersions(
      db,
      eligible.map((exercise) => ({ exerciseId: exercise.id, version: exercise.version })),
    );
    // Same mapping as plan/create.ts; keep in step with AiCandidate
    const candidates: AiCandidate[] = details.map((detail) => ({
      exerciseId: detail.id,
      region: detail.region,
      difficulty: detail.difficulty,
      setsMin: detail.setsMin,
      setsMax: detail.setsMax,
      repsMin: detail.repsMin,
      repsMax: detail.repsMax,
      durationMin: detail.durationMin,
      durationMax: detail.durationMax,
    }));
    if (candidates.length === 0) {
      row.status = 'no_candidates';
      continue;
    }

    const request = buildAiRequest(survey, candidates);
    const prompt = renderPrompt(request);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
    const started = Date.now();
    usage = undefined;
    try {
      const raw = await provider.suggest(prompt, request, { signal: controller.signal });
      row.latencyMs = Date.now() - started;
      const answer = parseAiAnswer(raw);
      const filtered = filterSuggestions({ suggestions: answer, exercises: library, survey, rules });
      row.suggestions = answer.length;
      if (filtered.kind === 'ok') row.dropped = filtered.droppedCount;
      else row.status = 'invalid';
    } catch (error) {
      row.latencyMs = Date.now() - started;
      const code = error instanceof AiError ? error.code : 'ERR_AI_UNAVAILABLE';
      row.status = code === 'ERR_AI_TIMEOUT' ? 'timeout' : code === 'ERR_AI_INVALID_RESPONSE' ? 'invalid' : 'unavailable';
    } finally {
      clearTimeout(timer);
    }
    const seen = usage as AnthropicUsage | undefined;
    if (seen) {
      row.inputTokens = seen.inputTokens;
      row.outputTokens = seen.outputTokens;
    }
    console.log(
      `${row.name}  ${row.status.padEnd(11)} ${String(row.latencyMs).padStart(6)} ms  in ${String(row.inputTokens).padStart(6)}  out ${String(row.outputTokens).padStart(6)}  $${costUsd(row.inputTokens, row.outputTokens).toFixed(5)}  suggestions ${row.suggestions}  dropped by K-8 ${row.dropped}`,
    );
  }

  const called = rows.filter((r) => r.status === 'ok' || r.status === 'invalid' || r.status === 'timeout' || r.status === 'unavailable');
  const sum = (pick: (r: Row) => number) => rows.reduce((total, r) => total + pick(r), 0);
  const count = Math.max(called.length, 1);
  const totalCost = costUsd(sum((r) => r.inputTokens), sum((r) => r.outputTokens));
  console.log('--- totals ---');
  console.log(`profiles ${rows.length}, calls ${called.length}, skipped (risky / no candidates) ${rows.length - called.length}`);
  console.log(`ok ${rows.filter((r) => r.status === 'ok').length}, invalid ${rows.filter((r) => r.status === 'invalid').length}, timeout ${rows.filter((r) => r.status === 'timeout').length}, unavailable ${rows.filter((r) => r.status === 'unavailable').length}`);
  console.log(`tokens in ${sum((r) => r.inputTokens)}, out ${sum((r) => r.outputTokens)}, cost $${totalCost.toFixed(5)}`);
  console.log(`dropped by K-8 ${sum((r) => r.dropped)} of ${sum((r) => r.suggestions)} suggestions`);
  console.log(
    `average per call: ${Math.round(sum((r) => r.latencyMs) / count)} ms, ${Math.round(sum((r) => r.inputTokens) / count)} in, ${Math.round(sum((r) => r.outputTokens) / count)} out, $${(totalCost / count).toFixed(5)}`,
  );
}

main()
  .catch(() => {
    // Only a fixed line: an error message could carry request or health data (K-26)
    console.log('The trial stopped with an error.');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
