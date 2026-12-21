/**
 * What the new-look Delete account page reads (stage 6 S7b): whether the
 * account has a password, read as `SettingsScreen.tsx` reads it
 * (`user?.provider`). Kept outside `look/` because it reaches auth
 * (look/importBan.test.ts). The delete itself stays in `useDeleteAccount.ts`.
 */
import { useAuth } from '../auth/useAuth.tsx';

export function useDeleteAccountLookData(): { provider: string | null } {
  const { user } = useAuth();
  return { provider: user?.provider ?? null };
}
