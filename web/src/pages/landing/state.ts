// LA-1c "Hesap silindikten sonra" (ekranlar.md § 32.2): the account deletion page (ST-3, İP-35b) opens the landing
// page with this router state:
//   navigate(paths.landing, { replace: true, state: accountDeletedState })
// The landing page shows the "Hesabınız silindi." box once and clears the state, so a reload does not show it again.
// The deletion page must also write the signed-out session into the session cache before navigating, or the
// landing page sees a signed-in user and sends them to their start page.
export interface LandingState {
  accountDeleted?: boolean;
}

export const accountDeletedState: LandingState = { accountDeleted: true };

export function readLandingState(state: unknown): LandingState {
  if (typeof state !== 'object' || state === null) return {};
  return { accountDeleted: (state as LandingState).accountDeleted === true };
}
