import { useState } from 'react';

import type { AuthResult } from '../auth/types.ts';

type DeleteAccount = (reauthentication?: string) => Promise<AuthResult>;

/**
 * Delete-account re-authentication (stage 6 S7a, audit C1), moved out of
 * `SettingsScreen.tsx` with no change in what it does, so the old sheet and the
 * rebuilt Delete account page render the same draft and the same verify step.
 * The actions take their state as arguments, so `deleteAccount.test.ts` runs
 * them with fakes.
 */
export function deleteAccountActions(io: {
  deleting: boolean;
  deletePassword: string;
  setDeleting: (value: boolean) => void;
  setDeleteError: (value: string | null) => void;
  setDeletePassword: (value: string) => void;
  onDeleteAccount: DeleteAccount;
}) {
  /**
   * Everything the last visit to the delete sheet left behind, forgotten.
   *
   * One door rather than a line repeated at each exit, because the draft has
   * two halves and only one of them was being cleared: the password went on
   * every exit and the reason stayed, so the sheet reopened with a red sentence
   * accusing the learner of a failure that had not happened yet, on the most
   * consequential question this app asks (F490). A single function is the shape
   * that cannot go half done again.
   */
  const forgetDeleteDraft = () => {
    io.setDeletePassword('');
    io.setDeleteError(null);
  };

  /**
   * Verify and delete. A password account sends its password; Google, Apple and
   * demo accounts send nothing and the adapter asks them to sign in again. A
   * refusal keeps the page with its reason; a success leaves it busy, because
   * the account is gone and the screen goes with it.
   */
  const verifyAndDelete = (hasPassword: boolean) => {
    if (io.deleting) return;
    io.setDeleting(true);
    io.setDeleteError(null);
    void io.onDeleteAccount(hasPassword ? io.deletePassword : undefined).then((result) => {
      if (!result.ok) {
        io.setDeleteError(result.message);
        io.setDeleting(false);
      }
    });
  };

  return { forgetDeleteDraft, verifyAndDelete };
}

/** The delete-account draft and its actions, for whichever view draws the page. */
export function useDeleteAccount(onDeleteAccount: DeleteAccount) {
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  return {
    deleting, deleteError, deletePassword, setDeletePassword,
    ...deleteAccountActions({ deleting, deletePassword, setDeleting, setDeleteError, setDeletePassword, onDeleteAccount }),
  };
}
