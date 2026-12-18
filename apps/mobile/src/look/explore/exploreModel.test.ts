import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { LIBRARY_COPY, libraryRows, exploreCloud, explorePrimary, exploreState, filtersShown, FURTHER_SHOWN, furtherPill, lockSpokenFor, practiceIcon, prepareRow, TOPIC_TONES } from './exploreModel.ts';
import { lockSpoken, unlockPlanName } from '../../access/featureAccess.ts';

describe('Explore in the new look (board Tabs, Explore cells)', () => {
  test('browse, results or nothing found', () => {
    assert.equal(exploreState({ searching: false, narrowing: false, nothingFound: false }), 'browse');
    assert.equal(exploreState({ searching: true, narrowing: true, nothingFound: false }), 'results');
    assert.equal(exploreState({ searching: true, narrowing: true, nothingFound: true }), 'nothing');
    assert.equal(exploreState({ searching: false, narrowing: true, nothingFound: true }), 'nothing');
  });

  test('Cloud perches on the sun next-conversation card, standing on the page above it; sits curious when nothing is found', () => {
    // The perch's frame lifts Cloud onto the page, so in dark it is refused (design review, MF).
    assert.deepEqual(exploreCloud('browse'), { mood: 'idle', pose: 'perch', ground: 'ground' });
    assert.deepEqual(exploreCloud('nothing'), { mood: 'curious', pose: 'sit', ground: 'ground' });
    assert.equal(exploreCloud('results'), null);
  });

  test('no filled button in any state (bn:64)', () => {
    for (const s of ['browse', 'results', 'nothing'] as const) assert.equal(explorePrimary(s), null);
  });

  test('filters are behind search', () => {
    assert.equal(filtersShown({ searching: false, narrowing: false }), false);
    assert.equal(filtersShown({ searching: true, narrowing: true }), true);
    assert.equal(filtersShown({ searching: false, narrowing: true }), true);
  });

  test('topic tiles alternate tint and white; practice tiles carry an icon each', () => {
    assert.deepEqual([...TOPIC_TONES], ['quiet', 'surface', 'surface', 'quiet']);
    assert.deepEqual(['sound', 'hear-and-practise', 'connect-your-ideas', 'guided-situations'].map(practiceIcon), ['sound', 'hear', 'keep', 'start']);
  });

  test('the end of the page: "When plans change" without its Free sample pill, a plan-only row keeps Core, Prepare one locked Max row', () => {
    assert.equal(furtherPill('Free sample'), null);
    assert.equal(furtherPill('Includes a free sample'), null);
    assert.equal(furtherPill('Included with a plan'), 'Core');
    assert.equal(furtherPill(null), null);
    assert.deepEqual([...FURTHER_SHOWN], ['plans-change', 'tell-it-your-way']);
    assert.deepEqual(prepareRow('Émilie', true), { title: 'Prepare for something real', detail: 'Tell Émilie what’s coming up', pill: 'Max' });
    assert.equal(prepareRow('Émilie', false).pill, null);
  });
});

describe('Explore\'s locks', () => {
  test('a locked row says it is locked in lockSpoken\'s words, from the plan name its badge shows', () => {
    for (const plan of ['starter', 'regular'] as const) assert.equal(lockSpokenFor(unlockPlanName(plan)), lockSpoken(plan));
  });
});

describe('Explore is Speak\'s library now (S3b, change 5)', () => {
  test('the page is called Library and goes back to Speak', () => {
    assert.equal(LIBRARY_COPY.title, 'Library');
    assert.equal(LIBRARY_COPY.back, 'Tutor');
  });
  test('Speak\'s library rows: search the library, then Something coming up? with its Max lock', () => {
    assert.deepEqual(libraryRows('Émilie', false), [
      { key: 'search', title: 'Search the library', detail: 'Scenes, topics and French for real life', pill: null, route: { screen: 'Explore' } },
      { key: 'prepare', title: 'Something coming up?', detail: 'Tell Émilie what’s coming up', pill: null, route: { screen: 'RealMoment', params: {} } },
    ]);
    assert.equal(libraryRows('Émilie', true)[1]?.pill, 'Max');
  });
});
