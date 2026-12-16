import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEF_COPY, leadLine, lessHelpShown, sceneBrief, sceneMark, speakCloud, speakPrimary, speakSections, speakState, SPEAK_MOVED_TILES } from './speakModel.ts';

describe('Speak in the new look (board Tabs, Speak cells; Hero Speak)', () => {
  test('the state follows the old tab: history first, then the away card, then free time used', () => {
    assert.equal(speakState({ history: 'loading', offlineShown: true, outOfTime: true }), 'loading');
    assert.equal(speakState({ history: 'unread', offlineShown: false, outOfTime: false }), 'unread');
    assert.equal(speakState({ history: 'ready', offlineShown: true, outOfTime: true }), 'offline');
    assert.equal(speakState({ history: 'ready', offlineShown: false, outOfTime: true }), 'outOfTime');
    assert.equal(speakState({ history: 'ready', offlineShown: false, outOfTime: false }), 'ready');
  });

  test('Cloud: speak sit on the sun lead; oops sit when the tutor cannot connect; none while loading (P5)', () => {
    assert.deepEqual(speakCloud('ready'), { mood: 'speak', pose: 'sit', ground: 'sun' });
    assert.deepEqual(speakCloud('offline'), { mood: 'oops', pose: 'sit', ground: 'sun' });
    assert.deepEqual(speakCloud('outOfTime'), { mood: 'calm', pose: 'sit', ground: 'surface' });
    assert.equal(speakCloud('loading'), null);
    assert.equal(speakCloud('unread'), null);
  });

  test('one filled button at most: Start in the lead; under P1 "Check again" is the filled one when the tutor cannot connect', () => {
    assert.deepEqual(speakPrimary('ready'), { kind: 'start', in: 'lead' });
    assert.deepEqual(speakPrimary('outOfTime'), { kind: 'start', in: 'lead' });
    assert.deepEqual(speakPrimary('offline'), { kind: 'checkAgain', in: 'lead' });
    assert.deepEqual(speakPrimary('unread'), { kind: 'reloadHistory', in: 'footer' });
    assert.equal(speakPrimary('loading'), null);
  });
  test('with the scene brief in the lead, Start is pinned in the lower third so the brief never pushes it off the first screen (design review, R6)', () => {
    assert.deepEqual(speakPrimary('ready', true), { kind: 'start', in: 'footer' });
    assert.deepEqual(speakPrimary('outOfTime', true), { kind: 'start', in: 'footer' });
    assert.deepEqual(speakPrimary('offline', true), { kind: 'checkAgain', in: 'lead' });
  });

  test('"Same scene, a bit less help" is off when locked (Free), on when the plan has it', () => {
    assert.equal(lessHelpShown(null), false);
    assert.equal(lessHelpShown({ locked: true }), false);
    assert.equal(lessHelpShown({ locked: false }), true);
  });

  test('scenes are a joined path: done tick, next in sun, ahead plain', () => {
    assert.equal(sceneMark('earned'), 'done');
    assert.equal(sceneMark('here'), 'next');
    assert.equal(sceneMark('ahead'), 'ahead');
  });

  test('below the fold: scenes, less help, talk about anything, the library (S3b), then tutor and minutes as one card; the three tiles left for Profile', () => {
    assert.deepEqual(speakSections('ready'), ['lead', 'scenes', 'lessHelp', 'talk', 'library', 'tutorAndMinutes']);
    assert.deepEqual(speakSections('offline'), ['away', 'scenes', 'lessHelp', 'talk', 'library', 'tutorAndMinutes']);
    assert.deepEqual(speakSections('outOfTime'), ['outOfTime', 'lead', 'scenes', 'lessHelp', 'talk', 'library', 'tutorAndMinutes']);
    assert.deepEqual(speakSections('loading'), ['loading']);
    assert.deepEqual(speakSections('unread'), ['unread', 'cafe', 'library'], 'the library needs no history, so an unread history keeps it');
    for (const s of ['ready', 'offline', 'outOfTime'] as const) assert.ok(!speakSections(s).some((x) => (SPEAK_MOVED_TILES as readonly string[]).includes(x)));
  });
});

describe('Speak\'s lead line', () => {
  test('the length and the minutes note are sentences of their own, before the mode\'s line', () => {
    const helper = 'You talk, Émilie answers out loud.';
    assert.equal(leadLine({ minutes: 'About 3 minutes', uses: 'Uses live minutes', helper }), 'About 3 minutes. Uses live minutes. You talk, Émilie answers out loud.');
    assert.equal(leadLine({ minutes: null, uses: 'Uses live minutes', helper }), 'Uses live minutes. You talk, Émilie answers out loud.');
    assert.equal(leadLine({ minutes: null, uses: 'Uses live minutes', helper: '' }), 'Uses live minutes.');
  });
});

describe('Speak\'s brief (S3b, Hablo\'s two blocks): the scenario, the goal and the lines you will need', () => {
  test('a scene gives its roles, its goal and up to three lines with their English', () => {
    const brief = sceneBrief('mission:cafe');
    assert.ok(brief !== null);
    assert.equal(brief.scenario, 'A customer ordering a coffee and something to eat. With Karim, the barista.');
    assert.equal(brief.goal, 'Order a drink and something to eat, then pay and leave.');
    assert.deepEqual(brief.lines, [
      { fr: "Bonjour, un café s'il vous plaît", en: 'Hello, a coffee please' },
      { fr: 'Je peux payer par carte ?', en: 'Can I pay by card?' },
      { fr: 'Bonne journée !', en: 'Have a good day!' },
    ]);
  });
  test('a conversation with no scene behind it has no brief', () => {
    assert.equal(sceneBrief(undefined), null);
    assert.equal(sceneBrief('mission:nope'), null);
  });
  test('the block labels', () => {
    assert.deepEqual(BRIEF_COPY, { scenario: 'Scenario', goal: 'Goal', lines: 'Lines you’ll need' });
  });
});
