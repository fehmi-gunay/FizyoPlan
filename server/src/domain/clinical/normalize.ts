// One way to compare list keys (red flags, chronic conditions, contraindications, regions, activity levels):
// Unicode NFC, trimmed, lower-cased. See the matching rule in the header of rule-data.ts.
export function normalizeKey(value: string): string {
  return value.normalize('NFC').trim().toLowerCase().normalize('NFC');
}

export function sameKey(a: string, b: string): boolean {
  return normalizeKey(a) === normalizeKey(b);
}

export function includesKey(list: readonly string[], value: string): boolean {
  const wanted = normalizeKey(value);
  return list.some((item) => normalizeKey(item) === wanted);
}

/** True when the two lists share at least one key. */
export function overlapsKeys(a: readonly string[], b: readonly string[]): boolean {
  const set = new Set(a.map(normalizeKey));
  return b.some((item) => set.has(normalizeKey(item)));
}
