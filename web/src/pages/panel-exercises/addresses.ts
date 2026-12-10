import { generatePath } from 'react-router';
import { paths } from '../../routes.ts';

export function detailAddress(id: number, version?: number): string {
  const base = generatePath(paths.panel.exerciseDetail, { exerciseId: String(id) });
  return version === undefined ? base : `${base}?version=${version}`;
}

export function editAddress(id: number): string {
  return generatePath(paths.panel.exerciseEdit, { exerciseId: String(id) });
}

// A path parameter that is not a whole number above 0 names no exercise
export function parseId(text: string | undefined): number | null {
  if (text === undefined || !/^\d+$/.test(text)) return null;
  const value = Number(text);
  return value >= 1 ? value : null;
}
