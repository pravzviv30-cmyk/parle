/**
 * Stage 6 S7a (audit C1): delete-account re-authentication lives in one
 * controller, `useDeleteAccount`, that Settings renders today and the rebuilt
 * Delete account page renders in S7b. The actions run here with fakes; the
 * behaviour is the one Settings had inline (F490, F491).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { AuthResult } from '../auth/types.ts';
import { deleteAccountActions } from './useDeleteAccount.ts';

function rig(opts: { deleting?: boolean; password?: string; answer?: AuthResult } = {}) {
  const log: string[] = [];
  const asked: (string | undefined)[] = [];
  let resolve: (result: AuthResult) => void = () => {};
  const actions = deleteAccountActions({
    deleting: opts.deleting ?? false,
    deletePassword: opts.password ?? 'secret-test',
    setDeleting: (value) => { log.push(`deleting:${value}`); },
    setDeleteError: (value) => { log.push(`error:${value}`); },
    setDeletePassword: (value) => { log.push(`password:${value}`); },
    onDeleteAccount: (reauthentication) => {
      asked.push(reauthentication);
      return new Promise<AuthResult>((done) => { resolve = done; });
    },
  });
  const answer = async (result: AuthResult) => { resolve(result); await Promise.resolve(); await Promise.resolve(); };
  return { actions, log, asked, answer };
}

describe('delete-account re-authentication (stage 6 S7a)', () => {
  test('forgetting the draft clears both halves, the password and the last reason (F490)', () => {
    const r = rig();
    r.actions.forgetDeleteDraft();
    assert.deepEqual(r.log, ['password:', 'error:null']);
  });

  test('a password account sends its password; any other sends nothing', () => {
    const password = rig({ password: 'secret-test' });
    password.actions.verifyAndDelete(true);
    assert.deepEqual(password.asked, ['secret-test']);
    const other = rig({ password: 'typed-anyway' });
    other.actions.verifyAndDelete(false);
    assert.deepEqual(other.asked, [undefined]);
  });

  test('verifying turns busy and clears the old reason before it asks', () => {
    const r = rig();
    r.actions.verifyAndDelete(true);
    assert.deepEqual(r.log, ['deleting:true', 'error:null']);
    assert.equal(r.asked.length, 1);
  });

  test('a second tap while one is in flight asks nothing', () => {
    const r = rig({ deleting: true });
    r.actions.verifyAndDelete(true);
    assert.deepEqual(r.asked, []);
    assert.deepEqual(r.log, []);
  });

  test('a refusal shows its own reason and lets the learner try again', async () => {
    const r = rig();
    r.actions.verifyAndDelete(true);
    await r.answer({ ok: false, message: 'That password did not match.' });
    assert.deepEqual(r.log, ['deleting:true', 'error:null', 'error:That password did not match.', 'deleting:false']);
  });

  test('a success stays busy: the account is gone and the screen goes with it', async () => {
    const r = rig();
    r.actions.verifyAndDelete(true);
    await r.answer({ ok: true });
    assert.deepEqual(r.log, ['deleting:true', 'error:null']);
  });

  test('Settings renders the controller and no longer asks to delete itself', () => {
    const settings = readFileSync(new URL('./SettingsScreen.tsx', import.meta.url), 'utf8');
    assert.match(settings, /= useDeleteAccount\(onDeleteAccount\);/);
    assert.doesNotMatch(settings, /onDeleteAccount\(hasPassword|setDeleting\(|useState<string \| null>\(null\);\s*\n\s*const \[deletePassword/);
    assert.match(settings, /onPress=\{\(\) => verifyAndDelete\(hasPassword\)\}/);
  });
});
