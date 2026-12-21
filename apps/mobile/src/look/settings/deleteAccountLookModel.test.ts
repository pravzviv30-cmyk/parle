import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deleteAccountLookActions, deleteAccountState, type DeleteAccountLookInput } from './deleteAccountLookModel.ts';

const base: DeleteAccountLookInput = { provider: 'password', deleting: false, error: null, password: '' };
const view = () => readFileSync(new URL('./DeleteAccountView.tsx', import.meta.url), 'utf8');

function spy() {
  const calls: string[] = [];
  return {
    calls,
    io: {
      forgetDeleteDraft: () => { calls.push('forget'); },
      verifyAndDelete: (hasPassword: boolean) => { calls.push(`verify:${hasPassword}`); },
      leave: () => { calls.push('leave'); },
    },
  };
}

describe('Delete account in the new look', () => {
  test('Keep my account is the page primary; delete is a quiet danger link', () => {
    const s = deleteAccountState(base);
    assert.equal(s.primary.label, 'Keep my account');
    assert.equal(s.remove.label, 'Verify and delete permanently');
    assert.equal(s.remove.danger, true);
    assert.match(view(), /primary=\{\{ label: s\.primary\.label/);
    assert.match(view(), /<LinkButton danger/);
  });

  test('the delete link calls verifyAndDelete only', () => {
    const { calls, io } = spy();
    deleteAccountLookActions({ ...io, hasPassword: true, deleting: false }).verify();
    assert.deepEqual(calls, ['verify:true']);
    const google = spy();
    deleteAccountLookActions({ ...google.io, hasPassword: false, deleting: false }).verify();
    assert.deepEqual(google.calls, ['verify:false']);
  });

  test('leaving clears the password: Keep my account and the plain back both forget the draft', () => {
    for (const leaveBy of ['keep', 'back'] as const) {
      const { calls, io } = spy();
      deleteAccountLookActions({ ...io, hasPassword: true, deleting: false })[leaveBy]();
      assert.deepEqual(calls, ['forget', 'leave']);
    }
    assert.match(view(), /beforeRemove/);
  });

  test('a wrong password: the error sits under the field, Cloud oops stands, no page turns red', () => {
    const s = deleteAccountState({ ...base, password: 'x', error: 'That password is not right.' });
    assert.equal(s.field?.error, 'That password is not right.');
    assert.equal(s.trouble, null);
    assert.deepEqual(s.cloud, { mood: 'oops', pose: 'stand', ground: 'ground' });
    assert.doesNotMatch(view(), /backgroundColor:\s*c\.error/);
  });

  test('Google and Apple show a line and no field; their error has no field', () => {
    for (const provider of ['google', 'apple'] as const) {
      const s = deleteAccountState({ ...base, provider, error: 'Could not reach the server.' });
      assert.equal(s.field, null);
      assert.match(s.reauth ?? '', provider === 'google' ? /^Google will ask/ : /^Apple will ask/);
      assert.equal(s.trouble, 'Could not reach the server.');
      assert.equal(s.remove.disabled, false);
    }
  });

  test('Verifying… turns both off', () => {
    const s = deleteAccountState({ ...base, password: 'secret', deleting: true });
    assert.equal(s.remove.label, 'Verifying…');
    assert.equal(s.remove.disabled, true);
    assert.equal(s.primary.waiting, true);
  });

  test('a password account cannot verify an empty field; the store line is said; Cloud calm sits', () => {
    const s = deleteAccountState(base);
    assert.equal(s.remove.disabled, true);
    assert.equal(deleteAccountState({ ...base, password: 'p' }).remove.disabled, false);
    assert.match(s.body, /deleting your Luvani account does not cancel it/);
    assert.deepEqual(s.cloud, { mood: 'calm', pose: 'sit', ground: 'ground' });
  });
});

describe('the delete page after the S7b push review (stage 6 step 4)', () => {
  test('a cold-opened delete page still leaves, and the header back does nothing while the delete runs (F1514)', () => {
    const { calls, io } = spy();
    deleteAccountLookActions({ ...io, hasPassword: true, deleting: true }).back();
    assert.deepEqual(calls, [], 'the header back left while the account was being deleted');
    const idle = spy();
    deleteAccountLookActions({ ...idle.io, hasPassword: true, deleting: false }).back();
    assert.deepEqual(idle.calls, ['forget', 'leave']);
    const src = view();
    assert.match(src, /const leave = useBackToHome\(\);/, 'the page leaves by goBack alone, which does nothing when it was opened cold');
    assert.doesNotMatch(src, /nav\.goBack\(\)/);
    assert.match(src, /deleting: draft\.deleting/);
  });
});
