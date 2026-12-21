/**
 * N3 (stage 4 nav map, fixed in stage 6 S7b): Subscription and Learning
 * preferences are opened from Settings, Profile and Speak, so a back that names
 * one parent is wrong from the others. Their back says "Back", the header's
 * default, as every other shared child page does (P6).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');

test('the shared settings pages name no parent in their back (N3)', () => {
  for (const file of ['./SubscriptionScreen.tsx', './LearningPreferencesScreen.tsx']) {
    const source = read(file);
    assert.match(source, /<ScreenHeader back=\{\{ onPress: /, `${file} lost its back; this test is stale`);
    assert.doesNotMatch(source, /label: 'Back to [A-Z]/, `${file} names a parent in its back`);
  }
});
