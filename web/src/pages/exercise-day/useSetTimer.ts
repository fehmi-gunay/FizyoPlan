import { useCallback, useEffect, useRef, useState } from 'react';

// Set timer of a timed exercise (ekranlar.md § 10.2). No sound. It runs on the clock (end time), not on counted ticks,
// so a background tab or a slow frame does not make it drift. The caller gives it a `key` per exercise, so a new
// exercise starts a new timer.
export type TimerPhase = 'idle' | 'running' | 'paused' | 'setDone' | 'finished';

interface TimerState {
  phase: TimerPhase;
  // 1-based
  set: number;
  remainingMs: number;
}

const TICK_MS = 200;

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export interface SetTimer {
  phase: TimerPhase;
  set: number;
  // Whole seconds left, rounded up so "0:00" shows only when the set is over
  seconds: number;
  start: () => void;
  pause: () => void;
  reset: () => void;
}

export function useSetTimer(sets: number, durationSeconds: number): SetTimer {
  const durationMs = durationSeconds * 1000;
  const [state, setState] = useState<TimerState>({ phase: 'idle', set: 1, remainingMs: durationMs });
  const endAt = useRef(0);

  useEffect(() => {
    if (state.phase !== 'running') return;
    const id = window.setInterval(() => {
      const left = endAt.current - Date.now();
      setState((previous) => {
        if (previous.phase !== 'running') return previous;
        if (left > 0) return { ...previous, remainingMs: left };
        return { phase: previous.set >= sets ? 'finished' : 'setDone', set: previous.set, remainingMs: 0 };
      });
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [state.phase, sets]);

  const start = useCallback(() => {
    if (state.phase === 'running' || state.phase === 'finished') return;
    // From "N. set bitti": the next set at full length; from idle or paused: what is left
    const fromSetDone = state.phase === 'setDone';
    const left = fromSetDone ? durationMs : state.remainingMs;
    endAt.current = Date.now() + left;
    setState({ phase: 'running', set: fromSetDone ? state.set + 1 : state.set, remainingMs: left });
  }, [durationMs, state]);

  const pause = useCallback(() => {
    if (state.phase !== 'running') return;
    setState({ phase: 'paused', set: state.set, remainingMs: Math.max(0, endAt.current - Date.now()) });
  }, [state]);

  const reset = useCallback(() => {
    setState({ phase: 'idle', set: 1, remainingMs: durationMs });
  }, [durationMs]);

  return { phase: state.phase, set: state.set, seconds: Math.ceil(state.remainingMs / 1000), start, pause, reset };
}
