// Which visits of the PL-1 address may send the plan request by themselves.
// A visit made by navigating inside the app (a "Plan oluştur" button, a link) has its own history key; a reload, a
// back/forward step to the same entry, or a typed or bookmarked address must not send the request again. So a key
// is used once (kept in sessionStorage, which survives a reload) and the key "default" (first document load) never.
const STORAGE_KEY = 'fizyoplan.planRequestEntries';

function readUsed(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function mayStartByItself(locationKey: string): boolean {
  return locationKey !== 'default' && !readUsed().includes(locationKey);
}

export function markEntryUsed(locationKey: string): void {
  try {
    // Only the last few entries matter
    const used = [...readUsed(), locationKey].slice(-20);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(used));
  } catch {
    // Storage blocked: the worst case is an entry frame after a reload, which is the safe side
  }
}
