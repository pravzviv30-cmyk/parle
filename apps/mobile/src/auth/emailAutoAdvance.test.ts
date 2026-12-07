import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

for (const name of ['SignInScreen.tsx', 'SignUpScreen.tsx']) {
  test(`${name} advances email only on explicit Next to the native password input and hides its action during keyboard use`, () => {
    const screen = readFileSync(new URL(name, import.meta.url), 'utf8');
    assert.doesNotMatch(screen, /useEmailAutoAdvance|emailAdvance/, 'Typing must never steal focus');
    assert.match(screen, /ref=\{emailRef\}/);
    assert.match(screen, /returnKeyType="next"/);
    assert.match(screen, /ref=\{passwordRef\}/);
    assert.match(screen, /submitBehavior="submit"/);
    assert.match(screen, /passwordRef\.current\?\.focus\(\)/);
    assert.match(screen, /footer=/);
    assert.match(screen, /!keyboardVisible/);
    assert.doesNotMatch(screen, /actionInScroll/, 'C2 primary actions must remain in the safe-area footer');
    assert.match(screen, /automaticallyAdjustKeyboardInsets/);
  });
}
