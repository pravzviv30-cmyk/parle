/** Delete account and Tutor memory in the new look, on fixtures (stage 6 S7b): no network, no navigation, no store. */
import type { ReactElement } from 'react';
import { DeleteAccountBody } from '../look/settings/DeleteAccountView.tsx';
import { deleteAccountState, type DeleteAccountLookInput } from '../look/settings/deleteAccountLookModel.ts';
import { TutorMemoryBody } from '../look/settings/TutorMemoryView.tsx';
import { tutorMemoryState, type TutorMemoryLookInput } from '../look/settings/tutorMemoryLookModel.ts';

const noop = () => {};
const del: DeleteAccountLookInput = { provider: 'password', deleting: false, error: null, password: '' };
const drawDelete = (input: DeleteAccountLookInput) => () =>
  <DeleteAccountBody state={deleteAccountState(input)} actions={{ keep: noop, back: noop, verify: noop }} password={input.password} setPassword={noop} />;

const memory: TutorMemoryLookInput = {
  title: 'Émilie remembers', summary: 'Émilie remembers a few things about you.', paused: false,
  facts: [
    { en: 'Has a dog called Biscuit', kind: 'Something about your life', origin: 'From a conversation' },
    { en: 'Going to Lyon in spring', kind: 'A plan', origin: 'From a conversation' },
  ],
  goals: ['Order at a bakery without switching to English'], room: true,
  empty: 'Nothing yet. Everyday interests and plans can help your tutor remember what matters for your French.',
  status: null, saving: false, correction: 'Balanced',
};
const memoryActions = {
  back: noop, pause: noop, forget: noop, removeGoal: noop, corrections: noop, empty: noop, setDraft: noop,
  addGoal: noop, edit: noop, saveEdit: noop, askClear: noop, cancelClear: noop, clear: noop,
};
const drawMemory = (input: TutorMemoryLookInput, clearing = false) => () =>
  <TutorMemoryBody state={tutorMemoryState(input)} actions={memoryActions} clearing={clearing} editing={null} draft="" />;

export const ACCOUNT_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-delete-password': { label: 'Delete account: password account', render: drawDelete({ ...del, password: 'secret' }) },
  'look-delete-wrong-password': { label: 'Delete account: wrong password', render: drawDelete({ ...del, password: 'secret', error: 'That password is not right. Try again.' }) },
  'look-delete-verifying': { label: 'Delete account: verifying', render: drawDelete({ ...del, password: 'secret', deleting: true }) },
  'look-delete-google': { label: 'Delete account: Google', render: drawDelete({ ...del, provider: 'google' }) },
  'look-delete-apple': { label: 'Delete account: Apple', render: drawDelete({ ...del, provider: 'apple' }) },
  'look-delete-network': { label: 'Delete account: network failure (Google)', render: drawDelete({ ...del, provider: 'google', error: 'We could not reach Luvani. Check your connection and try again.' }) },
  'look-memory': { label: 'Tutor memory', render: drawMemory(memory) },
  'look-memory-empty': { label: 'Tutor memory: nothing yet', render: drawMemory({ ...memory, facts: [] }) },
  'look-memory-save-failed': { label: 'Tutor memory: a change not saved', render: drawMemory({ ...memory, status: 'Your memory change could not be saved. It has not been applied. Try again.' }) },
  'look-memory-clear': { label: 'Tutor memory: clear remembered details?', render: drawMemory(memory, true) },
};
