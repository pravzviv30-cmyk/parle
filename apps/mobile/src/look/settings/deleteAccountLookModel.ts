/**
 * Delete account in the new look (stage 6 S7b, contract point 8). A full page:
 * "Keep my account" is the page primary and leaves, forgetting the draft;
 * "Verify and delete permanently" is a quiet danger link that only calls
 * `settings/useDeleteAccount.ts`'s verifyAndDelete. The words are the old
 * sheet's (`settings/SettingsScreen.tsx` delete sheet), unchanged. Imports no
 * React and no React Native.
 */
import type { CloudGround, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export const DELETE_TITLE = 'Delete your account?';
export const DELETE_BODY = 'This permanently removes your sign-in, conversations turned into practice, progress, and remaining minutes. It cannot be undone. Cancel an App Store or Google Play subscription in the store; deleting your Luvani account does not cancel it.';
export const KEEP_ACCOUNT = 'Keep my account';
export const VERIFY_DELETE = 'Verify and delete permanently';
export const VERIFYING = 'Verifying…';
export const PASSWORD_LABEL = 'Confirm with your password';
export const PASSWORD_PLACEHOLDER = 'Your password';
const REAUTH: Readonly<Record<string, string>> = {
  google: 'Google will ask you to sign in again before anything is deleted.',
  apple: 'Apple will ask you to sign in again before anything is deleted.',
};

export type DeleteAccountLookInput = {
  /** The signed-in account's provider, as SettingsScreen reads it (`user?.provider`). */
  provider: string | null | undefined;
  deleting: boolean;
  /** The message `useDeleteAccount` returned: a wrong password or a network failure alike. */
  error: string | null;
  password: string;
};

export type DeleteAccountState = {
  title: string;
  body: string;
  hasPassword: boolean;
  primary: { label: string; waiting: boolean };
  remove: { label: string; danger: true; disabled: boolean };
  /** The password field, for a password account only; its error sits under it. */
  field: { label: string; placeholder: string; error: string | null } | null;
  /** Google or Apple: what happens instead of a field. */
  reauth: string | null;
  /** The error when there is no field to carry it. */
  trouble: string | null;
  cloud: { mood: CloudMood; pose: CloudPose; ground: CloudGround };
};

export function deleteAccountState(input: DeleteAccountLookInput): DeleteAccountState {
  const hasPassword = input.provider === 'password';
  return {
    title: DELETE_TITLE,
    body: DELETE_BODY,
    hasPassword,
    primary: { label: KEEP_ACCOUNT, waiting: input.deleting },
    remove: { label: input.deleting ? VERIFYING : VERIFY_DELETE, danger: true, disabled: input.deleting || (hasPassword && input.password.length === 0) },
    field: hasPassword ? { label: PASSWORD_LABEL, placeholder: PASSWORD_PLACEHOLDER, error: input.error } : null,
    reauth: (input.provider && REAUTH[input.provider]) ?? null,
    trouble: hasPassword ? null : input.error,
    // The page stays its ground colour; only Cloud and the field say something went wrong.
    cloud: input.error !== null ? { mood: 'oops', pose: 'stand', ground: 'ground' } : { mood: 'calm', pose: 'sit', ground: 'ground' },
  };
}

/** What each control does. Every way out forgets the draft first (F490). */
export function deleteAccountLookActions(io: {
  forgetDeleteDraft: () => void;
  verifyAndDelete: (hasPassword: boolean) => void;
  leave: () => void;
  hasPassword: boolean;
  /** While the delete runs, the header back stays put: the answer lands on this page. */
  deleting: boolean;
}) {
  const keep = () => { io.forgetDeleteDraft(); io.leave(); };
  return { keep, back: () => { if (!io.deleting) keep(); }, verify: () => io.verifyAndDelete(io.hasPassword) };
}
