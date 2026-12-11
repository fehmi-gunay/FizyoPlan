import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  approveExerciseBody,
  detailQuery,
  examples,
  exerciseBody,
  exerciseResponse,
  listQuery,
  listResponse,
  optionsResponse,
  updateExerciseBody,
  versionConflictResponse,
} from '../../src/panel-exercises/contract.js';

// docs/api/panel-exercises.md is the contract the page builds against: every example is valid and is in the doc.

function docJsonBlocks(): unknown[] {
  const text = readFileSync(new URL('../../../docs/api/panel-exercises.md', import.meta.url), 'utf8');
  return [...text.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((match) => JSON.parse(match[1] ?? 'null') as unknown);
}

describe('panel-exercises contract', () => {
  it('parses every response example', () => {
    expect(listResponse.parse(examples.list)).toEqual(examples.list);
    expect(optionsResponse.parse(examples.options)).toEqual(examples.options);
    expect(exerciseResponse.parse(examples.exercise)).toEqual(examples.exercise);
    expect(exerciseResponse.parse(examples.pendingExercise)).toEqual(examples.pendingExercise);
    expect(versionConflictResponse.parse(examples.versionConflict)).toEqual(examples.versionConflict);
  });

  it('parses every request example', () => {
    expect(listQuery.parse(examples.listQuery).pageSize).toBe(20);
    expect(exerciseBody.safeParse(examples.createBody).success).toBe(true);
    expect(updateExerciseBody.safeParse(examples.updateBody).success).toBe(true);
    expect(approveExerciseBody.safeParse(examples.approveBody).success).toBe(true);
  });

  it('has every example in the doc as the same JSON', () => {
    const blocks = docJsonBlocks();
    for (const [name, example] of Object.entries(examples)) {
      expect(blocks, `example ${name} missing in the doc`).toContainEqual(example);
    }
  });

  it('rejects bodies outside the doc limits', () => {
    const ok = examples.createBody;
    const bad = (patch: Record<string, unknown>) => exerciseBody.safeParse({ ...ok, ...patch }).success;
    expect(bad({ name: '' })).toBe(false);
    expect(bad({ name: 'x'.repeat(101) })).toBe(false);
    expect(bad({ description: 'x'.repeat(2001) })).toBe(false);
    expect(bad({ steps: '   ' })).toBe(false);
    // KAPSAM § 6: only /videolar/<name>.mp4 on our own server (K-16 content)
    expect(bad({ videoUrl: 'https://video.example/a.mp4' })).toBe(false);
    expect(bad({ videoUrl: 'http://video.example/a.mp4' })).toBe(false);
    expect(bad({ videoUrl: 'video.example/a.mp4' })).toBe(false);
    expect(bad({ videoUrl: '/baska/a.mp4' })).toBe(false);
    expect(bad({ videoUrl: '/videolar/A.mp4' })).toBe(false);
    expect(bad({ videoUrl: '/videolar/a b.mp4' })).toBe(false);
    expect(bad({ videoUrl: '/videolar/a.webm' })).toBe(false);
    expect(bad({ videoUrl: '/videolar/-a.mp4' })).toBe(false);
    expect(bad({ videoUrl: '/videolar/a--b.mp4' })).toBe(false);
    expect(bad({ videoUrl: '/videolar/../a.mp4' })).toBe(false);
    expect(bad({ videoUrl: '/videolar/kopru-kurma.mp4' })).toBe(true);
    expect(bad({ videoUrl: '/videolar/kopru-2.mp4' })).toBe(true);
    expect(bad({ videoUrl: '' })).toBe(false);
    expect(bad({ region: 'hip' })).toBe(false);
    expect(bad({ difficulty: 'extreme' })).toBe(false);
    expect(bad({ measure: 'distance' })).toBe(false);
    expect(bad({ sets: { min: 0, max: 3 } })).toBe(false);
    expect(bad({ sets: { min: 1.5, max: 3 } })).toBe(false);
    expect(bad({ sets: { min: 4, max: 3 } })).toBe(false);
    expect(bad({ contraindications: 'osteoporosis' })).toBe(false);
    expect(bad({ contraindications: [] })).toBe(true);
    expect(bad({ contraindications: ['osteoporosis', 'osteoporosis'] })).toBe(false);
    expect(bad({ contraindications: ['osteoporosis', 'rheumatoid_arthritis'] })).toBe(true);
  });

  it('marks both boxes of a reversed range', () => {
    const result = exerciseBody.safeParse({ ...examples.createBody, sets: { min: 4, max: 3 } });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path.join('.')) ?? [];
    expect(paths).toContain('sets.min');
    expect(paths).toContain('sets.max');
  });

  it('needs baseVersion to update and approve, and never reads role, approved or version (K-2)', () => {
    const withoutBase: Record<string, unknown> = { ...examples.updateBody };
    delete withoutBase['baseVersion'];
    expect(updateExerciseBody.safeParse(withoutBase).success).toBe(false);
    expect(approveExerciseBody.safeParse({}).success).toBe(false);
    expect(updateExerciseBody.safeParse({ ...examples.updateBody, baseVersion: 0 }).success).toBe(false);
    const parsed = exerciseBody.parse({ ...examples.createBody, role: 'admin', approved: true, version: 9 });
    expect(parsed).not.toHaveProperty('role');
    expect(parsed).not.toHaveProperty('approved');
    expect(parsed).not.toHaveProperty('version');
  });

  it('limits the list query', () => {
    expect(listQuery.safeParse({ pageSize: '51' }).success).toBe(false);
    expect(listQuery.safeParse({ page: '0' }).success).toBe(false);
    expect(listQuery.safeParse({ approval: 'maybe' }).success).toBe(false);
    expect(listQuery.safeParse({ q: 'x'.repeat(101) }).success).toBe(false);
    expect(listQuery.parse({}).approval).toBe('all');
    expect(detailQuery.safeParse({ version: '0' }).success).toBe(false);
  });

  it('carries no person data of users (K-19)', () => {
    const text = JSON.stringify(examples);
    for (const key of ['"email"', '"firstName"', '"lastName"', '"birthDate"']) expect(text).not.toContain(key);
  });
});
