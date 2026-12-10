// Pure part of the unsaved-changes guard, so the rule can be checked without a browser.
export interface GuardState {
  // The form has changes that are not saved
  dirty: boolean;
  // The page said "saved": the next way out is allowed
  saved: boolean;
}

interface Place {
  pathname: string;
}

// Block a way out of the page while the form is dirty and not saved. A change that stays on the same page (e.g. the
// query) is not a way out.
export function shouldBlock(state: GuardState, current: Place, next: Place): boolean {
  return state.dirty && !state.saved && current.pathname !== next.pathname;
}
