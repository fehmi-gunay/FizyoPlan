// TEMPORARY: the real session (sign-in, JWT cookie, role) arrives in İP-07b. Until then the shells use these
// fixed values from design/ekranlar.md § 1.1 so they can be built and checked. İP-07b replaces this file.
import type { PanelRole } from '../routes.ts';

export interface PlaceholderSession {
  signedIn: boolean;
  userName: string;
  panelRole: PanelRole;
  panelUserName: string;
}

export const placeholderSession: PlaceholderSession = {
  signedIn: true,
  userName: 'Ayşe Yılmaz',
  panelRole: 'expert',
  panelUserName: 'Dr. Fzt. Elif Kara',
};
