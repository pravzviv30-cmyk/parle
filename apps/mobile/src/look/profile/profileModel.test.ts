import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profileState, type ProfileInput } from './profileModel.ts';

const base: ProfileInput = {
  name: 'Maya', since: 'Learning French since October 2026', initial: 'M',
  stats: [
    { key: 'stage', value: 'Starter', label: 'stage', route: 'MyFrench' },
    { key: 'level', value: 'XP level 2', label: '130 XP', route: 'MyFrench' },
    { key: 'streak', value: '3 days', label: 'streak', route: 'Streak' },
  ],
  plan: { title: 'Free', line: 'Practice and review', action: 'See plans', target: 'Wall' },
  tutor: 'Émilie', preferences: 'Regular, Balanced corrections',
  memoryLocked: true, soundsLocked: true, sounds: 'One sound is ready to revisit', saved: '8 saved', help: true,
};

describe('Profile in the new look', () => {
  test('N12: a pushed page with a back and no tab bar; N13: a labelled Settings button', () => {
    const s = profileState(base);
    assert.deepEqual(s.header, { back: true, tabBar: false, settings: 'Settings' });
    const view = readFileSync(new URL('./ProfileView.tsx', import.meta.url), 'utf8');
    assert.doesNotMatch(view, /TabBar/);
    assert.match(view, /onBack=/);
    assert.match(view, /useBackToHome/);
    assert.doesNotMatch(view, /Gear/);
  });

  test('no filled button; plan card quiet; only the streak tile in sun; Cloud calm sit on the ground', () => {
    const s = profileState(base);
    assert.equal(s.primary, null);
    assert.equal(s.plan.tone, 'quiet');
    // P3: one colour moment. The view draws no sun of its own; the streak tile's tone is the only sun.
    assert.doesNotMatch(readFileSync(new URL('./ProfileView.tsx', import.meta.url), 'utf8'), /c\.sun\b/, 'ProfileView paints a second sun moment');
    assert.deepEqual(s.tiles.map((t) => t.tone), ['surface', 'surface', 'sun']);
    assert.deepEqual(s.cloud, { mood: 'calm', pose: 'sit', ground: 'ground' });
  });

  test('Learning gains the three rows that leave Speak, with their doors and locks', () => {
    const rows = profileState(base).groups[0]!.rows;
    assert.deepEqual(rows.map((r) => r.title), ['Learning preferences', 'Your tutor', 'What Émilie remembers', 'Pronunciation help', 'How your tutor works']);
    assert.deepEqual(rows.map((r) => r.open), ['LearningPreferences', 'tutorVoice', 'TutorMemory', 'SoundJourneyTile', 'TutorIntro']);
    assert.deepEqual(rows.map((r) => r.locked), [false, false, true, true, false]);
    const open = profileState({ ...base, memoryLocked: false, soundsLocked: false }).groups[0]!.rows;
    assert.ok(open.every((r) => !r.locked));
  });

  test('three groups at most; help leaves with no address; stats open their routes', () => {
    const s = profileState({ ...base, help: false });
    assert.equal(s.groups.length, 3);
    assert.deepEqual(s.groups[2]!.rows.map((r) => r.open), ['Friends', 'Policy']);
    assert.deepEqual(s.tiles.map((t) => t.open), ['stat:MyFrench', 'stat:MyFrench', 'stat:Streak']);
  });

  test('undrawn: an unread plan names no plan, the name falls back', () => {
    const s = profileState({ ...base, name: null, plan: { title: null, line: 'Checking your plan…', action: 'Compare plans', target: 'Subscription' } });
    assert.equal(s.plan.title, null);
    assert.equal(s.identity.name, 'You');
  });
});
