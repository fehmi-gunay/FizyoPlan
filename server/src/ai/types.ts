// The AI seam (KAPSAM § 4.4 K-5, K-6; § 8 privacy). The plan area talks to an `AiProvider`; the real provider arrives
// in İP-28. Nothing in this folder imports Express, Drizzle or the database.

/**
 * One exercise the AI may choose from (K-6: id, region, difficulty and the set / rep / duration limits). `measure` is
 * exercise data, not user data. Only the range of the exercise's own measure is filled; the other range is null.
 */
export interface AiCandidate {
  exerciseId: number;
  measure: 'reps' | 'duration';
  region: 'lower_back' | 'neck' | 'shoulder' | 'knee';
  difficulty: 'easy' | 'medium' | 'hard';
  setsMin: number;
  setsMax: number;
  repsMin: number | null;
  repsMax: number | null;
  durationMin: number | null;
  durationMax: number | null;
}

/**
 * Everything that may leave the server (K-6): age, height, weight, activity level, pain regions, chronic conditions
 * and the candidate list. No name, email, birth date, user id or free text: a field is added here only with a KAPSAM
 * change. `buildAiRequest` is the only place that makes one.
 */
export interface AiPlanRequest {
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: 'low' | 'medium' | 'high';
  painRegions: string[];
  chronicConditions: string[];
  candidates: AiCandidate[];
}

/** The prompt sent to the model: the versioned template filled with the request. */
export interface AiPrompt {
  version: string;
  system: string;
  user: string;
}

export interface AiCallOptions {
  /** Aborted when the 30-second limit passes (K-6). */
  signal: AbortSignal;
}

/**
 * A provider returns the model's parsed JSON answer, unchecked (`unknown`): the schema check (`parseAiAnswer`) is done
 * by the caller, so no provider can skip it.
 */
export interface AiProvider {
  suggest(prompt: AiPrompt, request: AiPlanRequest, options: AiCallOptions): Promise<unknown>;
}

export type AiErrorCode = 'ERR_AI_TIMEOUT' | 'ERR_AI_INVALID_RESPONSE' | 'ERR_AI_UNAVAILABLE';

/** What a provider throws on purpose. The message is only the code: nothing from the request or answer travels with it. */
export class AiError extends Error {
  readonly code: AiErrorCode;
  constructor(code: AiErrorCode) {
    super(code);
    this.name = 'AiError';
    this.code = code;
  }
}
