import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { journeyScreen, type JourneySection } from './journeyModel.ts';

const lockedSection = (key: JourneySection['key'], teaser: string): JourneySection => ({ key, locked: true, teaser, feature: key === 'sounds' ? 'sounds' : 'fullJourney', plan: 'Core' });
const openSection = (key: JourneySection['key']): JourneySection => ({ key, locked: false, teaser: null, feature: 'fullJourney', plan: 'Core' });

describe('Journey in the new look (You.dc.html)', () => {
  test('first screen on Free: proud walk in the band; the locked rows become one "With Core" card with one badge', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: [lockedSection('canDo', 'a'), lockedSection('thenNow', 'b'), lockedSection('sounds', 'c'), lockedSection('help', 'h')] });
    assert.equal(s.state, 'ready');
    assert.deepEqual(s.cloud, { mood: 'proud', pose: 'walk' });
    assert.equal(s.locked.length, 1);
    assert.deepEqual(s.locked[0], { title: 'With Core', plan: 'Core', feature: 'fullJourney', lines: ['a', 'b', 'c'] });
    assert.deepEqual(s.open, []);
  });
  test('the sections open on Core: every open section shows, Help you needed is off, no locked card', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: [openSection('canDo'), openSection('thenNow'), openSection('help'), openSection('sounds')] });
    assert.deepEqual(s.open, ['canDo', 'thenNow', 'sounds']);
    assert.deepEqual(s.locked, []);
  });
  test('a lock that needs another plan keeps its own honest badge', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: [lockedSection('canDo', 'a'), { ...lockedSection('week', 'w'), plan: 'Max' }] });
    assert.deepEqual(s.locked.map((g) => g.title), ['With Core', 'With Max']);
  });
  test('the end of the page: Cloud floats, calm', () => {
    assert.deepEqual(journeyScreen({ read: 'ready', empty: false, sections: [] }).endCloud, { mood: 'calm', pose: 'float' });
  });
  test('new learner: wave walk; loading and unread draw no Cloud', () => {
    assert.deepEqual(journeyScreen({ read: 'ready', empty: true, sections: [] }).cloud, { mood: 'wave', pose: 'walk' });
    assert.equal(journeyScreen({ read: 'ready', empty: true, sections: [] }).state, 'new');
    assert.equal(journeyScreen({ read: 'loading', empty: false, sections: [] }).cloud, null);
    assert.equal(journeyScreen({ read: 'unread', empty: false, sections: [] }).state, 'unread');
  });
});
